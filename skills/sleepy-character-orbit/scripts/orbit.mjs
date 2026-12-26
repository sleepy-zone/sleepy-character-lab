#!/usr/bin/env node
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync,renameSync} from 'node:fs'
import {resolve,join,extname} from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {calibrate,decode,ff} from './plates.mjs'
import {plan} from './plan.mjs'

const scripts=fileURLToPath(new URL('./',import.meta.url))
const template=name=>readFileSync(join(scripts,'../assets',name),'utf8')
const help=[
  'node orbit.mjs init IMAGE NEW_JOB [--name NAME] [--caption TEXT] [--notes IDENTITY_AND_POSE]',
  'node orbit.mjs prepare JOB',
  'node orbit.mjs render JOB --runtime CACHE',
  'Use ORBIT_PYTHON and ORBIT_MODEL instead of --runtime for an existing environment.'
].join('\n')
const opt={type:'string'}
const {values,positionals:[action,path,destination,...extra]}=parseArgs({
  allowPositionals:true,options:{name:opt,caption:opt,notes:opt,runtime:opt,help:{type:'boolean'}}
})

function init(image,job){
  decode(image)
  const extension=extname(image).toLowerCase()
  if(!['.png','.jpg','.jpeg','.webp'].includes(extension))throw Error('Use a PNG, JPEG or WebP reference')
  const source='reference'+extension
  const prompts=plan(values.notes||'')
  for(const task of prompts)task.refs[0]=source
  const config={source,name:values.name||'Orbit',caption:values.caption||'360° 角色展示'}
  mkdirSync(job,{mode:0o700})
  copyFileSync(image,join(job,source))
  writeFileSync(join(job,'orbit.json'),JSON.stringify(config,null,2))
  writeFileSync(join(job,'prompts.json'),JSON.stringify(prompts,null,2))
  console.log('Reference copied. Use the image tool with '+join(job,'prompts.json')+' to create a.png, d.png, b.png and c.png here.')
}

function escape(text){
  return String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
}
function pack(job,config,layout,python){
  const file=join(job,'orbit.mp4')
  const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file]))
  const [track]=streams
  if(streams.length!==1||track.codec_name!=='h264'||track.width!==layout.width||track.height!==layout.height||
    track.r_frame_rate!=='48/1'||Number(track.nb_read_frames)!==384||Math.abs(Number(track.duration)-8)>.001)
    throw Error('Expected one silent H.264 orbit of exactly 384 frames at 48 fps')
  const still=i=>ff(['-i',file,'-vf','select=eq(n\\,'+i+')','-frames:v','1','-c:v','png',
    '-f','image2pipe','-']).toString('base64')
  const slots={
    NAME:escape(config.name),CAPTION:escape(config.caption),ASPECT:String(layout.width/layout.height),
    FRONT:still(0),BACK:still(192),VIDEO:readFileSync(file).toString('base64'),
    PLAYER:template('viewer.js.tpl').replace('@@TARGETS@@',()=>JSON.stringify(layout.targets))
  }
  const html=template('viewer.tpl').replace(/@@([A-Z]+)@@/g,(_,key)=>{
    if(!(key in slots)||!slots[key])throw Error('Invalid template field '+key)
    return slots[key]
  })
  const output=join(job,'output')
  mkdirSync(output,{recursive:true})
  const temp=join(job,'pack')
  mkdirSync(temp,{recursive:true})
  writeFileSync(join(temp,'Orbit.html'),html)
  execFileSync(python,['-I','-m','zipfile','-c','Orbit.zip','Orbit.html'],{cwd:temp})
  execFileSync(python,['-I','-m','zipfile','-t','Orbit.zip'],{cwd:temp})
  copyFileSync(file,join(temp,'Orbit.mp4'))
  for(const name of ['Orbit.html','Orbit.zip','Orbit.mp4'])renameSync(join(temp,name),join(output,name))
  console.log('384 frames, 48 fps, 8 seconds. '+output)
}

function run(){
  if(values.help||!action)return console.log(help)
  if(!path||extra.length||Boolean(destination)!==(action==='init'))throw Error(help)
  if(action==='init')return init(resolve(path),resolve(destination))
  if(!['prepare','render'].includes(action))throw Error(help)
  const job=resolve(path)
  const config=JSON.parse(readFileSync(join(job,'orbit.json'),'utf8'))
  const runtime=values.runtime&&resolve(values.runtime)
  const python=runtime?join(runtime,'venv',process.platform==='win32'?'Scripts/python.exe':'bin/python'):process.env.ORBIT_PYTHON
  const model=runtime?join(runtime,'model.onnx'):process.env.ORBIT_MODEL
  if(action==='render'&&(!python||!model||!existsSync(python)||!existsSync(model)))
    throw Error('Run setup_runtime.py CACHE first or set ORBIT_PYTHON and ORBIT_MODEL to absolute paths.')
  const layout=calibrate(job,config)
  if(action==='prepare')return
  execFileSync(python,['-B',join(scripts,'motion.py'),job,resolve(model)],{stdio:'inherit'})
  pack(job,config,layout,python)
}
try {run()} catch(error) {
  console.error(error.code==='EEXIST'?'Choose a fresh job directory. Existing files were kept.':error.message)
  process.exitCode=1
}
