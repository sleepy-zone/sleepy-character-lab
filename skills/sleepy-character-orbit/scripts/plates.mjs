import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'

const H=960, SUBJECT=900
export const stops='a0 a1 a2 a3 a4 b1 b2 b3 b4 c3 c2 c1 d4 d3 d2 d1'.split(' ')
export function ff(args,input) {
  return execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args],{input,maxBuffer:96*1024*1024})
}
export function decode(file) {
  const buf=readFileSync(file)
  const codec=buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':
    buf[0]===255 && buf[1]===216?'mjpeg':buf.toString('ascii',8,12)==='WEBP'?'webp':null
  if(!codec)throw Error(file+' must be PNG, JPEG or WebP')
  // No file or network access from inside a supplied image.
  const args=['-protocol_whitelist','pipe','-f','image2pipe','-c:v',codec,'-i','pipe:0']
  const raw=ff([...args,'-frames:v','1','-pix_fmt','rgba','-f','image2pipe','-c:v','pam','-'],buf)
  const end=raw.indexOf('ENDHDR\n')+7
  const head=raw.toString('ascii',0,end)
  const w=Number(head.match(/WIDTH (\d+)/)?.[1]),h=Number(head.match(/HEIGHT (\d+)/)?.[1])
  if(!w||!h||raw.length-end!==w*h*4)throw Error('Cannot decode '+file)
  const pixels=Buffer.alloc(w*h*3)
  for(let i=0;i<w*h;i++){
    const alpha=raw[end+i*4+3]/255
    for(let c=0;c<3;c++)pixels[i*3+c]=Math.round(255+(raw[end+i*4+c]-255)*alpha)
  }
  return {w,h,pixels}
}

function median(values){
  values.sort((a,b)=>a-b)
  return values[Math.floor(values.length/2)]
}
// Split on actual white gutters. An unevenly spaced figure can cross the
// mathematical boundary between two equal cells without being cut in half.
export function measure(image,n,label){
  const {w,h,pixels}=image
  const ink=new Uint8Array(w*h), cols=new Uint32Array(w)
  for(let i=0;i<ink.length;i++){
    const k=i*3
    if(Math.min(pixels[k],pixels[k+1],pixels[k+2])<231){
      ink[i]=1
      cols[i%w]++
    }
  }
  const runs=[]
  for(let x=0;x<w;x++){
    if(cols[x]<Math.max(2,h*.003))continue
    const last=runs.at(-1)
    if(!last || x-last.right>Math.max(3,.009*h))runs.push({left:x,right:x})
    else last.right=x
  }
  const ranges=runs.filter(r=>r.right-r.left>h*.052)
  if(ranges.length!==n)throw Error(label+': found '+ranges.length+' silhouettes, expected '+n+'. Regenerate with white margins, no text or touching figures.')
  return ranges.map(({left,right},i)=>{
    const lines=[]
    for(let y=0;y<h;y++){
      let l=left,r=right
      while(l<=right&&!ink[y*w+l])l++
      while(r>=left&&!ink[y*w+r])r--
      if(r-l>=1)lines.push({l,r,y})
    }
    const top=lines[0]?.y,bottom=lines.at(-1)?.y,height=bottom-top+1
    if(!(height>h*.61)||lines.length<.90*height||top<2||bottom>=h-2||left<2||right>=w-2)
      throw Error(label+i+': incomplete silhouette. Check crown, feet, side margins and background.')
    const extent=(from,to)=>lines.filter(row=>row.y>=top+from*height&&row.y<top+to*height)
    const torso=extent(.25,.53)
    const center=median(torso.map(row=>(row.l+row.r)/2))
    if(!Number.isFinite(center))throw Error(label+i+': missing torso')
    const width=(from,to)=>Math.max(0,...extent(from,to).map(({l,r})=>Math.max(center-l,r-center)))*2/height
    return {id:label+i,left,right,top,bottom,center,height,head:width(.015,.165),feet:width(.855,1)}
  })
}

