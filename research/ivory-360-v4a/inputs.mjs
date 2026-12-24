// Bake the 16 V1.1 stops into the white RGB camera used by the motion model.
// No mesh, foreground segmentation or external viewer is needed at this stage.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const dir=fileURLToPath(new URL('./local/keys/',import.meta.url))
const src=fileURLToPath(new URL('../ivory-360-v1.1/',import.meta.url))
const bounds=JSON.parse(fs.readFileSync(src+'bounds.json'))
const W=400,H=960,S=900
const names='f0 a1 a2 a3 a4 b1 b2 b3 b4 c3 c2 c1 d4 d3 d2 d1'.split(' ')
const hem=[.520,.536,.537,.541,.544,.542,.542,.538,.535,.554,.555,.556,.556,.553,.550,.546]
const decode=file=>execFileSync('ffmpeg',['-v','error','-i',src+'local/'+file,'-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:12e6})
const source={ref:decode('reference.png')}
const check=process.argv.includes('--check')
if(!check)fs.mkdirSync(dir,{recursive:true})

names.forEach(([key,id],i)=>{
  const {w,l,r,top,bottom,mid}=bounds[key][id]
  const bytes=source[key]??=decode('strips/'+key+'.png')
  const rgb=Buffer.alloc(W*H*3,255)
  // Inverse of the perspective calibration in V1.1 viewer.tpl.
  const k=(hem[i]-.52)/(.48*hem[i]),s=Math.hypot(1-k,2.25*k)
  for(let y=0;y<H;y++){
    const t=(y-(H-S)/2)/S,u=t/(1-k+k*t),v=top+(bottom-top)*u
    if(v<top-3||v>bottom+3)continue
    for(let x=0;x<W;x++){
      const a=mid+(x-W/2)*(bottom-top)/S*(1-k*u)/s
      if(a<l||a>=r-1)continue
      const dx=a%1,dy=v%1,off=((v|0)*w+(a|0))*3
      const pix=i===0&&((a-528)/72)**2+((v-141)/97)**2<1 ? source.ref : bytes
      for(let c=0;c<3;c++){
        const p=off+c,q=p+3*w
        const value=Math.round((1-dy)*((1-dx)*pix[p]+dx*pix[p+3])+dy*((1-dx)*pix[q]+dx*pix[q+3]))
        rgb[(y*W+x)*3+c]=Math.min(255,Math.round(value*1.009))
      }
    }
  }
  const path=dir+i+'.rgb'
  if(!check)fs.writeFileSync(path,rgb)
  else if(!fs.readFileSync(path).equals(rgb))throw Error('Changed calibrated stop '+i)
})
console.log(check?'Verified all 16 calibrated stops.':'Prepared 16 calibrated stops.')
