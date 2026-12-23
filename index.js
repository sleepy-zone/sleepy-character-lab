/**
 * Host half of SleepyZone Character Studio.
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
import { fileURLToPath } from 'node:url'
import {
  ASSET_FIELD_DEFS,
  ASSET_TYPES,
  CARD_TEMPLATES,
  blankProfile,
  buildAssetAnalysisPrompt,
  buildAssetCodexInstruction,
  buildAssetImagePrompt,
  buildCodexImagePrompt,
  buildProfileCompletePrompt,
  buildReferenceCodexInstruction,
  buildReferencePrompt,
  buildRenderCodexInstruction,
  isSelfiePoseAsset,
  normalizePromptLanguage,
  profileFromTemplate,
} from './prompts.js'
import { codexEnvironment, configureSettings, formatBytes, getSettings } from './settings.js'

const API = '/plugin/sleepy-character-lab/api'
const MAX_JSON_BODY = 8 * 1024 * 1024
const MAX_REFERENCE_PROMPT = 2000
const ASSET_TYPE_KEYS = ASSET_TYPES.map((item) => item.key)
const ASSET_TYPE_SET = new Set(ASSET_TYPE_KEYS)
const ASSET_FIELDS = ASSET_FIELD_DEFS
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/
const MAX_REFERENCE_IMAGES = 6
const POSE_DB_MCP_URL = process.env.SCL_POSE_DB_MCP_URL || 'https://ai-pose-database-mcp.agiaibusi.workers.dev/mcp'
const POSE_DB_PAGE_URL = 'https://ai-pose-database.pages.dev/'
const POSE_DB_ANGLES = new Set(['front', 'diag', 'side', 'high', 'low'])
const POSE_DB_MAPS = new Set(['mannequin', 'depth', 'openpose', 'canny'])
const POSE_DB_CATEGORIES = new Set(['standing', 'sitting', 'upper_body', 'couple', 'action', 'walk_turn', 'hands_props', 'ad_video', 'gravure'])
let poseDbRequestId = 1

const IMAGE_FORMATS = [
  { ext: '.png', mime: 'image/png' },
  { ext: '.jpg', mime: 'image/jpeg' },
  { ext: '.webp', mime: 'image/webp' },
]

let generating = false
let analyzing = false
let generatingAsset = false
let completingProfile = false
let generatingReference = false
let rendering = false

function expandHome(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
  return value
}

function readReferenceImageIds(value) {
  const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const ids = []
  const push = (id) => {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) return
    if (ids.includes(id) || ids.length >= MAX_REFERENCE_IMAGES) return
    ids.push(id)
  }
  if (Array.isArray(raw.referenceImageIds)) {
    for (const id of raw.referenceImageIds) push(id)
  }
  push(raw.referenceImageId)
  return ids
}

function libraryDir() {
  return getSettings().libraryDir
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

function newCharacterId() {
  return 'char_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9)
}

function normalizeCharacterCard(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.imageId !== 'string' || !ID_PATTERN.test(raw.imageId)) return null
  return {
    imageId: raw.imageId,
    prompt: text(raw.prompt, 8000),
    template: CARD_TEMPLATES.some((item) => item.key === raw.template) ? raw.template : 'classic',
    width: Number.isFinite(raw.width) ? raw.width : 0,
    height: Number.isFinite(raw.height) ? raw.height : 0,
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
  }
}

function normalizeCharacter(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const referenceImageIds = readReferenceImageIds(raw)
  const referenceImageId = referenceImageIds[0] || null
  const referenceSource = ['upload', 'generated', 'path'].includes(raw.referenceSource)
    ? raw.referenceSource
    : (referenceImageId ? 'upload' : null)
  return {
    schemaVersion: 3,
    id: typeof raw.id === 'string' && ID_PATTERN.test(raw.id) ? raw.id : newCharacterId(),
    profile: normalizeProfile(raw.profile),
    notes: text(raw.notes, 4000).trim(),
    referenceImageId,
    referenceImageIds,
    referenceSource,
    referencePrompt: text(raw.referencePrompt, MAX_REFERENCE_PROMPT).trim(),
    card: normalizeCharacterCard(raw.card),
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
    updatedAt: text(raw.updatedAt, 40) || new Date().toISOString(),
  }
}

function normalizeRender(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (typeof raw.imageId !== 'string' || !ID_PATTERN.test(raw.imageId)) return null
  return {
    id: typeof raw.id === 'string' && ID_PATTERN.test(raw.id)
      ? raw.id
      : 'render_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8),
    imageId: raw.imageId,
    prompt: text(raw.prompt, 8000),
    characterId: typeof raw.characterId === 'string' && ID_PATTERN.test(raw.characterId) ? raw.characterId : null,
    characterName: text(raw.characterName, 120).trim(),
    sourceType: ['character', 'upload', 'none'].includes(raw.sourceType) ? raw.sourceType : 'none',
    referenceImageId: typeof raw.referenceImageId === 'string' && ID_PATTERN.test(raw.referenceImageId)
      ? raw.referenceImageId
      : null,
    assetIds: readStringArray(raw.assetIds, 10, 100),
    assetLabels: readStringArray(raw.assetLabels, 10, 80),
    notes: text(raw.notes, 2000).trim(),
    width: Number.isFinite(raw.width) ? raw.width : 0,
    height: Number.isFinite(raw.height) ? raw.height : 0,
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
  }
}

function blankStoreV2() {
  return {
    schemaVersion: 2,
    draft: { profile: blankProfile(), notes: '', referenceImageId: null },
    cards: [],
  }
}

function blankStore() {
  return {
    schemaVersion: 3,
    characters: [],
    renders: [],
  }
}

function normalizeStore(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw httpError(400, 'library must be an object')
  if (value.schemaVersion !== 3) throw httpError(400, 'unsupported library schemaVersion')
  if (!Array.isArray(value.characters)) throw httpError(400, 'characters must be an array')
  const characters = []
  const seen = new Set()
  for (const raw of value.characters) {
    const character = normalizeCharacter(raw)
    if (character && !seen.has(character.id)) {
      seen.add(character.id)
      characters.push(character)
    }
  }
  const renders = []
  const seenRenders = new Set()
  for (const raw of Array.isArray(value.renders) ? value.renders : []) {
    const render = normalizeRender(raw)
    if (render && !seenRenders.has(render.id)) {
      seenRenders.add(render.id)
      renders.push(render)
    }
  }
  return {
    schemaVersion: 3,
    characters,
    renders,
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

  return { ...blankStoreV2(), draft, cards, migrated: true }
}

// v2 的数据模型是草稿 + 全局卡列表。迁移成每个角色一条记录，卡列表里的每张
// 卡变成一个角色；如果有独立的草稿，也保留为一个没有卡的角色。
async function migrateV2(value) {
  const cards = Array.isArray(value.cards) ? value.cards : []
  const characters = []
  for (const card of cards) {
    const normalized = normalizeCharacterCard(card)
    if (!normalized) continue
    let referenceImageId = null
    if (typeof card.referenceImageId === 'string' && ID_PATTERN.test(card.referenceImageId)) {
      if (await existingImageFile(card.referenceImageId)) referenceImageId = card.referenceImageId
    }
    const createdAt = text(card.createdAt, 40) || new Date().toISOString()
    characters.push({
      schemaVersion: 3,
      id: newCharacterId(),
      profile: normalizeProfile(card.profile),
      notes: '',
      referenceImageId,
      referenceImageIds: referenceImageId ? [referenceImageId] : [],
      referenceSource: referenceImageId ? 'upload' : null,
      referencePrompt: '',
      card: normalized,
      createdAt,
      updatedAt: createdAt,
    })
  }

  const draft = value.draft && typeof value.draft === 'object' ? value.draft : null
  if (draft) {
    const profile = normalizeProfile(draft.profile)
    let referenceImageId = null
    if (typeof draft.referenceImageId === 'string' && ID_PATTERN.test(draft.referenceImageId)) {
      if (await existingImageFile(draft.referenceImageId)) referenceImageId = draft.referenceImageId
    }
    const duplicate = profile.name && characters.some((c) => c.profile.name === profile.name)
    if ((profile.name || referenceImageId) && !duplicate) {
      const timestamp = new Date().toISOString()
      characters.unshift({
        schemaVersion: 3,
        id: newCharacterId(),
        profile,
        notes: text(draft.notes, 4000),
        referenceImageId,
        referenceImageIds: referenceImageId ? [referenceImageId] : [],
        referenceSource: referenceImageId ? 'upload' : null,
        referencePrompt: '',
        card: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
    }
  }

  return { schemaVersion: 3, characters, renders: [], updatedAt: new Date().toISOString(), migrated: true }
}

async function readLibrary() {
  const dir = await ensureLibrary()
  try {
    const raw = await fs.readFile(libraryFile(), 'utf8')
    const data = JSON.parse(raw)
    let store
    if (data?.schemaVersion === 1) store = migrateV1(data)
    else if (data?.schemaVersion === 2) store = data
    else if (data?.schemaVersion === 3) store = normalizeStore(data)
    else throw httpError(500, '不支持的 library schemaVersion')
    if (store.schemaVersion === 2) store = await migrateV2(store)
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
    const bytes = await readBody(req, getSettings().maxUploadBytes)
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
  return path.resolve(getSettings().codexHome, 'generated_images')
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
  const explicit = getSettings().codexCommand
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

function normalizeReferenceFiles(value) {
  const list = Array.isArray(value) ? value : value ? [value] : []
  return list.filter((reference) => reference && typeof reference.file === 'string')
}

const CODEX_IMAGE_MAX_SIDE = 1024
const CODEX_IMAGE_MAX_BYTES = 160 * 1024
const CODEX_IMAGE_ATTEMPTS = [
  { side: 1024, quality: 72 },
  { side: 900, quality: 68 },
  { side: 800, quality: 64 },
  { side: 700, quality: 60 },
  { side: 600, quality: 55 },
]

async function prepareCodexReferenceFiles(referenceFiles, workdir) {
  const references = normalizeReferenceFiles(referenceFiles)
  if (!references.length || process.platform !== 'darwin') return references
  const sips = '/usr/bin/sips'
  try {
    await fs.access(sips, fsConstants.X_OK)
  } catch {
    return references
  }
  const inputDir = path.join(workdir, 'codex-refs')
  await fs.mkdir(inputDir, { recursive: true })
  const prepared = []
  for (let index = 0; index < references.length; index += 1) {
    const reference = references[index]
    const target = path.join(inputDir, 'ref-' + (index + 1) + '.jpg')
    let converted = null
    for (const attempt of CODEX_IMAGE_ATTEMPTS) {
      try {
        await runProcess(sips, [
          '-Z', String(attempt.side),
          '-s', 'format', 'jpeg',
          '-s', 'formatOptions', String(attempt.quality),
          reference.file,
          '--out', target,
        ], { timeoutMs: 30_000, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
        const info = await fs.stat(target)
        converted = { file: target, mime: 'image/jpeg' }
        if (info.size <= CODEX_IMAGE_MAX_BYTES) break
      } catch {
        converted = null
      }
    }
    prepared.push(converted ? { ...reference, ...converted } : reference)
  }
  return prepared
}

async function generateImageBytes(instruction, referenceFiles = []) {
  const settings = getSettings()
  const root = generatedRoot()
  await fs.mkdir(root, { recursive: true })
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-codex-'))
  const started = Date.now()
  const command = await resolveCodexCommand()
  const args = [
    'exec',
    '-m', settings.imageModel,
    '-c', 'model_reasoning_effort="' + settings.imageReasoningEffort + '"',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'workspace-write',
    '-C', workdir,
  ]
  for (const reference of await prepareCodexReferenceFiles(referenceFiles, workdir)) args.push('-i', reference.file)
  args.push('--', instruction)
  try {
    const result = await runProcess(command, args, {
      cwd: workdir,
      env: codexEnvironment(settings),
      timeoutMs: settings.imageTimeoutMs,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const output = result.stdout + '\n' + result.stderr
    const paths = extractPaths(output, root)
    let imagePath = paths.at(-1) || null
    if (!imagePath) imagePath = await findNewestImage(root, started)
    if (!imagePath) {
      imagePath = await findNewestImage(settings.codexHome, started)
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

async function generateWithCodex(prompt, referenceImageIds) {
  const ids = Array.isArray(referenceImageIds) ? referenceImageIds : [referenceImageIds]
  const references = []
  for (const id of ids) {
    const reference = await existingImageFile(id)
    if (!reference) throw httpError(404, '参考图不存在，请重新上传')
    references.push(reference)
  }
  if (!references.length) throw httpError(400, '至少需要一张参考图')
  return generateImageBytes(buildCodexImagePrompt(prompt), references)
}

async function resolveRenderAssetRefs(raw) {
  if (!Array.isArray(raw)) return []
  const selected = []
  const seen = new Set()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const type = typeof item.type === 'string' ? item.type : ''
    const id = typeof item.id === 'string' ? item.id : ''
    if (!ASSET_TYPE_SET.has(type) || !ID_PATTERN.test(id) || seen.has(type)) continue
    seen.add(type)
    const entry = await findAssetEntry(type, id)
    if (!entry || !entry.image) throw httpError(404, '选中的素材不存在：' + type)
    const file = resolveInside(assetsRoot(), entry.image)
    if (!file) throw httpError(404, '选中的素材图片路径不合法：' + type)
    try {
      await fs.access(file)
    } catch {
      throw httpError(404, '选中的素材图片不存在：' + type)
    }
    selected.push({ type, file, mime: mimeFor(file) })
  }
  return selected
}

const PROFILE_LIMITS = {
  name: 80,
  gender: 20,
  age: 20,
  region: 80,
  height: 40,
  occupation: 80,
  hobbies: 120,
  personality: 400,
}

async function runJsonCompletion(prompt, schemaName, timeoutMs, referenceFiles = []) {
  const settings = getSettings()
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-json-'))
  const outFile = path.join(workdir, 'result.json')
  const schemaSource = await fs.readFile(new URL('./' + schemaName, import.meta.url), 'utf8')
  const schemaPath = path.join(workdir, schemaName)
  await fs.writeFile(schemaPath, schemaSource)
  const command = await resolveCodexCommand()
  const args = [
    'exec',
    '-m', settings.analysisModel,
    '-c', 'model_reasoning_effort="' + settings.analysisReasoningEffort + '"',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'read-only',
    '-C', workdir,
  ]
  for (const reference of await prepareCodexReferenceFiles(referenceFiles, workdir)) args.push('-i', reference.file)
  args.push(
    '--output-schema', schemaPath,
    '-o', outFile,
    '--', prompt,
  )
  try {
    await runProcess(command, args, {
      cwd: workdir,
      env: codexEnvironment(settings),
      timeoutMs,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let textValue
    try {
      textValue = await fs.readFile(outFile, 'utf8')
    } catch {
      throw httpError(502, 'Codex 没有返回结果')
    }
    return parseJsonLoose(textValue)
  } finally {
    await fs.rm(workdir, { recursive: true, force: true }).catch(() => {})
  }
}

async function completeProfile(rawProfile, options = {}) {
  const lang = normalizePromptLanguage(options.lang)
  const current = normalizeProfile(rawProfile)
  const referencePrompt = text(options.referencePrompt, MAX_REFERENCE_PROMPT).trim()
  const ids = Array.isArray(options.referenceImageIds)
    ? options.referenceImageIds
    : options.referenceImageId ? [options.referenceImageId] : []
  const referenceFiles = []
  for (const id of ids) {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) continue
    const reference = await existingImageFile(id)
    if (reference) referenceFiles.push(reference)
  }
  const existingNames = Array.isArray(options.existingNames)
    ? options.existingNames.map((name) => text(name)).filter(Boolean)
    : []
  const forbidden = new Set(existingNames)
  const seed = randomUUID().slice(0, 8)
  let suggestion = await runJsonCompletion(
    buildProfileCompletePrompt(current, referencePrompt, { seed, existingNames: [...forbidden], lang }),
    'profile.schema.json',
    getSettings().profileTimeoutMs,
    referenceFiles,
  )
  const firstName = text(suggestion?.name).trim()
  if (firstName && forbidden.has(firstName)) {
    const retrySeed = randomUUID().slice(0, 8)
    const retryNames = [...forbidden, firstName]
    suggestion = await runJsonCompletion(
      buildProfileCompletePrompt(current, referencePrompt, {
        seed: retrySeed,
        existingNames: retryNames,
        retryNote: '“' + firstName + '”已经用过，本轮必须换一个不同的名字。',
        lang,
      }),
      'profile.schema.json',
      getSettings().profileTimeoutMs,
      referenceFiles,
    )
  }
  const merged = { ...current }
  const filled = []
  for (const key of Object.keys(merged)) {
    if (merged[key]) continue
    const value = text(suggestion?.[key], PROFILE_LIMITS[key] || 80).trim()
    if (value) {
      merged[key] = value
      filled.push(key)
    }
  }
  return { profile: merged, filled }
}

async function generateReferenceImage(rawPrompt, lang = 'zh') {
  const brief = text(rawPrompt, MAX_REFERENCE_PROMPT).trim()
  if (!brief) throw httpError(400, '请先填写角色提示词')
  const image = await generateImageBytes(buildReferenceCodexInstruction(buildReferencePrompt(brief, lang)), null)
  const id = 'img_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
  const ext = image.mime === 'image/jpeg' ? '.jpg' : image.mime === 'image/webp' ? '.webp' : '.png'
  await writeAtomic(imageFile(id, ext), image.bytes)
  const size = pngSize(image.bytes)
  return { imageId: id, mime: image.mime, width: size.width, height: size.height }
}

async function importReferenceImage(rawPath) {
  let value = text(rawPath, 2000).trim()
  if (!value) throw httpError(400, '请填写图片路径')
  if (value.startsWith('file://')) {
    try {
      value = fileURLToPath(new URL(value))
    } catch {
      throw httpError(400, '图片路径不合法')
    }
  } else {
    value = expandHome(value)
  }
  if (!path.isAbsolute(value)) throw httpError(400, '请使用绝对路径或 ~/ 开头的路径')
  let stat
  try {
    stat = await fs.stat(value)
  } catch {
    throw httpError(404, '找不到这个文件')
  }
  if (!stat.isFile()) throw httpError(400, '这个路径不是文件')
  if (stat.size > getSettings().maxUploadBytes) throw httpError(413, '图片不能超过 ' + formatBytes(getSettings().maxUploadBytes))
  const bytes = await fs.readFile(value)
  const format = sniffImage(bytes)
  if (!format) throw httpError(415, '只支持 PNG、JPG、WebP 图片')
  const id = 'img_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
  await writeAtomic(imageFile(id, format.ext), bytes)
  const size = pngSize(bytes)
  return { imageId: id, mime: format.mime, width: size.width, height: size.height, name: path.basename(value) }
}


// ---------------------------------------------------------------------------
// Asset library: hair / outfit / shoe / pose
// ---------------------------------------------------------------------------

const ASSET_README = `# Character Asset Library

由 SleepyZone Character Studio 生成的角色素材库。发型、服装、鞋履、姿势各一份索引，图片按类型存放。

## 目录

~~~
index.json         汇总
hair/index.json    发型索引
hair/images/       发型图
hair/thumbs/       发型缩略图
outfit/index.json  服装索引
outfit/images/     服装图
outfit/thumbs/     服装缩略图
shoe/index.json    鞋履索引
shoe/images/       鞋履图
shoe/thumbs/       鞋履缩略图
pose/index.json    姿势索引
pose/images/       姿势图
pose/thumbs/       姿势缩略图
_sources/          参考图来源（不参与展示）
~~~

## 索引格式

每个类型索引：

~~~json
{
  "schemaVersion": 1,
  "type": "hair",
  "updatedAt": "2026-12-02T00:00:00.000Z",
  "items": [
    {
      "id": "hair_...",
      "name": "侧分短波波头",
      "nameEn": "Side-Parted Short Bob",
      "desc": "中文描述",
      "prompt": "英文复用片段",
      "tags": ["短发", "侧分"],
      "fields": { "length": "下颌附近", "bangs": "侧分", "texture": "略蓬松", "color": "深棕色", "styling": "自然侧分" },
      "image": "hair/images/hair_....png",
      "thumb": "hair/thumbs/hair_....webp",
      "width": 1086,
      "height": 1448,
      "source": { "image": "_sources/ref_....png", "images": ["_sources/ref_....png"], "url": "" },
      "createdAt": "2026-12-02T00:00:00.000Z",
      "updatedAt": "2026-12-02T00:00:00.000Z"
    }
  ]
}
~~~

- image、thumb 和 source.image / source.images 都相对于本目录
- 其他项目直接读 index.json，按 fields 或 prompt 使用
- 图片是白底素材图：服装为隐形人台，发型为无面人台头，姿势为灰色关节人偶
- 只保留可见特征，不含原图人物身份、背景和文字
`
function assetsRoot() {
  return path.join(libraryDir(), 'library')
}

function assetTypeDir(type) {
  return path.join(assetsRoot(), type)
}

function assetIndexFile(type) {
  return path.join(assetTypeDir(type), 'index.json')
}

function assetImagesDir(type) {
  return path.join(assetTypeDir(type), 'images')
}

function assetThumbsDir(type) {
  return path.join(assetTypeDir(type), 'thumbs')
}

function assetSourcesDir() {
  return path.join(assetsRoot(), '_sources')
}

function assetSourceFile(id, ext) {
  return path.join(assetSourcesDir(), id + ext)
}

function blankAssetIndex(type) {
  return { schemaVersion: 1, type, updatedAt: new Date().toISOString(), items: [] }
}

async function ensureAssetDirs() {
  await fs.mkdir(assetsRoot(), { recursive: true })
  await fs.mkdir(assetSourcesDir(), { recursive: true })
  for (const type of ASSET_TYPE_KEYS) {
    await fs.mkdir(assetImagesDir(type), { recursive: true })
    await fs.mkdir(assetThumbsDir(type), { recursive: true })
  }
}

async function ensureAssets() {
  await ensureAssetDirs()
  const readme = path.join(assetsRoot(), 'README.md')
  let current = null
  try {
    current = await fs.readFile(readme, 'utf8')
  } catch {}
  if (current === null) {
    await writeAtomic(readme, ASSET_README)
  } else if (current.includes('SleepyZone Character Lab') || current.includes('SleepyZone Character Foundry')) {
    const next = current
      .split('SleepyZone Character Lab').join('SleepyZone Character Studio')
      .split('SleepyZone Character Foundry').join('SleepyZone Character Studio')
    await writeAtomic(readme, next)
  }
  const aggregate = path.join(assetsRoot(), 'index.json')
  try {
    await fs.access(aggregate)
  } catch {
    const types = Object.fromEntries(ASSET_TYPE_KEYS.map((type) => [type, { index: type + '/index.json', count: 0 }]))
    await writeAtomic(aggregate, JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), types }, null, 2) + '\n')
  }
}

async function readAssetIndex(type) {
  await ensureAssets()
  try {
    const raw = await fs.readFile(assetIndexFile(type), 'utf8')
    const data = JSON.parse(raw)
    return {
      ...blankAssetIndex(type),
      ...data,
      schemaVersion: 1,
      type,
      items: Array.isArray(data.items) ? data.items : [],
    }
  } catch (error) {
    if (error?.code === 'ENOENT') return blankAssetIndex(type)
    if (error instanceof SyntaxError) throw httpError(500, type + '/index.json 不是有效的 JSON')
    throw error
  }
}

async function updateAssetLibraryIndex() {
  const types = {}
  for (const type of ASSET_TYPE_KEYS) {
    const index = await readAssetIndex(type)
    types[type] = { index: type + '/index.json', count: index.items.length }
  }
  const data = { schemaVersion: 1, updatedAt: new Date().toISOString(), types }
  await writeAtomic(path.join(assetsRoot(), 'index.json'), JSON.stringify(data, null, 2) + '\n')
}

async function writeAssetIndex(type, items) {
  const data = { schemaVersion: 1, type, updatedAt: new Date().toISOString(), items }
  await ensureAssetDirs()
  await writeAtomic(assetIndexFile(type), JSON.stringify(data, null, 2) + '\n')
  await updateAssetLibraryIndex()
  return data
}

async function readAllAssetIndexes() {
  const pairs = await Promise.all(ASSET_TYPE_KEYS.map(async (type) => [type, await readAssetIndex(type)]))
  return Object.fromEntries(pairs)
}

async function existingAssetSource(id) {
  for (const format of IMAGE_FORMATS) {
    const file = assetSourceFile(id, format.ext)
    try {
      await fs.access(file)
      return { file, mime: format.mime }
    } catch {
      // Try the next extension.
    }
  }
  return null
}

async function saveAssetSource(id, bytes, format) {
  await ensureAssetDirs()
  await writeAtomic(assetSourceFile(id, format.ext), bytes)
  for (const other of IMAGE_FORMATS) {
    if (other.ext === format.ext) continue
    try { await fs.unlink(assetSourceFile(id, other.ext)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
  }
  return { file: assetSourceFile(id, format.ext), mime: format.mime }
}

async function fetchRemoteImage(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw httpError(400, '图片链接不合法')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw httpError(400, '只支持 http/https 图片链接')
  let response
  try {
    response = await fetch(parsed, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
        accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
      },
    })
  } catch (error) {
    throw httpError(502, '下载参考图失败：' + (error?.message || '网络错误'))
  }
  if (!response.ok) throw httpError(502, '下载参考图失败（HTTP ' + response.status + '）')
  const length = Number(response.headers.get('content-length') || 0)
  if (length > getSettings().maxUploadBytes) throw httpError(413, '参考图不能超过 ' + formatBytes(getSettings().maxUploadBytes))
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > getSettings().maxUploadBytes) throw httpError(413, '参考图不能超过 ' + formatBytes(getSettings().maxUploadBytes))
  const format = sniffImage(bytes)
  if (!format) throw httpError(415, '链接不是支持的 PNG / JPG / WebP 图片')
  return { bytes, format, finalUrl: response.url || parsed.href }
}


function parsePoseDbMcpPayload(textValue, contentType) {
  const raw = String(textValue || '').trim()
  if (!raw) throw new Error('姿势库返回空响应')
  if (String(contentType || '').includes('text/event-stream')) {
    const events = raw.split(/\r?\n\r?\n+/)
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const data = events[index].split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('\n')
      if (!data) continue
      try {
        const parsed = JSON.parse(data)
        if (parsed && (parsed.result !== undefined || parsed.error !== undefined)) return parsed
      } catch {
        // Try an earlier event.
      }
    }
    throw new Error('姿势库返回了无法解析的流式响应')
  }
  return JSON.parse(raw)
}

function normalizePoseDbToken(value) {
  let text = String(value || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
  const bearer = /Bearer\s+([A-Za-z0-9._~-]+)/i.exec(text)
  if (bearer) {
    text = bearer[1]
  } else {
    text = text.replace(/^Authorization\s*:\s*/i, '').trim()
    text = text.replace(/^["'“”‘’]|["'“”‘’]$/g, '')
    const candidates = text.match(/[A-Za-z0-9._~-]{20,}/g)
    if (candidates?.length) text = candidates.sort((a, b) => b.length - a.length)[0]
  }
  return text.replace(/\s+/g, '').slice(0, 1000)
}

