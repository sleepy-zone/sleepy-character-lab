import * as T from 'three'
import {armGeometry,nails,rx,rz} from './arm.js'
import {HandMotion,bindHand} from './hand.js'
import {N,H,Sleeve,at} from './cloth.js'
import {fabrics,skin} from './lace.js'

const $=sel=>document.querySelector(sel)
const settings=JSON.parse($('#settings').textContent)
$('.brand i').textContent=settings.title
$('.brand span').textContent=settings.subtitle
document.title=[settings.title,settings.subtitle].filter(Boolean).join(' · ')
const canvas=$('canvas'),loading=$('#loading'),tip=$('#tip')
const {min,max,sin,cos,PI}=Math
const clamp=(v,a,b)=>max(a,min(v,b))
const vec=(...v)=>new T.Vector3(...v)
const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
if(!context){
  loading.textContent='请使用开启硬件加速并支持 WebGL 2 的浏览器。'
  throw Error('WebGL 2 unavailable')
}
const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
renderer.setClearColor(0,0)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,50)
camera.position.z=20
const stage=new T.Group(),arm=new T.Group()
scene.add(stage);stage.add(arm)
const shadow=new T.WebGLRenderTarget(1536,1536)
const sun=new T.OrthographicCamera(-6,6,6,-6,1,34)
sun.position.set(-5.4,9,15);sun.lookAt(0,0,0);sun.updateMatrixWorld()
const project=new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
const hand=new T.Mesh(armGeometry(),skin(shadow.texture,project))
arm.add(hand)
const plates=nails(arm,skin(shadow.texture,project,true))
const rig=bindHand(hand.geometry,plates)
let motion=new HandMotion()
const {fabric,shade,tint}=fabrics(settings.petals)
const geo=new T.BufferGeometry(),sleeve=new T.Mesh(geo,fabric)
sleeve.frustumCulled=false
arm.add(sleeve)
const attr=(n,size)=>new T.BufferAttribute(new Float32Array(n*size),size)
const positions=attr((N+1)*H,3),uv=attr((N+1)*H,2)
geo.setAttribute('position',positions);geo.setAttribute('uv',uv)
for(let j=0;j<H;j++)for(let i=0;i<=N;i++)uv.setXY(j*(N+1)+i,i/N,j/(H-1))

