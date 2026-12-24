import {measure} from './stabilize45.mjs'
import {verify46} from './verify46.mjs'
import {verify45} from './verify45.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const local=fileURLToPath(new URL('./local/',import.meta.url))
const fine=process.argv.includes('--fine'),count=fine?384:192
const stable=process.argv.includes('--stable')
const toe=process.argv.includes('--toe')
const side=process.argv.includes('--side')
const layered=process.argv.includes('--layered')
const refined=process.argv.includes('--refined')
const load=i=>fs.readFileSync(path.join(local,fine?'sequence46':stable?'sequence45':toe?'sequence44':side?'sequence43':layered?'sequence42':refined?'sequence41':'sequence',String((count+i)%count).padStart(3,'0')+'.rgb'))
// Measure the projected tip below the rear sole in this specific arc.
function tipSpan(buf,frame){
  const x0=Math.round(194-(frame-36)*19/12)
  const y0=Math.round(916+(frame-36)/3)
  let left=400,right=-1
  for(let y=y0;y<925;y++)for(let x=x0-9;x<=x0+9;x++){
    if(buf[3*(400*y+x)+1]>=170)continue
    left=Math.min(left,x)
    right=Math.max(right,x)
  }
  if(right<left)throw Error('Missing heel tip '+frame)
  return right-left+1
}
// The rear shoe sits above this band. A second dark rim on the bottom
// of the foreground shoe used to cause a sudden jump to the left.
function soleEdge(buf){
  for(let x=91;x<205;x++)for(let y=923;y<935;y++){
    if(buf[(400*y+x)*3+1]<192)return x
  }
  throw Error('No front sole detected')
}
const tips=[],soles=[],hems=[],shoulders=[]
let before=load(-1), current=load(0)
const scores=[]
for(let frame=0;frame<count;frame++){
  const next=load(frame+1)
  let movement=0,feet=0,top=960,base=-1
  const left=Array(960).fill(400),right=Array(960).fill(0)
  for(let y=0;y<960;y++)for(let x=0;x<400;x++){
    const i=(400*y+x)*3+1
    if(current[i]<215){
      top=Math.min(top,y);base=Math.max(base,y)
      left[y]=Math.min(left[y],x);right[y]=x
    }
    movement+=Math.abs(current[i]-next[i])
    if(y>780)feet+=Math.abs(before[i]+next[i]-current[i]*2)
  }
  if(top>45||base<904||movement===0)throw Error('Missing view '+frame)
  if(fine){
    verify46(local,frame,current)
    const marks=measure(current,frame/2)
    hems.push(marks.hem)
    if(marks.shoulder)shoulders.push(marks.shoulder)
  }
  else if(stable)verify45(local,frame,current)
  else if(frame%12===0&&!current.equals(fs.readFileSync(local+'keys/'+frame/12+'.rgb')))
    throw Error('Anchor mismatch '+frame)
  if(toe||side){
    const prior=fs.readFileSync(local+(toe?'sequence43/':'sequence42/')+String(frame).padStart(3,'0')+'.rgb')
    if(toe&&frame>=24&&frame<=36)soles.push([soleEdge(prior),soleEdge(current)])
    if(!toe&&frame>=36&&frame<=48)tips.push([tipSpan(prior,frame),tipSpan(current,frame)])
    const edited=toe?frame>24&&frame<36:frame>36&&frame<48
    if(prior.equals(current)===edited)throw Error('Unexpected frame selection '+frame)
    if(edited)for(let i=0;i<current.length;i++){
      if(current[i]===prior[i])continue
      const x=Math.floor(i/3)%400,y=Math.floor(i/1200)
      const outside=toe?(x<90||x>=223||y<=850||y>=934):(x<60||x>=290||y<=760||y>=940)
      if(outside)throw Error('Outside foot area '+frame)
    }
  }else if(layered){
    const prior=fs.readFileSync(local+'sequence41/'+String(frame).padStart(3,'0')+'.rgb')
    const boundary=frame>24&&frame<36?854:frame>96&&frame<120&&frame!==108?760:960
    const end=boundary*400*3
    if(!prior.subarray(0,end).equals(current.subarray(0,end)))throw Error('Unexpected change '+frame)
  }
  scores.push({frame,movement,feet,top,base})
  before=current;current=next
}
if(toe){
  const jumps=[0,1].map(j=>soles.slice(1).map((v,i)=>soles[i][j]-v[j]))
  console.log('max front sole step, before and after',jumps.map(a=>Math.max(...a.map(Math.abs))))
  if(jumps[1].some(d=>d<0||d>6))throw Error('Front sole discontinuity')
}else if(side){
  console.log('heel tip spans, before and after', [0,1].map(j=>{
    const values=tips.map(pair=>pair[j])
    return [Math.min(...values),Math.max(...values)]
  }))
  if(tips.some(([,w])=>w<4||w>7))throw Error('Unexpected heel width')
}
const median=key=>scores.map(s=>s[key]).sort((a,b)=>a-b)[count/2]
console.log('frame count',scores.length,'head',...range('top'),'sole',...range('base'),
 'seam movement / median', (scores.at(-1).movement/median('movement')).toFixed(2))
function range(key){const a=scores.map(v=>v[key]);return [Math.min(...a),Math.max(...a)]}
for(const key of ['movement','feet'])console.log(key,scores.toSorted((a,b)=>b[key]-a[key]).slice(0,6).map(s=>[s.frame,+(s[key]/median(key)).toFixed(2)]))
fs.writeFileSync(local+(fine?'orbit46.json':stable?'orbit45.json':toe?'orbit44.json':side?'orbit43.json':layered?'orbit42.json':refined?'orbit41.json':'orbit.json'),JSON.stringify(scores))
if(fine){
  // An interpolated midpoint biased towards one end causes alternating
  // short/long steps. This measures temporal balance, not physical speed.
  const spread=a=>Math.max(...a)-Math.min(...a)
  console.log('visible shoulder spread at stops / full orbit hem spread',spread(shoulders),spread(hems).toFixed(3))
  if(shoulders.length!==16||spread(shoulders)>1||spread(hems)>.2)throw Error('Check registration')
  const skew=[]
  for(let k=0;k<count;k+=2){
    const a=scores[k].movement,b=scores[k+1].movement
    skew.push(Math.abs(a-b)/(a+b))
  }
  const mean=skew.reduce((s,v)=>s+v,0)/skew.length
  const peak=Math.max(...skew)
  console.log('relative half-step imbalance, mean and peak',mean.toFixed(4),peak.toFixed(4))
  if(peak>.27||mean>.09)throw Error('Check half-angle timing')
  if(scores.some(s=>s.top<29||s.top>32||s.base<927||s.base>932))throw Error('Check head and sole bounds')
}
