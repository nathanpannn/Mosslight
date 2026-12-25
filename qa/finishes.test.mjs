import test from 'node:test'
import assert from 'node:assert/strict'
import {joinery} from '../src/finishes.js'
import {assembly} from '../src/magic.js'

test('Rotating a beam preserves local grain and one-off material overrides end after one piece',()=>{
 const mat=joinery(null),a=assembly(mat)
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
