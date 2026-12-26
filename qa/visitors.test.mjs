import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {figure,dragon,wings} from '../src/visitors.js'
import {makePainter} from '../src/anime.js'

function checkGeometry(root){
 let pieces=0
 root.traverse(o=>{
  if(!o.isMesh)return
  pieces++
  const {position,normal,color}=o.geometry.attributes
  for(const data of [position,normal,color]){
   assert.equal(data.count,position.count)
   assert.ok(data.array.every(Number.isFinite),o.name)
  }
  assert.ok(o.geometry.index.array.every(k=>k<position.count))
 })
 assert.ok(pieces>1&&pieces<=10,root.name+' uses one mesh per moving part')
}

test('story visitors fit existing rooms, with valid meshes in every form',()=>{
 const guests=[0,1,2,3,4,5].map(i=>figure(i))
 guests.push(figure(3,true),figure(5,false,true))
 for(const guest of guests){
  checkGeometry(guest)
  const box=new T.Box3().setFromObject(guest,true)
  assert.ok(Math.abs(box.min.y)<.06&&box.max.y>1.5&&box.max.y<2.6,guest.name)
 }
 assert.notEqual(guests[3].getObjectByName('Head').geometry,guests[6].getObjectByName('Head').geometry)
 assert.notEqual(guests[5].getObjectByName('Clothing').geometry,guests[7].getObjectByName('Clothing').geometry)
})

test('the same visitor in two locations shares artwork but has independent gestures and blinks',()=>{
 const a=figure(0),b=figure(0),part=(root,key)=>root.getObjectByName(key)
 const head=part(a,'Head')
 assert.equal(head.geometry,part(b,'Head').geometry)
 a.userData.pose(3.6,true,true);b.userData.pose(0)
 assert.equal(part(a,'Eyes').visible,false)
 assert.equal(part(a,'Lids').visible,true)
 assert.equal(part(b,'Eyes').visible,true)
 assert.notEqual(part(a,'Left foot').rotation.x,part(b,'Left foot').rotation.x)
 assert.notEqual(part(a,'Tied hair').rotation.x,part(b,'Tied hair').rotation.x)
 a.userData.pose(0)
 assert.equal(part(a,'Eyes').visible,true)
 assert.equal(part(a,'Left foot').position.y,part(b,'Left foot').position.y)
 const paint=makePainter([]),mat=head.material
 paint(a,()=>assert.equal(head.material,mat))
 assert.equal(head.material,mat)
})

test('spirit animations keep the mask on the robe and the face on the flames',()=>{
 const visitor=figure(1),fire=figure(4)
 const mask=visitor.getObjectByName('Porcelain mask'),flame=fire.getObjectByName('Dancing flame')
 visitor.userData.pose(1);const turn=mask.rotation.y
 visitor.userData.pose(3)
 assert.notEqual(mask.rotation.y,turn)
 assert.equal(mask.parent.name,'Shadow robe')
 fire.userData.pose(1,false,true,true)
 assert.ok(flame.rotation.x<0)
 assert.equal(fire.getObjectByName('Eyes').parent,flame)
 assert.equal(fire.getObjectByName('Firelight').parent,flame)
 assert.ok(fire.getObjectByName('Embers').rotation.x===0)
 fire.userData.pose(2)
 assert.equal(flame.rotation.x,0)
})

test('flight actors have independent wings and a repeatable, continuous river dragon pose',()=>{
 const a=wings(),b=wings(),ride=dragon()
 checkGeometry(a);checkGeometry(ride.root)
 a.children[0].rotation.z=.32
 assert.ok(b.children[0].rotation.z===0)
 const p=ride.root.getObjectByName('Flowing mane').geometry.attributes.position
 const before=p.array.slice()
 ride.swim(1.25)
 assert.ok(p.array.every(Number.isFinite))
 assert.notDeepEqual(p.array,before)
 ride.swim(0)
 assert.deepEqual(p.array,before)
})
