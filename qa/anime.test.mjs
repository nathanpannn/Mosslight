import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makePainter} from '../src/anime.js'
import {cloudBanks} from '../src/cloudBanks.js'
import {detailTier,sideFor,modelLevel,detailPass,models} from '../src/detail.js'
import {renderProfile} from '../src/renderProfile.js'

test('Cloud relief wraps horizontally and recreates the same banks without a save',()=>{
 const a=cloudBanks(),b=cloudBanks(),{width,height,data}=a.image
 assert.deepEqual(data,b.image.data)
 assert.equal(a.wrapS,T.RepeatWrapping)
 assert.equal(a.wrapT,T.ClampToEdgeWrapping)
 assert.ok(a.generateMipmaps)
 assert.equal(a.minFilter,T.LinearMipmapLinearFilter)
 let wrapped=false,shadow=false
 for(let y=0;y<height;y++){
  const i=y*width*4
  if(data[i]>230&&data[i+4*width-4]>230)wrapped=true
  if(Math.abs(data[i+1]-data[i+2])>15)shadow=true
 }
 assert.ok(wrapped&&shadow)
 a.dispose();b.dispose()
})

test('Illustrated scenery keeps its distance bands stable and reuses each geometry',()=>{
 assert.equal(modelLevel('anime',98,0,true),0)
 assert.equal(modelLevel('anime',98,1,true),1)
 assert.equal(modelLevel('anime',211,1,true),1)
 assert.equal(modelLevel('anime',211,2,true),2)
 assert.equal(modelLevel('high',211,1,true),2)
 assert.equal(modelLevel('anime',113,0),0)
 const built=[],disposed=[],pass=detailPass(),camera=new T.PerspectiveCamera(60,1,.1,100)
 const item=models(1,(level,painted=false)=>{
  const geo=new T.BoxGeometry()
  built.push([level,painted])
  geo.addEventListener('dispose',()=>disposed.push(level))
  return new T.Mesh(geo)
 },true)
 const scene=new T.Scene().add(item),base=item.geometry
 function step(z,quality='anime'){
  item.position.z=-z
  pass(scene,camera,{options:{quality},free:true})
  return item.geometry
 }
 const near=step(3),mid=step(8)
 assert.notEqual(near,mid)
 assert.equal(step(18),base)
 assert.notEqual(step(3,'high'),near)
 assert.equal(step(3),near)
 assert.deepEqual(built,[[0,false],[2,true],[1,true],[2,false]])
 base.dispose()
 assert.equal(disposed.length,4)
 item.material.dispose()
})

test('Fracturing a model starts the new design at base detail, unlike a preset change',()=>{
 const camera=new T.PerspectiveCamera(60,1,.1,100),pass=detailPass()
 const make=()=>models(1,()=>new T.Mesh(new T.BoxGeometry()),true)
 const item=make(),original=item.geometry,chip=make(),broken=chip.geometry
 item.position.z=-3
 const scene=new T.Scene().add(item)
 function draw(quality,time){
  pass(scene,camera,{options:{quality}},time)
  return item.geometry
 }
 assert.equal(draw('high',0),original)
 const close=draw('high',125)
 assert.notEqual(close,original)
 assert.notEqual(draw('anime',126),close)
 assert.equal(draw('high',127),close)
 item.geometry=broken
 assert.equal(draw('high',128),broken)
 assert.notEqual(draw('high',245),broken)
 original.dispose();broken.dispose();item.material.dispose();chip.material.dispose()
})

test('Anime keeps full foreground detail and drops costly mirrors under phone pressure',()=>{
 const g={options:{quality:'anime'}}
 const profile=renderProfile(g)
 assert.equal(sideFor('ground','anime'),512)
 assert.equal(detailTier('anime'),detailTier('high'))
 assert.equal(profile.ground,42)
 assert.equal(profile.bounce,0)
 g.renderInfo={pressure:false}
 assert.equal(renderProfile(g).water[1],512)
 g.renderInfo.pressure=true
 assert.equal(renderProfile(g).pool,null)
 assert.equal(renderProfile(g).water,null)
 assert.deepEqual(profile.water,[.5,1024,576])
})

test('Illustration respects draw ownership, animation, transparency and disposal',()=>{
 const original=new T.MeshStandardMaterial({map:new T.Texture(),bumpMap:new T.Texture(),bumpScale:.25})
 const clear=new T.MeshLambertMaterial({transparent:true})
 const props=new T.Mesh(undefined,[original,clear])
 const hero=new T.Mesh(undefined,original)
 const scene=new T.Scene().add(hero,props)
 let runs=0
 original.onBeforeCompile=s=>{runs++;s.uniforms.dye={value:1}}
 const paint=makePainter([hero])
 let first,freed=0
 paint(scene,()=>{
  first=hero.material
  first.addEventListener('dispose',()=>freed++)
  assert.notEqual(first,original)
  assert.notEqual(props.material[0],first)
  assert.equal(props.material[1],clear)
  assert.equal(first.map,original.map)
  assert.ok(first.bumpScale<original.bumpScale)
  const s={fragmentShader:'#include <opaque_fragment>',uniforms:{}}
  first.onBeforeCompile(s)
  assert.equal(s.uniforms.dye.value,1)
  assert.match(s.fragmentShader,/reflectedLight/)
 })
 assert.equal(runs,1)
 assert.equal(hero.material,original)
 assert.equal(original.bumpScale,.25)
 original.map=new T.Texture()
 original.needsUpdate=true
 assert.throws(()=>paint(scene,()=>{
  assert.equal(first,hero.material)
  assert.equal(first.map,original.map)
  throw Error('Interrupted draw')
 }),/Interrupted draw/)
 assert.equal(hero.material,original)
 assert.deepEqual(props.material,[original,clear])
 original.dispose()
 assert.equal(freed,1)
 paint(scene,()=>assert.notEqual(hero.material,first))
})
