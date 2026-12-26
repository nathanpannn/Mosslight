import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture} from 'three'
import {joinery} from '../src/finishes.js'
import {estateGround,estateBridge,gallery} from '../src/estateArt.js'
import {crossing} from '../src/regionArt.js'
import {journeys} from '../src/journeys.js'
import {regions} from '../src/regionList.js'

import {Scene,PerspectiveCamera} from 'three'
import {assembly} from '../src/magic.js'
import {farmDetails} from '../src/farmBuildings.js'
import {detailPass} from '../src/detail.js'

test('Orchard and perimeter trees use plant finishes and fruit has a dimpled glaze',()=>{
 const mat=joinery(null)
 const rim=estateGround(mat).geometry.userData.parts
 assert.equal(rim.filter(p=>p.name==='tree crown'&&p.finish==='matte').length,48)
 for(const level of [0,1,2,3])for(const illustrated of [false,true]){
  const a=assembly(mat,'wood',true)
  farmDetails(null,1,a,level,illustrated)
  const parts=a.done().geometry.userData.parts
  for(const [name,finish,count] of [['apple','glaze',16],['crown','matte',2],['dimple','matte',16]])
   assert.equal(parts.filter(p=>p.name===name&&p.finish===finish).length,count)
 }
})
test('A dozen homestead bridges share close details with a level one floor',()=>{
 const art=estateBridge(joinery(null)),scene=new Scene(),cam=new PerspectiveCamera(50,1,.1,80),pass=detailPass()
 for(let i=0;i<12;i++)scene.add(art.clone())
 cam.position.set(0,2,7);cam.lookAt(0,0,0)
 for(const quality of ['performance','ultra','anime']){
  const stats=pass(scene,cam,{free:true,options:{quality}})
  const geo=scene.children[0].geometry,parts=geo.userData.parts
  assert.ok(scene.children.every(m=>m.geometry===geo))
  assert.ok(parts.some(p=>p.name==='rail'))
  assert.equal(parts.filter(p=>p.name==='deck peg').length,quality==='performance'?0:26)
  assert.equal(stats.detailed,quality==='performance'?0:12)
 }
})
function parity(build,ratio=.55){
 const src=build(false),packed=build(true),expanded=packed.toNonIndexed()
 assert.equal(packed.index.count,src.attributes.position.count)
 assert.deepEqual(packed.userData.parts,src.userData.parts)
 let bytes=0,after=packed.index.array.byteLength
 for(const [key,attr] of Object.entries(src.attributes)){
  assert.ok(Buffer.from(attr.array.buffer).equals(Buffer.from(expanded.attributes[key].array.buffer)),key+' exact triangle stream')
  bytes+=attr.array.byteLength;after+=packed.attributes[key].array.byteLength
 }
 assert.ok(after<ratio*bytes)
 console.log(src.attributes.position.count/3,'triangles, bytes',bytes,'to',after)
}
test('Estate keeps every triangle, tint, normal and stock corner',()=>{
 parity(indexed=>estateGround(joinery(null),indexed).geometry)
})
test('Both routes through every landscape reconstruct byte for byte',()=>{
 for(const i of regions.keys())for(const dir of [1,-1]){
  const state=journeys.fresh()
  state.area=i;state.awards[i]=dir<0?1:0
  const g={village:{s:{journeys:state},journeys:journeys.create({},state)}}
  parity(indexed=>crossing(g,i,{},indexed).world.getObjectByName('Region landscape').geometry,i===2?.63:i===4?.58:.55)
 }
})
test('Twelve frames share a print, ignore late loads and retire only unused textures',()=>{
 const loads=[],blank=new Texture(),frames=gallery(blank,{load:(url,ready)=>loads.push(ready)})
 const panels=Array.from({length:12},()=>({}))
 let freed=0
 const texture=()=>{const t=new Texture();t.dispose=()=>freed++;return t}
 function show(url){
  for(const p of panels)frames.bind(p,url)
  frames.release()
 }
 show('one');assert.equal(loads.length,1)
 show('two');loads[0](texture());assert.equal(freed,1)
 const next=texture();loads[1](next);show('two')
 assert.ok(panels.every(p=>p.map===next))
 frames.bind(panels[0],'two');frames.release();assert.equal(freed,1)
 show(null);show(null)
 assert.equal(freed,2);assert.ok(panels.every(p=>p.map===blank))
})

import {Group} from 'three'

test('Greenhouse keeps four glass panels and all seedlings have a plant finish',()=>{
 const p=new Group()
 for(const [level,painted] of [[0,false],[1,true],[2,true],[2,false],[3,false]]){
  const batch=assembly(joinery(null),'wood',true)
  farmDetails(p,5,batch,level,painted)
  const geo=batch.done().geometry,parts=geo.userData.parts
  const leaves=parts.filter(x=>x.name==='leaf')
  assert.equal(leaves.length,42)
  assert.ok(leaves.every(x=>x.finish==='matte'))
  assert.equal(parts.filter(x=>x.name==='bed'&&x.finish==='soil').length,2)
  assert.equal(p.children.length,4)
  assert.equal(parts.filter(x=>x.name==='hinge').length,level===3?10:0)
  assert.ok(geo.attributes.position.array.every(Number.isFinite))
 }
})
