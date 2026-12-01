/**
 * Host half of SleepyZone Character Lab.
 *
 * The card library is a plain local directory:
 *
 *   ~/Documents/character-lab/
 *     library.json
 *     images/<image-id>.png
 *
 * The browser cannot read arbitrary file:// URLs, so this Host half exposes a
 * small same-origin API for the draft, generated cards and Codex CLI image
 * generation.
 */
import { constants as fsConstants } from 'node:fs'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { blankProfile, buildCodexImagePrompt, profileFromTemplate } from './prompts.js'

const API = '/plugin/sleepy-character-lab/api'
const MAX_JSON_BODY = 8 * 1024 * 1024
const MAX_IMAGE_BODY = 25 * 1024 * 1024
const MAX_PROMPT = 6000
const GENERATION_TIMEOUT_MS = 240_000
const IMAGE_MODEL = 'gpt-6-sol'
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/

const IMAGE_FORMATS = [
  { ext: '.png', mime: 'image/png' },
  { ext: '.jpg', mime: 'image/jpeg' },
  { ext: '.webp', mime: 'image/webp' },
]

let generating = false

function expandHome(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
  return value
}

function libraryDir() {
  return path.resolve(expandHome(process.env.SCL_LIBRARY_DIR || '~/Documents/character-lab'))
}

async function ensureLibrary() {
  const dir = libraryDir()
  await fs.mkdir(path.join(dir, 'images'), { recursive: true })
  return dir
}

function libraryFile() {
  return path.join(libraryDir(), 'library.json')
}

function imageFile(id, ext) {
  return path.join(libraryDir(), 'images', id + ext)
}

async function existingImageFile(id) {
  for (const format of IMAGE_FORMATS) {
    const file = imageFile(id, format.ext)
    try {
      await fs.access(file)
      return { file, mime: format.mime }
    } catch {
      // Try the next supported extension.
    }
  }
  return null
}

function sniffImage(bytes) {
  if (!bytes || bytes.length < 12) return null
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return IMAGE_FORMATS[0]
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return IMAGE_FORMATS[1]
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return IMAGE_FORMATS[2]
  return null
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(httpError(413, 'request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

async function readJson(req, limit) {
  const raw = await readBody(req, limit)
  try {
    return JSON.parse(raw.toString('utf8') || '{}')
  } catch {
    throw httpError(400, 'invalid JSON body')
  }
}

function text(value, limit = 2000) {
  return typeof value === 'string' ? value.slice(0, limit) : ''
}

function normalizeProfile(value) {
  const profile = blankProfile()
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of Object.keys(profile)) profile[key] = text(value[key]).trim()
  }
  return profile
}

function normalizeDraft(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  return {
    profile: normalizeProfile(source.profile),
    notes: text(source.notes, 4000),
    referenceImageId: typeof source.referenceImageId === 'string' && ID_PATTERN.test(source.referenceImageId)
      ? source.referenceImageId
      : null,
  }
}

function normalizeCard(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.id !== 'string' || !ID_PATTERN.test(raw.id)) return null
  if (typeof raw.imageId !== 'string' || !ID_PATTERN.test(raw.imageId)) return null
  return {
    id: raw.id,
    imageId: raw.imageId,
    prompt: text(raw.prompt, 8000),
    profile: normalizeProfile(raw.profile),
    referenceImageId: typeof raw.referenceImageId === 'string' && ID_PATTERN.test(raw.referenceImageId)
      ? raw.referenceImageId
      : null,
    width: Number.isFinite(raw.width) ? raw.width : 0,
    height: Number.isFinite(raw.height) ? raw.height : 0,
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
  }
}

function blankStore() {
  return {
    schemaVersion: 2,
    draft: { profile: blankProfile(), notes: '', referenceImageId: null },
    cards: [],
  }
}

function normalizeStore(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw httpError(400, 'library must be an object')
  if (value.schemaVersion !== 2) throw httpError(400, 'unsupported library schemaVersion')
  if (!Array.isArray(value.cards)) throw httpError(400, 'cards must be an array')
  const cards = []
  const seen = new Set()
  for (const raw of value.cards) {
    const card = normalizeCard(raw)
    if (card && !seen.has(card.imageId)) {
      seen.add(card.imageId)
      cards.push(card)
    }
  }
  return {
    schemaVersion: 2,
    draft: normalizeDraft(value.draft),
    cards,
    updatedAt: new Date().toISOString(),
  }
}

