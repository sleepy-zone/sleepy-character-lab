// Register the foreground toe box independently of the rear shoe between
// 45 and 67.5 degrees. The shaft and arch stay on the V4-A.3 track.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const work=root+'toe44/',out=root+'sequence44/'
const name=f=>String(f).padStart(3,'0')+'.rgb'
const prior=f=>root+'sequence43/'+name(f)
const keys=[24,36].map(f=>fs.readFileSync(prior(f)))
const W=192,H=256,top=704
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,v){
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
function line(path,y){
  let i=1
  while(i<path.length-1&&y>path[i][0])i++
  const [a,x]=path[i-1],[b,z]=path[i]
  return mix(x,z,Math.min(1,Math.max(0,(y-a)/(b-a))))
}
function sample(buf,w,x,y,c){
  const a=Math.floor(x),b=Math.floor(y)
  if(a<0||a+1>=w||b<0||b+1>=buf.length/(3*w))return 255
  const i=3*(b*w+a)+c,j=i+3*w
  return mix(mix(buf[i],buf[i+3],x-a),mix(buf[j],buf[j+3],x-a),y-b)
}
// Measured left edge of the nearer shoe where it covers the other foot.
const outline=[[704,174],[795,181],[815,184],[833,186],[841,188],[866,186],
  [874,182],[881,175],[889,171],[899,168],[906,168],[912,170],[919,173],[930,174]]
const right=[
  [[704,230],[841,239],[858,236],[877,220],[890,221],[902,223],[924,221]],
  [[704,201],[809,191],[836,205],[850,207],[866,193],[874,182],[888,174],[900,176],[917,173]]
]
// Toe and ankle travel different distances. Use the same mapping in both
// directions so the model only has to infer changes of local appearance.
function map(y,t){
  const toe=smooth(845,910,y)
  const cx=190-t*mix(35,57,toe)
  const scale=1+t*toe*.14
  return {cx,scale}
}
function prepare(){
  fs.mkdirSync(work,{recursive:true})
  for(let k=0;k<2;k++){
    const buf=Buffer.alloc(W*H*3)
    for(let v=0;v<H;v++){
      const y=top+v,{cx,scale}=map(y,k)
      const l=line(outline,y),r=line(right[k],y)
      for(let u=0;u<W;u++){
        const x=cx+(u-96)*scale
        const soft=mix(1.3,3.8,smooth(868,884,y)*smooth(916,904,y))
        const alpha=(k?1:smooth(l-soft,l+soft,x))*smooth(r+1,r-1,x)
        for(let c=0;c<3;c++){
          buf[3*(v*W+u)+c]=Math.round(mix(255,sample(keys[k],400,x,y,c),alpha))
        }
      }
    }
    fs.writeFileSync(work+'N'+name(24+12*k),buf)
  }
}
function compose(){
  fs.mkdirSync(out,{recursive:true})
  for(let f=0;f<192;f++){
    if(f<=24||f>=36){
      fs.copyFileSync(prior(f),out+name(f),fs.constants.COPYFILE_FICLONE)
      continue
    }
    const t=(f-24)/12
    const near=fs.readFileSync(work+'N'+name(f)),buf=fs.readFileSync(prior(f))
    if(near.length!==W*H*3)throw Error('Incomplete toe layer')
    for(let y=851;y<938;y++){
      const {cx,scale}=map(y,t)
      const v=y-top
      const toe=smooth(850,897,y)
      // The far toe briefly remains visible on the left before sliding
      // behind the front strap. Preserve the separation of the two soles.
      const dx=mix(-12*t,(-13+23*t)*t,toe)
      const dy=toe*1.5*t
      const rightEdge=mix(line(right[0],y),line(right[1],y),t)
      const stop=mix(cx+10,rightEdge-1,smooth(864,904,y))
      const front=(x,c)=>sample(near,W,96+(x-cx)/scale,v,c)
      let edge=Math.floor(cx-53)
      while(edge<cx&&front(edge,2)>251)edge++
      const depth=Math.max(10,Math.min(85,255-front(edge+3,2)))
      for(let x=90;x<stop;x++){
        const w=smooth(850,886,y)*smooth(934,930,y)*smooth(stop,stop-12,x)
        const cover=x>edge+3?1:Math.min(1,(255-front(x,2))/depth)
        for(let c=0;c<3;c++){
          const bg=sample(keys[0],400,x-dx,y-dy,c)
          const rgb=Math.max(0,front(x,c)-(1-cover)*(255-bg))
          const p=3*(y*400+x)+c
          buf[p]=Math.round(mix(buf[p],rgb,w))
        }
      }
    }
    fs.writeFileSync(out+name(f),buf)
  }
}
if(process.argv.includes('--prepare'))prepare()
else compose()