async function callPoseDbMcp(tokenValue, toolName, toolArguments = {}) {
  const token = normalizePoseDbToken(tokenValue)
  if (!token) throw httpError(400, '请先连接姿势库：缺少 MCP token')
  let response
  try {
    response = await fetch(POSE_DB_MCP_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: 'Bearer ' + token,
        'mcp-protocol-version': '2025-06-18',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: poseDbRequestId++,
        method: 'tools/call',
        params: { name: toolName, arguments: toolArguments },
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch (error) {
    throw httpError(502, '无法连接姿势库：' + (error?.message || '网络错误'))
  }
  const text = await response.text().catch(() => '')
  if (!response.ok) {
    let detail = ''
    try { detail = JSON.parse(text)?.error?.message || '' } catch {}
    if (response.status === 401) {
      throw httpError(401, 'MCP token 无效或已过期，请从姿势库 MCP 页面重新复制 token（只复制值，不要带 Bearer）')
    }
    throw httpError(502, '姿势库接口失败' + (detail ? '：' + detail : '（HTTP ' + response.status + '）'))
  }
  let envelope
  try {
    envelope = parsePoseDbMcpPayload(text, response.headers.get('content-type'))
  } catch (error) {
    throw httpError(502, '姿势库返回无法解析：' + (error?.message || '未知错误'))
  }
  if (envelope.error) throw httpError(502, '姿势库错误：' + (envelope.error.message || '未知错误'))
  const result = envelope.result
  if (!result) throw httpError(502, '姿势库没有返回结果')
  const content = Array.isArray(result.content) ? result.content : []
  const textContent = content.find((item) => item?.type === 'text' && typeof item.text === 'string')
  if (result.isError) throw httpError(502, '姿势库错误：' + (textContent?.text || '未知错误'))
  if (!textContent) throw httpError(502, '姿势库没有返回可解析的内容')
  try {
    return JSON.parse(textContent.text)
  } catch {
    throw httpError(502, '姿势库返回的内容不是 JSON')
  }
}

function readPoseDbIdentity(body) {
  const id = readString(body?.id, 200)
  if (!id) throw httpError(400, '缺少姿势 ID')
  const angle = readString(body?.angle, 20) || 'front'
  const map = readString(body?.map, 20) || 'mannequin'
  if (!POSE_DB_ANGLES.has(angle)) throw httpError(400, '未知的姿势角度')
  if (!POSE_DB_MAPS.has(map)) throw httpError(400, '未知的姿势图片类型')
  return { id, angle, map }
}

async function handlePoseDbRoute(req, res, sub) {
  if (req.method !== 'POST') throw httpError(405, 'method not allowed')
  const body = await readJson(req, 32 * 1024)
  if (sub === '/assets/pose-db/categories') {
    const data = await callPoseDbMcp(body.token, 'list_categories', {})
    return sendJson(res, 200, data)
  }
  if (sub === '/assets/pose-db/search') {
    const args = {
      limit: Math.min(50, Math.max(1, Number(body.limit) || 20)),
      offset: Math.max(0, Number(body.offset) || 0),
    }
    const query = readString(body.query, 200)
    if (query) args.query = query
    const category = readString(body.category, 40)
    if (category) {
      if (!POSE_DB_CATEGORIES.has(category)) throw httpError(400, '未知的姿势分类')
      args.category = category
    }
    const angle = readString(body.angle, 20)
    if (angle) {
      if (!POSE_DB_ANGLES.has(angle)) throw httpError(400, '未知的姿势角度')
      args.angle = angle
    }
    const map = readString(body.map, 20)
    if (map) {
      if (!POSE_DB_MAPS.has(map)) throw httpError(400, '未知的姿势图片类型')
      args.map = map
    }
    const data = await callPoseDbMcp(body.token, 'search_poses', args)
    return sendJson(res, 200, data)
  }
  if (sub === '/assets/pose-db/get') {
    const identity = readPoseDbIdentity(body)
    const data = await callPoseDbMcp(body.token, 'get_pose', { ...identity, size: 'full' })
    return sendJson(res, 200, data)
  }
  if (sub === '/assets/pose-db/import') {
    if (!getSettings().allowRemoteImageFetch) throw httpError(403, '当前配置禁用了网络图片抓取')
    const identity = readPoseDbIdentity(body)
    const pose = await callPoseDbMcp(body.token, 'get_pose', { ...identity, size: 'full' })
    if (!pose || typeof pose.image_url !== 'string' || !pose.image_url) throw httpError(502, '姿势库没有返回图片地址')
    const image = await fetchRemoteImage(pose.image_url)
    const id = 'ref_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
    await saveAssetSource(id, image.bytes, image.format)
    return sendJson(res, 200, {
      id,
      sourceUrl: POSE_DB_PAGE_URL,
      provider: 'ai-pose-database',
      poseId: pose.id || identity.id,
      angle: pose.angle || identity.angle,
      map: pose.map || identity.map,
      name: pose.name || '',
      tags: Array.isArray(pose.tags) ? pose.tags : [],
    })
  }
  throw httpError(404, 'unknown pose database endpoint')
}

function readString(value, limit = 2000) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : ''
}

function readStringArray(value, limit = 24, length = 120) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const result = []
  for (const item of value) {
    if (typeof item !== 'string') continue
    const text = item.trim().slice(0, length)
    if (!text || seen.has(text)) continue
    seen.add(text)
    result.push(text)
    if (result.length >= limit) break
  }
  return result
}

