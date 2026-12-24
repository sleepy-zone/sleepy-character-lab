<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Ivory · 360° 角色预览 · 1.1</title>
<style>
:root{--wine:#8e3548;--ink:#352f2c;--hair:#51464024;--size:min(76dvh,106vw);--bottom:max(25px,4.2dvh);--top:calc(50dvh - var(--size)*.5 - 3dvh);--glass:#fffdfbe6}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{overscroll-behavior:none;margin:0;overflow:hidden;user-select:none;-webkit-user-select:none;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft Yahei",sans-serif;color:var(--ink);background:#f5f2ee}
button{display:inline-flex;justify-content:center;align-items:center;gap:8px;white-space:nowrap;cursor:pointer;font:inherit;color:inherit;border:none;background:none;padding:0;transition:background-color .2s,color .2s}
button:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--wine);outline-offset:4px}
button:hover{background:#8e354811;color:var(--wine)}
button:active{transform:scale(.97)}
[hidden]{display:none}button:disabled{opacity:.35;cursor:default}
svg{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;width:19px;height:19px;flex-shrink:0}
#app{position:relative;isolation:isolate;width:100vw;height:100dvh;overflow:hidden;background:radial-gradient(ellipse at 50% 43%,#fffefa 0%,#faf8f5 38%,#f2efeb 75%,#eae6e1)}
#stage{position:absolute;inset:0;touch-action:none;cursor:grab;outline-offset:-4px;overflow:hidden}
#stage.grab{cursor:grabbing}
header{position:absolute;top:max(env(safe-area-inset-top),3.6dvh);left:3.7vw;right:3.7vw;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
.brand,header nav{display:flex;align-items:center}
.brand{gap:11px;font-weight:550;font-size:12px;letter-spacing:2px}
.brand svg{height:32px;width:36px;color:var(--wine);stroke-width:1.45}
.brand b{font-size:16px;letter-spacing:3.6px;font-weight:600}
.brand span{border-left:1px solid #45312744;padding-left:17px;margin-left:3px;color:#665c57}
header nav{gap:10px;pointer-events:auto}
header button, .zoom,footer{border-radius:40px;border:1px solid #6953491c;box-shadow:0 2px 4px #50362704,0 6px 22px #50362708;background:var(--glass);backdrop-filter:blur(14px)}
header button{height:40px;padding:0 16px;font-size:13px;font-weight:500}
#expand{width:40px;padding:0}
#stage canvas{display:block;width:100%;height:100%;transform-origin:50% 1.9230769%}#shot{position:absolute;height:calc(var(--size)*1.04);width:calc(var(--size)*.54);left:50%;top:calc(var(--top) - var(--size)*.02);transform-origin:50% 0;mix-blend-mode:multiply;pointer-events:none}
#floor{position:absolute;left:50%;top:calc(var(--top) + var(--size)*.986);width:calc(var(--size)*.64);height:calc(var(--size)*.092);transform:translate(-50%,-50%);pointer-events:none}
#floor:before{content:'';position:absolute;inset:31% 0 -5%;background:radial-gradient(ellipse,#6847392e,transparent 64%)}
#orbit{width:100%;height:100%;overflow:visible;stroke-width:1.25;stroke:#8c726c65}
#dot{fill:var(--wine);stroke:white;stroke-width:2}
.label{position:absolute;left:8vw;top:44%;transform:translateY(-50%);pointer-events:none}
small{display:flex;align-items:center;gap:10px;color:var(--wine);font:600 10px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:2.4px}
small:before{content:"";width:24px;height:1px;background:currentColor}
h1{margin:15px 0 12px -.04em;font:italic 400 clamp(54px,5.4vw,86px)/1 'Baskerville','Times New Roman',serif;letter-spacing:-.045em}
.label p{margin:0;color:#665b55;font-size:13px;letter-spacing:.17em}
#angle{display:flex;align-items:center;position:absolute;left:3.9vw;bottom:calc(var(--bottom) + 11px);gap:13px;font-size:12px;color:#6d635c;letter-spacing:.08em}
#angle svg{width:40px;height:40px}
#angle b{display:block;font:500 17px/1.4 ui-monospace,monospace;letter-spacing:0;color:var(--ink);font-variant-numeric:tabular-nums}
#angle span{font-size:11px}
.zoom{position:absolute;top:47%;right:3.7vw;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px;width:49px}
.zoom button{width:39px;height:39px;border-radius:50%}
#pct{font-size:11px;font-weight:550;font-variant-numeric:tabular-nums}
footer{display:flex;align-items:center;position:absolute;left:50%;transform:translateX(-50%);bottom:var(--bottom);padding:7px;gap:3px;box-shadow:0 8px 30px #43271910,0 2px 6px #44271506}
footer button{height:45px;padding:0 18px;border-radius:30px;font-size:14px;font-weight:500}
footer button.on{background:#f7eaec;color:var(--wine)}
#play{background:var(--wine);color:white;padding:0 21px}
#play:hover{background:#74273a}
#play svg{width:16px;height:16px;stroke:none;fill:currentColor}
.sep{height:19px;width:1px;background:var(--hair);margin:0 4px}
.tip{position:absolute;right:3.7vw;bottom:calc(var(--bottom) + 22px);display:flex;align-items:center;gap:8px;font-size:12px;color:#71655e;pointer-events:none}
.tip svg{width:21px}
dialog{border:1px solid white;padding:0;background:#fffcf8;color:var(--ink);border-radius:22px;box-shadow:0 15px 100px #43271926;max-width:min(90vw,64dvh);overflow:hidden}
dialog::backdrop{background:#2c1f1b55;backdrop-filter:blur(10px)}
dialog img{width:100%;max-height:78dvh;object-fit:contain;display:block}
dialog div{display:flex;align-items:center;justify-content:space-between;padding:8px 12px 8px 22px;font-size:14px}
dialog button{width:36px;height:36px;border-radius:50%}
@media(max-width:880px){.tip{display:none}.label{left:5vw}#angle{left:4vw}}
@media(max-width:740px),(max-aspect-ratio:4/5){
:root{--size:min(68dvh,158vw);--bottom:max(22px,env(safe-area-inset-bottom),3dvh);--top:calc(47dvh - var(--size)*.5)}
header{left:5vw;right:5vw;top:max(18px,env(safe-area-inset-top))}.brand{gap:6px}.brand b{font-size:14px}.brand span,.label p,.label small,.sep{display:none}
.label{display:none}
header button{padding:0 12px;height:36px}#expand{width:36px}
.zoom{right:3.5vw;width:40px}.zoom button{width:32px;height:32px}
#angle{bottom:calc(var(--bottom) + 66px);left:6vw;gap:7px}
#angle svg{width:30px;height:30px}#angle b{font-size:13px}#angle span{font-size:10px}
.tip{display:flex;font-size:11px;bottom:calc(var(--bottom) + 73px);right:6vw}
footer{gap:1px;width:min(94vw,430px);padding:5px;justify-content:space-between}footer button,#play{gap:5px;font-size:clamp(12px,3.4vw,14px);padding:0 2.5vw;height:42px}footer button{padding:0 min(2.3vw,12px)}footer svg{width:17px}#play{padding:0 min(3.5vw,17px)}
}
@media(max-height:760px){:root{--size:min(69dvh,150vw);--top:calc(45dvh - var(--size)*.5);--bottom:2.5dvh}}
@media(max-height:540px){:root{--size:66dvh;--top:8dvh}footer{padding:4px;width:max-content}footer button,#play{height:34px;padding:0 12px;font-size:12px}.label,.tip,.brand span{display:none}#angle{bottom:22dvh}header{top:12px}}
@media(max-width:355px){footer button svg:not(#play svg){display:none}}
</style>
<div id="app">
 <main id="stage" tabindex="0" aria-label="360° 角色视图。左右拖动或按左右方向键旋转，滚轮缩放，空格键自动旋转。">
  <div id="floor"><svg id="orbit" viewBox="0 0 600 86"><path d="M210 3 A298 42 0 1 0 390 3"/><circle id="dot" cx="300" cy="85" r="6.5"/></svg></div>
  <div id="shot"><canvas width="972" height="1872"></canvas></div>
 </main>
 <header>
  <div class="brand"><svg viewBox="0 0 40 36"><ellipse cx="20" cy="18" rx="18" ry="8" transform="rotate(-34 20 18)"/><ellipse cx="20" cy="18" rx="18" ry="8" transform="rotate(34 20 18)"/><circle cx="20" cy="18" r="3" fill="currentColor" stroke="none"/></svg><b>ORBIT</b><span>360° 角色预览</span></div>
  <nav><button id="source"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="m3.5 17 4-4 4 4 5-6 4.5 5"/></svg>参考图</button>
  <button id="expand" title="全屏" aria-label="全屏"><svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button></nav>
 </header>
 <div class="label"><small>LOOK 01</small><h1>Ivory</h1><p>象牙白 · 绒饰短裙</p></div>
 <div id="angle"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" stroke="#a99f98" stroke-width="3" stroke-dasharray="1.15 5.919"/><circle cx="22" cy="22" r="2.2" fill="#8e3548" stroke="none"/><path id="needle" stroke="#8e3548" stroke-width="2.4" d="M22 9V2"/></svg><div><b id="deg">0°</b><span id="side">正面</span></div></div>
 <div class="zoom"><button id="plus" aria-label="放大" title="放大"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button><button id="pct" title="恢复全身">100%</button><button id="minus" aria-label="缩小" title="缩小"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button></div>
 <footer>
  <button id="play" aria-pressed="false"><svg viewBox="0 0 20 20"><path d="M5 3Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z"/></svg><span>自动旋转</span></button>
  <button id="face"><svg viewBox="0 0 24 24"><path d="M4 9V5h4m8 0h4v4M4 15v4h4m8 0h4v-4M9 10v1m6-1v1m-6 3q3 3 6 0"/></svg>面部</button>
  <button id="back"><svg viewBox="0 0 24 24"><path d="M9 10 6 7 9 4M6 7c10-2 16 1 16 5 0 3-5 5-10 5S2 15 2 12"/><path d="M12 14v6"/></svg>背面</button>
  <i class="sep"></i><button id="reset"><svg viewBox="0 0 24 24"><path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/></svg>复位</button>
 </footer>
 <div class="tip"><svg viewBox="0 0 24 24"><path d="M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4"/></svg>左右拖动旋转</div>
 <dialog><img alt="原始白裙人物参考图" src="data:image/png;base64,@@REF@@"><div>原始参考图<button id="close" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div></dialog>
</div>
<script>
const $=s=>document.querySelector(s), stage=$('#stage'), canvas=$('#shot'), surface=$('canvas'), ctx=surface.getContext('2d')
const frames=@@FRAMES@@, sources=@@IMAGES@@
const sheets={}
const portrait=$('dialog img')
// The original photo and the studio extraction share one 1086 x 1448 coordinate system.
// Reveal the source portrait at its native position, inside the hairline silhouette.
const detail=document.createElement('canvas')
detail.width=1086; detail.height=1448
function preparePhoto(){
 const c=detail.getContext('2d')
 c.save()
 c.filter='blur(4px)'
 const mask=new Path2D('M459 139 C474 55 487 44 523 44 C560 44 578 80 600 132 L592 175 L593 223 L614 252 L665 264 L615 335 L475 322 L450 246 Q465 211 459 139 Z')
 c.fill(mask)
 c.restore()
 c.globalCompositeOperation='source-in'
 c.drawImage(portrait,0,0)
 if(index===0){index=-1;show(0)}
}
if(portrait.complete)queueMicrotask(preparePhoto)
else portrait.addEventListener('load',preparePhoto,{once:true})
const mod=n=>(n%16+16)%16, clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
let index=-1,z=1,pan=0,timer=0,gesture=null
const sides=['正面','斜前方','斜前方','斜前方','侧面','斜后方','斜后方','斜后方','背面','斜后方','斜后方','斜后方','侧面','斜前方','斜前方','斜前方']
// Match the apparent camera elevation of the source portrait across the four photo strips.
// Each turntable stop is its own photograph. No animation or tween between projections.
const hem=[.520,.536,.537,.541,.544,.542,.542,.538,.535,.554,.555,.556,.556,.553,.550,.546]
function calibrate(n){
 const p=hem[n],k=(p-.52)/(.48*p)
 const focal=2.25
 const pitch=Math.atan2(focal*k,1-k)
 const size=Math.hypot(1-k,focal*k)
 const distance=canvas.clientHeight*focal/1.04
 surface.style.transform=n===0?'none':'perspective('+distance+'px) rotateX('+pitch+'rad) scale('+size+')'
}
new ResizeObserver(()=>{if(index>=0)calibrate(index)}).observe(canvas)
function show(n){
 n=mod(Math.round(n))
 if(n===index)return
 const {key,l,r,mid,top,bottom,h}=frames[n]
 const img=sheets[key]
 if(!img?.naturalWidth)return
 index=n
 calibrate(n)
 surface.style.filter='brightness(1.009)'
 const scale=900/(bottom-top)
 ctx.setTransform(2,0,0,2,0,0)
 ctx.clearRect(0,0,486,936)
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,l,0,r-l,h,243+(l-mid)*scale,18-top*scale,(r-l)*scale,h*scale)
 if(n===0) ctx.drawImage(detail,243-mid*scale,18-top*scale,detail.width*scale,detail.height*scale)
 const deg=index*22.5,t=deg*Math.PI/180
 $('#deg').textContent=deg+'°'
 $('#side').textContent=sides[index]
 $('#needle').setAttribute('transform','rotate('+deg+' 22 22)')
 $('#dot').setAttribute('cx',300-298*Math.sin(t))
 $('#dot').setAttribute('cy',43+42*Math.cos(t))
 $('#back').classList.toggle('on',index===8)
 $('#face').classList.toggle('on',index===0&&z>=2.8&&pan===0)
}
function zoom(v,offset=pan,animate=true){
 z=clamp(Math.round(v*100)/100,1,3.5)
 pan=clamp(offset,0,Math.max(0,z-1))
 canvas.style.transition=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'transform .28s ease-out':'none'
 canvas.style.transform='translate(-50%,'+(-100*pan/1.04)+'%) scale('+z+')'
 $('#floor').style.opacity=z===1?'1':'0'
 $('#pct').textContent=Math.round(z*100)+'%'
 $('#plus').disabled=z>=3.5
 $('#minus').disabled=z<=1
 $('#face').classList.toggle('on',index===0&&z>=2.8&&pan===0)
}
function play(on){
 clearInterval(timer)
 timer=on?setInterval(()=>show(index+1),205):0
 $('#play span').textContent=on?'暂停旋转':'自动旋转'
 $('#play path').setAttribute('d',on?'M4 3h4v14H4ZM12 3h4v14h-4Z':'M5 3Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z')
 $('#play').setAttribute('aria-pressed',String(on))
}
function jump(n,v){play(false);show(n);zoom(v,0)}
$('#play').onclick=()=>play(!timer)
$('#face').onclick=()=>jump(0,$('#face').classList.contains('on')?1:3.4)
$('#back').onclick=()=>jump(8,1)
$('#reset').onclick=()=>jump(0,1)
$('#plus').onclick=()=>zoom(z+.25)
$('#minus').onclick=()=>zoom(z-.25)
$('#pct').onclick=()=>zoom(1)
stage.onpointerdown=e=>{
 if(e.button!==0||gesture||index<0)return
 play(false);stage.setPointerCapture(e.pointerId);stage.classList.add('grab')
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,start:index,pan}
}
stage.onpointermove=e=>{
 if(!gesture||gesture.id!==e.pointerId)return
 const step=clamp(innerWidth*.048,17,35)
 show(gesture.start+(gesture.x-e.clientX)/step)
 if(z>1)zoom(z,gesture.pan+(gesture.y-e.clientY)/(canvas.offsetHeight/1.04),false)
}
stage.onlostpointercapture=()=>{gesture=null;stage.classList.remove('grab')}
stage.onwheel=e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault()
 const diff=clamp(-e.deltaY*.002,-.22,.22)
 zoom(z+diff,pan+diff*clamp((e.clientY-canvas.offsetTop)/canvas.offsetHeight,0,1),false)
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture
stage.ondblclick=()=>zoom(z>1?1:2.25,0)
const dialog=$('dialog')
$('#source').onclick=()=>{play(false);dialog.showModal()}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
if(!document.fullscreenEnabled)$('#expand').hidden=true
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('#app').requestFullscreen()
document.onfullscreenchange=()=>{
 const full=!!document.fullscreenElement
 $('#expand').title=full?'退出全屏':'全屏'
 $('#expand').setAttribute('aria-label',$('#expand').title)
 $('#expand path').setAttribute('d',full?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
}
document.onkeydown=e=>{
 if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){play(false);show(index+(e.key==='ArrowRight'?1:-1))}
 else if(e.key==='Home')jump(0,1)
 else if(e.key===' '&&e.target.tagName!=='BUTTON')play(!timer)
 else if(['=','+','-'].includes(e.key))zoom(z+(e.key==='-'?-.25:.25))
 else return
 e.preventDefault()
}
document.onvisibilitychange=()=>{if(document.hidden)play(false)}
for(const [key,src] of Object.entries(sources)){
 const img=sheets[key]=new Image()
 img.onload=()=>{if(key==='f'&&index<0)show(0)}
 img.src='data:image/png;base64,'+src
}
zoom(1,0,false)
</script>
</html>
