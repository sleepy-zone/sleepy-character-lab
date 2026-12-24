// Repair occlusions in moving footage. Coordinates are in the 400 x 960 video.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const patches=root+'patches46/'
const file=(name,i)=>root+name+'/'+String(i).padStart(3,'0')+'.rgb'
const read=(name,i)=>fs.readFileSync(file(name,i))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(x,y,t)=>x+(y-x)*t
function smooth(a,b,x){
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
function edge(y,coords){
  for(let j=2;j<coords.length;j+=2)if(y<=coords[j])
    return mix(coords[j-1],coords[j+1],clamp((y-coords[j-2])/(coords[j]-coords[j-2]),0,1))
  return coords.at(-1)
}
// Trace the cheek at 45°. Give the interpolator only the foreground so
// it doesn't match the emerging nose and lips to the retreating hair.
const cheek=y=>edge(y,[87,154,95,159,99,161,105,163.8,115,164.6,120,165.6,124,167.9,
  128,172,133,176.9,140,183.2,145,186.4])
if(process.argv.includes('--prepare')){
  fs.mkdirSync(patches,{recursive:true})
  const b=read('sequence45',24)
  for(let y=86;y<=147;y++)for(let x=120;x<191;x++){
    const alpha=smooth(86,100,y)*smooth(147,137,y)*smooth(1.5,-.5,x-cheek(y))
    for(let c=0;c<3;c++){
      const k=(400*y+x)*3+c
      b[k]=Math.round(mix(b[k],255,alpha))
    }
  }
  fs.writeFileSync(patches+'foreground.rgb',b)
  process.exit(0)
}
import {measure,calibration,mapping,register,blur,curve,windows,orbit} from './stabilize45.mjs'

// Subpixel version of the six-pixel shoulder test. Interpolate the first
// threshold crossing instead of fitting a staircase of integer rows.
function shoulder(b,i){
  const [l,r]=[0,1].map(w=>Math.round(curve(windows.map(p=>p[w]),i)))
  let best=205
  for(let x=l;x<r-5;x++){
    let last=-50
    for(let y=151;y<best+1;y++){
      let low=100
      for(let j=x;j<x+6;j++){
        const k=(400*y+j)*3,R=b[k],G=b[k+1],B=b[k+2]
        low=Math.min(low,R-194.5,G-135.5,R-B-21.5,R-G-9.5)
      }
      if(low>=0){best=Math.min(best,y-low/(low-last));break}
      last=low
    }
  }
  return best
}
const before=Array.from({length:192},(_,i)=>measure(read('sequence44',i),i))
const base=calibration(before)
const prior=base.map((_,i)=>{
  const b=read('sequence45',i)
  return {...measure(b,i),level:shoulder(b,i)}
})
const target=prior[0].level
const offsets=prior.filter((_,i)=>i%12===0).map(p=>p.level-target)
// Never interpolate a shoulder window across the neck, hair or the
// other shoulder. Bridge these short gaps with the calibrated stops.
const track=blur(prior.map((p,i)=>{
  const anchor=curve(offsets,i)
  if([0,4,9].includes(Math.floor(i/12)))return anchor
  return mix(anchor,clamp(p.level-target,anchor-1.8,anchor+1.8),.88)
}),2)
const centers=prior.map(p=>p.axis),ideal=orbit(centers,2)
const residual=blur(centers.map((x,i)=>x-ideal[i]),3)
const corrections=base.map((p,i)=>{
  if(!i)return p
  const front=((1+Math.cos(i*Math.PI/96))/2)**5
  return {...p,precise:true,
    shoulder:clamp(p.shoulder+track[i]-front*track[0],-7.45,7.45),
    hem:p.hem+.9*(prior[i].hem-prior[0].hem),
    dx:p.dx+.8*(residual[i]-front*residual[0])}
})

// Bounds of usable foreground, with feather widths kept inside the
// inference crops. Only the narrow profile mask reaches the face.
const masks={
  profile:[137,97,198,137,10,9],jaw:[210,80,275,174,15,14],
  wrist:[177,275,295,422,17,16],sleeve:[145,265,278,426,15,16],
  arm:[110,257,250,414,14,18],palm:[89,274,239,432,16,13],
  fingers:[212,389,304,542,17,16],locks:[260,189,334,329,14,18],
  elbow:[65,257,218,399,16,18],cuff:[226,290,321,417,17,15]
}
const regions=JSON.parse(fs.readFileSync(patches+'regions.json'))
const hair=read('sequence45',24)
function compose(dst,i,name){
  const [start,ox,oy]=regions[name],j=i-start
  if(j<=0||j>=12)return
  const patch=fs.readFileSync(patches+name+j+'.rgb')
  const [l,t,r,b,fw,fh]=masks[name]
  if(patch.length!==192*192*3||l<ox||t<oy||r>=ox+192||b>=oy+192)throw Error(name)
  const ease=smooth(0,2,Math.min(j,12-j))
  for(let y=t;y<b;y++){
    // Convert the refined camera back to patch space. No second pass on
    // the unpatched video and no drift between a patch and its surround.
    const [dx,v]=mapping(y,corrections[i])
    let q=y
    for(let it=0;it<4;it++)q+=v-mapping(q,base[i])[1]
    const shift=dx-mapping(q,base[i])[0]
    const u=Math.floor(shift),fy=Math.floor(q),ax=shift-u,ay=q-fy
    const strength=ease*smooth(0,fh,Math.min(y-t,b-y))
    for(let x=l;x<r;x++){
      const k=((fy-oy)*192+x+u-ox)*3,m=(400*y+x)*3
      let w=strength*smooth(0,fw,Math.min(x-l,r-x))
      if(!w)continue
      const sample=c=>mix(mix(patch[k+c],patch[k+c+3],ax),mix(patch[k+c+576],patch[k+c+579],ax),ay)
      // Match the retreating hair to the 45° stop. The pale area is
      // the white backing of the face layer, never the previous nose.
      let alpha=0,hx=0
      if(name==='profile'){
        w*=smooth(189,178,x)
        // Estimate the local foreground blue from the adjacent opaque pixels.
        // A fixed key leaves a white fringe along darker skin and lashes.
        const blue=sample(2)
        const opaque=clamp(Math.min(sample(5),sample(8)),90,192)
        alpha=clamp((blue-opaque)/(254-opaque),0,1)*smooth(cheek(y)+5,cheek(y)+1,x)
        alpha*=smooth(149,202,blue)*smooth(210,245,patch[k-1])
        const d=smooth(0,1,j/12)
        hx=Math.min(cheek(y)-1.5,x-j*1.55-d*4)
      }
      for(let c=0;c<3;c++){
        let val=sample(c)
        if(alpha){
          const z=(400*y+Math.floor(hx))*3+c
          const strand=mix(hair[z],hair[z+3],hx%1)
          val=clamp(val-alpha*(255-strand),0,255)
        }
        dst[m+c]=Math.round(mix(dst[m+c],val,w))
      }
    }
  }
}
fs.mkdirSync(root+'pass46/',{recursive:true})
const after=corrections.map((p,i)=>{
  const dst=register(read('sequence44',i),p)
  for(const name in masks)compose(dst,i,name)
  fs.writeFileSync(file('pass46',i),dst)
  return {...measure(dst,i),level:shoulder(dst,i)}
})
function stats(rows){
  const range=xs=>+(Math.max(...xs)-Math.min(...xs)).toFixed(3)
  const stops=rows.filter((_,i)=>i%12===0)
  const a=rows.map(p=>p.axis),trend=orbit(a,2)
  return {stops:stops.map(p=>p.shoulder),range:range(stops.map(p=>p.level)),
    hem:range(rows.map(p=>p.hem)),axisRms:+Math.sqrt(a.reduce((s,x,i)=>s+(x-trend[i])**2,0)/192).toFixed(3)}
}
const summary={prior:stats(prior),after:stats(after)}
console.log(summary)
fs.writeFileSync(root+'registration46.json',JSON.stringify({summary,prior,corrections,after}))
