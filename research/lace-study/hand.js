import * as T from 'three'
import {fingers} from './arm.js'

const {max,min,exp,abs}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const lateral=[-.74,-.21,.38,.89,-1]
const response=[.88,1,1.125,1.20,.85]
const timing=[1,.95,1.07,1.14,.78]
const vector=(...a)=>new T.Vector3(...a)

function follow(current,drive,lag,dt){
  const tau=abs(drive)<abs(current)?lag*1.14:lag
  if(abs(current-drive)<.00004)return drive
  return drive+(current-drive)*exp(-dt/tau)
}

// Damped muscle response. The nearest fingers lead, with a softer motion
// on the far side. Fast breaks add an impulse even between rendered frames.
export class HandMotion{
  constructor(){
    this.values=new Float64Array(7)
    this.speed=new Float64Array(7)
    this.middle=new Float64Array(5)
    this.tips=new Float64Array(5)
    this.hold=null
  }
  snap(side,weight=1){
    for(let i=0;i<5;i++)this.speed[i]+=weight*(1.62+2.86*Math.exp(-1.55*(side-lateral[i])**2))
    this.speed[5]+=weight*side*.61
  }
  step(dt,load){
    // Keep the delay between phalanges consistent at low frame rates.
    const n=max(1,Math.ceil(dt*120))
    let dirty=false
    for(let j=0;j<n;j++)dirty=this.advance(dt/n,load)||dirty
    return dirty
  }
  advance(dt,load){
    let dirty=false
    const strength=load?clamp(load.amount/2.18)*(.54+.46*exp(-.21*load.height)):0
    const side=load?clamp(load.side,-1,1):0
    for(let i=0;i<7;i++){
      const near=i<5?exp(-1.4*(side-lateral[i])**2):1
      let goal=i===5?strength*(side*.084+.055*(load?.dx??0)):
        i===6?strength*.068:strength*(.416+.401*near)*response[i]
      if(i===this.hold?.digit)goal=this.hold.value
      const x=this.values[i],v=this.speed[i],w=this.hold?26:(11+near*6+(i%4))
      // Exact critical damping is stable even when a frame is missed.
      const decay=exp(-w*dt),b=v+w*(x-goal)
      let next=goal+(x-goal+b*dt)*decay
      this.speed[i]=(v-w*b*dt)*decay
      if(abs(next-goal)<.00008&&abs(this.speed[i])<.001){
        next=goal;this.speed[i]=0
      }
      dirty ||= next!==x
      this.values[i]=next
      if(i<5){
        // The base initiates the gesture. The last joint follows the
        // middle one and unloads a little more slowly after release.
        const lag=(i===this.hold?.digit ? .019 : .029)*timing[i]
        const middle=follow(this.middle[i],next,lag,dt)
        const tip=follow(this.tips[i],middle,lag*1.35,dt)
        dirty ||= middle!==this.middle[i]||tip!==this.tips[i]
        this.middle[i]=middle;this.tips[i]=tip
      }
    }
    return dirty
  }
}

const axes=fingers.map((f,i)=>{
  const d=vector(...f[4]).sub(vector(...f[2]))
  return vector([-.07,0,.056,.143,-1.47][i],0,1).cross(d).normalize()
})
const X=vector(1,0,0),Z=vector(0,0,1)
function hinge(parent,pivot,axis,radians){
  const r=new T.Matrix4().makeRotationAxis(axis,radians)
  const p=vector(...pivot)
  r.setPosition(p.clone().sub(p.clone().applyMatrix4(r)))
  return r.premultiply(parent)
}
// Tangent and inward normal at each joint in the relaxed pose.
const bends=fingers.map((f,i)=>[2,3].map(j=>{
  const pivot=vector(...f[j])
  const before=pivot.clone().sub(vector(...f[j-1]))
  const after=vector(...f[j+1]).sub(pivot)
  const span=j===2?min(.398,after.length()*.54):min(.21,after.length()*.38)
  const tangent=before.normalize().add(after.normalize())
  tangent.addScaledVector(axes[i],-tangent.dot(axes[i])).normalize()
  const inward=axes[i].clone().cross(tangent)
  return {pivot,span,tangent,inward}
}))

function transforms(values,middle,tips){
  const wrist=hinge(hinge(new T.Matrix4(),[0,0,0],Z,values[5]),[0,0,0],X,values[6])
  const matrices=[new T.Matrix4(),wrist]
  const arcs=[]
  fingers.forEach((f,i)=>{
    const curl=clamp(values[i],-.38,1.44)
    const sweep=[.034,.002,-.024,-.072,.124][i]
    const origin=i===4?[-1.278,-1.925,-.384]:f[1]
    const base=hinge(wrist,origin,Z,curl*sweep)
    const mcp=hinge(base,origin,axes[i],curl*(i===4 ? .155:.332))
    const mid=clamp(middle[i],-.38,1.44),tip=clamp(tips[i],-.38,1.44)
    const flex=mid*(i===4 ? .175:.615+.047*smooth(mid))
    const end=tip*(i===4 ? .341:.266+.142*smooth(tip))
    const pip=hinge(mcp,f[2],axes[i],flex)
    const dip=hinge(pip,f[3],axes[i],end)
    matrices.push(mcp,pip,dip)
    for(let j=0;j<2;j++){
      const {tangent,inward}=bends[i][j]
      const b=2+3*i+j,parent=matrices[b],child=matrices[b+1]
      arcs[b]={
        turn:tangent.clone().transformDirection(child).sub(tangent.clone().transformDirection(parent)),
        start:inward.clone().transformDirection(parent),end:inward.clone().transformDirection(child),
        loss:2*(1-Math.cos(j===0?flex:end))
      }
    }
  })
  return {matrices,arcs}
}

