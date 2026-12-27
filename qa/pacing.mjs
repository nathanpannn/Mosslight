// Progression benchmark. Run node qa/pacing.mjs --realtime for wall-clock pacing.
// No stocked supplies, visit commands, clock jumps, injected coordinates or test saves.
// Movement, drops, cooldowns and work use the simulation. Menu and puzzle submissions
// call their gameplay handlers directly. This measures a route, not human reading time.
import {zoneStride} from '../src/zoneMotion.js'
import assert from 'node:assert/strict'
import {plantWildBerries} from '../src/gardenArt.js'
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
const scene=new Scene(),terrain=makeTerrain(),house=makeHouse(new Scene())
const places=makePlaces(scene,terrain),water=makeWater(scene,terrain,new Texture()),foliage=makeFoliage(scene,terrain)
const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,makeHollow(scene,terrain).solids)
const items=scenery(scene,terrain.original,foliage.trees,solids)
solids.push(...places.lamps(items,solids))
plantWildBerries(scene,terrain.original,items,solids)
import {makeRouter} from '../src/routes.js'
import {makeSpace,gate} from '../src/villageMap.js'
import {makeValley,realms} from '../src/valley.js'
import {makeVillage,lots} from '../src/village.js'
for(let i=solids.length-1;i>=0;i--)if(solids[i].replaced)solids.splice(i,1)
makeSpace(terrain,items,solids)
const g=makePlay(terrain,items,solids,null)
g.options={season:0,footprints:true}
connectHouse(g,house,null)
const f=makeFarm(g,null),v=makeValley(g,null),t=makeVillage(g),s=t.s
makeJournal(g,null,{friends:[{root:{position:beacons[1]}}]})
const w=t.wildlife,r=makeRouter(g),e=t.events
const real=process.argv.includes('--realtime'),start=performance.now(),pause=new Int32Array(new SharedArrayBuffer(4))
let mastery=false
const log=(...a)=>console.log(Math.round(g.time*10)/10,...a)
const dt=1/60,moveTicks=4
function tick(n,...keys){
 g.keys.clear();for(const k of keys)g.keys.add(k)
 for(let j=0;j<n;j++){
  if(real){const ms=start+(g.time+dt)*1000-performance.now();if(ms>0)Atomics.wait(pause,0,0,ms)}
  g.tick(dt)
  if(!mastery&&Object.values(s.skills).some(n=>n>=190)){
   mastery=true;log('First mastery',JSON.stringify(s.skills))
  }
 }
 g.keys.clear()
}
function face(p,q){g.aim=Math.atan2(q.x-p.x,p.z-q.z)}
function walk(q,tol=2.45,tries=4){
 const local=!!v.zone&&v.zone!=='village',p=local?v.pos:g.p
 for(let k=0;k<tries;k++){
  if(distance(p,q)<tol)return true
  const path=local?[]:r.find(g.p,q)
  let index=0,last=0,min=Infinity
  for(let j=0;j<900;j++){
   if(distance(p,q)<tol*.87)break
   while(index<path.length&&distance(path[index],p)<(v.zone==='village'?.81:1.28))index++
   const target=distance(p,q)<4.25?q:path[index]||q
   face(p,target)
   const gap=distance(p,q)
   if(gap<min-.5){min=gap;last=j}
   if(j-last>100)break
   if(j-last===26||j-last===59)g.press('Space')
   const keys=['KeyW'];if(gap>6&&v.zone!=='village')keys.push('ShiftLeft')
   if(j-last>18&&k)keys.push(k%2?'KeyD':'KeyA')
   tick(4,...keys)
  }
  tick(26);face(p,q);tick(3)
  if(distance(p,q)<tol)return true
 }
 return false
}
function reach(q,tol){
 assert.ok(walk(q,tol),'Stuck at '+[g.p.x,g.p.z,v.zone,v.pos.x,v.pos.z].join(',')+' heading for '+[q.key,q.x,q.z])
}
function gather(tree){
 const nearby=items.filter(o=>(tree?o.tree:o.kind==='berry')&&!o.felled).sort((a,b)=>distance(a,g.p)-distance(b,g.p))
 for(const o of nearby.slice(0,8)){
  if(!walk(o,2.84,2))continue
  face(g.p,o);tick(8)
  if(g.attention!==o)continue
  g.press('Mouse0')
  for(let i=0;i<44&&!o.felled;i++)tick(4,'Mouse0')
  if(!o.felled)continue
  tick(41)
  if(g.drops.all.has(o.id)){walk(o,1.01,1);tick(14)}
  if(!g.drops.all.has(o.id))return
 }
 throw Error('No reachable '+(tree?'tree':'berry')+' at '+g.p.toArray())
}
function orchard(){
 gather(false)
 for(let j=0;j<4&&!f.beds.length;j++){
  f.begin()
  for(let i=0;i<32&&f.placing;i++){g.aim+=.2;tick(1);f.place()}
  if(f.placing){g.press('Escape');tick(30,'KeyW')}
 }
 const bed=f.beds[0]
 assert.ok(bed);assert.ok(f.act('plant'));assert.ok(f.act('water'))
 while(bed.age<32)tick(6)
 for(let i=0;i<8;i++){
  assert.ok(f.act('pick'))
  if(i===3){event();reach(bed,2.31)}
  if(i<7){assert.ok(f.act('plant'));assert.ok(f.act('water'));while(bed.age<32)tick(6)}
 }
 log('Fruit',f.fruit);event()
}
function habitat(i){
 const site=w.sites[i],p=s.wildlife.nests[i]
 reach(site,3.6)
 if(!p.seen)assert.ok(w.act('look',i),'Inactive '+i)
 if(!p.station)assert.ok(w.act('build',i))
 while(p.trust<3){
  while(p.next>s.wildlife.time)tick(6)
  assert.ok(w.act('feed',i))
 }
 log('Habitat',i,w.count());event()
}
tick(30)
g.journal.follow('free')
gather(true);log('First wood',f.wood)
reach(w.sites[0],3.3);assert.ok(w.act('look',0));assert.ok(w.act('build',0));log('First feeder',f.wood)
orchard()
while(f.wood<34)gather(true)
habitat(0)
for(const i of [2,3,4,1,5,6]){
 if(i===4)g.weather=1
 while(!w.active(i)&&g.time<1200){tick(20);event()}
 habitat(i)
}
log('All seven habitats')
function event(){
 const a=s.events
 if(a.seen&(1<<a.index)||a.index===1&&!v.bag.coin||s.wildlife.time%150>111||v.zone)return
 const begin=a.index
 while(e.target()&&a.index===begin){
  reach(e.target(),3.23)
  if(!e.finish())break
 }
 if(!e.target())log('Event',begin,a.seen)
}
function room(q){
 const p=v.pos,F=moveTicks*dt*zoneStride(g),seen=new Set(),queue=[{x:p.x,z:p.z}]
 let dest
 for(let j=0;j<queue.length&&j<9000;j++){
  const a=queue[j]
  if(distance(a,q)<(q.key==='portal'?1.32:2.27)){dest=a;break}
  for(const [dx,dz,key]of [[1,0,'KeyD'],[-1,0,'KeyA'],[0,1,'KeyS'],[0,-1,'KeyW']]){
   const x=a.x+dx*F,z=a.z+dz*F,k=Math.round(x/F)*200+Math.round(z/F)
   if(seen.has(k)||Math.abs(x)>10.1||Math.abs(z)>8.25||v.blocked(x,z))continue
   seen.add(k);queue.push({x,z,key,prev:a})
  }
 }
 const steps=[]
 for(let a=dest;a?.prev;a=a.prev)steps.push(a.key)
 for(const key of steps.reverse()){
  tick(moveTicks,key)
  if(distance(q,p)<2.63&&(q.key!=='portal'||v.near()?.key==='portal'))return
 }
 if(distance(q,p)>3.29)throw Error('Room '+q.key+' '+v.zone+' '+p.toArray()+' goal '+[q.x,q.z])
}
function arrive(q){
 if(q.area===v.zone){if(!v.zone)reach(q,2.9);else room(q);return}
 if(v.zone)v.leave()
 if(v.zone==='castle'&&!q.area)v.leave()
 if(!q.area){reach(q,2.95);return}
 const area=realms.includes(q.area)?'castle':q.area
 if(!v.zone){
  const door=v.points[{castle:'castleGate',cottage:'cabin',deep:'dive',bath:'bathgate'}[area]]
  reach(door,2.72);assert.ok(v.enter(area))
 }
 if(realms.includes(q.area)){room(v.points.portal);assert.equal(v.near()?.key,'portal');assert.ok(v.enter(q.area))}
 room(q)
}
function story(i){
 v.track(i)
 while(v.step(i)){
  if(!v.zone)event()
  const step=v.step(i),q=v.points[step[0]]
  arrive(q);tick(40)
  if(step[3]==='soar'){
   v.fly('storm')
   for(let j=0;j<1200&&v.flight;j++){face(g.p,v.rings[v.ring]);tick(2,'KeyW')}
   assert.ok(!v.flight)
  }else{
   if(step[3]==='harvest'){
    if(!real)Atomics.wait(pause,0,0,Math.max(0,v.state.mint-Date.now()))
    tick(380)
   }
   assert.ok(v.complete(step),'Action '+step[1]+' '+JSON.stringify(step[4])+' '+v.zone)
  }
 }
 while(v.zone)v.leave()
 log('Story',i,'wood',f.wood)
}
for(const i of [1,2,3,4,5,0,6])story(i)
log('Final festival',v.state.festival)
g.options.season=3
for(const i of [0,1,3,4,6,5,7]){
 const q=t.forest.sites[i]
 if(q.area)room(q);else reach(q,2.87)
 assert.ok(t.forest.observe(i),'Discovery '+i+' '+[g.mode,g.wet,g.cloud])
 if(i===6||i===7)v.leave()
}
log('Discoveries',t.forest.points()/3)
while(f.wood<38)gather(true)
reach(t.estate.gate,2.63);assert.ok(t.estate.enter())
for(let j=0;j<4;j++){assert.ok(t.estate.build(j,1));assert.ok(t.estate.use(j))}
assert.ok(v.leave())
reach(gate);assert.equal(v.zone,'village')
const local=(x,z)=>reach({x:x-13,z:z+118},2.38)
const play=(a,i)=>assert.ok(t.fair.play(a,i),'Festival '+a)
for(let j=0;j<4;j++)assert.ok(t.farmstead.plant(j))
for(const k of [0,1,2,3]){
 g.options.season=k
 if(k===0)play('face',1)
 if(k===1){
  play('start')
  while(!t.skills.master('fishing')&&g.time<1800){
   const start=performance.now();t.farmstead.castAt(start)
   tick(72)
   if(!t.farmstead.reel(real?performance.now():start+1200))log('Missed a bite')
  }
 }
 if(k===2)play('gift')
 if(k===3)for(const j of [0,2,1])play('flower',j)
 for(const point of t.fair.locations()){
  local(point.x,point.z)
  play('find',point.i)
 }
 play('finish');log('Season',k)
}
for(const [i,id]of [[0,0],[1,1],[2,3]]){
 assert.ok(t.build(i,'home'));assert.ok(t.change(i,'invite',id));assert.ok(t.neighbours.help(id,'gift'))
}
for(let j=0;j<3;j++){
 while(s.farmstead.beds[0].age<38)tick(12)
 for(let k=0;k<4;k++){
  assert.ok(t.farmstead.pick(k));if(j<2)t.farmstead.plant(k)
 }
}
const day=t.neighbours.day()
while(t.neighbours.day()===day)tick(30)
for(const id of [0,1,3])assert.ok(t.neighbours.help(id,'gift'))
for(let j=4;t.score()<90&&j<21;j++)if(!lots[j].green)assert.ok(t.build(j,'path'))
log('Growth',t.score(),'wood',f.wood,'goals',t.guardian.goals().map(a=>a[1]))
for(let j=0;j<7;j++)assert.ok(t.guardian.seal(j))
tick(5);local(0,-5)
assert.ok(t.guardian.blossom());assert.ok(mastery)
log('Guardian bloom',Math.round((performance.now()-start)/1000),'wall seconds')

