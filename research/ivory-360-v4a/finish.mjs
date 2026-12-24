import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {detail,levels} from './detail.mjs'
import {supports} from './supports.mjs'

const local=fileURLToPath(new URL('./local/',import.meta.url))
const out=local+'sequence41/'
mkdirSync(out,{recursive:true})
const reference=Array.from({length:16},(_,i)=>levels(readFileSync(local+'keys/'+i+'.rgb')))

function composite(dst,frame,kind,x0,y0,width,height,opacity){
  const src=readFileSync(local+'patches/'+kind+'-'+frame+'.rgb')
  if(src.length!==width*height*3)throw Error('Invalid inference window')
  for(let y=0;y<height;y++){
    const u=Math.min(1,Math.max(0,opacity(y))),fade=u*u*(3-2*u)
    let p=((y+y0)*400+x0)*3,q=y*width*3
    for(let x=0;x<width;x++){
      // Keep the original forefoot in the foreground at the 45° crossing.
      const t=kind==='foot'&&frame<36?Math.min(1,Math.max(0,(x-171)/32)):1
      const mix=fade*t*t*(3-2*t)
      for(let ch=0;ch<3;ch++,p++,q++)dst[p]=Math.round(dst[p]+mix*(src[q]-dst[p]))
    }
  }
}

for(let frame=0;frame<192;frame++){
  const id=String(frame).padStart(3,'0')+'.rgb'
  const data=readFileSync(local+'sequence/'+id)
  if(frame%12){
    const arc=Math.floor(frame/12)
    if([3,4,11,12].includes(arc))composite(data,frame,'profile',72,0,256,256,y=>(255-y)/57)
    if(arc===2||arc===3)composite(data,frame,'foot',0,704,400,256,y=>(y-40)/65)
    if(arc===8)composite(data,frame,'foot',0,704,400,256,y=>Math.min((y-40)/65,(155-y)/33))
    detail(data,reference,frame)
    supports(data,frame)
  }
  writeFileSync(out+id,data)
}
