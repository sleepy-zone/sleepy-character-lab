const $=s=>document.querySelector(s)
const stage=$('#stage'),shot=$('#shot'),screenCanvas=$('canvas'),context=screenCanvas.getContext('2d',{alpha:false})
const {width,height,frames,video}=sequence, app=$('#app')
let N=frames.length
const wrap=(n,m=N)=>((n%m)+m)%m,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
shot.style.setProperty('--aspect',width/height)
shot.style.setProperty('--height',video?'var(--size)':'calc(var(--size) * 1.0666667)')
const cache=new Map(), maxImages=clamp(Math.floor(72000000/(width*height*4)),9,52)
let wanted=-1, shown=-1, coarse=false, yaw=0, auto=false, timer=0, lastStep=-1, startTime=0, startAngle=0, drag=null, z=1, focus=.5
const seek=$('#seek'), mode=$('#mode'), defaultMode=mode.textContent
let compare=false
function load(i){
  const source=compare?sequence.original:frames
  if(cache.has(i)){
    const entry=cache.get(i)
    cache.delete(i);cache.set(i,entry)
    return entry
  }
  const img=new Image()
  const item={img,ready:false}
  cache.set(i,item)
  img.onload=()=>{
    item.ready=true
    if(cache.get(i)===item&&wanted===i)display(i,img)
  }
  img.onerror=()=>{if(cache.get(i)!==item)return;cache.delete(i);if(wanted===i){play(false);$('#side').textContent='帧加载失败'}}
  img.src='data:image/jpeg;base64,'+(source[i]||frames[i])
  while(cache.size>maxImages)cache.delete(cache.keys().next().value)
  return item
}
// V1.1's studio frame and original portrait share the same coordinates.
// Use their native detail at the front stop when magnified.
const front=document.createElement('canvas')
front.style.cssText='position:absolute;inset:0;filter:brightness(1.009)'
front.hidden=true
function frontDetail(){
  // Never flash the higher-resolution still while crossing the loop seam.
  const moving=sequence.fine&&(auto||drag?.axis==='rotate'||seek.matches(':active'))
  front.hidden=!(front.dataset.ready&&shown===0&&z>1.25&&!moving)
}
async function prepare(){
  const photo=$('dialog img'),studio=new Image()
  studio.src='data:image/png;base64,'+sequence.studio
  await Promise.all([photo.decode(),studio.decode()])
  const s=2*900/1384, x=400-526*s, y=960-717*s
  front.width=800;front.height=1920
  const ctx=front.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,800,1920)
  ctx.setTransform(s,0,0,s,x,y)
  ctx.drawImage(studio,0,0)
  const matte=document.createElement('canvas')
  matte.width=1086;matte.height=1448
  const m=matte.getContext('2d')
  m.filter='blur(4px)'
  m.fill(new Path2D('M459 139 C474 55 487 44 523 44 C560 44 578 80 600 132 L592 175 L593 223 L614 252 L665 264 L615 335 L475 322 L450 246 Q465 211 459 139 Z'))
  m.filter='none'
  m.globalCompositeOperation='source-in'
  m.drawImage(photo,0,0)
  ctx.drawImage(matte,0,0)
  front.dataset.ready='1'
  shot.append(front)
  frontDetail()
}
if(sequence.studio)prepare().catch(()=>front.remove())
function display(i,img){
  // A late decode from a previous drag cannot move the camera backwards.
  if(i!==wanted||shown===i)return
  shown=i;frontDetail()
  context.drawImage(img,0,0,width,height)
  const a=360*i/N, r=a*Math.PI/180
  $('#deg').textContent=Number(a.toFixed(1))+'°'
  const label=['正面','斜前方','侧面','斜后方','背面','斜后方','侧面','斜前方'][Math.round(a/45)%8]
  $('#side').textContent=label+' · '+(i+1)+' / '+N
  $('#needle').setAttribute('transform','rotate('+a+' 22 22)')
  $('#dot').setAttribute('cx',300-298*Math.sin(r))
  $('#dot').setAttribute('cy',43+42*Math.cos(r))
  $('#back').classList.toggle('on',Math.abs(a-180)<1)
  if(document.activeElement!==seek||!seek.matches(':active'))seek.value=i
  seek.style.setProperty('--progress',(i/(N-1)*100)+'%')
  seek.setAttribute('aria-valuetext',a.toFixed(1)+'°')
  screenCanvas.dataset.frame=i
}
function show(pos){
  const old=yaw
  yaw=pos
  const count=coarse?16:N
  const i=wrap(Math.round(Math.round(yaw*count/360)*N/count))
  if(i===wanted)return
  wanted=i
  const entry=load(i)
  if(entry.ready)display(i,entry.img)
  const dir=pos>=old?1:-1
  for(let k=1;k<=Math.min(5,(maxImages-1)/2);k++){
    for(const sign of [1,-1])load(wrap(i+Math.round(k*dir*sign*N/count)))
  }
}
function zoom(value,center=focus){
  z=clamp(value,1,3.5)
  frontDetail()
  focus=z===1?.5:clamp(center,.5/z,1-.5/z)
  const offset=100*(focus-.5)*z
  shot.style.transformOrigin='50% 50%'
  shot.style.transform='translate(-50%,'+(-offset)+'%) scale('+z+')'
  $('#pct').textContent=Math.round(z*100)+'%'
  $('#plus').disabled=z===3.5
  $('#minus').disabled=z===1
  app.classList.toggle('closeup',z>1.2)
  $('#face').classList.toggle('on',z>2&&focus<.32)
  $('#shoe').classList.toggle('on',z>2&&focus>.68)
}
// Absolute deadlines prevent cumulative drift. Some embedded browsers
// throttle animation-frame callbacks even when the tab reports visible.
function tick(){
  if(!auto)return
  const dt=8000/N
  const elapsed=performance.now()-startTime
  const due=Math.floor(elapsed/dt)
  // Recover one missed deadline over neighbouring refreshes. A long
  // suspension still jumps to the current angle instead of queuing work.
  const step=sequence.fine&&due===lastStep+2?lastStep+1:due
  lastStep=step
  show(startAngle+step*360/N)
  timer=setTimeout(tick,Math.max(sequence.fine?dt*.65:2,(step+1)*dt-elapsed+.5))
}
function play(on){
  clearTimeout(timer)
  auto=on
  frontDetail()
  $('#play span').textContent=on?'暂停旋转':'自动旋转'
  $('#play path').setAttribute('d',on?'M4 3h4v14H4ZM12 3h4v14h-4Z':'M5 3Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z')
  $('#play').setAttribute('aria-pressed',String(on))
  if(on){lastStep=-1;startTime=performance.now();startAngle=yaw;tick()}
}
function go(a,scale=1,y=.5){play(false);zoom(scale,y);show(a)}
mode.onclick=()=>{
  if(sequence.original){
    compare=!compare
    if(sequence.fine){
      N=compare?sequence.original.length:frames.length
      seek.max=N-1
      $('.brand span').textContent=(compare?sequence.prior:sequence.version)+'  /  '+N+' 帧'
    }
    cache.clear()
    wanted=shown=-1
    mode.setAttribute('aria-pressed',String(compare))
    mode.textContent=compare?(sequence.prior||'V4-A')+' 对照':defaultMode
    show(yaw)
    if(sequence.fine&&auto)play(true)
    return
  }
  coarse=!coarse
  mode.setAttribute('aria-pressed',String(coarse))
  mode.textContent=coarse?'16 帧 · 对照':defaultMode
  show(yaw)
}
$('#play').onclick=()=>play(!auto)
$('#face').onclick=()=>go(0,3.4,.15)
$('#shoe').onclick=()=>go(yaw,Math.min(3.45,1.1+innerWidth/innerHeight*3.2),.94)
$('#back').onclick=()=>go(180)
$('#reset').onclick=()=>go(0)
$('#pct').onclick=()=>zoom(1)
$('#plus').onclick=()=>zoom(z+.25)
$('#minus').onclick=()=>zoom(z-.25)
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>go(+b.dataset.view%360)
seek.oninput=()=>{play(false);show(+seek.value*360/N)}
seek.onchange=()=>{seek.value=wanted;frontDetail()}
seek.onpointerup=()=>requestAnimationFrame(frontDetail)
stage.onpointerdown=e=>{
  if(e.button!==0||drag)return
  play(false);stage.setPointerCapture(e.pointerId)
  stage.classList.add('grab')
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw,focus,axis:null}
}
stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY
  if(sequence.stable&&z>1){
    // Choose one axis per gesture. Small vertical hand movements during
    // rotation must not change the focus, even when direction reverses.
    if(!drag.axis){
      if(Math.abs(dx)>=6&&Math.abs(dy)<=1.3*Math.abs(dx))drag.axis='rotate'
      else if(Math.abs(dy)>=10&&Math.abs(dy)>1.3*Math.abs(dx))drag.axis='pan'
      else return
    }
    if(drag.axis==='pan'){
      zoom(z,drag.focus+(dy-clamp(dy,-8,8))/(shot.offsetHeight*z))
      return
    }
  }
  frontDetail()
  show(drag.angle+dx*360/Math.min(innerWidth*1.55,860))
  if(z>1&&!sequence.stable)zoom(z,drag.focus+dy/(shot.offsetHeight*z))
}
stage.onlostpointercapture=()=>{drag=null;frontDetail();stage.classList.remove('grab')}
stage.onwheel=e=>{
  if(e.metaKey||e.ctrlKey)return
  e.preventDefault()
  const diff=clamp(-e.deltaY*.002,-.28,.28)
  const next=clamp(z+diff,1,3.5)
  zoom(next,focus+((e.clientY-shot.offsetTop)/shot.offsetHeight-.5)*(1/z-1/next))
}
stage.ondblclick=e=>zoom(z>1?1:2.35,(e.clientY-shot.offsetTop)/shot.offsetHeight)
const dialog=$('dialog')
$('#source').onclick=()=>{play(false);dialog.showModal()}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
if(!document.fullscreenEnabled)$('#expand').hidden=true
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():app.requestFullscreen()
document.onkeydown=e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey||e.target===seek)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    play(false)
    const steps=coarse?16:N
    show((Math.round(yaw*steps/360)+(e.key==='ArrowLeft'?-1:1))*360/steps)
  }else if(e.key==='Home')go(0)
  else if(e.key===' '&&e.target.tagName!=='BUTTON')play(!auto)
  else if(['+','=','-'].includes(e.key))zoom(z+(e.key==='-'?-.25:.25))
  else return
  e.preventDefault()
}
document.onvisibilitychange=()=>{if(document.hidden)play(false)}
if(sequence.fine&&location.hash==='#profile')go(56.25,3.4,.15)
else if(sequence.fine&&location.hash==='#jaw')go(326.25,3.4,.15)
else if(sequence.stable&&location.hash==='#shoulder')go(180,2.4,.237)
else if(sequence.layered&&location.hash==='#ankle')go(sequence.toe?63.75:sequence.side?73.125:193.125,Math.min(3.45,1.1+innerWidth/innerHeight*3.2),.94)
else go(0)
