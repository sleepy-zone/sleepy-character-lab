import {rx,rz} from './arm.js'

export const N=64,H=76,M=N*H
export const at=(i,j)=>j*N+(i+N)%N
const {min,max,sin,cos,abs,sqrt,PI}=Math
const sq=x=>x*x
const center=18
export class Sleeve{
  constructor(open=true){
    this.rest=new Float32Array(M*3)
    this.holes=new Uint8Array(M)
    this.threads=[]
    this.broken=0
    for(let j=0;j<H;j++)for(let i=0;i<N;i++){
      const k=at(i,j),u=i-N/2,v=j-center
      const r=max(abs(u),abs(v))/7
      const round=open&&r>0?1+(max(abs(u),abs(v))/Math.hypot(u,v)-1)*min(1,max(0,2-r)):1
      const theta=(u*round+.08*v*max(0,1-r*.55))*2*PI/N
      const y=.135+.116*(center+v*round)+.049*cos(12*theta)*max(0,1-j/3)
      const wrinkle=.045+.018*sin(3*theta+10*y)*cos(theta*4-y*2)+.038*max(0,1-j/4)
      this.rest.set([(rx(y)+wrinkle)*sin(theta),y,(rz(y)+wrinkle)*cos(theta)],3*k)
      if(open&&u>=-7&&u<7&&v>=-7&&v<7)this.holes[k]=1
    }
    this.p=this.rest.slice()
    this.old=this.rest.slice()
    this.active=new Uint8Array(M)
    this.rebuild()
    if(open)for(const [a,b] of [[-5,-4],[-4,-4],[-2,-1],[2,2],[3,4],[5,5]]){
      this.thread(at(25,center+a),at(39,center+b))
    }
    this.grab=null
  }
  thread(a,b){
    const length=this.dist(a,b,this.rest)
    this.threads.push({a,b,length,limit:1.12+.16*(.5+.5*sin(a*31+b)),snap:0})
  }
  breakThread(t){
    if(!t.snap){t.snap=.01;this.broken++}
  }
  dist(a,b,p=this.p){
    return sqrt(sq(p[a*3]-p[b*3])+sq(p[a*3+1]-p[b*3+1])+sq(p[a*3+2]-p[b*3+2]))
  }
  rebuild(){
    // Remove triangles and all links across cuts, including bending links.
    const {holes,active}=this
    const pairs=[],lengths=[],compliance=[],boundary=[],tri=[]
    const connect=(a,b,c)=>{pairs.push(3*a,3*b);lengths.push(this.dist(a,b,this.rest));compliance.push(c)}
    active.fill(0)
    for(let j=0;j<H-1;j++)for(let i=0;i<N;i++){
      const a=at(i,j),b=at(i+1,j),c=a+N,d=b+N,z=j*(N+1)+i
      if(holes[a])continue
      tri.push(z,z+1,z+N+1,z+1,z+N+2,z+N+1)
      active[a]=active[b]=active[c]=active[d]=1
      connect(a,b,.052);connect(a,c,.052)
      connect(a,d,.42);connect(b,c,.42)
      if(!holes[b])connect(a,at(i+2,j),2.8)
      if(j<H-2&&!holes[c])connect(a,a+2*N,2.8)
      if(holes[at(i-1,j)])boundary.push([a,c])
      if(holes[b]){connect(b,d,.052);boundary.push([b,d])}
      if(j&&holes[a-N])boundary.push([a,b])
      if(j===H-2||holes[c]){connect(c,d,.052);if(holes[c])boundary.push([c,d])}
    }
    this.ids=new Uint16Array(pairs)
    this.lengths=new Float32Array(lengths)
    this.alpha=new Float32Array(compliance)
    this.lambda=new Float32Array(lengths.length)
    this.tri=new Uint16Array(tri)
    this.boundary=boundary
    this.threads=this.threads.filter(t=>active[t.a]&&active[t.b])
    if(this.grab&&!active[this.grab.id])this.release()
  }
  cut(id,radius=1.45){
    const x=id%N,y=Math.floor(id/N)
    let change=false
    for(let j=max(0,Math.floor(y-radius));j<min(H-2,y+radius);j++)
      for(let i=Math.floor(x-radius);i<x+radius;i++){
        const a=at(i,j)
        if(!this.holes[a]&&sq(i+.5-x)+sq(j+.5-y)<radius**2){
          this.holes[a]=1;change=true
        }
      }
    if(!change)return false
    this.rebuild()
    if(this.threads.length<70){
      for(let j=max(0,y-1);j<=min(H-2,y+1);j+=2){
        let l=x,r=x
        while(x-l<6&&this.holes[at(l-1,j)])l--
        while(r-x<6&&this.holes[at(r,j)])r++
        const a=at(l,j),b=at(r,j)
        if(r-l>=2&&r-l<8&&this.active[a]&&this.active[b])this.thread(a,b)
      }
    }
    return true
  }
  pick(id){
    const patch=[]
    for(let k=0;k<M-N;k++){
      if(!this.active[k])continue
      const r=this.dist(k,id,this.rest)
      if(r<.30)patch.push([3*k,Math.exp(-sq(r/.152))])
    }
    const start=this.p.slice(3*id,3*id+3)
    this.grab={id,start,patch,target:start.slice()}
  }
  release(){this.grab=null}
  step(){
    // One fixed 1/120 s XPBD step. alpha stores compliance divided by dt².
    const {p,old,rest,active,grab,ids,lengths,lambda,alpha}=this
    const limit=3*(M-N)
    for(let i=0;i<limit;i++){
      const a=p[i],v=(a-old[i])*.92
      old[i]=a
      p[i]=a+v+(rest[i]-a)*.009
    }
    lambda.fill(0)
    for(let iter=0;iter<4;iter++){
      const rev=iter%2===1
      for(let k=0;k<lengths.length;k++){
        const m=rev?lengths.length-1-k:k,a=ids[2*m],b=ids[2*m+1]
        const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2]
        const d=sqrt(x*x+y*y+z*z)||1e-8
        const dl=(lengths[m]-d-alpha[m]*lambda[m])/((b<limit?2:1)+alpha[m])
        lambda[m]+=dl
        const t=dl/d
        p[a]+=t*x;p[a+1]+=t*y;p[a+2]+=t*z
        if(b<limit){p[b]-=t*x;p[b+1]-=t*y;p[b+2]-=t*z}
      }
      if(grab)for(const [a,w] of grab.patch)for(let q=0;q<3;q++){
        const goal=grab.target[q]+rest[a+q]-rest[3*grab.id+q]
        p[a+q]+=(goal-p[a+q])*.68*w
      }
      // Project onto the elliptical forearm including the wrist flare.
      for(let i=0;i<limit;i+=3){
        if(!active[i/3])continue
        const y=p[i+1]=max(.038,p[i+1])
        const x=p[i]/(rx(y)+.024),z=p[i+2]/(rz(y)+.024),r=x*x+z*z
        if(r<1){
          const s=1/sqrt(max(r,1e-10))
          p[i]*=s;p[i+2]*=s
        }
      }
    }
    for(const t of this.threads){
      if(t.snap)t.snap=min(1,t.snap+.04)
      else if(this.dist(t.a,t.b)>t.length*t.limit)this.breakThread(t)
    }
  }
}