// v1 的数据模型是一个角色库，每个角色带一张初始角色卡。迁移时保留卡图，把
// 最近编辑过的角色资料转成新的草稿。
function migrateV1(value) {
  const characters = Array.isArray(value.characters) ? value.characters : []
  const sorted = [...characters].sort((a, b) => String(b?.updatedAt || '').localeCompare(String(a?.updatedAt || '')))
  const cards = []
  const seen = new Set()
  let draft = { profile: blankProfile(), notes: '', referenceImageId: null }
  let picked = false

  for (const character of sorted) {
    let profile = blankProfile()
    try {
      profile = profileFromTemplate(character?.template)
    } catch {
      // Keep the blank profile when an old template cannot be read.
    }
    for (const asset of Array.isArray(character?.images) ? character.images : []) {
      if (!asset || asset.role !== 'card') continue
      if (typeof asset.id !== 'string' || !ID_PATTERN.test(asset.id) || seen.has(asset.id)) continue
      seen.add(asset.id)
      cards.push({
        id: 'card_' + asset.id,
        imageId: asset.id,
        prompt: text(asset.prompt, 8000),
        profile,
        referenceImageId: null,
        width: Number.isFinite(asset.width) ? asset.width : 0,
        height: Number.isFinite(asset.height) ? asset.height : 0,
        createdAt: text(asset.createdAt, 40) || text(character?.createdAt, 40) || new Date().toISOString(),
      })
    }
    if (!picked) {
      draft = {
        profile,
        notes: text(character?.imageRequirements, 4000),
        referenceImageId: null,
      }
      picked = true
    }
  }

  return { ...blankStore(), draft, cards, migrated: true }
}

async function readLibrary() {
  const dir = await ensureLibrary()
  try {
    const raw = await fs.readFile(libraryFile(), 'utf8')
    const data = JSON.parse(raw)
    const store = data?.schemaVersion === 1 ? migrateV1(data) : normalizeStore(data)
    return { ...store, exists: true, libraryDir: dir }
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return { ...blankStore(), exists: false, libraryDir: dir }
    }
    if (error instanceof SyntaxError) throw httpError(500, 'library.json 不是有效的 JSON')
    throw error
  }
}

async function writeAtomic(target, data) {
  const temp = target + '.tmp-' + randomUUID()
  await fs.writeFile(temp, data)
  await fs.rename(temp, target)
}

async function saveLibrary(value) {
  const data = normalizeStore(value)
  await ensureLibrary()
  await writeAtomic(libraryFile(), JSON.stringify(data, null, 2) + '\n')
  return data
}

function imageIdFromPath(sub) {
  const match = /^\/image\/([^/]+)$/.exec(sub)
  if (!match || !ID_PATTERN.test(match[1])) return null
  return match[1]
}

