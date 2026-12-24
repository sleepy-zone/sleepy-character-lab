// Place each half-angle between its two real neighbours. The two model
// directions disagree most around the eyes, hands and heel occlusions.
// Estimate their timing locally instead of assuming a uniform bias.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const file=(dir,i)=>root+dir+String(i).padStart(3,'0')+'.rgb'
const read=(dir,i)=>fs.readFileSync(file(dir,i))
const W=400,H=960,S=W*3,N=192
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(x,y,t)=>x+(y-x)*t
const smooth=(a,b,x)=>{
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
const size=16,nx=W/size+1,ny=H/size+1
function weights(a,b,f,r){
  const grid=new Float32Array(nx*ny)
  for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
    let left=0,right=0
    const cx=u*size,cy=v*size
    for(let y=Math.max(0,cy-size);y<Math.min(H,cy+size);y++){
      const wy=size-Math.abs(y-cy)
      for(let x=Math.max(0,cx-size);x<Math.min(W,cx+size);x++){
        const k=y*S+3*x+1,w=wy*(size-Math.abs(x-cx))
        left+=w*(Math.abs(f[k]-a[k])-Math.abs(f[k]-b[k]))
        right+=w*(Math.abs(r[k]-a[k])-Math.abs(r[k]-b[k]))
      }
    }
    // Minimize the squared imbalance with a weak symmetric prior.
    const d=right-left
    grid[v*nx+u]=clamp(.5-.5*(left+right)*d/(d*d+10000**2),0,1)
  }
  return grid
}
function balance(a,b,f,r){
  if([a,b,f,r].some(q=>q.length!==S*H))throw Error('Truncated motion sample')
  const grid=weights(a,b,f,r),out=Buffer.alloc(S*H,255)
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const m=y*S+3*x,ix=x/size,iy=y/size
    const k=Math.floor(iy)*nx+Math.floor(ix)
    let w=mix(mix(grid[k],grid[k+1],ix%1),mix(grid[k+nx],grid[k+nx+1],ix%1),iy%1)
    // Where the predictions disagree, prefer the better aligned
    // direction more strongly to reduce translucent double outlines.
    const delta=Math.abs(f[m+1]-r[m+1])
    w=mix(w,smooth(.3,.7,w),smooth(7,30,delta))
    const detail=z=>4*z[m+1]-z[m+4]-z[m-2]-z[m+1-S]-z[m+1+S]
    const high=clamp(mix(detail(f),detail(r),w)*.053,-3,3)
    for(let c=0;c<3;c++){
      const i=m+c,t=mix(f[i],r[i],w),from=a[i],to=b[i]
      // Keep a stationary surface still. A moving edge or a feature
      // crossing the pixel between samples must be allowed to move.
      const normal=(from+to)/2
      const active=Math.max(smooth(1,7,Math.abs(from-to)),smooth(1,6,Math.abs(t-normal)))
      out[i]=clamp(Math.round(mix(normal,t+high,active)),0,255)
    }
  }
  return out
}
fs.mkdirSync(root+'sequence46/',{recursive:true})
let a=read('pass46/',0)
for(let i=0;i<N;i++){
  const b=read('pass46/',(i+1)%N)
  const mid=balance(a,b,read('mid46/f',i),read('mid46/r',i))
  fs.writeFileSync(file('sequence46/',2*i),a)
  fs.writeFileSync(file('sequence46/',2*i+1),mid)
  a=b
}
