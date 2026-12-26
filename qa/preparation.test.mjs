import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {registerMaps,updateMaps,cancelMaps} from '../src/detail.js'
import {makePainter} from '../src/anime.js'
import {paintRows,surfaceTexture} from '../src/places.js'
import {paintedRelief} from '../src/relief.js'

test('Staged family publication, rollback on rapid changes and context loss',async()=>{
 const scene={},g={options:{quality:'high'}},bound=[],retired=[]
 const make=n=>{const map={n,dispose(){retired.push(n)}};return {map,aoMap:map}}
 for(const family of ['timber','trim'])registerMaps(scene,family,make,m=>bound.push(m.map.n),function*(n){yield;return make(n)})
 updateMaps(scene,g)
 let stale=0
 g.options.quality='ultra'
 assert.ok(updateMaps(scene,g,()=>stale++))
 g.options.quality='anime'
 assert.equal(updateMaps(scene,g,()=>stale++),false)
 g.options.quality='ultra'
 await new Promise(ready=>updateMaps(scene,g,ready))
 assert.deepEqual(bound,[512,512])
 cancelMaps(scene)
 assert.deepEqual(retired,[1024,1024])
 await new Promise(ready=>updateMaps(scene,g,ready))
 assert.equal(updateMaps(scene,g,()=>stale++),false)
 assert.equal(stale,0)
 assert.deepEqual(bound,[512,512,1024,1024])
 assert.deepEqual(retired,[1024,1024,512,512])
})
test('Sliced texture generation preserves all channels including trim and relief',()=>{
 for(const family of ['timber','trim','plaster','copper']){
  const map=surfaceTexture(family,128),all={map,...paintedRelief(map,family==='timber')}
  const task=paintRows(family,128)
  let step,ticks=0
  do{step=task.next();ticks++}while(!step.done)
  assert.ok(ticks>60)
  for(const name in all)assert.deepEqual(step.value[name].image.data,all[name].image.data)
 }
})
test('Anime material lists reuse storage and follow in-place changes and disposal',()=>{
 const a=new T.MeshStandardMaterial(),b=new T.MeshLambertMaterial(),list=[a,b]
 const mesh=new T.Mesh(undefined,list),paint=makePainter([]),world=new T.Scene().add(mesh)
 let first,coat
 paint(world,()=>{first=mesh.material;coat=first[1]})
 list.splice(0,1);b.opacity=.41
 paint(world,()=>{assert.equal(mesh.material,first);assert.equal(first.length,1);assert.equal(first[0],coat);assert.equal(coat.opacity,.41)})
 b.dispose()
 paint(world,()=>assert.notEqual(mesh.material[0],coat))
 assert.equal(mesh.material,list)
})
