// Shared by the offline generator and source rebuilds.
export function configure(html, options) {
  const schema = {
    title: v => typeof v === 'string' && v.trim() && [...v].length <= 24,
    subtitle: v => typeof v === 'string' && [...v].length <= 32,
    swatch: v => ['pearl', 'rose', 'blue', 'ink'].includes(v),
    petals: v => Number.isInteger(v) && v >= 4 && v <= 8,
    response: v => Number.isFinite(v) && v >= 0 && v <= 1.5,
    view: v => ['all', 'sleeve', 'hand'].includes(v),
    open: v => typeof v === 'boolean'
  }
  if (!options || typeof options !== 'object' || Array.isArray(options))
    throw Error('settings.json 必须为 JSON 对象')
  for (const key of Object.keys(options))
    if (!Object.hasOwn(schema, key)) throw Error('未知配置项 ' + key)
  for (const [key, valid] of Object.entries(schema))
    if (!valid(options[key])) throw Error('缺失或无效的配置项 ' + key)
  const tag = /(<script id="settings" type="application\/json">)[\s\S]*?<\/script>/
  if (!tag.test(html)) throw Error('模板缺少 settings 节点')
  const json = JSON.stringify(options).replaceAll('<', '\\u003c')
  return html.replace(tag, (_, start) => start + json + '</script>')
}
