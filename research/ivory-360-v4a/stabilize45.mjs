// Closed-orbit registration for the calibrated V4-A.4 video.
// All coordinates are in the original 400 x 960 camera. No accumulated
// transforms: every output sample is taken directly from its A.4 frame.
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const W=400,H=960,count=192, stride=W*3
const filename=(rev,i)=>root+'sequence'+rev+'/'+String(i).padStart(3,'0')+'.rgb'
const read=(rev,i)=>fs.readFileSync(filename(rev,i))
const angle=i=>i*Math.PI/96
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function smooth(a,b,x){
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
// Windows on the visible shoulder, excluding the hair and the neck.
// The visible side switches with the camera. A window is only used at
// its own measured stop, never as an absolute coordinate across the arc.
const windows=[[122,150],[269,300],[264,291],[248,268],[228,251],[168,192],
  [145,170],[119,151],[115,150],[100,149],[201,237],[180,220],[165,206],
  [153,184],[121,154],[114,146]]
function shoulder(b,window){
  const [l,r]=window
  for(let y=150;y<206;y++){
    let run=0
    for(let x=l;x<r;x++){
      const p=y*stride+x*3,R=b[p],G=b[p+1],B=b[p+2]
      run=R>=195&&G>135&&R-B>21&&R-G>9?run+1:0
      if(run>=6)return y
    }
  }
  throw Error('Check shoulder window '+window)
}
function measure(b,i){
  // Centre of the thigh envelope below the hand. Keep the part of its
  // motion explained by the turn, including natural off-axis posture.
  const center=(start,end)=>{
    let axis=0
    for(let y=start;y<end;y++){
      let l=60,r=340
      while(l<r&&b[y*stride+3*l+2]>=223)l++
      while(r>l&&b[y*stride+3*r+2]>=223)r--
      if(r-l<60)throw Error('Lost contour '+i)
      axis+=(l+r)/2
    }
    return axis/(end-start)
  }
  const axis=center(530,552),upper=center(323,345)
  // Use a centroid of the dress-to-skin edge to avoid a 1-pixel snap
  // when different parts of the curved hem dominate the gradient.
  let m=0,w=0
  for(let y=490;y<=505;y++)for(let x=140;x<260;x++){
    const p=y*stride+3*x+1
    const weight=Math.max(0,b[p-stride]-b[p+stride]-4)
    m+=y*weight;w+=weight
  }
  if(w<300)throw Error('Lost hem '+i)
  const result={axis,upper,hem:m/w}
  if(i%12===0)result.shoulder=shoulder(b,windows[i/12])
  return result
}
const circular=(a,i)=>a[(i%a.length+a.length)%a.length]
function blur(a,radius){
  return a.map((_,i)=>{
    let s=0,w=0
    for(let j=-radius;j<=radius;j++){
      const weight=1+Math.cos(Math.PI*j/(radius+1))
      s+=circular(a,i+j)*weight;w+=weight
    }
    return s/w
  })
}
function orbit(a,harmonics){
  return a.map((_,i)=>a.reduce((sum,v,k)=>{
    let w=1
    for(let h=1;h<=harmonics;h++)w+=2*Math.cos(h*angle(k-i))
    return sum+w*v/count
  },0))
}
function curve(a,i){
  const k=Math.floor(i/12),t=i/12-k
  const [p,x,y,q]=[-1,0,1,2].map(j=>circular(a,k+j))
  // Bounded Hermite slopes avoid overshooting at the two ends of a turn.
  const slope=(a,b)=>a*b>0?2*a*b/(a+b):0
  return mix(x,y,t*t*(3-2*t))+t*(1-t)*((1-t)*slope(x-p,y-x)-t*slope(y-x,q-y))
}
// Hand-calibrated residuals at the waist seam and the centre of the
// visible knee shading. Retain the perspective difference between the
// nearer knee and the rear crease. Positive means sample a lower row.
const waist=[0,1,1,1,0,2,2,3,3,-1,-1,-2,-3,-2,-2,-1]
const knee=[0,1,-1,-3,-5,-4,-2,1,2,5,6,4,3,2,1,1]
function calibration(src){
  const stops=src.filter((_,i)=>i%12===0)
  const shoulders=stops.map(({shoulder:y},k)=>{
    const target=171+1.05*(1-Math.cos(angle(k*12)))
    return clamp((y-target)*.95,-6.6,6.6)
  })
  const axis=blur(src.map(p=>p.axis),4),track=orbit(axis,2)
  const waistX=blur(src.map(p=>p.upper),6),upperTrack=orbit(waistX,2)
  const hem=blur(src.map(p=>p.hem),3)
  return src.map((_,i)=>{
    // Keep the source portrait fixed without a discontinuity at 360°.
    const front=((1+Math.cos(angle(i)))/2)**5
    const dx=axis[i]-track[i]-front*(axis[0]-track[0])
    const upper=waistX[i]-upperTrack[i]-front*(waistX[0]-upperTrack[0])
    return {
      upper:clamp(upper*.55,-2,2),
      dx:clamp(dx*.9,-3.5,3.5),
      shoulder:curve(shoulders,i),
      waist:curve(waist,i),
      hem:clamp(hem[i]-hem[0],-2,2),
      knee:curve(knee,i)
    }
  })
}
// Sample a continuous inverse camera map. The face and hairstyle above
// the chin and the complete ankle/shoe area are pinned to the input.
function mapping(y,p){
  // Short eased ends keep the centre of the neck close to a uniform scale.
  const t=clamp((y-146)/26,0,1)
  const ramp=p.precise ? .1 : .2
  const head=u=>u*u/(2*ramp*(1-ramp))
  const neck=t<ramp?head(t):t>1-ramp?1-head(1-t):(t-ramp/2)/(1-ramp)
  const dy=y<172?p.shoulder*neck
    :y<324?mix(p.shoulder,p.waist,smooth(172,324,y))
    :y<498?mix(p.waist,p.hem,smooth(324,498,y))
    :y<620?mix(p.hem,p.knee,smooth(498,620,y))
    :p.knee*smooth(784,620,y)
  const dx=mix(p.upper,p.dx,smooth(330,532,y))*smooth(146,297,y)*smooth(784,610,y)
  return [dx,y+dy]
}
function weights(t){
  const k=t*(1-t)*.5
  return [-k*(1-t),1-t+k*(2-3*t),t+k*(3*t-1),-k*t]
}
function register(src,p){
  const dst=Buffer.from(src),line=new Float32Array(stride)
  let prev=146
  for(let y=147;y<784;y++){
    const [dx,v]=mapping(y,p),a=Math.floor(dx),b=Math.floor(v)
    if(v-prev<.68||v-prev>1.32)throw Error('Vertical calibration out of range at '+y)
    prev=v
    const [k0,k1,k2,k3]=weights(v-b),[h0,h1,h2,h3]=weights(dx-a)
    for(let j=0;j<stride;j++){
      const i=b*stride+j
      line[j]=src[i-stride]*k0+src[i]*k1+src[i+stride]*k2+src[i+2*stride]*k3
    }
    for(let j=18;j<stride-18;j++){
      const i=j+a*3
      dst[y*stride+j]=clamp(Math.round(line[i-3]*h0+line[i]*h1+line[i+3]*h2+line[i+6]*h3),0,255)
    }
  }
  return dst
}
function assess(rows,version){
  const range=a=>[Math.min(...a),Math.max(...a)].map(x=>+x.toFixed(2))
  const x=rows.map(r=>r.axis),trend=orbit(x,2)
  const rms=Math.sqrt(x.reduce((s,v,i)=>s+(v-trend[i])**2,0)/count)
  const back=Array.from({length:13},(_,j)=>shoulder(read(version,96+j),[70,150]))
  return {shoulders:rows.filter(r=>r.shoulder).map(r=>r.shoulder),back,hem:range(rows.map(r=>r.hem)),axisRms:+rms.toFixed(2)}
}
export {measure,calibration,mapping,register,assess,blur,curve,windows,orbit}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const before=Array.from({length:count},(_,i)=>measure(read(44,i),i))
  const corrections=calibration(before)
  fs.mkdirSync(root+'sequence45/',{recursive:true})
  const after=corrections.map((p,i)=>{
    const src=read(44,i),dst=register(src,p)
    if(i===0&&!dst.equals(src))throw Error('Front pose changed')
    fs.writeFileSync(filename(45,i),dst)
    return measure(dst,i)
  })
  const summary={prior:assess(before,44),stable:assess(after,45)}
  console.log(summary)
  fs.writeFileSync(root+'registration45.json',JSON.stringify({summary,corrections,before,after}))
}
