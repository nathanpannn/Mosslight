import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {trailGuide} from '../src/trailGuide.js'
import {memoryLibrary} from '../src/postcardStore.js'
function simulation(hz,blocked=()=>false){
 const roots=[0,1].map(()=>({position:new Vector3(),rotation:{y:0}}))
 const g={time:0,heading:0,p:new Vector3(),warpCount:0,terrain:{floor:()=>0,deck:(x,z)=>z>=7&&z<=12?0:-10},touching:({x,z})=>blocked(x,z),valley:{zone:'',pos:new Vector3(0,0,11),blocked}}
 const guide=trailGuide(g),dt=1/hz
 function tick(){
  g.time+=dt;guide.begin(dt,false,true)
  for(const [i,root] of roots.entries())guide.step(i,root,dt,roots[0].position)
 }
 tick()
 return {roots,g,tick,guide}
}
test('Settled companions ignore heading, camera and cosmetic turns, and remain in estate bounds',()=>{
 for(const hz of [30,60,120])for(const direction of [-1,1]){
  const {g,roots,guide,tick}=simulation(hz)
  const start=roots.map(r=>r.position.clone())
  for(let i=1;i<=2*hz;i++){
   g.heading=direction*Math.PI*i/hz;tick()
   roots.forEach((r,j)=>assert.ok(r.position.distanceTo(start[j])<.001))
  }
  assert.equal(guide.relocations.length,1)
  g.valley.zone='estate';tick()
  assert.ok(roots.every(r=>r.position.z>=8&&r.position.z<=13.9))
  assert.equal(guide.relocations.at(-1).reason,'scene')
 }
})
test('Doorway and bridge reversal have swept steps and no resets. Only real warps cut the trail',()=>{
 const wall=(x,z)=>Math.abs(x)>.49&&Math.abs(z-3)<.27
 const {tick,g,guide,roots}=simulation(60,wall)
 for(let n=0;n<400;n++){
  const old=roots.map(r=>r.position.clone())
  if(n<105)g.p.z+=.135
  if(n===140)assert.ok(roots.every(r=>r.position.z>10))
  if(n>=156&&n<266)g.p.z-=.129
  tick()
  roots.forEach(({position:p},i)=>{
   assert.ok(p.distanceTo(old[i])<.21)
   assert.ok(!wall(p.x,p.z))
  })
 }
 assert.equal(guide.relocations.length,1)
 g.warpCount++;tick();assert.equal(guide.relocations.length,1)
 g.p.x=60;g.warpCount++;tick();tick()
 assert.equal(guide.relocations.at(-1).reason,'travel')
 g.p.x=-12;tick()
 assert.equal(guide.relocations.at(-1).reason,'displacement')
})
test('Blocked companions wait on their own side and catch up after the gate opens',()=>{
 let shut=true
 const {tick,g,roots,guide}=simulation(60,(x,z)=>shut&&Math.abs(z-2)<.3)
 for(let i=0;i<180;i++){if(i<100)g.p.z+=.132;tick()}
 assert.ok(roots.every(r=>r.position.z<2))
 shut=false
 for(let i=0;i<200;i++)tick()
 assert.ok(roots.every(r=>r.position.z>9));assert.equal(guide.relocations.length,1)
})
test('Gallery capacity, atomic replacement, stale deletion and no recycled keys',async()=>{
 const store=memoryLibrary()
 for(let i=1;i<=12;i++)assert.equal(await store('add',{src:'jpeg'+i}),i)
 const first=(await store('list'))[0],draft={src:'jpeg13'}
 await assert.rejects(store('add',draft),/Full/)
 await store('replace',draft,first)
 await assert.rejects(store('replace',first,first),/Changed/)
 await assert.rejects(store('delete',first),/Changed/)
 const items=await store('list')
 assert.equal(items.length,12);assert.equal(items[0].src,draft.src)
 await store('delete',items[11]);assert.equal(await store('add',first),13)
})