let initialHole=settings.open,cloth,dirty=true,angle=0,zoom=1,scale=1,tilt=0,mode='pull',drag=null,autoStart=null
let viewName=settings.view
const threadSegments=[]
const lines=new T.BufferGeometry(),fibers=attr(30000,3)
lines.setAttribute('position',fibers)
const silk=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xfff8ec,transparent:true,opacity:.75,depthWrite:false}))
silk.frustumCulled=false;silk.renderOrder=2;arm.add(silk)
function updateMesh(){
  const {p,tri,boundary,threads}=cloth
  for(let j=0;j<H;j++)for(let i=0;i<=N;i++){
    const a=3*at(i,j)
    positions.setXYZ(j*(N+1)+i,p[a],p[a+1],p[a+2])
  }
  positions.needsUpdate=true
  if(!geo.index)geo.setIndex(new T.BufferAttribute(new Uint16Array(6*N*H),1))
  if(geo.userData.topology!==tri){
    geo.index.array.set(tri);geo.index.needsUpdate=true
    geo.userData.topology=tri;geo.setDrawRange(0,tri.length)
  }
  geo.computeVertexNormals();geo.boundingSphere=null
  let count=0
  function line(a,b){
    if(count>=fibers.count)return
    fibers.setXYZ(count++,a.x,a.y,a.z)
    fibers.setXYZ(count++,b.x,b.y,b.z)
  }
  const point=id=>vec().fromArray(p,3*id)
  for(const [a,b] of boundary){
    const u=point(a),v=point(b),w=u.clone().lerp(v,.51)
    line(u,v)
    w.x+=.036*sin(a*19);w.y+=.036*sin(a*27);w.z+=.026*cos(b*31)
    line(u,w);line(w,v)
  }
  // Each bridge follows the curved surface until the fabric lifts it clear.
  threadSegments.length=0
  for(const thread of threads){
    const {a,b,snap}=thread
    const held=drag?.thread===thread&&!snap
    const u=point(a),v=point(b)
    for(let side=0;side<2;side++){
      let last=side?v:u
      for(let i=1;i<=12;i++){
        const t=i/24*(1-(.78+.12*sin(a))*snap),f=side?1-t:t
        const w=u.clone().lerp(v,f)
        if(held)w.addScaledVector(drag.offset,min(f/drag.at,(1-f)/(1-drag.at)))
        w.y-=snap*t*(.64+.32*sin(19*a))
        w.x+=snap*t*.20*sin(i*.33+a)
        const s=1/Math.hypot(w.x/(rx(w.y)+.024),w.z/(rz(w.y)+.024))
        if(s>1){w.x*=s;w.z*=s}
        if(!snap)threadSegments.push({thread,a:last,b:w,at:side?1-(i-.5)/24:(i-.5)/24})
        line(last,w);last=w
      }
    }
  }
  lines.setDrawRange(0,count);fibers.needsUpdate=true
}
const views={
  all:{focus:-.79,roll:.843,turn:.32,tilt:-.096,width:10.85,height:10.4},
  sleeve:{focus:1.84,roll:.63,turn:0,tilt:0,width:6.35,height:7.8},
  hand:{focus:-2.948,roll:.783,turn:.21,tilt:-.146,width:6.68,height:7.37}
}
function render(){
  const v=views[viewName],portrait=innerWidth/innerHeight<.88
  const roll=portrait?(viewName==='sleeve' ? .29:.224):v.roll
  stage.rotation.set(tilt,0,roll,'ZXY')
  const narrow=innerWidth<=960
  stage.position.x=portrait?-.04:viewName==='all' ? .68:.12
  stage.position.y=(portrait ? .031 : narrow&&innerHeight>520 ? .062 : .046)*innerHeight/scale
  arm.rotation.y=angle
  arm.position.y=-v.focus
  updateMesh()
  renderer.setRenderTarget(shadow)
  sleeve.layers.set(1);sun.layers.set(1)
  sleeve.material=shade
  renderer.render(scene,sun)
  sleeve.layers.set(0);sleeve.material=fabric
  renderer.setRenderTarget(null)
  renderer.render(scene,camera)
  dirty=false
}
function resize(){
  const w=innerWidth,h=innerHeight
  const ratio=min(devicePixelRatio,2,2400/max(w,h))
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w,h,false)
  const v=views[viewName],portrait=w/h<.88
  const width=portrait?(viewName==='all'?5.74:4.88):v.width
  const height=portrait?(viewName==='all'?15.75:viewName==='hand'?9.96:8.92):v.height
  scale=min(h/height,w/width)*zoom
  camera.left=-w/(2*scale);camera.right=-camera.left
  camera.top=h/(2*scale);camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  $('#scale').textContent=Math.round(100*zoom)+'%'
  dirty=true
}
addEventListener('resize',resize)
function view(name=viewName){
  viewName=name;angle=views[name].turn;tilt=views[name].tilt;zoom=1
  for(const el of document.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===name))
  resize()
}
function reset(open=initialHole){
  initialHole=open
  $('#complete span').textContent=open?'完整袖套':'预设破口'
  awake=0;acc=0
  drag=null;cloth=new Sleeve(open)
  motion=new HandMotion();rig.pose(motion.values)
  view();dirty=true
}
const instructions={pull:'拖动蕾丝拉起 · 松开回弹 · 拖动背景旋转',cut:'在蕾丝上划过，剪开新的破口',orbit:'左右拖动旋转手臂 · 滚轮或双指缩放'}
function hint(){
  tip.textContent=mode==='pull'&&viewName==='hand'?'上下拖动单根手指 · 拖动背景旋转':instructions[mode]
}
function setMode(m){
  mode=m
  for(const el of document.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',String(m===el.dataset.mode))
  hint()
  canvas.style.cursor=m==='cut'?'crosshair':'grab'
}
function demo(on){
  autoStart=on?performance.now():null
  motion.hold=null;cloth.release();drag=null;dirty=true
  $('#auto').setAttribute('aria-pressed',String(on))
  $('#auto span').textContent=on?'停止':'演示'
  if(on){reset(true);view('all');setMode('pull');tip.textContent='拉起蕾丝 · 手指蜷起，松开后舒展'}
  else setMode(mode)
}
function animateDemo(now){
  const t=max(0,(now-autoStart)/1000)
  if(t>=7){demo(false);angle=views.all.turn;dirty=true;return}
  angle=views.all.turn+.22*sin(t*PI*2/7)
  if(t>.65&&t<3.65){
    if(!cloth.grab)cloth.pick(at(39,18))
    const v=sin((t-.65)*PI/4.85)**2
    const {target,start}=cloth.grab
    target.set([start[0]+1.29*v,start[1]+.47*v,start[2]+1.5*v])
  }else if(t>=3.65)cloth.release()
  dirty=true
}

const ray=new T.Raycaster()
// Pick the actual visible yarn polyline in local space, with a small
// screen-space allowance so individual strands remain usable on touch.
function yarnHit(x,y){
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera)
  const r=ray.ray.clone().applyMatrix4(arm.matrixWorld.clone().invert())
  let best=null,distance=(8/scale)**2
  for(const seg of threadSegments){
    if(seg.thread.snap||seg.a.x*r.direction.x+seg.a.z*r.direction.z>=0)continue
    const d=r.distanceSqToSegment(seg.a,seg.b)
    if(d<distance){distance=d;best=seg}
  }
  return best
}
function hit(x,y){
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera)
  const a=ray.intersectObject(sleeve,false)[0]
  if(!a)return null
  // Reject rear faces through a hole by checking the forearm cross-section.
  const local=arm.worldToLocal(a.point.clone())
  const dir=ray.ray.direction.clone().transformDirection(arm.matrixWorld.clone().invert())
  if(local.x*dir.x/rx(local.y)**2+local.z*dir.z/rz(local.y)**2>.08){
    // Clicks inside the opening grip its nearest visible edge, never the back.
    if(mode!=='pull')return null
    let nearest=null,distance=1.15**2
    const point=vec()
    for(const edge of cloth.boundary)for(const k of edge){
      point.fromArray(cloth.p,k*3)
      if(point.x*dir.x+point.z*dir.z>0)continue
      const d=ray.ray.distanceSqToPoint(arm.localToWorld(point))
      if(d<distance){distance=d;nearest=k}
    }
    return nearest
  }
  let best=Infinity,id=0
  for(const i of [a.face.a,a.face.b,a.face.c]){
    const j=at(i%(N+1),Math.floor(i/(N+1)))
    const d=local.distanceToSquared(vec().fromArray(cloth.p,j*3))
    if(d<best){id=j;best=d}
  }
  return id
}
function fingerHit(x,y){
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera)
  const h=ray.intersectObjects([hand,...plates],false)[0]
  if(!h)return -1
  return h.object===hand?rig.owner[h.face.a]:h.object.userData.digit
}
const pointers=new Map()
let pinch=null,awake=0
const span=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
function wake(){awake=1.8;dirty=true}
function cut(id){
  if(id!=null&&cloth.cut(id))wake()
}
canvas.onpointerdown=e=>{
  if(autoStart!==null)demo(false)
  const x=e.clientX,y=e.clientY
  pointers.set(e.pointerId,{x,y})
  canvas.setPointerCapture(e.pointerId)
  if(pointers.size>=2){
    pinch={start:max(span(),5),zoom}
    motion.hold=null;cloth.release();drag=null;wake();return
  }
  const yarn=e.button===0&&mode!=='orbit'?yarnHit(x,y):null
  if(yarn){
    if(mode==='cut'){
      cloth.breakThread(yarn.thread);drag={type:'cut',x,y,last:null}
    }else{
      drag={type:'yarn',x,y,thread:yarn.thread,at:yarn.at,offset:vec()}
      tip.textContent='轻拉细丝 · 继续拉伸可扯断'
    }
    wake();return
  }
  const id=e.button===0&&mode!=='orbit'?hit(x,y):null
  if(id===null&&mode==='pull'&&e.button===0){
    const digit=fingerHit(x,y)
    if(digit>=0){
      motion.hold={digit,value:motion.values[digit]}
      drag={type:'finger',x,y,initial:motion.hold.value}
      canvas.style.cursor='grabbing'
      tip.textContent=['食指','中指','无名指','小指','拇指'][digit]+' · 向上蜷曲，向下舒展'
      return
    }
  }
  const type=id!=null?mode:'orbit'
  drag={type,x,y,angle,tilt,id,last:id}
  if(type==='pull'){cloth.pick(id);wake()}
  if(type==='cut')cut(id)
  canvas.style.cursor=type==='cut'?'crosshair':'grabbing'
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const x=e.clientX,y=e.clientY
  pointers.set(e.pointerId,{x,y})
  if(pinch&&pointers.size>=2){setZoom(pinch.zoom*span()/pinch.start);return}
  if(!drag)return
  const dx=x-drag.x,dy=y-drag.y
  if(drag.type==='finger'){
    motion.hold.value=clamp(drag.initial-dy/(scale*1.12),-.36,1.36)
  }else if(drag.type==='orbit'){
    angle=drag.angle+dx*.011;tilt=clamp(drag.tilt+dy*.003,-.44,.44);dirty=true
  }else if(drag.type==='yarn'){
    const {thread,offset}=drag
    offset.set(dx/scale,-dy/scale,Math.hypot(dx,dy)*.76/scale)
    offset.applyQuaternion(arm.getWorldQuaternion(new T.Quaternion()).invert())
    if(offset.length()>thread.length*(thread.limit-.82)){
      motion.snap(cloth.rest[3*thread.a],.62)
      cloth.breakThread(thread);drag=null;tip.textContent='细丝已断开 · 点击复原可重新开始'
    }
    wake()
  }else if(drag.type==='cut'){
    const yarn=yarnHit(x,y)
    if(yarn){cloth.breakThread(yarn.thread);wake()}
    const id=hit(x,y),last=drag.last
    if(id!==null&&last!==null){
      const di=((id%N-last%N+1.5*N)%N)-N/2,dj=Math.floor(id/N)-Math.floor(last/N)
      const n=max(Math.abs(di),Math.abs(dj))
      for(let k=1;k<n&&n<14;k++)cut(at(last%N+Math.round(di*k/n),Math.floor(last/N)+Math.round(dj*k/n)))
    }
    cut(id);drag.last=id
  }else if(cloth.grab){
    const {start,target}=cloth.grab
    const v=vec(dx/scale,-dy/scale,0)
    const amount=v.length()
    v.z=min(1.9,.08+amount*.86)
    v.clampLength(0,3.2).applyQuaternion(arm.getWorldQuaternion(new T.Quaternion()).invert())
    const q=vec().fromArray(start).add(v)
    q.toArray(target)
    if(amount>2.28){
      motion.snap(start[0],1.28)
      cloth.release();cloth.cut(drag.id,2.85);drag=null
      tip.textContent='布料已撕开 · 点击复原可重新开始'
    }
    wake()
  }
}
function up(e){
  pointers.delete(e.pointerId)
  if(pointers.size<2)pinch=null
  if(cloth.grab){cloth.release();wake()}
  if(drag?.type==='finger'){motion.hold=null;hint()}
  if(drag?.type==='yarn'){wake();tip.textContent=instructions.pull}
  if(drag?.type==='pull')tip.textContent=cloth.broken?'细丝已断开 · 点击复原可重新开始':instructions.pull
  drag=null;canvas.style.cursor=mode==='cut'?'crosshair':'grab'
}
canvas.onlostpointercapture=up
function setZoom(v){zoom=clamp(v,.68,2.6);resize()}
canvas.onwheel=e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015))}
$('#in').onclick=()=>setZoom(zoom+.15)
$('#out').onclick=()=>setZoom(zoom-.15)
$('#scale').onclick=()=>{demo(false);view()}
$('#complete').onclick=()=>{demo(false);reset(!initialHole);setMode('pull')}
$('#reset').onclick=()=>{demo(false);view(settings.view);reset();setMode('pull')}
$('#auto').onclick=()=>demo(autoStart===null)
for(const el of document.querySelectorAll('[data-view]'))el.onclick=()=>{
  demo(false);view(el.dataset.view)
  hint()
}
for(const el of document.querySelectorAll('[data-mode]'))el.onclick=()=>{demo(false);setMode(el.dataset.mode)}
for(const el of document.querySelectorAll('.samples button'))el.onclick=()=>{
  for(const opt of el.parentNode.children)opt.setAttribute('aria-pressed',String(el===opt))
  $('#swatch').textContent=el.title
  tint.value.setStyle(el.style.getPropertyValue('--color')).convertLinearToSRGB()
  silk.material.color.setStyle(el.style.getPropertyValue('--color'))
  dirty=true
}
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{tip.textContent='当前浏览器不支持全屏'}
}
if(!document.fullscreenEnabled)$('#full').style.display='none'
document.onfullscreenchange=()=>$('#full').title=document.fullscreenElement?'退出全屏':'全屏'
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key.toLowerCase()==='r')$('#reset').click()
  if(e.key==='Escape')demo(false)
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-.1:.1;dirty=true}
})