async function handleImage(req, res, id) {
  await ensureLibrary()
  if (req.method === 'GET') {
    for (const format of IMAGE_FORMATS) {
      try {
        const bytes = await fs.readFile(imageFile(id, format.ext))
        res.writeHead(200, {
          'content-type': format.mime,
          'cache-control': 'private, max-age=31536000, immutable',
          'content-length': bytes.length,
        })
        res.end(bytes)
        return
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
    }
    return sendJson(res, 404, { error: { code: 'not-found', message: '图片不存在' } })
  }
  if (req.method === 'PUT') {
    const bytes = await readBody(req, MAX_IMAGE_BODY)
    if (!bytes.length) return sendJson(res, 400, { error: { code: 'empty-image', message: '图片内容为空' } })
    const format = sniffImage(bytes)
    if (!format) return sendJson(res, 415, { error: { code: 'unsupported-image', message: '只支持 PNG、JPG、WebP 图片' } })
    await writeAtomic(imageFile(id, format.ext), bytes)
    for (const other of IMAGE_FORMATS) {
      if (other.ext === format.ext) continue
      try { await fs.unlink(imageFile(id, other.ext)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
    }
    return sendJson(res, 200, { ok: true, id, mime: format.mime, file: 'images/' + id + format.ext })
  }
  if (req.method === 'DELETE') {
    for (const format of IMAGE_FORMATS) {
      try { await fs.unlink(imageFile(id, format.ext)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
    }
    return sendJson(res, 200, { ok: true, id })
  }
  return sendJson(res, 405, { error: { code: 'method-not-allowed', message: 'method not allowed' } })
}

// ---------------------------------------------------------------------------
// Codex CLI image generation
// ---------------------------------------------------------------------------

function generatedRoot() {
  const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')
  return path.resolve(codexHome, 'generated_images')
}

function isInside(root, file) {
  const relative = path.relative(root, file)
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
}

function extractPaths(textValue, root) {
  const found = []
  const pattern = /(?:file:\/\/)?(~\/[^\s"'<>)]+?\.(?:png|jpe?g|webp)|\/[^\s"'<>)]+?\.(?:png|jpe?g|webp))/gi
  for (const match of textValue.matchAll(pattern)) {
    const value = match[1]
    const candidate = path.resolve(value.startsWith('~/') ? path.join(os.homedir(), value.slice(2)) : value)
    if (isInside(root, candidate)) found.push(candidate)
  }
  return found
}

async function findNewestImage(root, since) {
  let newest = null
  let newestMtime = 0
  async function walk(dir, depth) {
    if (depth > 4) return
    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        await walk(full, depth + 1)
        continue
      }
      const ext = path.extname(entry.name).toLowerCase()
      if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue
      try {
        const stat = await fs.stat(full)
        if (stat.mtimeMs < since - 5000) continue
        if (stat.mtimeMs > newestMtime) {
          newest = full
          newestMtime = stat.mtimeMs
        }
      } catch {
        // Ignore files that disappear while scanning.
      }
    }
  }
  await walk(root, 0)
  return newest
}

function mimeFor(file) {
  const ext = path.extname(file).toLowerCase()
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.webp') return 'image/webp'
  return 'image/png'
}

function runProcess(command, args, options) {
  return new Promise((resolve, reject) => {
    let child
    try {
      child = spawn(command, args, options)
    } catch (error) {
      reject(error)
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value)
    }
    const timer = setTimeout(() => {
      child.kill('SIGTERM')
      setTimeout(() => {
        try { child.kill('SIGKILL') } catch { /* already gone */ }
      }, 2000)
      finish(httpError(504, 'Codex 生成超时'))
    }, options.timeoutMs)
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', (error) => {
      finish(httpError(502, error.code === 'ENOENT'
        ? '找不到 codex 命令，请确认 Codex CLI 已安装并在 PATH 中'
        : '无法启动 Codex CLI'))
    })
    child.on('close', (code) => {
      if (code !== 0) {
        const failure = httpError(502, 'Codex 生成失败（退出码 ' + code + '）')
        failure.output = stdout + stderr
        finish(failure)
        return
      }
      finish(null, { stdout, stderr })
    })
  })
}

async function resolveCodexCommand() {
  const explicit = process.env.CODEX_COMMAND
  if (explicit) return explicit
  const candidates = [
    path.join(os.homedir(), '.local/bin/codex'),
    '/opt/homebrew/bin/codex',
    '/usr/local/bin/codex',
  ]
  for (const candidate of candidates) {
    try {
      await fs.access(candidate, fsConstants.X_OK)
      return candidate
    } catch {
      // Try the next common install location.
    }
  }
  return 'codex'
}

async function generateWithCodex(prompt, referenceImageId) {
  const reference = await existingImageFile(referenceImageId)
  if (!reference) throw httpError(404, '参考图不存在，请重新上传')

  const root = generatedRoot()
  await fs.mkdir(root, { recursive: true })
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-codex-'))
  const started = Date.now()
  const instruction = buildCodexImagePrompt(prompt)
  const command = await resolveCodexCommand()
  const args = [
    'exec',
    '-m', IMAGE_MODEL,
    '-c', 'model_reasoning_effort="low"',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'read-only',
    '-C', workdir,
    '-i', reference.file,
    '--', instruction,
  ]
  try {
    const result = await runProcess(command, args, {
      cwd: workdir,
      env: { ...process.env, NO_COLOR: '1' },
      timeoutMs: GENERATION_TIMEOUT_MS,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const output = result.stdout + '\n' + result.stderr
    const paths = extractPaths(output, root)
    let imagePath = paths.at(-1) || null
    if (!imagePath) imagePath = await findNewestImage(root, started)
    if (!imagePath) {
      const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')
      imagePath = await findNewestImage(path.resolve(codexHome), started)
    }
    if (!imagePath) {
      const failure = httpError(502, 'Codex 没有返回图片路径')
      failure.output = output
      throw failure
    }
    const bytes = await fs.readFile(imagePath)
    return { bytes, mime: mimeFor(imagePath), path: imagePath }
  } finally {
    await fs.rm(workdir, { recursive: true, force: true }).catch(() => {})
  }
}

// ---------------------------------------------------------------------------
// Same-origin API
// ---------------------------------------------------------------------------

export function apply(ctx, config) {
  ctx.inject(['webServer', 'connection'], (webCtx) => {
    const route = {
      kind: 'prefix',
      path: API,
      handler: async (req, res) => {
        try {
          const admission = webCtx.connection.admit(req)
          if ('rejection' in admission) {
            res.writeHead(admission.rejection)
            res.end(admission.rejection === 401 ? 'unauthorized' : 'forbidden')
            return
          }
          const url = new URL(req.url || '/', 'http://localhost')
          const sub = url.pathname.slice(API.length).replace(/\/+$/, '') || '/'

          if (req.method === 'GET' && sub === '/prompts.js') {
            const source = await fs.readFile(new URL('./prompts.js', import.meta.url))
            res.writeHead(200, {
              'content-type': 'text/javascript; charset=utf-8',
              'cache-control': 'no-store',
              'content-length': source.length,
            })
            return res.end(source)
          }

          if (req.method === 'GET' && sub === '/library') {
            return sendJson(res, 200, await readLibrary())
          }
          if (req.method === 'PUT' && sub === '/library') {
            const body = await readJson(req, MAX_JSON_BODY)
            const saved = await saveLibrary(body)
            return sendJson(res, 200, { ok: true, libraryDir: libraryDir(), updatedAt: saved.updatedAt })
          }
          if (req.method === 'GET' && sub === '/info') {
            return sendJson(res, 200, { libraryDir: libraryDir() })
          }
          const imageId = imageIdFromPath(sub)
          if (imageId) return await handleImage(req, res, imageId)

          if (req.method === 'GET' && sub === '/health') {
            return sendJson(res, 200, {
              ok: true,
              busy: generating,
              libraryDir: libraryDir(),
              command: await resolveCodexCommand(),
              model: IMAGE_MODEL,
            })
          }
          if (req.method === 'POST' && sub === '/generate') {
            if (generating) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个生成任务在运行' } })
            const body = await readJson(req, 64 * 1024)
            const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
            const referenceImageId = typeof body.referenceImageId === 'string' ? body.referenceImageId : ''
            if (!prompt) return sendJson(res, 400, { error: { code: 'missing-prompt', message: '缺少提示词' } })
            if (prompt.length > MAX_PROMPT) return sendJson(res, 413, { error: { code: 'prompt-too-long', message: '提示词过长' } })
            if (!ID_PATTERN.test(referenceImageId)) {
              return sendJson(res, 400, { error: { code: 'missing-reference', message: '请先上传参考图' } })
            }
            if (!(await existingImageFile(referenceImageId))) {
              return sendJson(res, 404, { error: { code: 'reference-not-found', message: '参考图不存在，请重新上传' } })
            }
            generating = true
            try {
              const image = await generateWithCodex(prompt, referenceImageId)
              res.writeHead(200, {
                'content-type': image.mime,
                'cache-control': 'no-store',
                'content-length': image.bytes.length,
              })
              res.end(image.bytes)
            } catch (error) {
              const status = typeof error?.status === 'number' ? error.status : 502
              sendJson(res, status, {
                error: {
                  code: 'generation-failed',
                  message: error?.message || '图片生成失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
                },
              })
            } finally {
              generating = false
            }
            return
          }
          sendJson(res, 404, { error: { code: 'not-found', message: 'unknown endpoint' } })
        } catch (error) {
          if (res.headersSent) {
            try { res.end() } catch { /* already closed */ }
            return
          }
          sendJson(res, typeof error?.status === 'number' ? error.status : 500, {
            error: { code: 'internal', message: error?.message || 'internal error' },
          })
        }
      },
    }
    webCtx.effect(() => webCtx.webServer.register(route), 'sleepy-character-lab: local library and Codex API')
  })
}
