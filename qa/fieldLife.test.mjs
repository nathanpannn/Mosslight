import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,Texture,Vector3} from 'three'
import {makeFieldLife} from '../src/fieldLife.js'
import {christmas} from '../src/christmas.js'
import {makeTotoro} from '../src/totoro.js'

const ground={height:()=>0,floor:()=>0}
test('festive props use the original tree parent and hide outside winter',()=>{
 const scene=new Scene(),root=new Group(),mesh=new Group()
 scene.add(root);root.add(mesh)
 const holiday=christmas(scene,ground,[{root,mesh,x:-11.4}],new Texture())
 for(const season of [0,2,3,2,1]){
  holiday.update({time:2,mode:2,options:{season}})
  assert.equal(holiday.fir.visible,season===2)
  assert.equal(mesh.visible,season!==2)
  assert.equal(holiday.house.visible,season===2)
  assert.equal(holiday.fir.parent,root)
  scene.remove(root)
  assert.equal(scene.getObjectByName('Christmas fir'),undefined)
  scene.add(root)
 }
})
test('birds take off and land, and removed props leave no contact patch',()=>{
 const item={x:0,z:42,r:1,root:new Group()}
 const life=makeFieldLife(new Scene(),ground,[item],new Texture())
 const g={p:new Vector3(-2.28,0,42.25),mode:0,time:0,rain:0}
 for(let i=0;i<20;i++){g.time+=.1;life.update(.1,g)}
 assert.equal(life.shadows.count,1)
 assert.ok(life.birds[0].root.position.y>3)
 item.felled=true;g.p.set(0,0,48)
 for(let i=0;i<26;i++){g.time+=.1;life.update(.1,g)}
 assert.equal(life.shadows.count,0)
 assert.ok(life.birds[0].root.position.y<.3)
 g.mode=2;life.update(.1,g)
 assert.ok(life.birds.every(b=>!b.root.visible))
})
test('poses settle on movement and do not interrupt the glider',()=>{
 const hero=makeTotoro(),part=name=>hero.root.getObjectByName(name)
 const advance=(seconds,state={})=>{for(let i=0;i<seconds*20;i++)hero.update(.05,state)}
 advance(6)
 assert.equal(part('Sleepy yawn').visible,true)
 assert.ok(part('Arm 1').rotation.z>2)
 advance(6)
 assert.ok(part('Arm 1').rotation.z>2.5)
 advance(10)
 assert.ok(part('Step 1').position.z>.5)
 advance(1,{speed:7,grounded:false,glide:true})
 assert.ok(part('Step 1').position.z<.35)
 assert.equal(part('Leaf sail').visible,true)
 advance(1,{rain:1,options:{season:1}})
 assert.ok(part('Arm 1').rotation.z>1.9)
 advance(1,{rain:1,options:{season:2}})
 assert.ok(part('Arm 1').rotation.z<.2)
})