function tension(){
  if(cloth.grab){
    const {start,target,id}=cloth.grab
    const dx=target[0]-start[0]
    const reach=Math.hypot(dx,target[1]-start[1],target[2]-start[2])
    const k=id*3
    const moved=Math.hypot(cloth.p[k]-start[0],cloth.p[k+1]-start[1],cloth.p[k+2]-start[2])
    return {amount:.68*reach+.32*moved,side:start[0]+.26*dx,height:start[1],dx}
  }
  if(drag?.type==='yarn'){
    const {thread,at,offset}=drag
    const a=thread.a*3,b=thread.b*3
    const sample=i=>cloth.rest[a+i]*(1-at)+cloth.rest[b+i]*at
    return {amount:offset.length()*1.41,side:sample(0),height:sample(1),dx:offset.x}
  }
  return null
}

let last=0,acc=0
canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
function frame(now){
  const elapsed=min(.12,(now-last)/1000),dt=min(.04,elapsed);last=now
  if(autoStart!==null)animateDemo(now)
  if(cloth.grab||drag?.type==='yarn')awake=1.8
  if(awake>0){
    const broken=cloth.broken
    acc+=dt
    while(acc>=1/120){cloth.step();acc-=1/120}
    if(cloth.broken>broken)motion.snap(cloth.grab?.start[0]??0,.42)
    awake-=dt;dirty=true
  }
  const load=tension()
  if(load)load.amount*=settings.response
  if(motion.step(elapsed,load)){
    rig.pose(motion.values,motion.middle,motion.tips);dirty=true
  }
  if(dirty)render()
  requestAnimationFrame(frame)
}
document.querySelectorAll('.samples button')[['pearl','rose','blue','ink'].indexOf(settings.swatch)].click()
reset();hint();render();loading.remove();requestAnimationFrame(frame)
