import {makeRouter,placeSteps} from '../src/routes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,Texture} from 'three'
import {makeTerrain,beacons,bridges,lifts,sites,distance,shrineSolids,sleeperSolids,rng,nest,summit} from '../src/land.js'
import {makePlay,follow,radius} from '../src/play.js'
import {makePlaces} from '../src/places.js'
import {makeWater} from '../src/water.js'
import {makeHollow} from '../src/hollow.js'
import {makeFoliage} from '../src/foliage.js'
import {scenery,magic} from '../src/magic.js'

// Build the real map once without a renderer. Each traversal gets fresh input,
// progress and obstacle state. Only the harvesting test animates scene objects.
const scene=new Scene(),terrain=makeTerrain(),step=1/90
const places=makePlaces(scene,terrain),water=makeWater(scene,terrain,new Texture())
test('The village brook has its own reflection height and shares daylight with the lake',()=>{
 const brook=scene.getObjectByName('Woodland brook'),lake=scene.getObjectByName('Jade water')
 const u=brook.material.uniforms,v=lake.material.uniforms
 const {position,uv}=brook.geometry.attributes
 assert.ok(u.planeY.value>9&&u.planeY.value<terrain.floor(-13,125))
 for(let i=0;i<position.count;i++)assert.ok(Math.abs(position.getY(i)-u.planeY.value)<.00001)
 assert.ok(uv.getX(6*109+28)>0&&uv.getX(28)<0)
 assert.equal(u.tick,v.tick)
 assert.equal(u.solar,v.solar)
 assert.notEqual(u.mirrorVP,v.mirrorVP)
 u.mirrorOn.value=v.mirrorOn.value=1
 water.reflect(null,scene,null,false)
 assert.equal(u.mirrorOn.value,0)
 assert.equal(v.mirrorOn.value,0)
})
const foliage=makeFoliage(scene,terrain)
const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,makeHollow(scene,terrain).solids)
const items=scenery(scene,terrain,foliage.trees,solids)
 solids.push(...places.lamps(items,solids))
function start(x,z){
 const g=makePlay(terrain,items.map(o=>({...o})),solids,null)
 if(x!==undefined)g.p.set(x,terrain.floor(x,z),z)
 assert.ok(!g.touching(g.p,radius),`blocked start at ${g.p.toArray()}`)
 return g
}
function verifyClear(g){
 assert.ok(!g.touching(g.p,radius-.001),`collision at ${g.p.toArray()}`)
 assert.ok(g.p.y>=terrain.floor(g.p.x,g.p.z)-.001)
}

test('spawn, updrafts and all five fast travel arrivals have clear ground and camera',()=>{
 const cam=new PerspectiveCamera()
 function check(g){
  verifyClear(g)
  assert.ok(!terrain.wet(g.p.x,g.p.z))
  assert.equal(g.p.y,terrain.floor(g.p.x,g.p.z))
  assert.ok(follow(g,cam,step,true))
  assert.ok(g.arm>=g.zoom-.01,`obstructed camera at ${g.p.toArray()}`)
 }
 check(start())
 for(const [i,{x,z}] of lifts.entries()){
  const g=start(x,z)
  check(g)
  g.press('KeyE')
  assert.equal(g.activeLift,i)
 }
 assert.equal(beacons.length,5)
 for(const [i,b] of beacons.entries()){
  const g=start(b.x,b.z+2.2)
  g.press('KeyE')
  assert.ok(g.activated.has(i))
  g.press('KeyX')
  assert.ok(g.warp(i))
  check(g)
  assert.ok(distance(g.p,b)>=2 && distance(g.p,b)<3.45,`unsafe arrival at ${b.name}`)
  g.tick(step)
  assert.equal(g.totem,i)
 }
})

