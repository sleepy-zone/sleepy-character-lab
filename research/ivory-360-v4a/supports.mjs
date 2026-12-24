// Pixel calibration of the heel axes at the native 400x960 output.
// Each track stores frame, floor x/y and the offset of the shaft at its root.
// Only the region below the shoe's arch is rendered. Keep the original toe,
// instep, trim and the shoe body from the video, including their occlusions.
const tracks=[
  // At 45 degrees the two heels coincide. Paint the distant one first.
  {keys:[[24,229,912,-1],[36,238,907,-1],[48,254,914,-1]],side:1,fade:[24,26,36,44],style:'back'},
  {keys:[[24,229,912,-1],[27,217,913,-1],[30,211,916,-.5],[32,205.5,917,-.5],[36,194,918,-1],[48,175.5,922,-1],[60,169,927,0]],side:1,fade:[24,27,46,51],style:'near'},
  // Back of the turntable. The screen-right shoe moves to the front.
  {keys:[[96,168,924,-1.7],[108,171,919,-1.5]],fade:[96,99,104,108],style:'rearLeft'},
  {keys:[[96,222,929,-1],[100,209.5,929,2.2],[103,198,930,3.6],[106,187,930,1.3],[108,179,930,-1.1]],fade:[96,99,106,108],style:'rearRight'},
  // Far heel emerges from behind the front strap.
  {keys:[[144,197,923,-1],[156,214,922,-1.4]],side:-1,fade:[145,151,153,156],style:'hidden'},
  // Both shafts disappear progressively behind the fluffy uppers.
  {keys:[[168,135.3,913,-.6],[173,143.5,912,1],[180,161,908,-1]],side:-1,fade:[168,170,176,179],style:'frontLeft'},
  {keys:[[168,223,919,-1.6],[173,229,917,-1.3],[180,246,918,-1.3]],side:-1,fade:[168,170,175,179],style:'frontRight'}
]
const clamp=t=>Math.min(1,Math.max(0,t))
const lerp=(a,b,t)=>a+(b-a)*t
const ramp=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function params(track,f){
  const k=track.keys.findIndex(p=>p[0]>=f)
  if(k<=0)return null
  const a=track.keys[k-1],b=track.keys[k]
  return a.map((v,i)=>lerp(v,b[i],(f-a[0])/(b[0]-a[0])))
}
function render(frame,f,track){
  const {style,side,fade:[a,b,c,d]}=track
  const visibility=ramp(a,b,f)*ramp(d,c,f)
  if(!visibility)return
  const [,x0,y0,skew]=params(track,f)
  const rear=!side
  const right=style==='rearRight'
  const close=style==='near'
  const late=style.startsWith('front')
  const root=rear?878:late?873:style==='hidden'?880:869
  const start=rear?864:root-4
  const fadeIn=rear?14:12
  const width=rear?2.51:late?2.42:2.68
  for(let y=start;y<y0+3;y++){
    const above=y0-y
    const h=clamp(above/(y0-root))
    const xCenter=x0+skew*(right?h:h*h)
    const radius=width+(rear?2.8:1.28)*h**5
    if(right&&y>=875&&y<=922){
      // A transient ivory streak appears on the tan bottom of the nearer
      // shoe when its heel crosses the other shoe. Render only the exposed
      // strip of the sole, under the foreground heel, inside its measured rim.
      const v=ramp(875,886,y)*ramp(923,915,y)*ramp(96,101,f)*ramp(108,106,f)
      const span=4+9*ramp(96,104,f)
      for(let x=Math.floor(xCenter+1);x<=xCenter+span;x++){
        const p=(y*400+x)*3
        const opacity=v*ramp(span,span-2,x-xCenter)*ramp(162,197,frame[p+1])
        const brown=[192,158,127]
        for(let ch=0;ch<3;ch++)frame[p+ch]=Math.round(lerp(frame[p+ch],brown[ch],opacity))
      }
    }
    const shade=rear?230:late?206:215
    const mix=visibility*ramp(start,start+fadeIn,y)
    for(let x=Math.floor(xCenter-radius-1);x<=xCenter+radius+1;x++){
      const u=x-xCenter
      const coverage=ramp(-1.25,1.25,radius-Math.abs(u))*ramp(-1.42,.42,above)
      if(coverage<=0)continue
      const index=(y*400+x)*3
      let amount=mix*coverage*(right ? .99 : (rear||close) ? .87 : .94)
      if(late||style==='hidden'){
        // The tip is hidden before the top, by the toe in front of it.
        const fur=late?ramp(176,179,f)*ramp(876,903,y):ramp(151,145,f)*ramp(882,895,y)
        amount*=1-fur
      }
      const z=u/radius
      const inner=ramp(-.27,.45,-(side||1)*z)
      const dark=rear?9*z*z+4*h:inner*(late?36:close?73:58)+6*z*z
      const tip=ramp(3.75,1.2,above)
      const light=lerp(shade-dark+12*(1-inner)*(1-z*z),rear?121:112,tip)
      const warmth=rear?9:12+inner*14
      const rgb=[light+lerp(warmth,30,tip),light,light-lerp(warmth*.94,24,tip)]
      for(let ch=0;ch<3;ch++)frame[index+ch]=Math.round(lerp(frame[index+ch],rgb[ch],amount))
    }
  }
}
export function supports(frame,f){
  if(f%12===0)return
  for(const track of tracks)render(frame,f,track)
}
