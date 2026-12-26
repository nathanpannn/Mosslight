import test from 'node:test'
import assert from 'node:assert/strict'
import {walker} from '../src/walkingHouse.js'

test('The walking house batches its detail and keeps the boots level over a stride',()=>{
 const {root,walk}=walker(null)
 const g={wet:0,rain:0,mode:0,options:{quality:'performance',season:0},terrain:{floor:(x,z)=>.05*x-.03*z},valley:{castle:{base:0}}}
 const detail=root.getObjectByName('Trim, rivets and lamps')
 walk(0,g,80)
 assert.equal(detail.visible,false)
 let meshes=0
 root.traverse(o=>{
  if(!o.isMesh)return
  meshes++
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
 })
 assert.ok(meshes<25)
 for(let n=0;n<48;n++){
  walk(n*.1,g,12)
  root.updateMatrixWorld()
  for(const hip of root.children.slice(1)){
   const foot=hip.children[0].children[0].matrixWorld.elements
   assert.ok(Math.abs(foot[5]-1)<.00001)
   assert.ok(foot.every(Number.isFinite))
  }
 }
 assert.equal(detail.visible,true)
})
