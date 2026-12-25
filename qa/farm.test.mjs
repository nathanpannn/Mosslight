import test from 'node:test'
import assert from 'node:assert/strict'
import {plantWildBerries,makeGardenArt} from '../src/gardenArt.js'
import {makeFarm} from '../src/farm.js'
import {Scene,Texture} from 'three'
import {makeTerrain,beacons,shrineSolids,sleeperSolids,distance} from '../src/land.js'
import {makePlay} from '../src/play.js'
import {makePlaces} from '../src/places.js'
import {makeWater} from '../src/water.js'
import {makeHollow} from '../src/hollow.js'
import {makeFoliage} from '../src/foliage.js'
import {scenery} from '../src/magic.js'
import {connectHouse} from '../src/home.js'
import {makeHouse} from '../src/interior.js'
import {makeJournal} from '../src/quest.js'
import {actionsForMenu,choices} from '../src/actions.js'
const scene=new Scene(),terrain=makeTerrain(),house=makeHouse(new Scene())
const places=makePlaces(scene,terrain),water=makeWater(scene,terrain,new Texture()),foliage=makeFoliage(scene,terrain)
const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,makeHollow(scene,terrain).solids)
const items=scenery(scene,terrain,foliage.trees,solids)
solids.push(...places.lamps(items,solids))
const species=plantWildBerries(scene,terrain,items,solids)
function fresh(store=null){
 const g=makePlay(terrain,items.map(o=>({...o})),solids,store)
 connectHouse(g,house,null)
 makeFarm(g,store)
 makeJournal(g,store,{friends:[{root:{position:beacons[1]}}]})
 g.search()
 return g
}
function advance(g,frames){for(let j=0;j<frames;j++)g.tick(1/90)}

function near(g,q){g.p.set(q.x,terrain.floor(q.x,q.z+2.7),q.z+2.7);g.v.set(0,0,0);advance(g,9);g.search()}
function hit(g,n=153){g.keys.add('Mouse0');g.press('Mouse0');advance(g,n);g.keys.clear()}
function use(g,n=10){g.keys.add('KeyE');g.press('KeyE');advance(g,n);g.keys.clear()}

