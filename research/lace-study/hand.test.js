import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {armGeometry,nails} from './arm.js'
import {HandMotion,bindHand} from './hand.js'

function response(amount,side,height){
  const m=new HandMotion()
  for(let i=0;i<36;i++)m.step(1/60,{amount,side,height,dx:side})
  return m
}

test('force, sleeve height and side influence the hand response',()=>{
  const left=response(1.8,-.9,.5),right=response(1.8,.9,.5)
  const light=response(.48,.9,.5),far=response(1.8,.9,6)
  assert.ok(left.values[0]>right.values[0]&&right.values[3]>left.values[3])
  assert.ok(left.values[5]<0&&right.values[5]>0)
  for(let i=0;i<5;i++){
    assert.ok(light.values[i]>0&&right.values[i]>light.values[i])
    assert.ok(far.values[i]<right.values[i])
  }
})

test('a tear between frames produces a short flex, then returns to rest',()=>{
  const m=new HandMotion()
  m.snap(-.8)
  assert.ok(m.step(1/60,null))
  assert.ok(m.values[0]>m.values[3])
  for(let i=0;i<90;i++)m.step(1/60,null)
  assert.ok(m.values.every(v=>v===0))
  assert.equal(m.step(1/60,null),false)
})

test('individual curls keep the cuff fixed, move the correct nail and preserve the web',()=>{
  const geo=armGeometry(),plates=nails(new T.Group(),new T.MeshBasicMaterial())
  const rig=bindHand(geo,plates)
  const pos=geo.attributes.position.array,rest=pos.slice(),ix=geo.index.array
  const length=(p,i,j)=>Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2])
  for(let digit=0;digit<5;digit++){
    const values=new Float64Array(7)
    values[digit]=1.36
    rig.pose(values)
    assert.ok(pos.every(Number.isFinite)&&geo.attributes.normal.array.every(Number.isFinite))
    plates.forEach((m,i)=>{
      assert.equal(m.matrix.equals(new T.Matrix4()),digit!==i)
      assert.ok(Math.abs(m.matrix.determinant()-1)<1e-6)
    })
    for(let k=0;k<ix.length;k++){
      const a=ix[k]*3,b=ix[k%3===2?k-2:k+1]*3
      assert.ok(length(pos,a,b)-length(rest,a,b)<.03,'overstretched skin at digit '+digit)
    }
  }
  const motion=response(2.1,.8,1)
  motion.step(.1,null)
  rig.pose(motion.values,motion.middle,motion.tips)
  for(let k=0;k<pos.length;k+=3)if(rest[k+1]>=0){
    for(let j=0;j<3;j++)assert.equal(pos[k+j],rest[k+j])
  }
  rig.pose(new Float64Array(7))
  assert.deepEqual(pos,rest)
})

test('a fingertip trails the middle joint while curling and relaxing',()=>{
  const m=new HandMotion()
  m.hold={digit:1,value:1.2}
  for(let i=0;i<5;i++)m.step(1/60,null)
  assert.ok(m.values[1]>m.middle[1]&&m.middle[1]>m.tips[1]&&m.tips[1]>0)
  assert.equal(m.tips[0],0)
  for(let i=0;i<31;i++)m.step(1/60,null)
  m.hold=null
  for(let i=0;i<8;i++)m.step(1/60,null)
  assert.ok(m.tips[1]>m.middle[1]&&m.middle[1]>m.values[1])
  for(let i=0;i<90;i++)m.step(1/60,null)
  assert.ok([m.values,m.middle,m.tips].every(part=>part.every(a=>a===0)))
  assert.equal(m.step(1/60,null),false)
})

test('joint timing stays consistent between 30 and 120 fps',()=>{
  const slow=new HandMotion(),fast=new HandMotion()
  for(let frame=0;frame<36;frame++){
    const load=frame<12?{amount:1.84,height:.45,side:.52,dx:.8}:null
    if(frame===12){slow.snap(.52);fast.snap(.52)}
    slow.step(1/30,load)
    for(let j=0;j<4;j++)fast.step(1/120,load)
    for(const name of ['values','middle','tips'])assert.deepEqual(slow[name],fast[name])
  }
})
