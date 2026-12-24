// Publish only rendered, silent video. Do not read the private HTMLs,
// the input PNGs, the model, the archive or any embedded photo metadata.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'

const here=fileURLToPath(new URL('./',import.meta.url))
const v4=here+'../ivory-360-v4a/'
const read=f=>fs.readFileSync(f,'utf8')
function input(folder,count,fps){
  const names=Array.from({length:count},(_,i)=>String(i).padStart(count===16?1:3,'0')+'.rgb')
  const dir=v4+'local/'+folder+'/'
  for(const name of names)if(fs.statSync(dir+name).size!==400*960*3)throw Error('Invalid frame '+name)
  return ['-f','rawvideo','-s','400x960','-pix_fmt','rgb24','-framerate',fps,
    '-i','concat:'+names.map(name=>dir+name).join('|')]
}
const raw=[input('keys',16,'200/41'),input('sequence46',384,'48')]
const ff=(...args)=>execFileSync('ffmpeg',['-y','-v','error',...args],{maxBuffer:24*1024*1024})
// Short GOPs keep reverse scrubbing inexpensive. No source stills are
// needed at runtime, including for the magnified front view.
const clips=raw.map((source,index)=>{
  const out=here+'local/'+index+'.mp4'
  fs.mkdirSync(here+'local',{recursive:true})
  ff(...source,'-an','-map_metadata','-1','-c:v','libx264','-pix_fmt','yuv420p',
    '-crf','15','-g',index?'8':'1','-movflags','+faststart',out)
  return fs.readFileSync(out).toString('base64')
})
const css=read(v4+'viewer.css')
let html=read(here+'../ivory-360-v1.1/viewer.tpl').split('<script>')[0]
function replace(pattern,value){
  const result=html.replace(pattern,()=>value)
  if(result===html)throw Error('Template changed at '+pattern)
  html=result
}
replace(/<title>.*?<\/title>/,'<title>Ivory · 360° / V1.1 &amp; V4-A.6</title>')
replace('360° 角色预览','360° 角色调研')
replace('LOOK 01','ORBIT STUDY')
replace(/<nav><button id="source">.*?<\/button>/,
  '<nav><button id="first" aria-pressed="false">V1.1 · 16 帧</button><button id="fine" aria-pressed="true">V4-A.6 · 384 帧</button>')
replace(/<dialog>.*?<\/dialog>/,'')
replace(/<canvas .*?<\/canvas>/,clips.map((clip,i)=>
  '<video '+(i?'':'hidden ')+'muted playsinline loop preload="auto" disablepictureinpicture src="data:video/mp4;base64,'+clip+'"></video>').join(''))
replace('<button id="back">','<button id="shoe"><svg viewBox="0 0 24 24"><path d="M3 18v-6L5 6q3 1 5 5l6 4 5 1v2h-7l-8-6-1 6Z"/></svg>鞋履</button><button id="back">')
replace('<div id="angle">','<section class="scrub"><input id="seek" type="range" aria-label="旋转角度" min="0" max="383" value="0"><div>'+
  ['正面','90°','背面','270°','360°'].map((name,i)=>'<button data-view="'+90*i+'">'+name+'</button>').join('')+
  '</div></section><div id="angle">')
replace('</style>',css+`
#shot{--aspect:.41666667;--height:calc(var(--size) * 1.0666667)}
#shot video{display:block;width:100%;height:100%;object-fit:contain}
#shot video[hidden]{display:none}
header button[aria-pressed=true]{color:white;background:var(--wine)}
@media(max-width:540px){header nav{gap:4px}.brand{gap:5px}header button{padding:0 8px}}
@media(max-width:395px){.brand b{display:none}}
</style>`)
if(/@@|data:image|reference\.png|<dialog|\/Users\//.test(html))throw Error('Unexpected source material')
fs.writeFileSync(here+'Ivory-360.html',html+'<script>\n'+read(here+'viewer.js')+'\n</script></html>\n')

// The README shows both timelines at the same angle. Hold each V1 view
// to cover its 22.5 degree sector. The GIF is a 12 fps preview only.
const filter='[0:v]settb=1/48,setpts=N*24,fps=12,tpad=stop_mode=clone:stop_duration=1,scale=162:390[a];'+
  '[1:v]fps=12,scale=162:390[b];[a][b]hstack=shortest=1,setsar=1,split[p][q];'+
  '[p]palettegen=stats_mode=diff[pal];[q][pal]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle'
ff(...raw[0],...raw[1],'-filter_complex',filter,'-frames:v','96','-loop','0',here+'orbit.gif')

// GitHub serves raw HTML as text/plain. Create a fresh, single-entry ZIP
// in memory so an older archive can never contribute additional files.
const zip=execFileSync('zip',['-q','-X','-9','-','Ivory-360.html'],{cwd:here,maxBuffer:8*1024*1024})
fs.writeFileSync(here+'Ivory-360.zip',zip)
