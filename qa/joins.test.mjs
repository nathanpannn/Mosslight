import test from 'node:test'
import assert from 'node:assert/strict'
import {makeBuilding,end} from '../src/building.js'
import {makeBuildArt,placementPointer} from '../src/buildArt.js'
import {Scene,Vector3,Texture,PerspectiveCamera} from 'three'

function build(saved){
 const g={terrain:{floor:(x,z)=>4+x*.09+z*.035,slope:()=>.1,deck:()=>0,shore:()=>9},
  grounded:true,p:{x:3,y:5,z:14},message(){},obstacles:[]}
 const f=g.farm={fences:30,beds:[],version:0,save(){},highlight(){},change(){}}
 makeBuilding(g,f,saved||{layout:2},()=>{})
 f.equip(2)
 const scene=new Scene(),art=makeBuildArt(scene,g,new Texture())
 const put=(x,z)=>assert.ok(f.useSlot({x,z}))
 return {g,f,put,scene,art}
}
test('Aim on a post or next to a fence to snap, leaving exactly one post and collider',()=>{
 const {g,f,put,art,scene}=build()
 put(1,10)
 const q=f.previewItem({x:2,z:10})
 assert.equal(q.joined,1);assert.equal(q.piece.x,3);assert.ok(!q.error)
 art.update()
 assert.equal(art.joins.filter(j=>j.visible).length,1)
 put(2,10)
 put(5.23,10.77)
 assert.equal(f.pieces[2].x,5);assert.equal(f.pieces[2].z,10)
 assert.equal(g.obstacles.length,13)
 art.update();scene.updateMatrixWorld()
 const visible=()=>[...art.placed.values()].flatMap(m=>m.children.slice(0,2)).filter(o=>o.visible).length
 assert.equal(visible(),4)
 const left=art.placed.get(f.pieces[0]),right=art.placed.get(f.pieces[1])
 const position=o=>o.getWorldPosition(new Vector3())
 assert.ok(position(left.children[1]).distanceTo(position(right.children[0]))<1e-6)
 assert.ok(f.recover(f.pieces[0]));art.update()
 assert.equal(g.obstacles.length,9);assert.equal(visible(),3)
 assert.ok(right.children[0].visible)
 assert.equal(g.obstacles.filter(o=>o.x===2&&o.z===10).length,1)
})
test('An end cap can be targeted before the first draw call',()=>{
 const {g,f,put,art}=build(),camera=new PerspectiveCamera(55,1.6,.1,300)
 put(1,10);art.update()
 const y=g.terrain.floor(2,10)+1.11
 camera.position.set(5,y+1.25,16);camera.lookAt(2,y,10);camera.updateMatrixWorld()
 const pointer=placementPointer(g,camera,art)
 pointer.aim(.5,.5);pointer.update()
 assert.equal(f.proposal?.joined,1)
 assert.equal(art.joins.filter(o=>o.visible).length,1)
 assert.ok(pointer.place());assert.equal(f.pieces[1].x,3)
})
test('Rotating a snapped preview keeps the joint on the same post',()=>{
 const {f,put}=build()
 put(1,10)
 const aim={x:3.22,z:10.32}
 const joint=f.previewItem(aim).joint
 for(let i=0;i<3;i++){
  f.rotate()
  const q=f.previewItem(aim)
  assert.equal(q.joint,joint)
  assert.ok(!q.error);assert.equal(q.piece.turn,i+1)
 }
 assert.ok(f.useSlot(aim));assert.equal(f.pieces.length,2)
 const restored=build({layout:2,pieces:f.pieces})
 assert.deepEqual(restored.f.pieces,f.pieces)
 assert.equal(restored.g.obstacles.length,9)
})
test('Filling a missing link locks both ends without extra geometry',()=>{
 const {g,f,put,art}=build()
 put(1,10);put(5,10)
 const q=f.previewItem({x:3.33,z:10.1})
 assert.equal(q.joined,2);assert.ok(!q.error)
 art.update();assert.ok(art.joins.every(r=>r.visible))
 put(3.33,10.1)
 assert.equal(g.obstacles.length,13)
 assert.equal(f.useSlot({x:3,z:10}),false)
 assert.equal(f.fences,27)
})
test('Successive diagonal joins keep exact endpoints through a reload',()=>{
 const {g:player,f,put}=build()
 player.p.x=0
 f.rotate();put(0,10)
 for(let i=0;i<3;i++){
  const a=end(f.pieces.at(-1),1)
  put(a.x+.19,a.z-.05)
  const b=end(f.pieces.at(-1),-1)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8)
 }
 const {g}=build({layout:2,pieces:f.pieces})
 assert.equal(g.obstacles.length,17)
})
