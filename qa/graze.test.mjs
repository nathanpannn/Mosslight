import test from 'node:test'
import assert from 'node:assert/strict'
import {graze,livestock} from '../src/livestock.js'

test('Hens and sheep turn, take planted steps and settle in both pens',()=>{
 for(const hen of [true,false]){
  const model=livestock(hen)
  for(const fps of [30,60,120])for(const side of [-1,1])for(let phase=0;phase<240;phase++){
   const a=model.clone(),t=phase/60,dt=1/fps
   graze(a,t,2,side,false)
   const feet=a.children.filter(o=>o.name.startsWith('Feet'))
   const foot=()=>feet.map(o=>o.getWorldPosition(o.position.clone()))
   let last=foot()
   for(let frame=1;frame<=fps*7;frame++){
    const x=a.position.x,z=a.position.z,yaw=a.rotation.y,time=t+frame*dt
    graze(a,time,2,side,frame<=fps*4)
    if(Math.hypot(a.position.x-x,a.position.z-z)>1.13*dt||Math.abs(a.rotation.y-yaw)>4.21*dt)
     assert.fail(JSON.stringify({hen,fps,side,phase,frame}))
    const now=foot()
    assert.equal(feet.length,2)
    assert.ok(now.some((v,i)=>Math.abs(v.y)<1e-6&&v.distanceTo(last[i])<1e-6))
    if(frame>=fps*3.85&&frame<=fps*4){
     assert.equal(a.position.x,side*1.06)
     assert.equal(a.position.z,2.31)
     assert.ok(now.every((v,i)=>v.distanceTo(last[i])<1e-6))
    }
    last=now
   }
   assert.ok(Math.abs(((a.position.x*side-1.56)/.61)**2+((a.position.z-2.31)/.27)**2-1)<1e-6)
  }
 }
})
