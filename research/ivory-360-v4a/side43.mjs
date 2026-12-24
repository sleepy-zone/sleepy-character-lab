// Local coordinates for the two shoes between stops 3 and 4.
// Coordinates are calibrated on this 400 x 960 orbit only.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./local/',import.meta.url))
const work=root+'side43/',out=root+'sequence43/'
const name=f=>String(f).padStart(3,'0')+'.rgb'
const prior=f=>root+'sequence42/'+name(f)
const keys=[36,48].map(f=>fs.readFileSync(prior(f)))
const W=192,H=256
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,v){
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
function line(path,v){
  let i=1
  while(i<path.length-1&&v>path[i][0])i++
  const [a,x]=path[i-1],[b,y]=path[i]
  return mix(x,y,Math.min(1,Math.max(0,(v-a)/(b-a))))
}
function sample(data,w,x,y,c){
  const a=Math.floor(x),b=Math.floor(y)
  if(a<0||a+1>=w||b<0||b+1>=data.length/(3*w))return 255
  const p=3*(b*w+a)+c,q=p+3*w
  return mix(mix(data[p],data[p+3],x-a),mix(data[q],data[q+3],x-a),y-b)
}
const raw=(k,x,y,c)=>sample(keys[k],400,x,y,c)
// The silhouette has two visible spans below the arch. The gap is
// transparent, including when the other shoe shows through it.
const right=[
 [[700,199],[783,193],[807,192],[817,191],[826,200],[832,204],[838,205],[845,205],[850,207],[856,206],[866,201.5],[877,199],[890,198],[919,198]],
 [[700,198],[819,177],[842,189],[856,188],[866,184],[878,180],[890,178.5],[919,178.5]]
]
const arch=[
 [[868,190],[872,184],[877,180],[883,177],[891,174],[897,175],[903,176],[910,174],[914,173],[920,173]],
 [[874,171],[878,162],[887,152],[902,143],[911,139],[920,136]]
]
const post=[
 [[869,190],[878,191],[889,191],[910,191],[920,191]],
 [[874,171],[881,171],[891,171.5],[910,172],[920,172]]
]
function near(k,x,y,c){
  const edge=line(right[k],y)
  const a=line(arch[k],y),b=line(post[k],y)
  const gap=smooth(a-1,a+1,x)*smooth(b+1,b-1,x)*smooth(0,2,b-a)
  const weight=smooth(edge+1,edge-1,x)*(1-gap)
  return mix(255,raw(k,x,y,c),weight)
}
function profile(x,y,c){
  // The front stiletto cuts through the other shoe at 90 degrees.
  // Continue its toe, fur and welt across this narrow strip.
  const left=line([[850,178],[870,171],[884,170],[918,171]],y)
  const end=line([[850,194],[870,185],[883,180],[918,179]],y)
  const t=smooth(left,end,x)
  const fill=mix(raw(1,left-1,y,c),raw(1,end+1,y,c),t)
  const w=smooth(left-1,left+1,x)*smooth(end+1,end-1,x)*smooth(869,880,y)
  const edge=line([[710,202],[800,196],[841,192],[856,191],[865,188],[872,183],[877,180],[882,165],[895,162],[903,163],[908,153],[922,150]],y)
  return mix(255,mix(raw(1,x,y,c),fill,w),smooth(edge-1,edge+1,x))
}
function far(k,x,y,c){
  if(k===1)return profile(x,y,c)
  // Extend the hidden side with the far shoe from the profile camera.
  const proxy=mix(255,profile(x+mix(13,9,smooth(823,869,y)),y+5,c),smooth(798,815,y))
  const edge=line([[700,210],[778,196],[810,192],[818,193],[826,201],[836,206],[849,208],[855,207],[876,200],[900,198],[910,198]],y)
  const under=smooth(873,881,y)*smooth(910,906,y)*smooth(line(arch[0],y)+1,line(arch[0],y)+5,x)*smooth(191,188,x)
  const visible=Math.max(smooth(edge-.25,edge+1+6*smooth(815,830,y)*smooth(869,852,y),x),under)
  // Keep the calf edge continuous where the proxy starts below the leg.
  const calf=line([[755,205],[785,200],[810,193],[820,190],[845,181],[871,166],[890,149]],y)
  const inside=smooth(calf-1,calf+1,x)
  return mix(255,mix(proxy,raw(0,x,y,c),visible),inside)
}
// At each camera register the heel tip exactly and the toes approximately.
// The rear toe moves less than its heel as it emerges from behind the arch.
function origin(foot,t,u){
  if(foot==='N'){
    const toe=smooth(139,66,u)
    return [u+50-t*(19+20*toe),703+t*4*(1-toe)]
  }
  const toe=smooth(139,75,u)
  return [u+94+t*(16-3*toe),692+t*(7-2*toe)]
}
function prepare(){
  fs.mkdirSync(work,{recursive:true})
  for(const foot of ['N','F'])for(let k=0;k<=1;k++){
    const data=Buffer.alloc(3*W*H),fn=foot==='N'?near:far
    for(let u=0;u<W;u++){
      const [x,y]=origin(foot,k,u)
      for(let v=0;v<H;v++)for(let c=0;c<3;c++){
        data[3*(v*W+u)+c]=Math.round(fn(k,x,v+y,c))
      }
    }
    fs.writeFileSync(work+foot+name(36+12*k),data)
  }
}
function layer(foot,f){
  const t=(f-36)/12,buf=fs.readFileSync(work+foot+name(f))
  if(buf.length!==W*H*3)throw Error('Missing shoe pixels')
  // The pale stiletto nearly disappears against the white studio. Its
  // two sides and tip are already in register here, so keep their actual
  // colour contrast rather than interpolating another rim into the arch.
  if(foot==='N'){
    const [a,b]=[36,48].map(j=>fs.readFileSync(work+foot+name(j)))
    for(let y=165;y<=219;y++)for(let x=137;x<=152;x++){
      const w=smooth(165,177,y)*smooth(137,141,x)*smooth(152,148,x)
      for(let c=0;c<3;c++){
        const i=3*(y*W+x)+c
        buf[i]=Math.round(mix(buf[i],mix(a[i],b[i],t),w))
      }
    }
  }
  const table=Array.from({length:W},(_,i)=>origin(foot,t,i)[0])
  const columns=[]
  for(let x=50;x<300;x++){
    const i=table.findIndex(v=>v>=x)
    if(i<=0)continue
    const u=i-1+(x-table[i-1])/(table[i]-table[i-1])
    columns[x]=[u,origin(foot,t,u)[1]]
  }
  return (x,y,c)=>columns[x]?sample(buf,W,columns[x][0],y-columns[x][1],c):255
}
function compose(){
  fs.mkdirSync(out,{recursive:true})
  for(let f=0;f<192;f++){
    if(f<=36||f>=48){
      fs.copyFileSync(prior(f),out+name(f),fs.constants.COPYFILE_FICLONE)
      continue
    }
    const N=layer('N',f),F=layer('F',f),t=(f-36)/12
    const buf=fs.readFileSync(prior(f))
    for(let y=760;y<940;y++){
      const w=smooth(760,807,y)
      const extent=path=>mix(line(path[0],y-4*t),line(path[1],y+4*(1-t)),t)
      const l=extent(arch),r=extent(right),p=extent(post)
      // Calibrate opacity only at the edge. A difference in skin colour
      // or the contrast between the sole and heel does not imply a hole.
      let last=226
      while(last>95&&N(last,y,2)>249)last--
      const edgeShade=Math.max(16,Math.min(101,255-N(last-2,y,2)))
      for(let x=60;x<290;x++){
        const shade=x<last-1?1:Math.min(1,(255-N(x,y,2))/edgeShade)
        const shaft=smooth(r+.9,r-.9,x)*smooth(p-.5,p+1,x)
        const sole=smooth(l+1,l-1,x)*smooth(918,913,y)
        const archShade=Math.min(1,(255-N(x,y,2))/35)
        const hard=Math.max(shaft,sole*mix(1,archShade,smooth(l-4,l,x)))
        const alpha=mix(shade,hard,smooth(865+4*t,871+4*t,y))
        for(let c=0;c<3;c++){
          const i=3*(y*400+x)+c
          const rgb=N(x,y,c)-(1-alpha)*(255-F(x,y,c))
          buf[i]=Math.round(mix(buf[i],Math.max(0,rgb),w))
        }
      }
    }
    fs.writeFileSync(out+name(f),buf)
  }
}
function join(){
  for(const f of [37,47]){
    const buf=fs.readFileSync(out+name(f))
    const patch=fs.readFileSync(work+'J'+name(f))
    if(patch.length!==256*256*3)throw Error('Incomplete join')
    for(let y=761;y<940;y++)for(let x=60;x<290;x++){
      const w=smooth(760,801,y)
      for(let c=0;c<3;c++){
        const i=3*(400*y+x)+c
        buf[i]=Math.round(mix(buf[i],patch[3*(256*(y-704)+x-48)+c],w))
      }
    }
    fs.writeFileSync(out+name(f),buf)
  }
}
if(process.argv.includes('--prepare'))prepare()
else if(process.argv.includes('--join'))join()
else compose()