function normalizeAssetType(type, raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const fields = {}
  for (const def of ASSET_FIELDS[type] || []) {
    fields[def.key] = def.multi
      ? readStringArray(source.fields?.[def.key], 40, 200)
      : readString(source.fields?.[def.key], 800)
  }
  return {
    name: readString(source.name, 80),
    nameEn: readString(source.nameEn, 120),
    desc: readString(source.desc, 2000),
    prompt: readString(source.prompt, 1200),
    tags: readStringArray(source.tags, 20, 40),
    fields,
  }
}

function normalizeAssetAnalysis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw httpError(502, '解析结果格式不正确')
  const result = { summary: readString(raw.summary, 1000) }
  for (const type of ASSET_TYPE_KEYS) {
    const value = raw[type]
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw httpError(502, '解析结果缺少 ' + type)
    result[type] = normalizeAssetType(type, value)
  }
  return result
}

function parseJsonLoose(text) {
  const trimmed = String(text || '').trim()
  const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  try {
    return JSON.parse(fenced)
  } catch {
    // Fall through to the brace slice.
  }
  const start = fenced.indexOf('{')
  const end = fenced.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(fenced.slice(start, end + 1))
    } catch {
      // Fall through to the error.
    }
  }
  throw httpError(502, 'Codex 没有返回有效的 JSON')
}