test('the mountain trail can be walked, collected and revisited after saving',()=>{
 let record
 const store={getItem(){return record},setItem(_,v){record=v}}
 const play=()=>makePlay(terrain,items.map(x=>({...x})),solids,store)
 const g=play(),path=terrain.routes.at(-1)
 assert.equal(g.warp(5),false)
 g.press('KeyM');g.press('Digit6');assert.equal(g.marker,5)
 g.p.copy(path[0]);g.p.y=terrain.floor(g.p.x,g.p.z)
 g.keys.add('KeyW')
 let i=0
 for(let n=0;n<1700&&i<path.length;n++){
  while(i<path.length&&distance(path[i],g.p)<1.45)i++
  if(i===path.length)break
  g.aim=Math.atan2(path[i].x-g.p.x,g.p.z-path[i].z)
  g.tick(step)
  verifyClear(g);assert.ok(g.grounded)
 }
 assert.equal(i,path.length)
 assert.equal(g.trail.size,7);assert.equal(g.seeds,14)
 assert.ok(distance(g.p,nest)<13.6)
 g.press('KeyE');assert.ok(g.rest&&g.found);verifyClear(g)
 assert.equal(g.seeds,29)
 g.press('Space');g.keys.add('KeyW').add('Space')
 for(let i=0;i<148;i++)g.tick(step)
 assert.ok(g.glide&&!g.rest&&g.p.y>74)
 const r=play()
 assert.ok(r.found&&r.trail.size===7)
 assert.ok(r.warp(5));assert.ok(distance(r.p,summit)<3)
 r.press('KeyE');r.press('KeyE');r.press('KeyQ')
 assert.ok(!r.grounded&&r.seeds===29)
})

test('70,000 steps with generated obstacles, wind calls, map edges and steep slopes',()=>{
 const random=rng(51),cam=new PerspectiveCamera(),g=start(),starts=lifts.concat(beacons,summit)
 const cells=new Set()
 let nearView=0
 for(let q=0;q<100;q++){
  g.warp(-1)
  const b=starts[q%starts.length],z=b.z+(b.name?2.2:0)
  g.p.set(b.x,terrain.floor(b.x,z),z);g.aim=random()*6.28;g.seeds=50
  for(let n=0;n<700;n++){
   if(n%100===0){
    g.keys.clear();g.look((random()-.5)*770,(random()-.5)*98)
    g.keys.add('KeyW').add('ShiftLeft')
    if(random()<.4)g.keys.add('Space')
    if(random()<.2)g.press('KeyQ')
    else if(random()<.72)g.press('Space')
    if(random()<.15)g.press('KeyF')
   }
   const y=g.p.y
   g.tick(step)
   if(!follow(g,cam,step))nearView++
   cells.add(Math.round(g.p.x/6)+','+Math.round(g.p.z/6))
   assert.ok(!g.touching(g.p,radius-.015),'collision at '+g.p.toArray())
   assert.ok(cam.position.y>=terrain.floor(cam.position.x,cam.position.z)+.22)
   assert.ok(Math.hypot(g.p.x,g.p.z)<=154.001)
   assert.ok(g.p.y>=terrain.floor(g.p.x,g.p.z)-.002)
   assert.ok(g.speed<15&&Math.abs(g.p.y-y)<.57,'unexpected displacement at '+g.p.toArray())
  }
 }
 console.log(cells.size+' distinct 6m grid cells, '+nearView+' close camera samples')
})


test('both bridge decks can be crossed end to end in either direction',()=>{
 for(const b of bridges)for(const dir of [-1,1]){
  const g=start(b.x-9*dir,b.z)
  g.keys.add(dir>0?'KeyD':'KeyA').add('ShiftLeft')
  let peak=0
  for(let i=0;i<150;i++){
   const last=g.p.y
   g.tick(step)
   verifyClear(g)
   assert.ok(g.grounded && !g.swim)
   assert.ok(Math.abs(g.p.y-last)<.1)
   assert.equal(g.p.y,terrain.floor(g.p.x,g.p.z))
   if(Math.abs(g.p.x-b.x)<8)peak=Math.max(peak,g.p.y)
  }
  assert.ok(peak>1.35 && (g.p.x-b.x)*dir>9)
 }
})

test('both rails stop swimmers below the deck and runners above it',()=>{
 for(const b of bridges)for(const side of [-1,1]){
  const swimmer=start(b.x,b.z+5*side),runner=start(b.x,b.z)
  swimmer.keys.add(side<0?'KeyS':'KeyW')
  runner.keys.add(side<0?'KeyW':'KeyS').add('ShiftLeft')
  for(let i=0;i<140;i++){
   swimmer.tick(step)
   runner.tick(step)
   verifyClear(swimmer)
   verifyClear(runner)
   assert.ok(swimmer.swim && swimmer.p.y<0,'swimmer stepped through a rail')
   assert.ok(runner.grounded && runner.p.y>1.35,'runner crossed the rail')
  }
  // They reached opposite sides of the same rail, not an unrelated obstacle.
  const outside=(swimmer.p.z-b.z)*side,inside=(runner.p.z-b.z)*side
  assert.ok(outside>2.33+radius-.01 && outside<3.1)
  assert.ok(inside>1.25 && inside<1.45)
 }
})

