import * as T from 'three'

const {sin,cos,exp,sqrt,abs,min,max}=Math
const bell=x=>exp(-x*x)
export function rx(y){
  return .814+.536*(1-exp(-1*max(y-.15,0)**1.45*.102))+.048*bell((y-.18)/.32)
}
export function rz(y){
  return .583+.532*(1-exp(-1*max(y,0)**1.47*.106))
}

// Transverse profiles, from the wrist to the metacarpals.
const sections=[
  [0,0,rx(0),rz(0),0], [.26,-.018,.87,.584,0], [.61,-.065,.977,.569,-.016],
  [1.1,-.088,1.104,.532,-.041],[1.65,-.046,1.176,.473,-.037],
  [2.03,-.039,1.218,.43,-.032],[2.34,-.041,1.206,.407,-.051],
  [2.53,-.059,1.147,.341,-.073],[2.73,-.17,.937,.224,-.09],
  [2.84,-.195,.56,.12,-.117],[2.93,-.23,.07,.04,-.15]
]
function profile(y){
  if(y>=0)return [0,rx(y),rz(y),0]
  const k=sections.findIndex(p=>p[0]>=-y)
  if(k<0)return null
  const a=sections[k-1],b=sections[k],t=(-y-a[0])/(b[0]-a[0])
  return a.slice(1).map((x,i)=>{
    const u=sections[max(k-2,0)][i+1],v=sections[min(k+1,sections.length-1)][i+1]
    const j=b[i+1]
    return x+.5*t*((j-u)+t*((2*u-5*x+4*j-v)+t*(3*(x-j)+v-u)))
  })
}
// Position and local radius at each joint. The fingertips curl into the palm.
export const fingers=[
 [[-.785,-2.286,.018,.333],[-.861,-2.872,-.012,.284],[-.95,-3.805,-.078,.245],[-.992,-4.496,-.216,.202],[-1.012,-5.024,-.41,.188]],
 [[-.192,-2.364,.046,.349],[-.211,-2.97,.046,.293],[-.227,-4.02,-.069,.255],[-.227,-4.791,-.29,.213],[-.217,-5.325,-.567,.198]],
 [[.406,-2.312,-.028,.32],[.445,-2.913,-.05,.269],[.449,-3.84,-.174,.236],[.433,-4.525,-.439,.199],[.414,-5.013,-.727,.181]],
 [[.924,-2.092,-.152,.281],[1.003,-2.704,-.209,.222],[1.031,-3.441,-.391,.201],[1.014,-3.975,-.666,.17],[.978,-4.347,-.905,.153]],
 [[-.54,-.86,-.241,.512],[-1.019,-1.423,-.349,.421],[-1.474,-2.026,-.472,.316],[-1.747,-2.625,-.506,.254],[-1.877,-3.146,-.625,.218]]
]
const segments=fingers.map(f=>f.slice(1).map((b,i)=>{
  const [x,y,z,r]=f[i],a=b[0]-x,d=b[1]-y,c=b[2]-z
  return {x,y,z,r,a,d,c,inv:1/(a*a+d*d+c*c),dr:b[3]-r}
}))
function blend(a,b,k){
  const h=max(0,k-abs(a-b))
  return min(a,b)-h*h/(4*k)
}
function distance(x,y,z,s){
  let skin=10
  if(s){
    const [cx,w,h,cz]=s, u=(x-cx)/w
    let v=z-cz
    if(y<.55){
      // Extensor tendons fan out on the back of the hand.
      const t=min(1,max(0,-y/2.4))
      for(let f=0;f<4;f++){
        const dx=x-fingers[f][0][0]*(.38+.62*t)
        v-=min(1,max(0,z/.22))*(.024*bell(dx/.135)*bell((y+1.49)/.94)
          +.064*bell(dx/.234)*bell((y-fingers[f][0][1])/.27))
      }
      // Rounded thenar and hypothenar pads, with a shallow hollow between.
      const palm=min(1,max(0,-z/.27))
      v+=.078*u*t+palm*(.154*bell((x+.58)/.415)*bell((y+1.38)/.662)
        +.091*bell((x-.715)/.4)*bell((y+1.617)/.785)-.076*bell(x/.4)*bell((y+1.61)/.624))
    }
    const p=2+.55*bell((y+2)/1.1)
    skin=(Math.pow(abs(u)**p+abs(v/h)**p,1/p)-1)*min(w,h)
    skin=max(skin,-y-2.93)
  }
  if(y>-.10)return skin
  let hand=10
  for(let f=0;f<5;f++){
    if(f<4&&y>-1.7)continue
    let finger=10
    for(let bone=0;bone<4;bone++){
      const {x:a,y:b,z:c,r,a:i,d:j,c:k,inv,dr}=segments[f][bone]
      let u=x-a,v=y-b,w=z-c
      const t=min(1,max(0,(u*i+v*j+w*k)*inv))
      u-=t*i;v-=t*j;w-=t*k
      const pad=bone===3?.018*bell((t-.738)/.355):0
      const taper=bone===1?.023:bone===2?.019:.009
      const depth=w*(1+.063*t)
      finger=min(finger,sqrt(u*u+v*v+depth*depth)-r-t*dr+taper*sin(Math.PI*t)-pad)
    }
    hand=blend(hand,finger,.022+.155*bell((y+2.6)/.283))
  }
  // Soft web between the first metacarpal and index finger.
  const web=(Math.hypot((x+1.087)/.497,(y+1.942)/.505,(z+.244)/.226)-1)*.226
  return blend(blend(skin,web,.238),hand,.182+.143*bell((y+1.4)/.7))
}

