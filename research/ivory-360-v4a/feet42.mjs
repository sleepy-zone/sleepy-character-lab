// Foot-local camera windows for video interpolation. Coordinates are measured
// in the 400x960 turntable stops. N is closer to the camera in this arc.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const work=root+'layers42/',out=root+'sequence42/'
const frame=f=>String(f).padStart(3,'0')+'.rgb'
const W=192,H=256,ox=80,oy=225
const sources=[96,108,120]
const contacts={
 N:[[222,929],[179,930],[154,930]],
 F:[[168,924],[171,918],[193,919]]
}
const clamp=t=>Math.max(0,Math.min(t,1))
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,v){
  const t=clamp((v-a)/(b-a))
  return t*t*(3-2*t)
}
function line(keys,v){
  let i=1
  while(i<keys.length-1&&v>keys[i][0])i++
  const [a,x]=keys[i-1],[b,y]=keys[i]
  return mix(x,y,clamp((v-a)/(b-a)))
}
const keys=sources.map(f=>fs.readFileSync(root+'sequence41/'+frame(f)))
const pixel=(n,x,y,c)=>y>=960?255:keys[n][3*(400*y+x)+c]
// Visible edge of the front leg at each camera, before depth separation.
const nearLeft=[
 [[700,172],[737,176],[766,180],[783,185],[799,190],[812,193],[828,195],[871,197],[885,198],[894,191],[910,189],[934,188]],
 [[700,137],[810,165],[821,168],[837,170],[850,169],[858,167],[865,168],[875,171],[889,174],[916,175],[935,175]],
 [[690,115],[940,115]]
]
const nearRight=[
 [[700,300],[940,300]],
 [[700,189],[749,191],[787,193],[802,197],[815,204],[829,213],[941,270]],
 [[690,181],[750,182],[786,185],[816,188],[828,189],[840,192],[853,194],[870,197],[883,200],[889,201],[896,213],[905,219],[914,221],[920,223],[939,226]]
]
function near(n,x,y,c){
  const l=line(nearLeft[n],y),r=line(nearRight[n],y)
  return mix(255,pixel(n,x,y,c),smooth(l-1,l+1,x)*smooth(r+1,r-1,x))
}
function far(n,x,y,c,exit=false){
  if(n===0){
    // Extend the hidden edge of the calf up to the crossing.
    const r=line([[706,209],[770,195],[800,190],[864,189],[910,191]],y)
    const at=Math.min(x,Math.round(line([[705,168],[760,176],[795,185],[808,190],[840,190],[910,192]],y)))
    return mix(255,pixel(0,at,y,c),smooth(r+1,r-1,x))
  }
  if(n===1){
    // The far shoe is mostly hidden. Only its left rim, counter, heel
    // and a sliver of the upper calf are visible. Complete the hidden side
    // with the same foot seen from the preceding camera.
    const boundary=line([[810,166],[825,168],[842,169],[850,168],[859,166],[880,172],[898,174],[919,174]],y)
    const left=pixel(1,x,y,c)
    const shift=line([[690,2],[750,18],[798,16],[818,17],[831,14],[844,10],[860,6],[897,4],[913,3]],y)
    const sx=x-shift
    const proxy=mix(far(0,Math.floor(sx),y+6,c),far(0,Math.ceil(sx),y+6,c),sx-Math.floor(sx))
    // The toe reappears on the right during the second arc. Complete
    // that hidden area with the near shoe from the same camera.
    const hidden=exit?mix(proxy,near(1,x+8,y+11,c),smooth(169,182,x)*smooth(807,837,y)):proxy
    return mix(hidden,left,smooth(818,826,y)*smooth(boundary+1,boundary-5,x))
  }
  const l=line([[700,181],[760,183],[800,188],[820,189],[849,182],[915,181]],y)
  const edge=line(nearRight[2],y)
  const sx=Math.round(Math.max(x,edge+2))
  const calf=mix(255,pixel(2,sx,y,c),smooth(l-1,l+1,x))
  const shoe=near(2,x-39,y+11,c)
  const rim=edge+3*smooth(876,889,y)
  const visible=mix(shoe,pixel(2,x,y,c),smooth(rim-2,rim+1,x))
  return mix(calf,visible,smooth(804,835,y))
}
function prepare(){
  fs.mkdirSync(work,{recursive:true})
  for(const foot of ['N','F','E'])for(let k=0;k<3;k++){
    if(foot==='E'&&k!==1)continue
    const [cx,cy]=contacts[foot==='E'?'F':foot][k],buf=Buffer.alloc(W*H*3)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++){
      const sample=foot==='N'?near:far
      buf[(y*W+x)*3+c]=Math.round(sample(k,x+cx-ox,y+cy-oy,c,foot==='E'))
    }
    fs.writeFileSync(work+foot+frame(sources[k]),buf)
  }
}
function place(foot,f){
  const k=f<108?0:1,t=(f-sources[k])/12
  const [ax,ay]=contacts[foot][k],[bx,by]=contacts[foot][k+1]
  const data=fs.readFileSync(work+foot+frame(f))
  if(data.length!==W*H*3)throw Error('Incomplete foot layer')
  // The narrow white stiletto has little contrast against the background.
  // Sample its registered vertical axis from the two stops to avoid a gap.
  if(foot==='N'&&k===0){
    const [a,b]=[96,108].map(i=>fs.readFileSync(work+foot+frame(i)))
    for(let y=168;y<231;y++)for(let x=73;x<=87;x++){
      const weight=smooth(168,180,y)*smooth(7,3,Math.abs(x-ox))
      for(let c=0;c<3;c++){
        const i=3*(y*W+x)+c
        data[i]=Math.round(mix(data[i],mix(a[i],b[i],t),weight))
      }
    }
    // As the sole turns, its left boundary slides behind the fixed heel.
    // Discard the residual parallel edge left by optical flow.
    for(let y=181;y<230;y++){
      const left=line([[181,74],[195,75],[213,76],[221,77]],y)
      const scale=smooth(181,199,y)*smooth(96,102,f)
      for(let x=50;x<78;x++)for(let c=0;c<3;c++){
        const i=3*(y*W+x)+c
        const t0=smooth(215,222,y)
        const w=scale*smooth(left+1,left-1,x)*mix(smooth(99,106,f),1,t0)
        data[i]=Math.round(mix(data[i],255,w))
      }
    }
  }
  // Interpolate the motion of the contact point with continuous velocity.
  const offsets=[ax,ay].map((a,i)=>{
    const b=[bx,by][i],mid=(contacts[foot][2][i]-contacts[foot][0][i])/2
    const pos=mix(a,b,t)+(mid-(b-a))*t*(1-t)*(k?1-t:-t)
    return (i?oy:ox)-pos
  })
  const dx=Math.floor(offsets[0]),dy=Math.floor(offsets[1])
  const u=offsets[0]-dx,v=offsets[1]-dy
  const sample=(x,y,c)=>{
    const a=x+dx,b=y+dy
    if(a<0||b<0||a>=W-1||b>=H-1)return 255
    const p=3*(b*W+a)+c,q=p+W*3
    return mix(mix(data[p],data[p+3],u),mix(data[q],data[q+3],u),v)
  }
  sample.contact=ox-offsets[0]
  return sample
}
// Most of the upper is pale fur. Inside the measured contour the far
// shoe must stay hidden even if the blue channel approaches paper white.
const inside=[
 [[770,-38, -8],[811,-26,-4],[840,-20,9],[870,-19,13],[893,-21,18],[910,-22,25],[919,-10,10]],
 [[770,-18,11],[811,-8,17],[840,-6,23],[870,-5,29],[890,-3,43],[912,-2,46],[920,0,38]],
 [[770,-4,24],[811,4,28],[840,-2,34],[870,-4,38],[890,0,43],[912,0,59],[920,0,61]]
]
function core(f,y,x0){
  const k=f<108?0:1,t=(f-sources[k])/12
  const at=(j,i)=>line(inside[j].map(p=>[p[0],p[i]]),y)
  return [1,2].map(i=>x0+mix(at(k,i),at(k+1,i),t))
}
// At 45° both tips coincide. As they separate, the in-between images
// show an extra sliver between them. Reproject the visible undersides from
// the two calibrated stops, with the nearer support in front at all times.
function separate(buf,f,a,b){
  const t=(f-24)/12
  const nearX=line([[24,229],[27,217.5],[30,211],[36,194]],f)
  const farX=mix(229,238,t)
  const sample=(src,x,y,c)=>{
    const u=Math.floor(x),v=Math.floor(y),p=3*(v*400+u)+c,q=p+1200
    return mix(mix(src[p],src[p+3],x-u),mix(src[q],src[q+3],x-u),y-v)
  }
  for(let y=853;y<923;y++){
    const w=smooth(853,873,y)
    const yn=y-6*t*smooth(864,912,y)
    const yf=y-5*(1-t)*smooth(860,908,y)
    const radius=line([[855,9],[866,5.5],[878,3.5],[902,3],[913,3.5]],yn)
    for(let x=Math.floor(nearX-6);x<252;x++){
      const u=x-nearX,v=x-farX
      const amount=w*smooth(-6,-3,u)
      const cover=smooth(radius+1.1,radius-1.1,u)*smooth(913.7,912,yn)
      const sx=238+v+Math.min(0,v+5)*.48*(1-t)
      for(let c=0;c<3;c++){
        const p=3*(y*400+x)+c
        const front=mix(sample(a,229+u,yn,c),sample(b,194+u,yn+6*smooth(864,912,yn),c),t)
        const rear=sample(b,Math.max(199,sx),yf,c)
        buf[p]=Math.round(mix(buf[p],mix(rear,front,cover),amount))
      }
    }
  }
}
function compose(){
  fs.mkdirSync(out,{recursive:true})
  const read=f=>fs.readFileSync(root+'sequence41/'+frame(f))
  const a=read(24),b=read(36)
  for(let i=0;i<192;i++){
    if(i>96&&i<120&&i!==108)continue
    if(i>24&&i<36){
      const buf=read(i)
      separate(buf,i,a,b)
      fs.writeFileSync(out+frame(i),buf)
    }else fs.copyFileSync(root+'sequence41/'+frame(i),out+frame(i),fs.constants.COPYFILE_FICLONE)
  }
  for(let f=97;f<120;f++){
    if(f===108)continue
    const N=place('N',f),F=place('F',f)
    const buf=fs.readFileSync(root+'sequence41/'+frame(f))
    for(let y=759;y<940;y++){
      const w=smooth(759,816,y)*smooth(96,100,f)
      const [l,r]=core(f,y,N.contact)
      for(let x=84;x<309;x++){
        // Remove the white matte at the occluding edge using the nearest
        // interior colour. Estimate the opacity before adding the far shoe.
        const d=255-N(x,y,2)
        const inner=Math.max(d,255-N(x-4,y,2),255-N(x+4,y,2),255-N(x-2,y,2),255-N(x+2,y,2))
        const edge=clamp(d/Math.max(5,Math.min(inner,mix(107,28,smooth(866,886,y)))))
        const solid=smooth(l-3,l,x)*smooth(r+1,r-3,x)*smooth(926,919,y)
        const coverage=mix(edge,1,solid)
        for(let c=0;c<3;c++){
          const i=3*(400*y+x)+c
          const rgb=N(x,y,c)-(1-coverage)*(255-F(x,y,c))
          buf[i]=Math.round(mix(buf[i],Math.max(0,rgb),w))
        }
      }
    }
    fs.writeFileSync(out+frame(f),buf)
  }
}
if(process.argv.includes('--prepare'))prepare()
else compose()
