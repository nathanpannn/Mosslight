import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture} from 'three'
import {joinery} from '../src/finishes.js'
import {estateGround,gallery} from '../src/estateArt.js'
import {crossing} from '../src/regionArt.js'
import {regions} from '../src/regionList.js'

function parity(build){
 const src=build(false),packed=build(true),expanded=packed.toNonIndexed()
 assert.equal(packed.index.count,src.attributes.position.count)
 assert.deepEqual(packed.userData.parts,src.userData.parts)
 let bytes=0,after=packed.index.array.byteLength
 for(const [key,attr] of Object.entries(src.attributes)){
  assert.ok(Buffer.from(attr.array.buffer).equals(Buffer.from(expanded.attributes[key].array.buffer)),key+' exact triangle stream')
  bytes+=attr.array.byteLength;after+=packed.attributes[key].array.byteLength
 }
 assert.ok(after<.55*bytes)
 console.log(src.attributes.position.count/3,'triangles, bytes',bytes,'to',after)
}
test('Estate keeps every triangle, tint, normal and stock corner',()=>{
 parity(indexed=>estateGround(joinery(null),indexed).geometry)
})
test('Both routes through Bamboo and Wetlands reconstruct byte for byte',()=>{
 for(const i of [0,3])for(const dir of [1,-1]){
  const route=()=>regions[i].route.map(p=>({...p,x:p.x*dir}))
  const g={village:{s:{journeys:{}},journeys:{route}}}
  parity(indexed=>crossing(g,i,{},indexed).world.getObjectByName('Region landscape').geometry)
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
import {farmDetails} from '../src/farmBuildings.js'
import {assembly} from '../src/magic.js'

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
