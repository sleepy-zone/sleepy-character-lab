/**
 * Host half of SleepyZone Character Lab.
 *
 * The character library is a plain local directory:
 *
 *   ~/Documents/character-lab/
 *     library.json
 *     images/<image-id>.png
 *
 * The browser cannot read arbitrary file:// URLs, so this Host half exposes a
 * small same-origin API for the library and for Codex CLI image generation.
 */
import { constants as fsConstants } from 'node:fs'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const API = '/plugin/sleepy-character-lab/api'
const MAX_JSON_BODY = 8 * 1024 * 1024
const MAX_IMAGE_BODY = 25 * 1024 * 1024
const MAX_PROMPT = 6000
const GENERATION_TIMEOUT_MS = 240_000
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/

let generating = false
let filling = false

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

function imageFile(id, ext = '.png') {
  return path.join(libraryDir(), 'images', id + ext)
}

async function existingImageFile(id) {
  for (const ext of ['.png', '.webp']) {
    const file = imageFile(id, ext)
    try {
      await fs.access(file)
      return file
    } catch {}
  }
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

function normalizeStore(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw httpError(400, 'library must be an object')
  if (value.schemaVersion !== 1) throw httpError(400, 'unsupported library schemaVersion')
  if (!Array.isArray(value.characters)) throw httpError(400, 'characters must be an array')
  return {
    schemaVersion: 1,
    characters: value.characters,
    settings: value.settings && typeof value.settings === 'object' && !Array.isArray(value.settings)
      ? value.settings
      : { locale: 'zh', selectedCharacterId: null, demoLoaded: false },
    updatedAt: new Date().toISOString(),
  }
}

async function readLibrary() {
  const dir = await ensureLibrary()
  try {
    const raw = await fs.readFile(libraryFile(), 'utf8')
    const data = JSON.parse(raw)
    return { ...data, exists: true, libraryDir: dir }
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        schemaVersion: 1,
        characters: [],
        settings: { locale: 'zh', selectedCharacterId: null, demoLoaded: false },
        exists: false,
        libraryDir: dir,
      }
    }
    if (error instanceof SyntaxError) throw httpError(500, 'library.json is not valid JSON')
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
    for (const [ext, type] of [['.png', 'image/png'], ['.webp', 'image/webp']]) {
      try {
        const bytes = await fs.readFile(imageFile(id, ext))
        res.writeHead(200, {
          'content-type': type,
          'cache-control': 'private, max-age=31536000, immutable',
          'content-length': bytes.length,
        })
        res.end(bytes)
        return
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
    }
    return sendJson(res, 404, { error: { code: 'not-found', message: 'image not found' } })
  }
  if (req.method === 'PUT') {
    const bytes = await readBody(req, MAX_IMAGE_BODY)
    if (!bytes.length) return sendJson(res, 400, { error: { code: 'empty-image', message: 'empty image body' } })
    await writeAtomic(imageFile(id, '.png'), bytes)
    return sendJson(res, 200, { ok: true, id, file: 'images/' + id + '.png' })
  }
  if (req.method === 'DELETE') {
    for (const ext of ['.png', '.webp']) {
      try { await fs.unlink(imageFile(id, ext)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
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

function extractPaths(text, root) {
  const found = []
  const pattern = /(?:file:\/\/)?(~\/[^\s"'<>)]+?\.(?:png|jpe?g|webp)|\/[^\s"'<>)]+?\.(?:png|jpe?g|webp))/gi
  for (const match of text.matchAll(pattern)) {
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
      if (!IMAGE_EXTENSIONS.has(ext)) continue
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
  const root = generatedRoot()
  await fs.mkdir(root, { recursive: true })
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-codex-'))
  const started = Date.now()
  const instruction = [
    'You are an image generation worker.',
    'Use the image generation tool exactly once to produce one image.',
    'Do not use shell commands, file editing, browser tools, or any other tool.',
    'Do not ask questions. Do not explain.',
    'After generating the image, reply with only the absolute path of the generated image.',
    referenceImageId ? 'A reference image is attached. It is the base character card: preserve the same face, bone structure, hair, skin, body proportions and simple underwear. Do not copy the card layout.' : '',
    '',
    'Image prompt:',
    prompt,
  ].join('\n')
  const command = await resolveCodexCommand()
  const args = [
    'exec',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'read-only',
    '-C', workdir,
  ]
  if (referenceImageId) {
    const referenceFile = await existingImageFile(referenceImageId)
    if (!referenceFile) throw httpError(404, '参考角色卡图片不存在')
    args.push('-i', referenceFile)
  }
  args.push('--', instruction)
  try {
    const result = await runProcess(command, args, {
      cwd: workdir,
      env: { ...process.env, NO_COLOR: '1' },
      timeoutMs: GENERATION_TIMEOUT_MS,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const text = result.stdout + '\n' + result.stderr
    const paths = extractPaths(text, root)
    let imagePath = paths.at(-1) || null
    if (!imagePath) imagePath = await findNewestImage(root, started)
    if (!imagePath) {
      const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')
      imagePath = await findNewestImage(path.resolve(codexHome), started)
    }
    if (!imagePath) {
      const failure = httpError(502, 'Codex 没有返回图片路径')
      failure.output = text
      throw failure
    }
    const bytes = await fs.readFile(imagePath)
    return { bytes, mime: mimeFor(imagePath), path: imagePath }
  } finally {
    await fs.rm(workdir, { recursive: true, force: true }).catch(() => {})
  }
}

const VARIATION_POOL = {
  names: ['林知夏', '沈照', '顾清禾', '许棠', '周砚', '苏晚', '程雾', '唐栀', '陆听澜', '叶芷', '江遥', '温以宁', '宋栖', '裴青', '闻溪', '白露', '夏至', '简宁', '池雨', '谢桥'],
  regions: ['杭州', '成都', '厦门', '青岛', '苏州', '重庆', '南京', '广州', '台北', '昆明'],
  ages: ['22', '23', '25', '26', '27', '28', '29', '30'],
  faces: ['鹅蛋脸，下颌线清晰', '偏圆的柔和脸型，面颊饱满', '长脸，颧骨清晰', '心形脸，下巴尖而柔和', '偏方的脸型，轮廓利落'],
  hairs: ['黑色长直发，中分', '深棕色长卷发，大波浪', '黑色中长直发，侧分', '深棕齐肩发，微卷', '黑色低马尾，鬓角留碎发', '黑色盘发，发髻松散'],
  bodies: ['偏瘦，肩窄', '匀称，肩宽适中', '柔和，曲线明显', '高挑，四肢修长', '运动型，肩背舒展'],
  personalities: ['冷静、克制、观察力强', '温柔、慢热、有一点固执', '自信、直接、行动力强', '安静、敏感、审美敏锐', '松弛、幽默、外冷内热'],
  themes: ['像海风一样安静的存在', '在城市夜里保持自己的节奏', '把锋利藏在柔和里', '旧书店里走出来的女孩', '雨停之后的第一束光'],
  makeups: ['轻薄半哑光底妆，低饱和大地色眼影，玫瑰豆沙唇', '水润底妆，细眼线，裸粉唇，轻微腮红', '自然毛流眉，淡棕眼影，奶茶色唇，干净短甲'],
}
function randomItem(list) { return list[Math.floor(Math.random() * list.length)] }
function makeVariation() {
  return {
    name: randomItem(VARIATION_POOL.names),
    region: randomItem(VARIATION_POOL.regions),
    age: randomItem(VARIATION_POOL.ages),
    face: randomItem(VARIATION_POOL.faces),
    hair: randomItem(VARIATION_POOL.hairs),
    body: randomItem(VARIATION_POOL.bodies),
    personality: randomItem(VARIATION_POOL.personalities),
    theme: randomItem(VARIATION_POOL.themes),
    makeup: randomItem(VARIATION_POOL.makeups),
  }
}

async function fillTemplateWithCodex(template) {
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), 'sleepy-character-lab-template-'))
  const outFile = path.join(workdir, 'filled-template.txt')
  const variation = makeVariation()
  const instruction = [
    '你是角色卡模板填写助手。',
    '保留模板的【区块】和“字段：值”格式，补全空字段；旧格式不要改。',
    '只输出填写后的完整模板，不要解释，不要 markdown 代码块。',
    '随机方向只用于待补内容；先读已有设定，其余细节围绕同一人展开。',
    '如果字段为空，或仍是模板默认值（如年龄 24、地域 东亚、妆容默认），用本次随机方向替换；用户明确写下的具体内容保留。',
    `本次名字建议：${variation.name}`,
    `本次地域：${variation.region}　年龄：${variation.age}（成年）`,
    `本次脸型：${variation.face}　发型：${variation.hair}　体型：${variation.body}`,
    `本次性格：${variation.personality}　核心主题：${variation.theme}`,
    `本次妆容方向：${variation.makeup}`,
    '默认角色为亚洲成年女性；使用非露骨、非性化的描述。',
    '女性默认按清透柔美的日系电影女主角选角。依据已有脸型，分别给出正面眉眼与下颌的关系、侧面鼻尖与唇颏的线条，让淡妆和放松表情下的五官也有吸引力。补全时围绕已有脸型写出最出彩的一处五官，以及另一处如何衬托它，例如明亮上挑的眼睛配舒展的平眉。正面与侧面的轮廓都要协调。标志栏取一项侧面也容易辨认的细节，例如收在耳垂下方的发尾。各栏彼此呼应，避免为每张脸都添加痣或雀斑。妆容围绕一处重点，皮肤描述保留底色与局部质感。',
    '初始服装固定为简单的素色运动内衣和短裤，不要设计外衣。',
    '模板：',
    template,
  ].join('\n')
  const command = await resolveCodexCommand()
  const args = [
    'exec',
    '--skip-git-repo-check',
    '--ephemeral',
    '-s', 'read-only',
    '-C', workdir,
    '-o', outFile,
    instruction,
  ]
  try {
    await runProcess(command, args, {
      cwd: workdir,
      env: { ...process.env, NO_COLOR: '1' },
      timeoutMs: 180_000,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = (await fs.readFile(outFile, 'utf8')).trim()
    output = output.replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '').trim()
    if (!output) throw httpError(502, 'Codex 没有返回填写后的模板')
    return output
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
              filling,
              libraryDir: libraryDir(),
              command: await resolveCodexCommand(),
            })
          }
          if (req.method === 'POST' && sub === '/template/fill') {
            if (filling) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个模板补全任务在运行' } })
            const body = await readJson(req, 16 * 1024)
            const template = typeof body.template === 'string' ? body.template.trim() : ''
            if (!template) return sendJson(res, 400, { error: { code: 'missing-template', message: '缺少模板' } })
            filling = true
            try {
              const filled = await fillTemplateWithCodex(template)
              return sendJson(res, 200, { template: filled })
            } catch (error) {
              const status = typeof error?.status === 'number' ? error.status : 502
              return sendJson(res, status, {
                error: {
                  code: 'template-fill-failed',
                  message: error?.message || '模板补全失败',
                  detail: typeof error?.output === 'string' ? error.output.slice(-1000) : undefined,
                },
              })
            } finally {
              filling = false
            }
          }
          if (req.method === 'POST' && sub === '/generate') {
            if (generating) return sendJson(res, 409, { error: { code: 'busy', message: '已有一个生成任务在运行' } })
            const body = await readJson(req, 32 * 1024)
            const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
            const referenceImageId = typeof body.referenceImageId === 'string' && ID_PATTERN.test(body.referenceImageId) ? body.referenceImageId : null
            if (!prompt) return sendJson(res, 400, { error: { code: 'missing-prompt', message: '缺少提示词' } })
            if (prompt.length > MAX_PROMPT) return sendJson(res, 413, { error: { code: 'prompt-too-long', message: '提示词过长' } })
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