export function calibrate(job,config){
  const keys=join(job,'keys')
  mkdirSync(keys,{recursive:true})
  const sources={}, poses={}
  for(const name of ['a','b','c','d','front']){
    const path=join(job,name+'.png')
    if(name==='front'&&!existsSync(path))continue
    if(!existsSync(path))throw Error('Missing '+name+'.png. Follow prompts.json with the reference-conditioned image tool.')
    sources[name]=decode(path)
    for(const pose of measure(sources[name],name==='front'?1:5,name))poses[pose.id]={...pose,source:name}
  }
  const order=stops.map((s,i)=>poses[!i&&poses.front0?'front0':s])
  // Keep the torso on the pivot, preserving foreshortening and asymmetric poses.
  // Widen the camera for raised limbs, props or voluminous clothing.
  const maxHalf=Math.max(...order.map(p=>Math.max(p.right-p.center,p.center-p.left)/p.height))
  const W=Math.max(400,Math.ceil((SUBJECT*maxHalf+12)/8)*16)
  if(W>1024)throw Error('Subject too wide or misaligned for the portrait camera. Check the five figures on each strip.')
  const targets={
    face:{width:Math.max(.2,order[0].head+.024),y:.126,scale:3.4},
    shoe:{width:Math.max(.23,...order.map(p=>p.feet+.026)),y:.912,scale:3.45}
  }
  for(const id of ['face','shoe']){
    const overrides=config[id]||{}
    for(const [k,[min,max]] of Object.entries({width:[.12,1.1],y:[.03,.97],scale:[1.1,3.5]})){
      if(overrides[k]===undefined)continue
      if(!Number.isFinite(overrides[k])||overrides[k]<min||overrides[k]>max)throw Error('Invalid '+id+'.'+k)
      targets[id][k]=overrides[k]
    }
  }
  const frames=[]
  for(const [i,p] of order.entries()){
    const {w,h,pixels}=sources[p.source],scale=SUBJECT/p.height
    const margin=Math.min(4,Math.floor(.004*h))
    const left=Math.max(0,p.left-margin),right=Math.min(w-1,p.right+margin)
    const top=Math.max(0,p.top-margin),bottom=Math.min(h-1,p.bottom+margin)
    const dstW=Math.round((right-left+1)*scale),dstH=Math.round((bottom-top+1)*scale)
    const x=Math.round(W/2-(p.center-left)*scale),y=Math.round(30-(p.top-top)*scale)
    if(x<0||x+dstW>W)throw Error('Insufficient margins for '+p.id)
    const filter=['crop='+(right-left+1)+':'+(bottom-top+1)+':'+left+':'+top,
      'scale='+dstW+':'+dstH+':flags=lanczos','pad='+W+':'+H+':'+x+':'+y+':white','setsar=1'].join(',')
    const out=ff(['-f','rawvideo','-s',w+'x'+h,'-pix_fmt','rgb24','-i','-','-vf',filter,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],pixels)
    if(out.length!==W*H*3)throw Error('Invalid stop '+i)
    // Generated white is often 253–254. Match the calibrated camera's
    // white point so a grey rectangle doesn't show against the viewer.
    for(let k=0;k<out.length;k++)out[k]=Math.min(255,Math.round(out[k]*1.009))
    frames.push(out)
    writeFileSync(join(keys,i+'.rgb'),out)
  }
  const differences=frames.map((frame,i)=>{
    const next=frames[(i+1)%16]
    let diff=0
    for(let j=1;j<frame.length;j+=3)diff+=Math.abs(frame[j]-next[j])
    return +(diff/(H*W)).toFixed(3)
  })
  const typical=median([...differences])
  const review=[]
  for(const [i,d] of differences.entries()){
    const pair=order[i].id+' -> '+order[(i+1)%16].id
    if(d===0)throw Error('Duplicate adjacent views at '+pair)
    if(d<typical*.32||d>typical*2.1)review.push(pair)
  }
  const layout={width:W,height:H,targets,order,differences,review}
  writeFileSync(join(job,'calibration.json'),JSON.stringify(layout,null,2))
  ff(['-f','rawvideo','-s',W+'x'+H,'-pix_fmt','rgb24','-i','-',
    '-vf','scale=-2:360,tile=8x2:padding=2:color=0xcccccc','-frames:v','1',join(job,'review.png')],Buffer.concat(frames))
  console.log('16 views, '+W+'x'+H+'. Inspect '+join(job,'review.png'))
  if(review.length)console.warn('Check angle spacing at '+review.join(', '))
  return layout
}