assert.ok(t.sanctuaries.enter(0))
// Interior controls use fixed screen axes. Walk from the doorway to both
// channels without using the path buttons or setting the player position.
for(const j of [0,2]){
 for(let n=0;n<170;n++){
  const x=(j===0?-4.35:4.35)-v.pos.x,z=.55-v.pos.z
  if(Math.hypot(x,z)<1.55)break
  tick(3,...(Math.abs(x)>.6?[x<0?'KeyA':'KeyD']:[]),...(Math.abs(z)>.6?[z<0?'KeyW':'KeyS']:[]))
 }
 assert.ok(t.sanctuaries.use(j),'Reach the water channel')
}
assert.ok(t.sanctuaries.leave()&&s.sanctuaries.panels===1)
log('Spring stream restored',t.homes().length,'residents')
while(v.zone)v.leave()
if(s.walks.offer>=0)t.walks.release()
if(s.walks.delay)tick(Math.ceil(s.walks.delay/dt)+1)
assert.ok(t.walks.offer(0)&&t.walks.accept(),'Take a walk with an invited neighbour')
for(let i=0;i<2;i++){
 reach(t.walks.target(),2.66)
 assert.ok(t.walks.share())
}
assert.ok(s.walks.seen&1)
log('Brook memory',s.walks.visits,'walks')
