// Only the final silent render is embedded in the offline viewer.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const here=fileURLToPath(new URL('./',import.meta.url))
const read=name=>readFileSync(here+name,'utf8')
const name='Ivory-360.html'
const source=here+'../ivory-360-v4a/local/Ivory-V4-A.6.mp4'
// A clean checkout can also refresh the player using its bundled video.
const clip=existsSync(source)?readFileSync(source):
  Buffer.from(read(name).match(/data:video\/mp4;base64,([^"]+)/)[1],'base64')
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json','pipe:0'],{input:clip}))
assert.equal(info.streams.length,1)
const [track]=info.streams
assert.equal(track.codec_name,'h264')
assert.equal(track.width,400)
assert.equal(track.height,960)
assert.equal(track.r_frame_rate,'48/1')
assert.equal(track.nb_read_frames,'384')
// Paused presets must also work while a browser is seeking in the MP4.
// Extract only the two exact views from the same finished render.
function still(frame){
  return execFileSync('ffmpeg',['-v','error','-i','pipe:0','-vf','select=eq(n\\,'+frame+')',
    '-fps_mode','passthrough','-c:v','png','-f','image2pipe','pipe:1'],{input:clip,maxBuffer:8*1024*1024}).toString('base64')
}
const html=read('viewer.tpl').replace('@@VIDEO@@',()=>clip.toString('base64'))
  .replace('@@FRONT@@',()=>still(0))
  .replace('@@BACK@@',()=>still(192))
  .replace('@@PLAYER@@',()=>read('viewer.js'))
assert.equal(html.match(/<video /g)?.length,1)
assert.equal(html.match(/data:image\/png;base64,/g)?.length,2)
assert(!/@@|reference\.png|\/Users\//.test(html))
writeFileSync(here+name,html)
const filter='fps=12,scale=200:480:flags=lanczos,setsar=1,split[p][q];'+
  '[p]palettegen=stats_mode=diff[pal];[q][pal]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle'
execFileSync('ffmpeg',['-v','error','-y','-i','pipe:0','-filter_complex',filter,
  '-frames:v','96','-loop','0',here+'orbit.gif'],{input:clip})
const zip=execFileSync('zip',['-q','-X','-9','-',name],{cwd:here,maxBuffer:12*1024*1024})
writeFileSync(here+'Ivory-360.zip',zip)
const manifest=here+'../checksums.sha256'
if(existsSync(manifest)){
  const entries=[name,'Ivory-360.zip','orbit.gif'].map(file=>{
    const digest=createHash('sha256').update(readFileSync(here+file)).digest('hex')
    return digest+'  demo/'+file+'\n'
  })
  writeFileSync(manifest,entries.join(''))
}