// Determine the closest phalanx once, in the relaxed pose. The moving
// surface and its rigid nail use the same distal joint transform.
function binding(p){
  let digit=0,best=Infinity,along=0
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const a=vector(...fingers[i][j]),d=vector(...fingers[i][j+1]).sub(a)
    const t=clamp(p.clone().sub(a).dot(d)/d.lengthSq())
    const dist=p.distanceToSquared(a.addScaledVector(d,t))
    if(dist<best){best=dist;digit=i;along=j+t}
  }
  return {digit,along}
}

export function bindHand(geometry,plates){
  const p=geometry.attributes.position
  const rest=p.clone(),weights=new Float32Array(p.count)
  const bone=new Uint8Array(p.count),child=new Uint8Array(p.count).fill(1),owner=new Int8Array(p.count).fill(-1)
  const web=new Float32Array(p.count)
  const curve=new Float32Array(p.count),depth=new Float32Array(p.count)
  const moving=[],skinData=new T.BufferAttribute(new Float32Array(p.count*4),4)
  geometry.setAttribute('rest',rest)
  geometry.setAttribute('detail',skinData)
  const v=vector(),next=vector()
  for(let k=0;k<p.count;k++){
    v.fromBufferAttribute(rest,k)
    if(v.y>=0)continue
    moving.push(k)
    weights[k]=smooth(-v.y/.94)
    if(v.y>-.92)continue
    const {digit:i,along:t}=binding(v),thumb=i===4
    const base=2+i*3,f=fingers[i]
    const gate=thumb?smooth((-v.x-1.29)/.381):smooth((-v.y-2.655)/.506)
    if(gate===0)continue
    if(thumb)web[k]=1-gate
    if(gate>.26)owner[k]=i
    // Signed distances along the joint bisectors avoid flat spots from
    // projecting to the clamped ends of the individual bones.
    const [mid,tip]=bends[i]
    const s0=next.copy(v).sub(mid.pivot).dot(mid.tangent)
    const s1=next.copy(v).sub(tip.pivot).dot(tip.tangent)
    // Divide the available length in proportion to the two bend widths.
    // Where the inside of a short finger leaves less room, taper both arcs
    // to meet on the same rigid section instead of switching mid-bend.
    const j=s0/mid.span < -s1/tip.span?0:1
    const {pivot,inward}=bends[i][j]
    const span=bends[i][j].span*clamp((s0-s1)/(mid.span+tip.span),.5,1)
    const radial=next.copy(v).sub(pivot)
    const radius=f[j+2][3]
    const arch=.024*(radial.dot(axes[i])/radius)**2
    const d=radial.dot(inward)
    skinData.setXYZW(k,gate,s0+arch,s1+arch,-d/radius)
    if(t<1.53){
      bone[k]=1;child[k]=base
      weights[k]=(thumb?1:gate)*smooth((t-.58)/.72)
    }else{
      bone[k]=base+j;child[k]=bone[k]+1
      const u=clamp(.5+.5*(j===0?s0:s1)/span)
      weights[k]=smooth(u)
      curve[k]=3*span*u*u*(1-u)*(1-u)
      depth[k]=d
    }
  }
  function pose(values,middle=values,tips=values){
    const {matrices,arcs}=transforms(values,middle,tips)
    for(const k of moving){
      const b=bone[k]
      v.fromBufferAttribute(rest,k)
      next.copy(v).applyMatrix4(matrices[child[k]])
      v.applyMatrix4(matrices[b]).lerp(next,weights[k])
      if(curve[k]){
        // Integrate the blended tangents to round the centreline. Restore
        // the length of the blended normal to preserve finger thickness.
        const arc=arcs[b],w=weights[k]
        const radial=depth[k]*(1/Math.sqrt(1-arc.loss*w*(1-w))-1)
        v.addScaledVector(arc.turn,curve[k])
          .addScaledVector(arc.start,radial*(1-w)).addScaledVector(arc.end,radial*w)
      }
      if(web[k])v.lerp(next.fromBufferAttribute(rest,k).applyMatrix4(matrices[1]),web[k])
      p.setXYZ(k,v.x,v.y,v.z)
    }
    for(const mesh of plates){
      mesh.matrix.copy(matrices[4+mesh.userData.digit*3])
      mesh.matrixWorldNeedsUpdate=true
    }
    p.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.boundingSphere=null
  }
  return {owner,pose}
}