function memory(){
 const map=new Map()
 return {setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)}
}
const tutorial=g=>g.journal.firstSteps(choices(g)[0])
test('Choosing a path preserves progress and lets a garden start before the crate',()=>{
 const store=memory(),g=fresh(store)
 g.journal.follow('free');assert.equal(tutorial(g),undefined)
 g.journal.follow('garden')
 assert.equal(g.farm.task,'bush')
 assert.equal(fresh(store).journal.current[0],'farm')
 assert.equal(g.journal.count,0)
 g.journal.follow('guide')
 assert.equal(tutorial(g)[0],'W')
 openLesson(g)
 assert.ok(g.journal.marks.has('restore'))
})
test('A spirit seed replants the aimed tree, including after a save with loose wood',()=>{
 const store=memory(),g=fresh(store)
 const tree=g.farm.nearest(g.items,o=>o.tree)
 near(g,tree);hit(g,154)
 assert.ok(tree.felled&&g.drops.all.has(tree.id))
 g.seeds=1;g.save()
 assert.equal(g.replant(tree),false)
 const loaded=fresh(store),t=loaded.items[tree.id],f=loaded.farm
 near(loaded,t);advance(loaded,155)
 assert.equal(f.wood,4)
 assert.equal(loaded.seeds,5)
 f.equip(0)
 assert.equal(f.previewItem(t)?.stump,t)
 assert.equal(f.useSlot(t),true)
 assert.equal(f.pieces.length,0)
 assert.equal(loaded.seeds,4)
 assert.equal(t.hp,t.max)
 assert.ok(loaded.journal.marks.has('restore'))
 assert.equal(f.useSlot(t),false)
 const result=fresh(store)
 assert.equal(result.seeds,4)
 assert.ok(!result.items[t.id].felled&&!result.harvested.has(t.id))
 assert.equal(result.farm.wood,4)
})
test('Replant guards against missing seeds, blocked space and duplicate spending',()=>{
 const g=fresh(),t=g.farm.nearest(g.items,o=>o.tree)
 near(g,t);hit(g,260)
 assert.equal(g.stump(),t)
 g.seeds=0
 assert.equal(g.replant(t),false)
 g.seeds=2
 g.p.set(t.x,t.base,t.z)
 assert.equal(g.replant(t),false)
 near(g,t);g.press('KeyR')
 assert.ok(t.felled&&g.seeds===2)
 assert.equal(choices(g)[0].id,'replant')
 use(g);use(g)
 assert.equal(g.seeds,1)
 assert.ok(!t.felled)
 near(g,t);hit(g,260)
 const balance=g.seeds
 assert.equal(g.restore(true,true),1)
 assert.equal(g.seeds,balance)
 assert.ok(!t.felled)
})
function openLesson(g){
 assert.equal(tutorial(g)[0],'W')
 g.keys.add('KeyW');advance(g,153);g.keys.clear()
 assert.equal(tutorial(g)[0],'LMB')
 hit(g);assert.equal(choices(g)[0].id,'restore')
 assert.match(g.toast,/spirit seeds.*accessories.*Acorn Shop/)
 use(g);assert.equal(g.farm.task,'bush')
}
function firstPlot(g){
 openLesson(g)
 const f=g.farm
 assert.equal(choices(g)[0].id,'guideFarm')
 assert.equal(tutorial(g)[0],'E')
 use(g);assert.equal(tutorial(g)[0],'W')
 near(g,g.journal.destination())
 assert.equal(tutorial(g)[0],'LMB')
 hit(g)
 assert.deepEqual(f.seeds,[3,0,0])
 near(g,g.journal.destination())
 assert.equal(tutorial(g)[0],'LMB')
 hit(g,245);assert.equal(f.wood,4)
 assert.equal(tutorial(g)[0],'Craft')
 assert.ok(f.craft());assert.equal(f.wood,0);assert.equal(f.fences,4)
 use(g);assert.ok(f.placing&&!f.error)
 g.press('Escape');assert.equal(f.placing,false);assert.equal(f.beds.length,0)
 use(g);use(g);assert.equal(f.beds.length,1)
 g.press('Digit4')
 assert.ok(f.useSlot(f.beds[0]))
 assert.equal(tutorial(g)[0],'3')
 g.press('Digit3')
 assert.equal(tutorial(g)[0],'RMB')
 assert.ok(f.useSlot({x:f.beds[0].x,z:f.beds[0].z-2.25}))
 assert.equal(choices(g)[0].id,'water');use(g)
 assert.equal(f.wood,0)
 return f.beds[0]
}
test('Fresh save to fruit with mouse, crafting and E, then continue into the orchard',()=>{
 const g=fresh(),b=firstPlot(g),garden=makeGardenArt(scene,g,foliage,species)
 garden.update()
 assert.equal(g.obstacles.filter(o=>o.piece).length,5)
 assert.equal(garden.models.get(b).rails.visible,false)
 advance(g,1500);garden.update()
 assert.equal(choices(g)[0].id,'pick')
 assert.equal(garden.models.get(b).plants[0].geometry,species[0].geometry)
 use(g);assert.deepEqual(g.farm.fruit,[3,0,0]);assert.deepEqual(g.farm.seeds,[3,0,0])
 assert.ok(g.journal.marks.has('farm'));assert.equal(g.journal.current[0],'orchard')
 assert.equal(tutorial(g),undefined)
 assert.ok(g.farm.recover(g.farm.pieces[0]));assert.equal(g.farm.wood,0);assert.equal(g.farm.fences,4)
 assert.equal(g.obstacles.filter(o=>o.piece).length,0)
 g.action('removeBed');garden.update()
 assert.equal(garden.models.size,0)
})
test('Reload restores fence, growth, barber appearance, inventory and cooldown',()=>{
 const store=memory(),g=fresh(store),b=firstPlot(g)
 advance(g,240);g.farm.style=[2,1,4,2];g.farm.change()
 const q=fresh(store),f=q.farm
 assert.deepEqual(f.beds[0],b);assert.deepEqual(f.style,[2,1,4,2])
 assert.deepEqual(f.seeds,[2,0,0]);assert.equal(q.obstacles.filter(o=>o.piece).length,5)
 assert.ok(f.wild[0].felled)
 f.tick(64);assert.ok(!f.wild[0].felled)
 near(q,b);use(q)
 assert.deepEqual(fresh(store).farm.fruit,[3,0,0])
})
test('Wild fruit types, no overlapping or underwater plots, fences can be reused',()=>{
 const g=fresh(),f=g.farm
 assert.equal(f.wild.length,42)
 for(let i=0;i<3;i++){f.loot(f.wild[i]);assert.equal(f.seed(),i)}
 assert.deepEqual(f.seeds,[3,3,3])
 assert.ok(f.blocked({x:0,z:48}));assert.ok(f.blocked({x:500,z:0}))
 assert.ok(f.blocked(f.wild[0]))
 near(g,{x:10.26,z:45.4});f.begin();assert.ok(!f.error);f.place()
 const b=f.beds[0]
 assert.ok(f.blocked(b));assert.equal(f.act('fence'),false)
 f.wood=4;assert.equal(f.act('fence'),false);assert.ok(f.craft());assert.equal(f.craft(),false);assert.ok(!b.fenced)
 assert.ok(f.useSlot({x:b.x,z:b.z-2.25}));assert.ok(f.recover(f.pieces[0]))
 assert.equal(f.wood,0);assert.equal(f.fences,4)
 f.act('plant');assert.equal(b.crop,2)
 g.rain=1;f.tick(16);assert.equal(b.age,32)
})
test('Walk to harvest using only the controls, without moving the avatar by hand',()=>{
 const g=fresh()
 openLesson(g)
 for(const kind of ['bush','wood']){
  assert.equal(g.farm.task,kind)
  use(g)
  assert.equal(tutorial(g)[0],'W')
  g.keys.add('KeyW')
  for(let i=0;i<260&&choices(g)[0]?.id==='guideFarm';i++)advance(g,1)
  g.keys.clear()
  assert.equal(tutorial(g)[0],'LMB')
  hit(g,245)
 }
 assert.equal(choices(g)[0].id,'craft');assert.ok(g.farm.craft())
 for(const id of ['newBed','place','plant']){
  assert.equal(choices(g)[0].id,id);use(g)
 }
 const b=g.farm.beds[0]
 assert.ok(g.farm.useSlot({x:b.x,z:b.z+2.25}))
 use(g)
 advance(g,1510);use(g)
 assert.equal(g.farm.fruit[0],3)
 assert.equal(g.journal.current[0],'orchard')
})
test('Breaking a wild bush first still gives a restore tutorial target',()=>{
 const g=fresh()
 g.journal.record('move')
 g.farm.pin=g.farm.wild[0]
 near(g,g.farm.pin);hit(g)
 assert.equal(g.farm.seeds[0],3)
 assert.equal(g.journal.current[0],'restore')
 assert.equal(g.journal.destination().kind,'wood')
 near(g,g.journal.destination());hit(g)
 assert.equal(choices(g)[0].id,'restore')
 use(g);assert.equal(g.journal.current[0],'farm')
})
test('Optional tips, lesson deferral and corrupt or old saves',()=>{
 const store=memory()
 store.setItem('mosslight.garden.v1',JSON.stringify({beds:[null,{}, {x:0,z:48}],style:[90,'bad',null],wood:-7}))
 const g=fresh(store)
 assert.deepEqual(g.farm.beds,[]);assert.equal(g.farm.wood,0)
 assert.deepEqual(g.farm.style,[5,0,0,0])
 g.journal.toggle();assert.equal(tutorial(g),undefined)
 g.journal.toggle();openLesson(g)
 g.farm.later=true;g.farm.change();g.journal.tick(0)
 assert.equal(g.journal.current[0],'orchard');assert.equal(g.journal.marks.has('farm'),false)
 g.farm.later=false;g.journal.tick(0);assert.equal(g.journal.current[0],'farm')
})
test('A drop stays on the ground until approached and pays out just once across reloads',()=>{
 const store=memory(),g=fresh(store)
 g.farm.pin=g.farm.wild[0];near(g,g.farm.pin)
 const bush=g.farm.pin
 hit(g,26)
 assert.ok(bush.felled);assert.equal(g.drops.all.size,1)
 assert.equal(g.farm.seeds[0],0)
 g.warp(-1);advance(g,7200)
 assert.equal(g.farm.seeds[0],0);assert.ok(bush.felled)
 const q=fresh(store),bag=q.drops.nearest(32)
 assert.equal(bag.source.kind,'berry')
 q.p.set(bag.x,bag.base,bag.z);advance(q,35)
 assert.equal(q.farm.seeds[0],3);assert.equal(q.drops.all.size,0)
 const last=fresh(store)
 assert.equal(last.farm.seeds[0],3);assert.equal(last.drops.all.size,0)
})
test('Crafting is atomic, persists to a newer save and never places a fence automatically',()=>{
 const store=memory()
 store.setItem('mosslight.garden.v1',JSON.stringify({wood:7}))
 const g=fresh(store)
 assert.ok(g.farm.craft());assert.equal(g.farm.beds.length,0)
 assert.equal(g.farm.wood,3);assert.equal(g.farm.craft(),false)
 assert.equal(fresh(store).farm.fences,4)
 assert.equal(fresh(store).farm.wood,3)
})
test('Nine hotbar slots wrap and number keys respect menus',()=>{
 const g=fresh(),f=g.farm
 f.scroll(-1);assert.equal(f.slot,8)
 f.scroll(1);assert.equal(f.slot,0)
 for(let i=1;i<=9;i++){g.press('Digit'+i);assert.equal(f.slot,i-1)}
 g.press('Tab');f.scroll(1);g.press('Digit4');assert.equal(f.slot,8)
 g.press('Escape');g.press('Digit5');assert.equal(f.chosen,1)
})
test('Free placement, endpoint snap, corner, rotation, single removal, and save reload',()=>{
 const store=memory(),g=fresh(store),f=g.farm
 f.wood=4;f.craft()
 assert.ok(f.useSlot({x:0,z:45}))
 assert.equal(f.beds.length,0)
 assert.ok(!f.useSlot({x:0,z:45}));assert.equal(f.fences,3)
 assert.ok(f.useSlot({x:2.37,z:45.2}));assert.equal(f.pieces[1].x,2);assert.equal(f.pieces[1].z,45)
 g.press('KeyZ');g.press('KeyZ')
 assert.ok(f.useSlot({x:3,z:44}))
 assert.equal(f.pieces[2].turn,2)
 assert.ok(!f.useSlot({x:0,z:48}));assert.ok(!f.useSlot({x:50,z:50}))
 const q=fresh(store)
 assert.deepEqual(q.farm.pieces,f.pieces);assert.equal(q.farm.fences,1)
 assert.equal(q.farm.slot,2);assert.equal(q.farm.turn,2)
 const piece=q.farm.pieces[1]
 assert.equal(q.touching({x:2,z:45,y:terrain.floor(2,45)},.1),true)
 assert.ok(q.farm.recover(piece));assert.ok(!q.farm.recover(piece))
 assert.equal(q.farm.pieces.length,2);assert.equal(q.farm.fences,2)
 assert.equal(q.touching({x:2,z:45,y:terrain.floor(2,45)},.1),false)
})
test('Preview can be stowed and does not obscure a just-placed section',()=>{
 const g=fresh(),f=g.farm,b={x:0,z:45}
 f.wood=4;f.craft()
 assert.ok(f.previewItem(b)?.piece)
 g.press('Digit3');assert.equal(f.previewItem(b),null)
 g.press('Digit3');assert.ok(f.previewItem(b)?.piece)
 assert.ok(f.useSlot(b));assert.equal(f.previewItem(b),null)
 assert.ok(!f.useSlot(b));assert.equal(f.fences,3)
 assert.ok(f.previewItem({x:2,z:45})?.piece)
 assert.ok(f.previewItem(b)?.error)
})
test('Old kits convert once and existing circular plot fences can be packed up',()=>{
 const store=memory()
 store.setItem('mosslight.garden.v1',JSON.stringify({fences:2,beds:[{x:7,z:47,fenced:true}]}))
 const g=fresh(store)
 assert.equal(g.farm.fences,8);assert.equal(g.farm.beds[0].fenced,true)
 near(g,g.farm.beds[0]);g.action('unfence')
 assert.equal(g.farm.fences,12);assert.equal(fresh(store).farm.fences,12)
})
test('Every slot places its own item and seed planting never substitutes a variety',()=>{
 const g=fresh(),f=g.farm
 g.seeds=1;f.wood=1;f.fruit=[1,1,1]
 for(const i of [0,1,6,7,8]){
  f.equip(i);assert.equal(f.quantity(),1)
  assert.ok(f.useSlot({x:2,z:45}));assert.equal(f.quantity(),0)
  assert.ok(!f.useSlot({x:0,z:45}));assert.equal(f.pieces[0].slot,i)
  assert.ok(f.recover(f.pieces[0]));assert.equal(f.quantity(),1)
 }
 near(g,{x:10.26,z:45.4});f.begin();f.place()
 const b=f.beds[0]
 f.seeds=[1,0,1];f.equip(4);assert.ok(!f.useSlot(b))
 assert.equal(b.crop,-1);assert.deepEqual(f.seeds,[1,0,1])
 f.equip(5);assert.ok(f.useSlot(b));assert.equal(b.crop,2);assert.deepEqual(f.seeds,[1,0,0])
 f.equip(3);assert.ok(!f.useSlot(b));assert.equal(f.seeds[0],1)
})
