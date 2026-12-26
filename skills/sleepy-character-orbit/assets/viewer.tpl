<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>@@NAME@@ · 360° / V4-A.6</title>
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
.brand span{max-width:30vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-left:1px solid #45312744;padding-left:17px;margin-left:3px;color:#665c57}
header nav{gap:10px;pointer-events:auto}
header button, .zoom,footer{border-radius:40px;border:1px solid #6953491c;box-shadow:0 2px 4px #50362704,0 6px 22px #50362708;background:var(--glass);backdrop-filter:blur(14px)}
header button{height:40px;padding:0 16px;font-size:13px;font-weight:500}
#expand{width:40px;padding:0}
#shot{position:absolute;left:50%;transform-origin:50% 50%;mix-blend-mode:multiply;pointer-events:none}
#floor{position:absolute;left:50%;top:calc(var(--top) + var(--size)*.986);width:calc(var(--size)*.64);height:calc(var(--size)*.092);transform:translate(-50%,-50%);pointer-events:none}
#floor:before{content:'';position:absolute;inset:31% 0 -5%;background:radial-gradient(ellipse,#6847392e,transparent 64%)}
#orbit{width:100%;height:100%;overflow:visible;stroke-width:1.25;stroke:#8c726c65}
#dot{fill:var(--wine);stroke:white;stroke-width:2}
.label{position:absolute;left:8vw;bottom:calc(56% - 70px);pointer-events:none}
small{display:flex;align-items:center;gap:10px;color:var(--wine);font:600 10px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:2.4px}
small:before{content:"";width:24px;height:1px;background:currentColor}
h1{max-width:24vw;overflow-wrap:anywhere;margin:15px 0 12px -.04em;font:italic 400 clamp(36px,4.6vw,72px)/1 'Baskerville','Times New Roman',serif;letter-spacing:-.045em}
.label p{max-width:23vw;overflow-wrap:anywhere;margin:0;color:#665b55;font-size:13px;letter-spacing:.17em}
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
@media(max-width:880px){.tip{display:none}.label{left:5vw}#angle{left:4vw}}
@media(max-width:740px),(max-aspect-ratio:4/5){
:root{--size:min(68dvh,158vw);--bottom:max(22px,env(safe-area-inset-bottom),3dvh);--top:calc(47dvh - var(--size)*.5)}
header{left:5vw;right:5vw;top:max(18px,env(safe-area-inset-top))}.brand{gap:6px}.brand b{font-size:14px}.label p,.label small,.sep{display:none}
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
#shot{height:var(--height);width:calc(var(--height) * var(--aspect));top:calc(var(--top) - (var(--height) - var(--size)) / 2)}

.scrub{position:absolute;left:8vw;top:calc(44% + 104px);width:min(21vw,265px);color:#81736b}
.scrub div{display:flex;justify-content:space-between;margin:2px -7px}
.scrub button{padding:7px;font-size:11px;border-radius:9px}
#seek{appearance:none;margin:0;width:100%;height:24px;cursor:ew-resize;background:transparent;touch-action:none}
#seek::-webkit-slider-runnable-track{height:3px;background:linear-gradient(to right,var(--wine) var(--progress,0%),#dcd3cd 0);border-radius:2px}
#seek::-webkit-slider-thumb{appearance:none;width:14px;height:14px;border-radius:50%;background:var(--wine);margin-top:-5px;border:2px solid #fffcf9;box-shadow:0 0 0 1px #8e354866}
#seek::-moz-range-thumb{background:var(--wine);border:2px solid white;border-radius:50%}
#seek::-moz-range-track{height:3px;background:#dcd3cd}
#app.closeup .scrub,#app.closeup .label{display:none}
#app.closeup #floor{opacity:0}
@media(max-width:1020px){.tip{display:none}.scrub{left:5vw}.label{left:5vw}}
@media(max-width:800px),(max-aspect-ratio:4/5),(max-height:540px){.scrub,.label{display:none}}
@media(max-width:740px){.tip{display:flex}footer button:not(#play) svg,footer .sep{display:none}footer button,#play{padding:0 1.8vw}header button{padding:0 10px;font-size:12px}header nav{gap:5px}.brand svg{width:29px}.brand b{letter-spacing:2px;font-size:13px}}
@media(max-width:365px){#expand,#play svg{display:none}}


#shot{--aspect:@@ASPECT@@;--height:calc(var(--size) * 1.0666667)}
#shot video,#shot img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#shot.still video{opacity:0}
header button[aria-pressed=true]{color:white;background:var(--wine)}
@media(max-width:540px){header nav{gap:4px}.brand{gap:5px}header button{padding:0 8px}}
@media(max-width:395px){.brand b{display:none}}
@media(max-width:560px){.brand span{display:none}}
</style>
<div id="app">
 <main id="stage" tabindex="0" aria-label="360° 角色视图。左右拖动或按左右方向键旋转，滚轮缩放，空格键自动旋转。">
  <div id="floor"><svg id="orbit" viewBox="0 0 600 86"><path d="M210 3 A298 42 0 1 0 390 3"/><circle id="dot" cx="300" cy="85" r="6.5"/></svg></div>
  <div id="shot">
   <video muted playsinline loop preload="auto" disablepictureinpicture src="data:video/mp4;base64,@@VIDEO@@"></video>
   <img hidden data-frame="0" alt="" src="data:image/png;base64,@@FRONT@@">
   <img hidden data-frame="192" alt="" src="data:image/png;base64,@@BACK@@">
  </div>
 </main>
 <header>
  <div class="brand"><svg viewBox="0 0 40 36"><ellipse cx="20" cy="18" rx="18" ry="8" transform="rotate(-34 20 18)"/><ellipse cx="20" cy="18" rx="18" ry="8" transform="rotate(34 20 18)"/><circle cx="20" cy="18" r="3" fill="currentColor" stroke="none"/></svg><b>ORBIT</b><span>@@NAME@@ · V4-A.6</span></div>
  <nav aria-label="播放速度"><button data-rate="0.25" aria-pressed="false">0.25×</button><button data-rate="0.5" aria-pressed="false">0.5×</button><button data-rate="1" aria-pressed="true">1×</button>
  <button id="expand" title="全屏" aria-label="全屏"><svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button></nav>
 </header>
 <div class="label"><small>ORBIT STUDY · V4-A.6</small><h1>@@NAME@@</h1><p>@@CAPTION@@</p></div>
 <section class="scrub"><input id="seek" type="range" aria-label="旋转角度" min="0" max="383" value="0"><div><button data-view="0">正面</button><button data-view="90">90°</button><button data-view="180">背面</button><button data-view="270">270°</button><button data-view="360">360°</button></div></section><div id="angle"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" stroke="#a99f98" stroke-width="3" stroke-dasharray="1.15 5.919"/><circle cx="22" cy="22" r="2.2" fill="#8e3548" stroke="none"/><path id="needle" stroke="#8e3548" stroke-width="2.4" d="M22 9V2"/></svg><div><b id="deg">0°</b><span id="side">正面</span></div></div>
 <div class="zoom"><button id="plus" aria-label="放大" title="放大"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button><button id="pct" title="恢复全身">100%</button><button id="minus" aria-label="缩小" title="缩小"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button></div>
 <footer>
  <button id="play" aria-pressed="false"><svg viewBox="0 0 20 20"><path d="M5 3Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z"/></svg><span>自动旋转</span></button>
  <button id="face"><svg viewBox="0 0 24 24"><path d="M4 9V5h4m8 0h4v4M4 15v4h4m8 0h4v-4M9 10v1m6-1v1m-6 3q3 3 6 0"/></svg>面部</button>
  <button id="shoe"><svg viewBox="0 0 24 24"><path d="M3 18v-6L5 6q3 1 5 5l6 4 5 1v2h-7l-8-6-1 6Z"/></svg>鞋履</button><button id="back"><svg viewBox="0 0 24 24"><path d="M9 10 6 7 9 4M6 7c10-2 16 1 16 5 0 3-5 5-10 5S2 15 2 12"/><path d="M12 14v6"/></svg>背面</button>
  <i class="sep"></i><button id="reset"><svg viewBox="0 0 24 24"><path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/></svg>复位</button>
 </footer>
 <div class="tip"><svg viewBox="0 0 24 24"><path d="M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4"/></svg>左右拖动旋转</div>
</div>
<script>
@@PLAYER@@
</script></html>
