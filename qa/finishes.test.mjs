import test from 'node:test'
import assert from 'node:assert/strict'
import {joinery} from '../src/finishes.js'
import {assembly} from '../src/magic.js'
import {footprint} from '../src/furnitureArt.js'
import {furniture} from '../src/cottageFurniture.js'

test('Every furniture footprint fades before the boundary, with dark spots under the feet',()=>{
 for(const kind of Object.keys(furniture)){
  const {image:{data,width:n}}=footprint(kind)
  const alpha=(x,y)=>data[(x+y*n)*4+3]
  assert.ok(alpha(32,32)>50)
  for(let i=0;i<n;i++)assert.ok(alpha(i,0)<8&&alpha(0,i)<8)
  if(kind==='table')assert.ok(alpha(47,47)>alpha(32,32))
 }
})

test('Rotating a beam preserves local grain and one-off material overrides end after one piece',()=>{
 const mat=joinery(null),a=assembly(mat,'wood')
 const beam=angle=>a.box(0xffffff,0,0,0,3,.3,.1,0,0,angle)
 const u=beam(0).attributes.stock,v=beam(Math.PI/2).attributes.stock
 assert.deepEqual(u.array,v.array)
 a.surface('cloth')
 const brass=a.as('brass').ball(0xffffff,0,0,0,1,1,1)
 assert.equal(brass.attributes.stock.getZ(0),mat.userData.finishes.brass)
 assert.equal(beam(0).attributes.stock.getZ(0),mat.userData.finishes.cloth)
 const {position,stock}=a.done().geometry.attributes
 assert.equal(position.count,stock.count)
 assert.ok(stock.array.every(Number.isFinite))
 assert.equal(assembly().box(0xffffff,0,0,0,1,1,1).attributes.stock,undefined)
})
