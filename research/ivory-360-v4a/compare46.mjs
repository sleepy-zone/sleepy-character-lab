// Decode the viewer JPEGs at the same camera angle. Hold each A.5 image
// for two ticks, including the last half-step before returning to zero.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const input=(dir,fps)=>['-framerate',String(fps),'-start_number','0','-i',root+dir+'-frames/%03d.jpg']
const ff=args=>execFileSync('ffmpeg',['-v','error','-y',...args])
const filter='crop=270:352:65:12,scale=540:704:flags=lanczos,setsar=1'
const layout='[0:v]fps=48:round=up,'+filter+'[a];[1:v]'+filter+'[b];[a][b]hstack,drawbox=x=539:y=0:w=2:h=704:color=0xcac2ba:t=fill,drawbox=x=0:y=317:w=iw:h=2:color=0x9b3650@0.48:t=fill'
ff([...input('stable',24),...input('fine',48),'-filter_complex',layout,'-frames:v','384','-an','-c:v','libx264','-crf','13','-pix_fmt','yuv420p','-movflags','+faststart',root+'compare46.mp4'])
// First row A.5, second row A.6. Full-frame JPGs are the ones embedded
// in the HTML, independent of the H.264 export.
const indices=[28,30,32,172,174,176]
const take=(dir,step)=>indices.flatMap(i=>['-i',root+dir+'-frames/'+String(i*step).padStart(3,'0')+'.jpg'])
const crops=Array.from({length:12},(_,i)=>'['+i+':v]crop=108:120:'+(i%6<3?125:178)+':51,scale=216:240:flags=lanczos,setsar=1[c'+i+']')
const refs=i=>Array.from({length:6},(_,j)=>'[c'+(i+j)+']').join('')+'hstack=6'
ff([...take('stable',1),...take('fine',2),'-filter_complex',[...crops,refs(0)+'[a]',refs(6)+'[b]','[a][b]vstack'].join(';'),'-frames:v','1',root+'profile46.png'])