async function analyzeAssetReference(referenceImageIds, lang = 'zh') {
  const settings = getSettings()
  const ids = Array.isArray(referenceImageIds) ? referenceImageIds : [referenceImageIds]
  const sources = []
  for (const id of ids) {
    const source = await existingAssetSource(id)
    if (!source) throw httpError(404, '参考图不存在，请重新上传')
    sources.push(source)
  }
  if (!sources.length) throw httpError(400, '至少需要一张参考图')
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-assets-'))
  const outFile = path.join(workdir, 'analysis.json')
  const schemaSource = await fs.readFile(new URL('./assets.schema.json', import.meta.url), 'utf8')
  const schemaPath = path.join(workdir, 'assets.schema.json')
  await fs.writeFile(schemaPath, schemaSource)
  const command = await resolveCodexCommand()
  const preparedSources = await prepareCodexReferenceFiles(sources, workdir)
  const args = [
    'exec',
    '-m', settings.analysisModel,
    '-c', 'model_reasoning_effort="' + settings.analysisReasoningEffort + '"',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'read-only',
    '-C', workdir,
    ...preparedSources.flatMap((source) => ['-i', source.file]),
    '--output-schema', schemaPath,
    '-o', outFile,
    '--', buildAssetAnalysisPrompt(lang),
  ]
  try {
    await runProcess(command, args, {
      cwd: workdir,
      env: codexEnvironment(settings),
      timeoutMs: settings.analysisTimeoutMs,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let text
    try {
      text = await fs.readFile(outFile, 'utf8')
    } catch {
      throw httpError(502, 'Codex 没有返回解析结果')
    }
    return normalizeAssetAnalysis(parseJsonLoose(text))
  } finally {
    await fs.rm(workdir, { recursive: true, force: true }).catch(() => {})
  }
}

function pngSize(bytes) {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  }
  return { width: 0, height: 0 }
}

function resolveInside(root, relative) {
  if (typeof relative !== 'string' || !relative) return null
  const target = path.resolve(root, relative)
  return isInside(root, target) ? target : null
}

async function generateAssetEntry(type, referenceImageIds, rawAsset, sourceUrl, lang = 'zh') {
  const ids = Array.isArray(referenceImageIds) ? referenceImageIds : [referenceImageIds]
  const sources = []
  for (const id of ids) {
    const source = await existingAssetSource(id)
    if (!source) throw httpError(404, '参考图不存在，请重新上传')
    sources.push(source)
  }
  if (!sources.length) throw httpError(400, '至少需要一张参考图')
  const asset = normalizeAssetType(type, rawAsset)
  const keepPhone = type === 'pose' && isSelfiePoseAsset(asset)
  const instruction = buildAssetCodexInstruction(type, buildAssetImagePrompt(type, asset, lang), { keepPhone })
  const generationSources = type === 'pose' ? sources.slice(0, 1) : sources
  const image = await generateImageBytes(instruction, generationSources)
  await ensureAssetDirs()
  const id = type + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)
  const ext = image.mime === 'image/jpeg' ? '.jpg' : image.mime === 'image/webp' ? '.webp' : '.png'
  const imageRel = type + '/images/' + id + ext
  await writeAtomic(path.join(assetsRoot(), imageRel), image.bytes)
  const size = pngSize(image.bytes)
  const sourceRels = sources.map((source) => path.relative(assetsRoot(), source.file).split(path.sep).join('/'))
  const sourceRel = sourceRels[0] || ''
  const timestamp = new Date().toISOString()
  const entry = {
    schemaVersion: 1,
    id,
    type,
    name: asset.name,
    nameEn: asset.nameEn,
    desc: asset.desc,
    prompt: asset.prompt,
    tags: asset.tags,
    fields: asset.fields,
    image: imageRel,
    thumb: '',
    width: size.width,
    height: size.height,
    source: {
      image: sourceRel,
      images: sourceRels,
      url: typeof sourceUrl === 'string' ? sourceUrl.slice(0, 1000) : '',
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  const index = await readAssetIndex(type)
  await writeAssetIndex(type, [entry, ...index.items])
  return entry
}

async function deleteAssetEntry(type, id) {
  const index = await readAssetIndex(type)
  const entry = index.items.find((item) => item.id === id)
  if (!entry) throw httpError(404, '素材不存在')
  await writeAssetIndex(type, index.items.filter((item) => item.id !== id))
  const file = resolveInside(assetsRoot(), entry.image)
  if (file) await fs.unlink(file).catch(() => {})
  const thumb = resolveInside(assetsRoot(), entry.thumb)
  if (thumb) await fs.unlink(thumb).catch(() => {})
  return entry
}

async function findAssetEntry(type, id) {
  const index = await readAssetIndex(type)
  return index.items.find((item) => item.id === id) || null
}

async function handleAssetRoute(req, res, sub) {
  if (sub === '/assets' && req.method === 'GET') {
    const types = await readAllAssetIndexes()
    return sendJson(res, 200, { libraryDir: assetsRoot(), types })
  }

  if (sub === '/assets/info' && req.method === 'GET') {
    const types = await readAllAssetIndexes()
    const counts = Object.fromEntries(ASSET_TYPE_KEYS.map((type) => [type, types[type].items.length]))
    return sendJson(res, 200, { libraryDir: assetsRoot(), counts })
  }

  if (sub.startsWith('/assets/pose-db/')) return await handlePoseDbRoute(req, res, sub)

  if (sub === '/assets/fetch' && req.method === 'POST') {
    if (!getSettings().allowRemoteImageFetch) throw httpError(403, '当前配置禁用了网络图片抓取')
    const body = await readJson(req, 16 * 1024)
    const url = typeof body.url === 'string' ? body.url.trim() : ''
    if (!url) throw httpError(400, '缺少图片链接')
    const image = await fetchRemoteImage(url)
    const id = 'ref_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
    await saveAssetSource(id, image.bytes, image.format)
    return sendJson(res, 200, { id, url: image.finalUrl, mime: image.format.mime })
  }

  const sourceMatch = /^\/assets\/reference\/([^/]+)$/.exec(sub)
  if (sourceMatch && ID_PATTERN.test(sourceMatch[1])) {
    const id = sourceMatch[1]
    if (req.method === 'GET') {
      const source = await existingAssetSource(id)
      if (!source) throw httpError(404, '参考图不存在')
      const bytes = await fs.readFile(source.file)
      res.writeHead(200, {
        'content-type': source.mime,
        'cache-control': 'no-store',
        'content-length': bytes.length,
      })
      return res.end(bytes)
    }
    if (req.method === 'PUT') {
      const bytes = await readBody(req, getSettings().maxUploadBytes)
      if (!bytes.length) throw httpError(400, '参考图内容为空')
      const format = sniffImage(bytes)
      if (!format) throw httpError(415, '只支持 PNG、JPG、WebP 图片')
      await saveAssetSource(id, bytes, format)
      return sendJson(res, 200, { ok: true, id, mime: format.mime })
    }
    if (req.method === 'DELETE') {
      for (const format of IMAGE_FORMATS) {
        try { await fs.unlink(assetSourceFile(id, format.ext)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
      }
      return sendJson(res, 200, { ok: true, id })
    }
    throw httpError(405, 'method not allowed')
  }

  if (sub === '/assets/analyze' && req.method === 'POST') {
    if (analyzing) throw httpError(409, '已有一个解析任务在运行')
    const body = await readJson(req, 16 * 1024)
    const referenceImageIds = readReferenceImageIds(body)
    const lang = normalizePromptLanguage(body.lang)
    if (!referenceImageIds.length) throw httpError(400, '请先上传参考图')
    for (const id of referenceImageIds) {
      if (!(await existingAssetSource(id))) throw httpError(404, '参考图不存在，请重新上传')
    }
    analyzing = true
    try {
      const analysis = await analyzeAssetReference(referenceImageIds, lang)
      return sendJson(res, 200, { analysis })
    } catch (error) {
      const status = typeof error?.status === 'number' ? error.status : 502
      return sendJson(res, status, {
        error: {
          code: 'analysis-failed',
          message: error?.message || '解析失败',
          detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
        },
      })
    } finally {
      analyzing = false
    }
  }

  if (sub === '/assets/generate' && req.method === 'POST') {
    if (generatingAsset) throw httpError(409, '已有一个素材生成任务在运行')
    const body = await readJson(req, 64 * 1024)
    const type = typeof body.type === 'string' ? body.type : ''
    if (!ASSET_TYPE_SET.has(type)) throw httpError(400, '未知的素材类型')
    const referenceImageIds = readReferenceImageIds(body)
    if (!referenceImageIds.length) throw httpError(400, '请先上传参考图')
    for (const id of referenceImageIds) {
      if (!(await existingAssetSource(id))) throw httpError(404, '参考图不存在，请重新上传')
    }
    if (!body.asset || typeof body.asset !== 'object' || Array.isArray(body.asset)) throw httpError(400, '缺少素材资料')
    const sourceUrl = typeof body.sourceUrl === 'string' ? body.sourceUrl : ''
    const lang = normalizePromptLanguage(body.lang)
    generatingAsset = true
    try {
      const entry = await generateAssetEntry(type, referenceImageIds, body.asset, sourceUrl, lang)
      return sendJson(res, 200, { entry })
    } catch (error) {
      const status = typeof error?.status === 'number' ? error.status : 502
      return sendJson(res, status, {
        error: {
          code: 'asset-generation-failed',
          message: error?.message || '素材生成失败',
          detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
        },
      })
    } finally {
      generatingAsset = false
    }
  }

  const thumbMatch = /^\/assets\/(hair|outfit|shoe|pose)\/thumb\/([^/]+)$/.exec(sub)
  if (thumbMatch && ID_PATTERN.test(thumbMatch[2])) {
    const type = thumbMatch[1]
    const id = thumbMatch[2]
    const index = await readAssetIndex(type)
    const entry = index.items.find((item) => item.id === id)
    if (!entry) throw httpError(404, '素材不存在')
    if (req.method === 'GET') {
      const file = resolveInside(assetsRoot(), entry.thumb)
      if (!file) throw httpError(404, '缩略图不存在')
      let bytes
      try {
        bytes = await fs.readFile(file)
      } catch (error) {
        if (error?.code === 'ENOENT') throw httpError(404, '缩略图不存在')
        throw error
      }
      res.writeHead(200, {
        'content-type': mimeFor(file),
        'cache-control': 'private, max-age=31536000, immutable',
        'content-length': bytes.length,
      })
      return res.end(bytes)
    }
    if (req.method === 'PUT') {
      const bytes = await readBody(req, 2 * 1024 * 1024)
      if (!bytes.length) throw httpError(400, '缩略图内容为空')
      const format = sniffImage(bytes)
      if (!format) throw httpError(415, '只支持 PNG、JPG、WebP 图片')
      const rel = type + '/thumbs/' + id + format.ext
      await writeAtomic(path.join(assetsRoot(), rel), bytes)
      const previous = entry.thumb
      entry.thumb = rel
      entry.updatedAt = new Date().toISOString()
      await writeAssetIndex(type, index.items)
      if (previous && previous !== rel) {
        const old = resolveInside(assetsRoot(), previous)
        if (old) await fs.unlink(old).catch(() => {})
      }
      return sendJson(res, 200, { entry })
    }
    throw httpError(405, 'method not allowed')
  }

  const imageMatch = /^\/assets\/(hair|outfit|shoe|pose)\/image\/([^/]+)$/.exec(sub)
  if (imageMatch && req.method === 'GET' && ID_PATTERN.test(imageMatch[2])) {
    const entry = await findAssetEntry(imageMatch[1], imageMatch[2])
    if (!entry) throw httpError(404, '素材不存在')
    const file = resolveInside(assetsRoot(), entry.image)
    if (!file) throw httpError(404, '素材文件不存在')
    let bytes
    try {
      bytes = await fs.readFile(file)
    } catch (error) {
      if (error?.code === 'ENOENT') throw httpError(404, '素材文件不存在')
      throw error
    }
    res.writeHead(200, {
      'content-type': mimeFor(file),
      'cache-control': 'private, max-age=31536000, immutable',
      'content-length': bytes.length,
    })
    return res.end(bytes)
  }

  const entryMatch = /^\/assets\/(hair|outfit|shoe|pose)\/([^/]+)$/.exec(sub)
  if (entryMatch && ID_PATTERN.test(entryMatch[2])) {
    const type = entryMatch[1]
    const id = entryMatch[2]
    if (req.method === 'GET') {
      const entry = await findAssetEntry(type, id)
      if (!entry) throw httpError(404, '素材不存在')
      return sendJson(res, 200, { entry })
    }
    if (req.method === 'DELETE') {
      await deleteAssetEntry(type, id)
      return sendJson(res, 200, { ok: true, type, id })
    }
    throw httpError(405, 'method not allowed')
  }

  throw httpError(404, 'unknown asset endpoint')
}

// ---------------------------------------------------------------------------
// Same-origin API
// ---------------------------------------------------------------------------

export function apply(ctx, config) {
  configureSettings(config)
  ctx.inject(['webServer'], (webCtx) => {
    const route = {
      kind: 'prefix',
      path: API,
      auth: 'required',
      handler: async (req, res, peer) => {
        try {
          if (!peer || peer.principal?.kind !== 'owner') {
            res.writeHead(403)
            res.end('forbidden')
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
              analyzing,
              generatingAsset,
              completingProfile,
              generatingReference,
              rendering,
              libraryDir: libraryDir(),
              assetsDir: assetsRoot(),
              command: await resolveCodexCommand(),
              version: getSettings().version,
              model: getSettings().imageModel,
              analysisModel: getSettings().analysisModel,
            })
          }
          if (req.method === 'GET' && sub === '/config') {
            const settings = getSettings()
            return sendJson(res, 200, {
              version: settings.version,
              libraryDir: settings.libraryDir,
              imageModel: settings.imageModel,
              analysisModel: settings.analysisModel,
              imageTimeoutMs: settings.imageTimeoutMs,
              analysisTimeoutMs: settings.analysisTimeoutMs,
              profileTimeoutMs: settings.profileTimeoutMs,
              maxUploadBytes: settings.maxUploadBytes,
              maxPromptChars: settings.maxPromptChars,
              maxRecentRenders: settings.maxRecentRenders,
              thumbnailMaxSide: settings.thumbnailMaxSide,
              allowRemoteImageFetch: settings.allowRemoteImageFetch,
              allowLocalImagePaths: settings.allowLocalImagePaths,
            })
          }
          if (sub === '/assets' || sub.startsWith('/assets/')) {
            return await handleAssetRoute(req, res, sub)
          }
          if (req.method === 'POST' && sub === '/profile/complete') {
            if (completingProfile) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个补全任务在运行' } })
            const body = await readJson(req, 32 * 1024)
            completingProfile = true
            try {
              const library = await readLibrary().catch(() => null)
              const existingNames = (library?.characters || [])
                .map((character) => character.profile?.name)
                .filter(Boolean)
              const result = await completeProfile(body.profile || {}, {
                referencePrompt: body.referencePrompt,
                referenceImageIds: readReferenceImageIds(body),
                existingNames,
                lang: normalizePromptLanguage(body.lang),
              })
              return sendJson(res, 200, result)
            } catch (error) {
              const status = typeof error?.status === 'number' ? error.status : 502
              return sendJson(res, status, {
                error: {
                  code: 'profile-complete-failed',
                  message: error?.message || '基本信息补全失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
                },
              })
            } finally {
              completingProfile = false
            }
          }

          if (req.method === 'POST' && sub === '/reference/generate') {
            if (generatingReference) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个参考图生成任务在运行' } })
            const body = await readJson(req, 32 * 1024)
            generatingReference = true
            try {
              const result = await generateReferenceImage(body.prompt, normalizePromptLanguage(body.lang))
              return sendJson(res, 200, result)
            } catch (error) {
              const status = typeof error?.status === 'number' ? error.status : 502
              return sendJson(res, status, {
                error: {
                  code: 'reference-generation-failed',
                  message: error?.message || '参考图生成失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
                },
              })
            } finally {
              generatingReference = false
            }
          }

          if (req.method === 'POST' && sub === '/reference/import') {
            if (!getSettings().allowLocalImagePaths) return sendJson(res, 403, { error: { code: 'local-path-disabled', message: '当前配置禁用了本地路径导入' } })
            const body = await readJson(req, 32 * 1024)
            try {
              const result = await importReferenceImage(body.path)
              return sendJson(res, 200, result)
            } catch (error) {
              const status = typeof error?.status === 'number' ? error.status : 502
              return sendJson(res, status, {
                error: {
                  code: 'reference-import-failed',
                  message: error?.message || '参考图导入失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
                },
              })
            }
          }

          if (req.method === 'POST' && sub === '/generate') {
            if (generating) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个生成任务在运行' } })
            const body = await readJson(req, 64 * 1024)
            const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
            const referenceImageIds = readReferenceImageIds(body)
            if (!prompt) return sendJson(res, 400, { error: { code: 'missing-prompt', message: '缺少提示词' } })
            if (prompt.length > getSettings().maxPromptChars) return sendJson(res, 413, { error: { code: 'prompt-too-long', message: '提示词不能超过 ' + getSettings().maxPromptChars + ' 字符' } })
            if (!referenceImageIds.length) {
              return sendJson(res, 400, { error: { code: 'missing-reference', message: '请先上传参考图' } })
            }
            for (const id of referenceImageIds) {
              if (!(await existingImageFile(id))) {
                return sendJson(res, 404, { error: { code: 'reference-not-found', message: '参考图不存在，请重新上传' } })
              }
            }
            generating = true
            try {
              const image = await generateWithCodex(prompt, referenceImageIds)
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
          if (req.method === 'POST' && sub === '/render') {
            if (rendering) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个角色图生成任务在运行' } })
            const body = await readJson(req, 64 * 1024)
            const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
            if (!prompt) return sendJson(res, 400, { error: { code: 'missing-prompt', message: '缺少提示词' } })
            if (prompt.length > getSettings().maxPromptChars) return sendJson(res, 413, { error: { code: 'prompt-too-long', message: '提示词不能超过 ' + getSettings().maxPromptChars + ' 字符' } })
            const referenceImageId = typeof body.referenceImageId === 'string' ? body.referenceImageId : ''
            let reference = null
            if (referenceImageId) {
              if (!ID_PATTERN.test(referenceImageId)) {
                return sendJson(res, 400, { error: { code: 'invalid-reference', message: '参考图 ID 不合法' } })
              }
                reference = await existingImageFile(referenceImageId)
              if (!reference) return sendJson(res, 404, { error: { code: 'reference-not-found', message: '参考图不存在，请重新上传' } })
            }
            const assetRefs = await resolveRenderAssetRefs(body.assetRefs)
            const references = reference ? [reference, ...assetRefs] : assetRefs
            rendering = true
            try {
              const image = await generateImageBytes(buildRenderCodexInstruction(prompt, {
                hasReference: Boolean(reference),
                assetTypes: assetRefs.map((item) => item.type),
              }), references)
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
                  code: 'render-failed',
                  message: error?.message || '角色图生成失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1200) : undefined,
                },
              })
            } finally {
              rendering = false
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
