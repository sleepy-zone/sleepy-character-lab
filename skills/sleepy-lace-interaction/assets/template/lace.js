import * as T from 'three'

// Stitch paths are drawn at twice design size, then mipmapped for grazing views.
export function makeLace(petals=6){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const c=canvas.getContext('2d')
  c.scale(2,2)
  c.strokeStyle=c.fillStyle='white'
  c.lineCap='round';c.lineJoin='round'
  const {sin,cos,PI}=Math
  const path=(d,w=1,opacity=1,fill=0)=>{
    const p=new Path2D(d)
    if(fill){c.globalAlpha=fill;c.fill(p)}
    c.globalAlpha=opacity;c.lineWidth=w;c.stroke(p)
  }
  function cord(d,w=4){
    path(d,w+3,.36)
    path(d,w,.95)
    c.setLineDash([.8,2.3]);path(d,w+1,.92);c.setLineDash([])
  }
  function leaf(x,y,angle,s){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
    cord('M0 0 Q-40 -45 13 -107 Q38 -30 0 0Z',2.8)
    path('M0 0 Q-2 -54 13 -107',2,.9)
    for(let i=1;i<26;i++){
      const f=i/26,h=-97*f,u=12*f*f,w=19*sin(PI*f)**.72
      for(const a of [-1,1])path('M'+u+' '+h+'q'+a*w*.73+' -5 '+a*w+' -14',2.3,.85)
    }
    c.restore()
  }
  function flower(x,y,s,a){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
    for(let i=0;i<petals;i++){
      c.rotate(2*PI/petals)
      const shape='M0 -13 C-10 -45 -66 -77 -44 -106 Q-32 -121 -18 -118 Q-4 -133 17 -119 C73 -123 48 -69 25 -49 Q13 -34 0 -13Z'
      c.save();c.scale(1,.9+.12*sin(i*4+a))
      path(shape,1,.88,.19);cord(shape,3.5)
      for(let k=-12;k<=12;k++){
        const t=k/12,u=t*39,v=-111+8*t*t+3*cos(k)
        path('M'+u+' '+v+' Q'+(u*1.12)+' -89 '+(t*23)+' '+(-64+8*cos(k*11)),2.3,.86)
        path('M0 -14 Q'+(t*9)+' -31 '+(t*21)+' '+(-50+9*cos(k*7)),1.9,.7)
      }
      path('M-40 -102 Q-43 -95 -28 -72 M37 -101 Q40 -92 24 -69',2,.95)
      c.restore()
    }
    for(let i=0;i<12;i++){
      c.rotate(PI/6)
      path('M-4 -9 Q-12 -34 0 -38 Q12 -34 4 -9Z',2.6,.98,.36)
      path('M0 -12L0 -33',2,.9)
    }
    c.beginPath();c.arc(0,0,11,0,PI*2);c.lineWidth=5;c.stroke()
    c.restore()
  }
  function bouquet(){
    cord('M-96 280 C-128 160 153 108 90 -54 S-84 -120 -75 -260')
    cord('M54 95 C122 36 253 46 206 -77 Q194 -101 176 -72 Q169 -56 188 -54',3)
    cord('M-60 168 Q-165 206 -182 93 T-250 9',2.4)
    cord('M85 -164 Q176 -103 222 -188 Q242 -224 198 -224 Q169 -213 185 -194',2.7)
    for(const [x,y,a,s] of [[-6,143,.79,.75],[28,119,2.97,.8],[80,67,2.1,.9],
      [118,51,1.91,.84],[157,35,.61,.67],[168,28,1.68,.66],[-77,179,-.54,.66],
      [-119,168,-.35,.7],[-164,146,-1.13,.75],[-182,81,.64,.55],[80,-64,1.25,.61],
      [63,-105,.8,.94],[24,-151,.38,.75],[-22,-179,-1.14,.69],[-61,-207,.49,.77],
      [-151,-60,-.41,.77],[-139,-84,-1.16,.82],[-84,218,1.92,.7]])leaf(x,y,a,s)
    flower(-40,-13,1.04,.17)
    flower(105,-190,.55,.48)
    flower(-197,44,.48,.37)
    for(let k=0;k<13;k++){
      const a=k*.15
      c.beginPath();c.arc(-177+sin(a)*81,-149+cos(a)*96,2.5+2*sin(a*2),0,PI*2);c.fill()
    }
  }
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
    c.save();c.translate(256+512*i+(j%2?220:0),256+j*512)
    if((i+j)%2)c.scale(-1,1)
    c.rotate(.36*((j%2)?-1:1));bouquet();c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}

