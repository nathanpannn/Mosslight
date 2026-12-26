import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {makePainter} from '../src/anime.js'
import {detailTier,sideFor} from '../src/detail.js'
import {renderProfile} from '../src/renderProfile.js'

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
