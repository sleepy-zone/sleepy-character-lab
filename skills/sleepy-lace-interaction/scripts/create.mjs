import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {configure} from '../assets/template/configure.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const template = join(root, 'assets', 'template')
const usage = `node scripts/create.mjs <新目录> [选项]
  --title "Filament"  --subtitle "蕾丝实验室"
  --swatch pearl|rose|blue|ink     --petals 4..8
  --response 0..1.5                --view all|sleeve|hand
  --intact   启动时使用完整袖套
  --help     显示帮助`

function create() {
  const string = {type: 'string'}
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {
      title: string, subtitle: string, swatch: string, petals: string,
      response: string, view: string, intact: {type:'boolean'}, help: {type:'boolean'}
    }
  })
  if (values.help) return console.log(usage)
  if (positionals.length !== 1 || !positionals[0].trim()) throw Error(usage)
  const dest = resolve(positionals[0])
  const options = JSON.parse(readFileSync(join(template, 'settings.json'), 'utf8'))
  for (const [key, value] of Object.entries(values)) {
    if (key === 'intact') options.open = false
    else if (key === 'response' || key === 'petals') options[key] = value.trim() ? Number(value) : NaN
    else options[key] = value
  }
  const html = configure(readFileSync(join(root, 'assets', 'Filament.html'), 'utf8'), options)
  // Create exclusively. Never merge a template into an existing project.
  mkdirSync(dest)
  for (const name of ['arm.js','cloth.js','hand.js','lace.js','main.js','viewer.html',
                      'cloth.test.js','hand.test.js','configure.mjs','package.json','package-lock.json','build.mjs'])
    cpSync(join(template,name), join(dest,name))
  cpSync(join(root,'LICENSE'), join(dest,'LICENSE'))
  writeFileSync(join(dest,'settings.json'),JSON.stringify(options,null,2)+'\n')
  writeFileSync(join(dest,'Filament.html'),html)
  console.log(join(dest,'Filament.html'))
}

try { create() } catch (err) {
  console.error(err.code === 'EEXIST' ? '目标已存在，请使用新目录' : err.message)
  process.exitCode = 1
}