// Surface nets: one shared vertex per intersected voxel. A rolling pair
// of slices keeps memory independent of the length of the arm.
export function armGeometry(){
  const step=.038,nx=124,nz=82,plane=nx*nz
  const samples=new Float32Array(plane*2),ids=new Int32Array(plane*2)
  const v=[],tri=[],axis=[1,nx,plane]
  const edge=[]
  for(let m=0;m<8;m++)for(let d=1;d<=4;d*=2)if(!(m&d))edge.push([m,m+d,d])
  const field=new Float32Array(8)
  for(let j=0;j<475;j++){
    const y=j*step-5.65,s=profile(y)
    const row=(j%2)*plane,prev=plane-row
    for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
      const x=(i-nx/2)*step,z=(k-nz/2)*step,a=row+i+k*nx
      samples[a]=distance(x,y,z,s)
      if(!i||!k||!j)continue
      const base=a-1-nx
      let mask=0
      for(let m=0;m<8;m++){
        field[m]=samples[base+(m&1)+((m>>1)&1)*nx+((m&4)?0:prev-row)]
        if(field[m]<0)mask|=1<<m
      }
      if(!mask||mask===255)continue
      let xx=0,yy=0,zz=0,n=0
      for(const [p,q,d] of edge){
        if((field[p]<0)===(field[q]<0))continue
        const t=field[p]/(field[p]-field[q])
        xx+=(p&1)+(d===1?t:0);zz+=((p>>1)&1)+(d===2?t:0);yy+=(p>>2)+(d===4?t:0);n++
      }
      const id=ids[a]=v.length/3
      v.push(x+step*(xx/n-1),y+step*(yy/n-1),z+step*(zz/n-1))
      axis[2]=row-prev
      for(let d=0;d<3;d++){
        if((field[0]<0)===(field[1<<d]<0))continue
        const u=axis[(d+1)%3],w=axis[(d+2)%3]
        const b=ids[a-u],c=ids[a-u-w],e=ids[a-w]
        if(mask&1)tri.push(id,e,c,c,b,id)
        else tri.push(id,b,c,c,e,id)
      }
    }
  }
  // Relax voxel-scale ridges without moving the sleeve collision surface.
  const sums=new Float32Array(v.length),weights=new Uint8Array(v.length/3)
  for(let pass=0;pass<4;pass++){
    sums.fill(0);weights.fill(0)
    for(let i=0;i<tri.length;i++){
      const a=tri[i],b=tri[i%3===2?i-2:i+1]
      if(v[a*3+1]>0)continue
      weights[a]++
      for(let k=0;k<3;k++)sums[a*3+k]+=v[b*3+k]
    }
    for(let i=0;i<v.length;i++){
      const w=weights[Math.floor(i/3)]
      if(w)v[i]+=.54*(sums[i]/w-v[i])
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setIndex(tri)
  seatNails(geo.attributes.position)
  geo.computeVertexNormals()
  return geo
}

// Local frame of the distal phalanx. Each nail has a softly bevelled edge,
// a wider bed and a tapered almond tip extending past the fingertip.
const beds=fingers.map((f,index)=>{
  const a=new T.Vector3(...f[3]),b=new T.Vector3(...f[4])
  const dir=b.clone().sub(a).normalize()
  const out=new T.Vector3([-.156,-.056,.076,.185,-.94][index],0,1)
  const u=out.cross(dir).normalize(),n=dir.clone().cross(u).normalize()
  const r=f[4][3],mid=b.clone().addScaledVector(dir,-r*.43)
  return {dir,u,n,r,mid}
})
const halfWidth=t=>.802*(1-.048*t-.13*t*t)*sqrt(max(.0001,1-max(0,1-t/.22)**2-max(0,(t-.575)/.425)**2))
const height=(t,q)=>1.095-.552*q*q-.036*t-.094*t*t
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
function seatNails(position){
  const point=new T.Vector3(),d=new T.Vector3()
  for(let k=0;k<position.count;k++){
    if(position.getY(k)>-2.43)continue
    point.fromBufferAttribute(position,k)
    for(const {dir,u,n,r,mid} of beds){
      d.copy(point).sub(mid).divideScalar(r)
      const t=.5+d.dot(dir)/3.34,q=d.dot(u),z=d.dot(n)
      if(t<-.095||t>1.04||abs(q)>1.04||z<.275)continue
      const edge=halfWidth(max(0,t))-abs(q)
      const weight=smooth((t+.087)/.098)*smooth((edge+.21)/.24)*smooth((z-.275)/.316)
      const bed=height(t,q)-.063-.24*smooth((t-.702)/.167)
      point.addScaledVector(n,r*(bed-z)*weight)
      position.setXYZ(k,point.x,point.y,point.z)
    }
  }
}

export function nails(group,material){
  return beds.map(({dir,u,n,r,mid},index)=>{
    const p=[],tri=[],tex=[]
    const rows=40,cols=24
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const t=j/rows,s=2*i/cols-1
      const width=halfWidth(t)
      const q=width*s
      const lift=height(t,q)-.025*s**8
      const v=mid.clone().addScaledVector(dir,r*(t-.5)*3.34)
        .addScaledVector(u,r*q).addScaledVector(n,r*lift)
      p.push(...v.toArray());tex.push(q,t)
      const h=j*(cols+1)+i
      if(i*j)tri.push(h,h-cols-1,h-1,h-1,h-cols-1,h-cols-2)
    }
    const count=p.length/3
    for(let i=0;i<count;i++){
      p.push(p[3*i]-.105*r*n.x,p[3*i+1]-.105*r*n.y,p[3*i+2]-.105*r*n.z)
      tex.push(tex[2*i],tex[2*i+1])
    }
    const top=tri.length
    for(let k=0;k<top;k+=3)tri.push(count+tri[k],count+tri[k+2],count+tri[k+1])
    function side(a,b){tri.push(a,b,a+count,b,b+count,a+count)}
    for(let i=0;i<cols;i++){side(i,i+1);side(count-1-i,count-2-i)}
    for(let j=0;j<rows;j++){
      const a=j*(cols+1)
      side(a+cols+1,a);side(a+cols,a+2*cols+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(tri);g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.userData.digit=index
    mesh.matrixAutoUpdate=false
    group.add(mesh)
    return mesh
  })
}
