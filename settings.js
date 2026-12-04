import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * Effective settings. These are intentionally plain objects: the plugin is a
 * linked local bundle without a runtime dependency on schemastery. The Host
 * validates every value at activation and fails with a readable message.
 */

export const VERSION = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
).version

export const DEFAULTS = Object.freeze({
  libraryDir: '~/Documents/character-lab',
  codexCommand: '',
  codexHome: '~/.codex',
  imageModel: 'gpt-6-sol',
  analysisModel: 'gpt-6-sol',
  imageReasoningEffort: 'low',
  analysisReasoningEffort: 'low',
  imageTimeoutMs: 240_000,
  analysisTimeoutMs: 180_000,
  profileTimeoutMs: 120_000,
  maxUploadBytes: 20 * 1024 * 1024,
  maxPromptChars: 6_000,
  maxRecentRenders: 8,
  thumbnailMaxSide: 460,
  allowRemoteImageFetch: true,
  allowLocalImagePaths: true,
})

const EFFORTS = new Set(['low', 'medium', 'high'])

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function expandHome(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
  return value
}

function readBoolean(name, value, fallback, errors) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  errors.push(name + ' 必须是布尔值')
  return fallback
}

function readInteger(name, value, fallback, min, max, errors) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    errors.push(name + ' 必须是 ' + min + '–' + max + ' 之间的整数')
    return fallback
  }
  return number
}

function readEffort(name, value, fallback, errors) {
  const effort = text(value) || fallback
  if (!EFFORTS.has(effort)) {
    errors.push(name + ' 必须是 low / medium / high')
    return fallback
  }
  return effort
}

export function resolveSettings(config) {
  const raw = config && typeof config === 'object' && !Array.isArray(config) ? config : {}
  const errors = []

  const libraryDirRaw = text(raw.libraryDir) || text(process.env.SCL_LIBRARY_DIR) || DEFAULTS.libraryDir
  const libraryDir = path.resolve(expandHome(libraryDirRaw))
  const codexCommand = text(raw.codexCommand) || text(process.env.CODEX_COMMAND)
  const codexHome = path.resolve(
    expandHome(text(raw.codexHome) || text(process.env.CODEX_HOME) || DEFAULTS.codexHome),
  )

  const imageModel = text(raw.imageModel) || DEFAULTS.imageModel
  const analysisModel = text(raw.analysisModel) || DEFAULTS.analysisModel
  const imageReasoningEffort = readEffort(
    'imageReasoningEffort', raw.imageReasoningEffort, DEFAULTS.imageReasoningEffort, errors,
  )
  const analysisReasoningEffort = readEffort(
    'analysisReasoningEffort', raw.analysisReasoningEffort, DEFAULTS.analysisReasoningEffort, errors,
  )
  const imageTimeoutMs = readInteger(
    'imageTimeoutMs', raw.imageTimeoutMs, DEFAULTS.imageTimeoutMs, 30_000, 900_000, errors,
  )
  const analysisTimeoutMs = readInteger(
    'analysisTimeoutMs', raw.analysisTimeoutMs, DEFAULTS.analysisTimeoutMs, 30_000, 900_000, errors,
  )
  const profileTimeoutMs = readInteger(
    'profileTimeoutMs', raw.profileTimeoutMs, DEFAULTS.profileTimeoutMs, 30_000, 900_000, errors,
  )
  const maxUploadBytes = readInteger(
    'maxUploadBytes', raw.maxUploadBytes, DEFAULTS.maxUploadBytes, 1 * 1024 * 1024, 100 * 1024 * 1024, errors,
  )
  const maxPromptChars = readInteger(
    'maxPromptChars', raw.maxPromptChars, DEFAULTS.maxPromptChars, 1_000, 50_000, errors,
  )
  const maxRecentRenders = readInteger(
    'maxRecentRenders', raw.maxRecentRenders, DEFAULTS.maxRecentRenders, 1, 50, errors,
  )
  const thumbnailMaxSide = readInteger(
    'thumbnailMaxSide', raw.thumbnailMaxSide, DEFAULTS.thumbnailMaxSide, 128, 1_024, errors,
  )
  const allowRemoteImageFetch = readBoolean(
    'allowRemoteImageFetch', raw.allowRemoteImageFetch, DEFAULTS.allowRemoteImageFetch, errors,
  )
  const allowLocalImagePaths = readBoolean(
    'allowLocalImagePaths', raw.allowLocalImagePaths, DEFAULTS.allowLocalImagePaths, errors,
  )

  if (errors.length) {
    throw new Error('Character Studio config: ' + errors.join('；'))
  }
  return Object.freeze({
    version: VERSION,
    libraryDir,
    codexCommand,
    codexHome,
    imageModel,
    analysisModel,
    imageReasoningEffort,
    analysisReasoningEffort,
    imageTimeoutMs,
    analysisTimeoutMs,
    profileTimeoutMs,
    maxUploadBytes,
    maxPromptChars,
    maxRecentRenders,
    thumbnailMaxSide,
    allowRemoteImageFetch,
    allowLocalImagePaths,
  })
}

let active = resolveSettings()

export function configureSettings(config) {
  active = resolveSettings(config)
}

export function getSettings() {
  return active
}

export function formatBytes(bytes) {
  const mb = bytes / (1024 * 1024)
  return (Number.isInteger(mb) ? String(mb) : mb.toFixed(1)) + ' MB'
}

export function codexEnvironment(settings = active) {
  return { ...process.env, NO_COLOR: '1', CODEX_HOME: settings.codexHome }
}
