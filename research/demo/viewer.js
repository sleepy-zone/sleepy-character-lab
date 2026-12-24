// Standalone public viewer. The two video tracks contain rendered frames only.
const $=s=>document.querySelector(s)
const stage=$('#stage'),shot=$('#shot'),seek=$('#seek')
const clips=[...shot.querySelectorAll('video')]
const buttons=[$('#first'),$('#fine')]
const wrap=(x,n)=>(x%n+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
let clip=clips[1],count=384,angle=0,z=1,focus=.5,drag=null,timer=0
function update(i){
  const a=360*i/count,r=a*Math.PI/180
  $('#deg').textContent=Number(a.toFixed(1))+'°'
  const name=['正面','斜前方','侧面','斜后方','背面','斜后方','侧面','斜前方'][Math.round(a/45)%8]
  $('#side').textContent=name+' · '+(i+1)+' / '+count
  $('#needle').setAttribute('transform','rotate('+a+' 22 22)')
  $('#dot').setAttribute('cx',300-298*Math.sin(r))
  $('#dot').setAttribute('cy',43+42*Math.cos(r))
  $('#back').classList.toggle('on',i===count/2)
  seek.value=i
  seek.setAttribute('aria-valuetext',a.toFixed(1)+'°')
  seek.style.setProperty('--progress',i/(count-1)*100+'%')
}
function show(a){
  angle=wrap(a,360)
  const i=wrap(Math.round(angle*count/360),count)
  if(clip.readyState>=1)clip.currentTime=(i+.05)*clip.duration/count
  update(i)
}
function zoom(value,center=focus){
  z=clamp(value,1,3.5)
  focus=z===1?.5:clamp(center,.5/z,1-.5/z)
  shot.style.transform='translate(-50%,'+(-100*(focus-.5)*z)+'%) scale('+z+')'
  $('#pct').textContent=Math.round(z*100)+'%'
  $('#minus').disabled=z===1
  $('#plus').disabled=z===3.5
  $('#app').classList.toggle('closeup',z>1.2)
  $('#face').classList.toggle('on',z>2&&focus<.32)
  $('#shoe').classList.toggle('on',z>2&&focus>.68)
}
function playback(){
  cancelAnimationFrame(timer)
  const active=!clip.paused
  $('#play span').textContent=active?'暂停旋转':'自动旋转'
  $('#play').setAttribute('aria-pressed',String(active))
  $('#play path').setAttribute('d',active?'M4 3h4v14H4ZM12 3h4v14h-4Z':'M5 3Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z')
  if(active)tick()
}
function tick(){
  if(clip.paused)return
  if(clip.duration){
    const i=Math.min(count-1,Math.floor(count*clip.currentTime/clip.duration))
    angle=i*360/count
    update(i)
  }
  timer=requestAnimationFrame(tick)
}
function play(on){
  if(on)clip.play().catch(e=>{if(e.name!=='AbortError')$('#side').textContent='请使用支持 H.264 的浏览器'})
  else clip.pause()
  playback()
}
function go(a,scale=1,y=.5){play(false);zoom(scale,y);show(a)}
for(const [i,video] of clips.entries()){
  video.muted=true
  video.onloadedmetadata=()=>{if(video===clip&&clip.paused)show(angle)}
  video.onpause=video.onplay=()=>{if(video===clip)playback()}
  video.onerror=()=>{if(video===clip)$('#side').textContent='视频加载失败'}
  buttons[i].onclick=()=>{
    if(video===clip)return
    const resume=!clip.paused
    play(false)
    clip.hidden=true
    clip=video
    count=i?384:16
    seek.max=count-1
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)))
    show(angle)
    clip.hidden=false
    if(resume)play(true)
  }
}
$('#play').onclick=()=>play(clip.paused)
$('#reset').onclick=()=>go(0)
$('#back').onclick=()=>go(180)
$('#face').onclick=()=>go(0,3.4,.15)
$('#shoe').onclick=()=>go(angle,Math.min(3.45,1.1+innerWidth/innerHeight*3.2),.94)
$('#minus').onclick=()=>zoom(z-.25)
$('#plus').onclick=()=>zoom(z+.25)
$('#pct').onclick=()=>zoom(1)
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>go(+b.dataset.view)
seek.oninput=()=>{play(false);show(+seek.value*360/count)}
stage.onpointerdown=e=>{
  if(e.button!==0||drag)return
  play(false)
  stage.setPointerCapture(e.pointerId)
  stage.classList.add('grab')
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,focus}
}
stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY
  if(z>1&&!drag.axis){
    if(Math.max(Math.abs(dx),Math.abs(dy))<6)return
    drag.axis=Math.abs(dy)>1.3*Math.abs(dx)?'pan':'rotate'
  }
  if(drag.axis==='pan')zoom(z,drag.focus+dy/(shot.offsetHeight*z))
  else show(drag.angle+dx*360/Math.min(innerWidth*1.55,860))
}
stage.onlostpointercapture=()=>{drag=null;stage.classList.remove('grab')}
stage.onwheel=e=>{
  if(e.metaKey||e.ctrlKey)return
  e.preventDefault()
  const next=clamp(z+clamp(-e.deltaY*.002,-.28,.28),1,3.5)
  zoom(next,focus+((e.clientY-shot.offsetTop)/shot.offsetHeight-.5)*(1/z-1/next))
}
stage.ondblclick=e=>zoom(z>1?1:2.35,(e.clientY-shot.offsetTop)/shot.offsetHeight)
$('#expand').hidden=!document.fullscreenEnabled
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#app').requestFullscreen()
document.onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target===seek)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    play(false)
    show((Math.round(angle*count/360)+(e.key==='ArrowLeft'?-1:1))*360/count)
  }else if(e.key==='Home')go(0)
  else if(e.key===' '&&e.target.tagName!=='BUTTON')play(clip.paused)
  else if(['+','=','-'].includes(e.key))zoom(z+(e.key==='-'?-.25:.25))
  else return
  e.preventDefault()
}
let resumeOnReturn=false
document.onvisibilitychange=()=>{
  if(document.hidden){
    resumeOnReturn=!clip.paused
    play(false)
  }else if(resumeOnReturn){
    resumeOnReturn=false
    play(true)
  }
}
go(0)