const vertexShader=`
varying vec3 pos, norm, world;
varying vec2 st;
void main(){
  pos=position;st=uv;norm=normalMatrix*normal;
  vec4 w=modelMatrix*vec4(position,1.);
  world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`
const textureCode=`
uniform sampler2D lace;
varying vec2 st;
float line(float t, float w){
  float a=max(fwidth(t),.001);
  return mix(1.-smoothstep(w-a*.48,w+a*.48,abs(fract(t)-.5)),w*2.,smoothstep(.33,1.,a));
}
vec3 stitches(){
  vec2 uv=st*vec2(2.,2.5);
  float flower=texture2D(lace,uv).a;
  vec2 f=st*vec2(132.,186.);
  float net=max(line(f.x+f.y,.052),line(f.x-f.y,.052));
  float y=st.y*75.,x=st.x*6.2831853;
  float scallop=.26*cos(x*12.);
  float hem=max(1.-smoothstep(.16,.28,abs(y-.32)),1.-smoothstep(.065,.14,abs(y-.84+scallop)));
  hem=max(hem,(1.-smoothstep(.05,.14,abs(y-1.37+scallop)))*.95);
  hem=max(hem,(1.-smoothstep(.04,.12,abs(y-2.05+scallop*2.)))*.88);
  float loops=1.-smoothstep(.052,.127,abs(length(vec2((fract(st.x*60.)-.5)*1.14,y-1.44+scallop))-.41));
  hem=max(hem,loops*.96);
  float yarn=max(hem,flower);
  float a=.043+net*.42;
  return vec3(mix(a,.895,yarn),yarn,net);
}`
export function fabrics(petals=6){
  const lace={value:makeLace(petals)},tint={value:new T.Color(1,.969,.895)}
  const fabric=new T.ShaderMaterial({
    uniforms:{lace,tint},vertexShader,transparent:true,depthWrite:false,side:T.DoubleSide,
    fragmentShader:textureCode+`
    varying vec3 norm;
    uniform vec3 tint;
    void main(){
      vec3 v=stitches();
      vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
      float key=max(0.,dot(n,normalize(vec3(-.36,.6,1.))));
      float rim=pow(1.-abs(n.z),2.);
      float thread=sin(st.x*5100.+st.y*1810.)*.025;
      float gloss=pow(key,5.)*.088+.11*rim;
      vec3 col=tint*(.56+.41*key+thread)+gloss*vec3(1.,.95,.9);
      gl_FragColor=vec4(col,v.x);
    }`
  })
  const shade=new T.ShaderMaterial({uniforms:{lace},vertexShader,side:T.DoubleSide,
    fragmentShader:textureCode+`
    void main(){
      vec3 v=stitches();
      gl_FragColor=vec4(gl_FragCoord.z,v.x,0.,1.);
    }`})
  return {fabric,shade,tint}
}

