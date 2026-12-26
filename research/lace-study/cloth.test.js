import test from 'node:test'
import assert from 'node:assert/strict'
import {Sleeve,N,H,at} from './cloth.js'
import {rx,rz} from './arm.js'

test('cut changes topology, removes bridges to deleted points and is idempotent',()=>{
  const s=new Sleeve(false)
  assert.equal(s.tri.length,N*(H-1)*6)
  assert.ok(s.cut(at(0,30),3))
  assert.ok(!s.cut(at(0,30),3))
  assert.equal(s.active[at(0,30)],0)
  assert.ok(s.tri.length<N*(H-1)*6)
  for(const id of s.ids)assert.ok(s.active[id/3])
  for(const {a,b} of s.threads)assert.ok(s.active[a]&&s.active[b])
})
test('pull, break yarns, release, and collide without entering the arm',()=>{
  const s=new Sleeve()
  s.pick(at(39,18))
  let maxErr=0
  for(let k=0;k<288;k++){
    if(k<72){
      const {start,target}=s.grab
      target.set([start[0]+k/55,start[1]+k/150,start[2]+k/48])
    }
    if(k===72){
      assert.ok(s.broken>0)
      s.release()
    }
    s.step()
    for(let j=0;j<s.p.length;j+=3){
      if(!s.active[j/3])continue
      const x=s.p[j],y=s.p[j+1],z=s.p[j+2]
      assert.ok(Math.hypot(x/rx(y),z/rz(y))>=1)
      if(k===287)maxErr=Math.max(maxErr,...[0,1,2].map(i=>Math.abs(s.p[j+i]-s.rest[j+i])))
    }
  }
  assert.ok(maxErr<.01,'residual '+maxErr)
})
