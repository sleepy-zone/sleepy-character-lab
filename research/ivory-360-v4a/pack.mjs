// Output is a standalone, seek-free viewer. No uploads or browser video seeking.
import {verify46} from './verify46.mjs'
import {verify45} from './verify45.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const base = fileURLToPath(new URL('./',import.meta.url))
const root = base+'local/'
const v1 = base+'../ivory-360-v1.1/'
const fromVideo = process.argv.indexOf('--video')
const video = fromVideo>0
const fine = process.argv.includes('--fine')
const stable = fine||process.argv.includes('--stable')
const toe = stable||process.argv.includes('--toe')
const side = toe||process.argv.includes('--side')
const layered = side||process.argv.includes('--layered')
const refined = layered||process.argv.includes('--refined')
if(video&&refined)throw Error('Use either --video or a local revision')
const version = fine?'V4-A.6':stable?'V4-A.5':toe?'V4-A.4':side?'V4-A.3':layered?'V4-A.2':refined?'V4-A.1':'V4-A'
const prior = fine?'V4-A.5':stable?'V4-A.4':toe?'V4-A.3':side?'V4-A.2':layered?'V4-A.1':'V4-A'
const tag = video?'Ivory-V4-A-video':'Ivory-'+version
const folder = root+(fine?'fine':video?'video':stable?'stable':toe?'toe':side?'side':layered?'layered':refined?'refined':'pilot')+'-frames/'
fs.mkdirSync(folder,{recursive:true})
const read = name=>fs.readFileSync(name,'utf8')
const base64 = name=>fs.readFileSync(name).toString('base64')
const encode = (args,options={})=>execFileSync('ffmpeg',['-v','error','-y',...args],options)
let count=fine?384:192,width=400,height=960
const out=['-an','-pix_fmt','yuvj444p','-q:v','1','-start_number','0',folder+'%03d.jpg']
if(video){
  const file=path.resolve(process.argv[fromVideo+1])
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_streams','-of','json',file]))
  const stream=probe.streams[0]
  count=Number(stream.nb_read_frames)-Number(process.argv.includes('--omit-last'))
  width=stream.width;height=stream.height
  if(!(count>=24&&count<=600&&height>=width&&height<=2160))
    throw Error('Expected one upright, constant-rate, full orbit of 24–600 frames, up to 2160 px high')
  encode(['-noautorotate','-i',file,'-map','0:v:0','-frames:v',String(count),'-fps_mode','passthrough',...out])
}else{
  const track=root+(fine?'sequence46/':stable?'sequence45/':toe?'sequence44/':side?'sequence43/':layered?'sequence42/':refined?'sequence41/':'sequence/')
  const frames=Array.from({length:count},(_,i)=>String(i).padStart(3,'0')+'.rgb')
  for(const [i,f] of frames.entries()){
    if(fs.statSync(track+f).size!==width*height*3)throw Error('Incomplete frame '+f)
    if(fine)verify46(root,i,fs.readFileSync(track+f))
    else if(stable)verify45(root,i,fs.readFileSync(track+f))
    else if(i%12===0&&!fs.readFileSync(track+f).equals(fs.readFileSync(root+'keys/'+i/12+'.rgb')))
      throw Error('Changed anchor '+i)
  }
  const input=['-f','rawvideo','-s','400x960','-pix_fmt','rgb24','-framerate',String(count/8),'-i','concat:'+frames.join('|')]
  encode([...input,...out],{cwd:track})
  encode([...input,'-an','-c:v','libx264','-crf','13','-pix_fmt','yuv420p','-movflags','+faststart',root+tag+'.mp4'],{cwd:track})
}
const frames=Array.from({length:count},(_,i)=>base64(folder+String(i).padStart(3,'0')+'.jpg'))
let original=null
if(fine){
  // Rebuild the embedded comparison directly from the calibrated RGB
  // sequence. Earlier demo pages are not build inputs.
  const stableDir=root+'stable-frames/'
  fs.mkdirSync(stableDir,{recursive:true})
  const ids=Array.from({length:count/2},(_,i)=>String(i).padStart(3,'0'))
  encode(['-f','rawvideo','-s','400x960','-pix_fmt','rgb24','-framerate','24',
    '-i','concat:'+ids.map(id=>id+'.rgb').join('|'),...out.slice(0,-1),stableDir+'%03d.jpg'],
    {cwd:root+'sequence45/'})
  original=ids.map(id=>base64(stableDir+id+'.jpg'))
  if(original[0]!==frames[0])throw Error('Front view mismatch')
}else if(refined){
  // Use exactly the archived viewer's encoded frames for the A/B comparison.
  const previous=read(root+'Ivory-'+prior+'.html')
  const marker='const sequence='
  const start=previous.indexOf(marker), end=previous.indexOf(';\n',start)
  if(start<0||end<0)throw Error('Missing V4-A sequence')
  original=JSON.parse(previous.slice(start+marker.length,end)).frames
  if(original.length!==count)throw Error('Mismatched sequence length')
  for(let i=0;i<count;i+=stable?count:12)if(original[i]!==frames[i])throw Error('Anchor differs '+i)
}
if(layered&&!fine)original=original.map((v,i)=>v===frames[i]?null:v)
const manifest={width,height,video,frames,original,prior,layered,side,toe,stable,fine,version,studio:video?null:base64(v1+'local/strips/f.png')}
let shell=read(v1+'viewer.tpl').split('<script>')[0]
function replace(a,b){
  if(!shell.includes(a))throw Error('Unexpected V1.1 template '+a)
  shell=shell.replace(a,()=>b)
}
replace('360° 角色预览 · 1.1',version+' · 360°')
replace('360° 角色预览',refined?version+'  /  '+count+' 帧':'V4-A  /  '+(video?'视频序列':'补帧试验'))
replace('LOOK 01','ORBIT STUDY  /  04')
replace('<nav><button id="source">',`<nav><button id="mode" aria-pressed="false" title="切换连续序列和 16 个定点">${count} 帧 · ${video?'视频':'补帧'}</button><button id="source">`)
replace('<button id="back">',`<button id="shoe"><svg viewBox="0 0 24 24"><path d="M3 18v-6L5 6q3 1 5 5l6 4 5 1v2h-7l-8-6-1 6Z"/></svg>鞋履</button><button id="back">`)
if(refined){
  replace('切换连续序列和 16 个定点','切换 '+version+' 与 '+prior+(fine?' 同角度对照':' 同帧对照'))
  replace(count+' 帧 · 补帧',version+' ✓')
}
replace("</style>",read(base+"viewer.css")+"</style>")
replace('<canvas width="972" height="1872"></canvas>',`<canvas width="${width}" height="${height}"></canvas>`)
replace('<div id="angle">',`<section class="scrub"><input id="seek" type="range" aria-label="旋转角度" min="0" max="${count-1}" value="0" step="1"><div><button data-view="0">正面</button><button data-view="90">90°</button><button data-view="180">背面</button><button data-view="270">270°</button><button data-view="360">360°</button></div></section><div id="angle">`)
replace('@@REF@@',base64(v1+'local/reference.png'))
const script='const sequence='+JSON.stringify(manifest)+';\n'+read(base+'viewer.js')
fs.writeFileSync(root+tag+'.html',shell+'<script>\n'+script+'\n</script></html>\n')
console.log(tag,count,width,height)