test('gliding from the eastern updraft lands on Orchard House and supports its roof center',()=>{
 const lift=lifts[1],house=sites.find(s=>s.name==='Orchard House')
 const g=start(lift.x,lift.z)
 g.aim=Math.atan2(house.x-lift.x,lift.z-house.z)
 g.keys.add('KeyW').add('ShiftLeft').add('Space')
 g.press('KeyE')
 assert.equal(g.activeLift,1)
 let glided=false,landed=false,centerTicks=0
 for(let i=0;i<800;i++){
  g.tick(step)
  verifyClear(g)
  if(g.glide)glided=true
  if(distance(g.p,house)<.9)g.keys.clear()
  if(!landed && g.grounded){
   assert.ok(glided && distance(g.p,house)<6)
   landed=true
  }
  if(landed){
   assert.ok(g.grounded && g.p.y>house.y+7.5,`fell through the roof at tick ${i}`)
   if(distance(g.p,house)<.9)centerTicks++
  }
 }
 assert.ok(centerTicks>180 && distance(g.p,house)<.9)
})

test('each harvestable type breaks, leaves the scene, and regrows with its collision restored',()=>{
 const fx=magic(scene,terrain,items,new Texture())
 const g=makePlay(terrain,items,solids,null,fx.notify)
 function advance(n){
  for(let i=0;i<n;i++){g.tick(step);fx.update(step,g)}
 }
 for(const type of ['tree','rock','crystal','wood','fence']){
  const item=items.find(e=>type==='tree'?e.tree:e.kind===type)
  assert.ok(item,`missing ${type}`)
  const {x,z,r,root,respawn}=item
  g.press('KeyX')
  g.p.set(x,terrain.floor(x,z+r+1.55),z+r+1.55)
  g.heading=Math.PI
  verifyClear(g)
  assert.ok(g.touching(respawn,.1))
  for(let hit=0;hit<item.max;hit++){
   g.press('KeyF')
   assert.equal(g.strike?.id,item.id)
   advance(48)
   assert.equal(item.hp,item.max-hit-1)
   if(item.fracture&&item.hp)assert.ok(root.geometry.attributes.position.count<item.original.attributes.position.count)
  }
  assert.ok(item.felled && g.harvested.has(item.id))
  assert.ok(!g.touching(respawn,.1))
  if(item.tree)assert.ok(Math.abs(root.rotation.z)>.05,'tree did not tip')
  advance(90)
  assert.ok(root.parent===null,`${type} remained in scene`)
  if(item.tree){
   assert.ok(item.stump?.visible&&item.stump.parent===scene)
   const seeds=g.seeds
   g.press('KeyE')
   assert.equal(g.seeds,seeds-1)
   assert.ok(!item.stump)
   assert.ok(root.scale.y<1)
  }else g.press('KeyR')
  advance(90)
  if(item.tree)assert.equal(root.scale.y,1)
  assert.ok(!item.felled && !g.harvested.has(item.id))
  assert.equal(item.hp,item.max)
  assert.ok(root.parent===scene && root.visible)
  assert.ok(root.position.distanceTo(respawn)<.001)
  assert.equal(root.rotation.z,0)
  if(item.fracture)assert.equal(root.geometry,item.original)
  assert.ok(g.touching(respawn,.1))
 }
})
test('Outdoor guide routes cross the brook and reach all acorns and the nest',()=>{
 const g=start(),router=makeRouter(g)
 let from=g.p
 for(const target of [beacons[1],...g.acorns,{x:nest.x,z:nest.z+10}]){
  const path=router.find(from,target)
  assert.ok(path.length,'no trail to '+target.x+', '+target.z)
  if(from===g.p)assert.ok(path.some(q=>terrain.deck(q.x,q.z)>0))
  assert.ok(path.every(q=>q.y>0))
  assert.ok(placeSteps(path,false).length)
  from=path.at(-1)
  if(g.acorns.includes(target))assert.ok(distance(from,target)<=2.38&&Math.abs(from.y-target.y)<3.1)
 }
 assert.ok(distance(from,nest)<13.6&&from.y>56.5)
})