export function skin(shadow,project,nail=false){
  return new T.ShaderMaterial({uniforms:{shadow:{value:shadow},project:{value:project}},
    vertexShader:nail?vertexShader:vertexShader.replace('void main()',`
      attribute vec3 rest;
      attribute vec4 detail;
      varying vec4 joint;
      void main()`).replace('pos=position;', 'pos=rest;joint=detail;'),
    defines:nail?{}:{HAND:1},side:T.DoubleSide,
    fragmentShader:`
    uniform mat4 project;
    uniform sampler2D shadow;
    #ifdef HAND
    varying vec4 joint;
    #endif
    float gaussian(float a){return exp(-a*a);}
    varying vec3 pos,norm,world;
    varying vec2 st;
    float hash(vec3 p){
      p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
    }
    float noise(vec3 p){
      vec3 f=fract(p);f=f*f*(3.-2.*f);
      vec3 i=floor(p),x=vec3(1,0,0),y=x.zxy,z=x.yzx;
      return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
          mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z)-.5;
    }
    float contact(){
      vec3 q=(project*vec4(world,1.)).xyz*.5+.5;
      float s=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 v=texture2D(shadow,q.xy+vec2(i,j)*.001).rg;
        s+=v.y*step(v.x-.002,q.z);
      }
      return s/9.;
    }
    void main(){
      vec3 n=normalize(norm);
      float pores=noise(pos*76.);
      float detail=noise(pos*16.)*.32+noise(pos*5.)*.55+noise(pos*1.6);
      float mottling=detail*.034+pores*.03;
      vec3 L=normalize(vec3(-.36,.6,1.));
      float d=dot(n,L);
      float soft=smoothstep(-.64,1.,d);
      float back=max(0.,dot(n,normalize(vec3(.64,-.44,.65))));
      float rim=pow(1.-abs(n.z),3.);
      float sheen=pow(max(0.,dot(n,normalize(vec3(-.28,.38,1.)))),13.);
      float blush=.36*gaussian((pos.y+2.38)/.294)+.31*smoothstep(3.,5.,-pos.y);
      vec3 base=mix(vec3(.96,.763,.66),vec3(.998,.63,.576),blush);
      base+=mottling;
      vec3 col=base*(vec3(.335,.253,.268)+soft*vec3(.616,.669,.686)+back*vec3(.063,.086,.129));
      col+=vec3(.94,.895,.9)*(.061*sheen+.091*rim);
      #ifdef HAND
      float dorsal=smoothstep(.018,.34,pos.z);
      float branch=pos.x+.19+.08*sin(4.5*pos.y)+.034*sin(11.*pos.y)+.026*noise(pos*4.);
      float vein=gaussian((branch+.152*pos.y)/.048)+.72*gaussian((branch-.24*pos.y)/.043)
        +.47*gaussian((branch+.32+.047*pos.y)/.041);
      col-=vec3(.034,.011,.004)*vein*dorsal*gaussian((pos.y+1.04)/1.23);
      float dist=abs(joint.y)<abs(joint.z)?joint.y:joint.z;
      // Folds soften over the stretched knuckle and gather inside the bend.
      // Compare deformed and rest areas at the same point on the skin.
      float area=length(cross(dFdx(world),dFdy(world)));
      float restArea=length(cross(dFdx(pos),dFdy(pos)));
      float strain=clamp(area/max(restArea,1e-8)-1.,-.53,.53);
      float knuckle=dist+.009*noise(pos*15.)+.007*sin(26.*pos.x);
      float width=.011+.34*min(fwidth(knuckle),.04);
      float crease=(gaussian(knuckle/width)+.46*gaussian((knuckle-.041)/width)
        +.29*gaussian((knuckle+.038)/width))*.011/width;
      float ridge=gaussian((knuckle+.017)/width);
      float front=smoothstep(.3,.91,abs(joint.w));
      col+=joint.x*front*(1.-1.18*strain)*(.016*ridge-.052*crease);
      col-=joint.x*vec3(.005,.032,.016)*gaussian(dist/.16);
      col-=vec3(.08,.094,.088)*joint.x*(1.-front)*gaussian((pos.y+2.92)/.536);
      if(pos.y>-.35)col*=1.-vec3(.21,.27,.28)*contact();
      #else
      vec2 uv=st;
      float tip=smoothstep(.777,.843,uv.y+.172*uv.x*uv.x);
      float lunula=1.-smoothstep(.035,.153,uv.y+.18*uv.x*uv.x);
      vec3 rose=mix(vec3(.896,.522,.501),vec3(1.,.813,.756),.23+.65*uv.y);
      rose+=vec3(.056,.111,.106)*lunula;
      rose=mix(rose,vec3(.991,.853,.791),tip*.745);
      float gloss=gaussian((uv.x+.272-.107*uv.y)/.084)*gaussian((uv.y-.546)/.32);
      float light=pow(max(0.,dot(n,normalize(vec3(-.22,.23,1.)))),38.);
      col=rose*(.56+.448*soft+.061*back)+.146*gloss+.186*light+.045*rim;
      col-=.083*gaussian(uv.y/.039)+.032*pow(abs(uv.x),4.);
      #endif
      gl_FragColor=vec4(col,1.);
    }`})
}
