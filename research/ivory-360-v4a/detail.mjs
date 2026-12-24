// Use temporal neighbours as detail references without averaging their edges.
// The ratio of high-band energy to local contrast is measured in overlapping
// horizontal bands. It is lower after repeated interpolation, even when the
// angle and the gross silhouette are accurate.
const W=400,H=960,rows=H/48
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const lerp=(a,b,u)=>a+(b-a)*u
export function levels(rgb){
  const a=new Float64Array(rows),b=a.slice()
  for(let y=2;y<H-2;y++){
    const k=Math.floor(y/48)
    for(let x=54;x<346;x++){
      const i=(W*y+x)*3+1
      if(rgb[i]>243)continue
      a[k]+=Math.min(40,Math.abs(4*rgb[i]-rgb[i-3]-rgb[i+3]-rgb[i-1200]-rgb[i+1200]))
      b[k]+=Math.min(80,Math.abs(rgb[i-3]-rgb[i+3])+Math.abs(rgb[i-1200]-rgb[i+1200]))
    }
  }
  return a.map((v,i)=>v/Math.max(b[i],1))
}
export function detail(rgb,reference,frame){
  const q=Math.floor(frame/12),t=frame/12-q
  const now=levels(rgb)
  const gains=now.map((v,k)=>{
    const target=lerp(reference[q][k],reference[(q+1)%16][k],t)
    return clamp((target/Math.max(.1,v)-1)*1.68+.032,0,.47)
  })
  const src=Buffer.from(rgb)
  for(let y=10;y<780;y++){
    const k=clamp(y/48-.5,0,rows-1.01),r=Math.floor(k)
    const gain=lerp(gains[r],gains[r+1],k-r)*(y<510?1:.42*clamp((780-y)/50,0,1))
    for(let x=54;x<346;x++){
      const i=(W*y+x)*3+1,c=src[i]
      if(c>249)continue
      const fine=c-(src[i-3]+src[i+3]+src[i+1200]+src[i-1200])*.25
      const mid=c-(src[i-6]+src[i+6]+src[i+2400]+src[i-2400])*.25
      const value=clamp(gain*(.93*fine+.51*mid),-6,6)
      for(let j=i-1;j<=i+1;j++)rgb[j]=clamp(Math.round(src[j]+value),0,255)
    }
  }
}
