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

// Byte signatures of the original synchronous maps from 725fd37. Include
// sampling and colour metadata so a visually different mip chain also fails.
import {createHash} from 'node:crypto'
import {noise} from '../src/land.js'
import {propMaps} from '../src/magic.js'
import {foliageRows} from '../src/foliage.js'
import {groundRows,gravelRows} from '../src/relief.js'
const reference={
 "wood256": "6b17d1d7551115aa4965c9309ff825ddba88eefa5bdee475652f0f8a3b548c47",
 "wood512": "cc71c7eb148b5ffc35f7597276e85047d8b7eadb2f652ddc23aef8222c79ad03",
 "stone256": "a8e694b579b0e12687b1adc706abd9cfd5202c5a91687a3f9f362ad0028debc8",
 "stone512": "987a1b1ceba2296d3ba948c367a2be2d16d6fe79451e6a190842281e8ec8aa49",
 "foliage256": "8589c04e1fc2551dcffee539b59f1728da273bd2c6426d68b2caed467286ae9b",
 "foliage512": "020d04278e789cf342eadd6454968dbb1cfb68ff1dc9d32ff9be76c286893ae1",
 "ground384": "e27cba7012ad916115103008f6a5d61afad309809375c05e3bf6fe4d40a16d09",
 "ground512": "758f137c33bdf23b6eee5b92e5f02bccdf52143100f0c648ab650273d90ceab6",
 "gravel256": "664361a16f20dcbebc7bba12240df18cfcf03267b23e374938a8712678e92b9b",
 "gravel512": "ee663d5ff253ad4c06a3ac2337471b62bdfeac011ba57cafb4686928b5316e7b"
}
test('All terrain, prop and foliage slices can be abandoned and restarted without changing a pixel',()=>{
 for(const [name,expected] of Object.entries(reference)){
  const type=name.slice(0,-3),size=+name.slice(-3)
  const make=()=>type==='ground'?groundRows(noise,size):type==='gravel'?gravelRows(size):type==='foliage'?foliageRows(size):propMaps(type,size)
  const first=make()
  let count=0,step
  while(!(step=first.next()).done)count++
  assert.ok(count>=10)
  const maps=value=>type==='gravel'?[value]:Object.values(value)
  for(const t of new Set(maps(step.value)))t.dispose()
  const cancelled=make()
  for(let i=0;i<count/2;i++)cancelled.next()
  assert.ok(cancelled.return().done)
  const task=make(),hash=createHash('sha256')
  while(!(step=task.next()).done){}
  const textures=maps(step.value)
  for(const t of textures)hash.update(t.image.data).update(JSON.stringify([t.colorSpace,t.wrapS,t.wrapT,t.generateMipmaps,t.minFilter,t.magFilter,t.channel,t.repeat]))
  assert.equal(hash.digest('hex'),expected,name)
  for(const t of new Set(textures))t.dispose()
 }
})
