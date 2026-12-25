import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {makePlay, readProgress, radius, follow} from '../src/play.js'
import {makeTerrain, beacons, lifts, bridges, river, distance, rng, TAU} from '../src/land.js'

// Drive the same input and simulation entry points as the release, without a
// renderer, window, or external data. Relocation isolates each test fixture.
const valley=makeTerrain()
const grass={floor:()=>0,height:()=>0,shore:()=>30}
function storeFixture(){
 const memory=new Map()
 return {getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
}
function sim({terrain=grass,items=[],solids=[],store=storeFixture()}={}){
 const events=[]
 const g=makePlay(terrain,items,solids,store,(k,obj)=>events.push([k,obj]))
 return Object.assign(g,{events,store,count:k=>events.filter(e=>e[0]===k).length})
}
function at(g,x,z){
 g.p.set(x,g.terrain.floor(x,z),z)
 g.v.set(0,0,0)
 return g
}
function frames(g,n,dt=1/60){
 for(let i=0;i<n;i++)g.tick(dt)
}
function close(a,b,tol=1e-5){
 assert.ok(Math.abs(a-b)<=tol,`expected ${a} to be within ${tol} of ${b}`)
}
function keys(g,...list){g.keys.clear();list.forEach(k=>g.keys.add(k))}

test('W and D follow camera yaw, normalize diagonal speed and stop on release',()=>{
 for(const yaw of [0,.75,Math.PI/2,-Math.PI/2,Math.PI]){
  for(const [key,offset] of [['KeyW',0],['KeyD',Math.PI/2]]){
   const g=sim()
   g.look(yaw/.0039,0);keys(g,key);frames(g,60)
   close(g.v.x,6.65*Math.sin(yaw+offset))
   close(g.v.z,-6.65*Math.cos(yaw+offset))
   close(Math.sin(g.heading),g.v.x/6.65)
   close(Math.cos(g.heading),g.v.z/6.65)
   keys(g,'KeyW','KeyD','ShiftLeft');frames(g,60);close(g.speed,11.6)
   keys(g);frames(g,60);close(g.speed,0)
   assert.ok(g.count('step')>0)
  }
 }
})

test('meadow walking follows the terrain, jump clears two metres and held jump glides',()=>{
 const g=sim({terrain:valley})
 assert.equal(g.terrain.wet(g.p.x,g.p.z),false)
 keys(g,'KeyW')
 for(let i=0;i<54;i++){
  g.tick(1/60);close(g.p.y,valley.floor(g.p.x,g.p.z));assert.ok(g.grounded)
 }
 keys(g);frames(g,48)
 const y=g.p.y
 keys(g,'Space');g.press('Space');frames(g,28)
 assert.ok(g.p.y>y+2 && !g.grounded && g.glide)
 frames(g,12);assert.ok(g.v.y>=-2.1 && g.v.y<0)
 keys(g);frames(g,90);assert.ok(g.grounded && !g.glide)
 assert.equal(g.count('jump'),1);assert.equal(g.count('land'),1)
 close(g.p.y,valley.floor(g.p.x,g.p.z))
})

test('all updrafts lift, transition into glide and land',()=>{
 for(const [i,a] of lifts.entries()){
  const g=at(sim({terrain:valley}),a.x,a.z),y=g.p.y
  g.press('KeyE')
  assert.equal(g.activeLift,i);assert.equal(g.count('lift'),1)
  // The taller east gust takes an extra 0.13 seconds to crest.
  frames(g,82);assert.ok(g.glide && g.p.y>y+(i===1?18:13))
  frames(g,190);assert.ok(g.grounded && !g.glide);close(g.p.y,y)
 }
})

test('landing shockwave breaks nearby props once and leaves distant pieces intact',()=>{
 const items=[{x:2,z:48,r:.4,h:2,max:3,tree:true},{x:-2,z:48,r:.45,h:1,max:2,kind:'rock'},{x:7,z:48,r:.4,h:1,max:1}]
 const g=sim({items})
 g.press('Space');frames(g,15);g.press('KeyF');assert.ok(g.slam)
 frames(g,20);assert.ok(!g.slam && g.grounded);assert.equal(g.count('pulse'),1)
 assert.equal(g.count('smash'),2);assert.equal(g.seeds,0)
 frames(g,150);assert.equal(g.seeds,7)
 assert.deepEqual(items.map(e=>e.felled),[true,true,false])
 assert.deepEqual([...readProgress(g.store).harvested],[0,1])
})

test('harvesting, loading, avoiding occupied regrowth, then restoring and reloading',()=>{
 const fixture=()=>[{x:0,z:50,h:1.4,r:.5,kind:'crystal',max:2}]
 const g=sim({items:fixture()})
 g.press('KeyF');frames(g,31);assert.equal(g.items[0].hp,1);assert.equal(g.seeds,0)
 g.press('Mouse0');frames(g,31)
 assert.ok(g.items[0].felled);assert.equal(g.seeds,0)
 frames(g,150);assert.equal(g.seeds,5)
 assert.ok(!g.touching({x:0,y:0,z:50},radius))
 const resumed=sim({items:fixture(),store:g.store})
 assert.ok(resumed.items[0].felled)
 at(resumed,0,50);resumed.press('KeyR');assert.ok(resumed.items[0].felled)
 at(resumed,0,48);resumed.press('KeyR');assert.equal(resumed.count('restore'),1)
 const reset=sim({items:fixture(),store:g.store})
 assert.equal(reset.items[0].hp,2);assert.ok(!reset.items[0].felled)
 assert.ok(reset.touching({x:0,y:0,z:50},radius));assert.equal(reset.seeds,5)
})

test('sprint into thin trunks at 30, 60 and 120 Hz cannot tunnel',()=>{
 for(const hz of [30,60,120]){
  const o={x:0,z:41,h:7,r:.12,tree:true}
  const g=sim({solids:[o]});keys(g,'KeyW','ShiftLeft')
  for(let i=0;i<2*hz;i++){
   g.tick(1/hz)
   assert.ok(g.p.z>=o.z+radius+o.r-.001)
  }
  close(g.p.z,o.z+radius+o.r,.001)
  keys(g,'KeyW','KeyD');frames(g,hz,1/hz);assert.ok(g.p.z<o.z)
 }
})

test('jumping onto a roof, canopy or rock stays supported without falling through or ejecting sideways',()=>{
 for(const type of ['building','tree','rock']){
  const o={x:0,z:46.8,r:.47,h:1.5,[type]:true}
  const g=sim({solids:[o]})
  keys(g,'KeyW');g.press('Space')
  for(let i=0;i<120;i++){
   if(i===29)keys(g)
   g.tick(1/60)
   assert.ok(!g.touching(g.p,radius-.02),`${type} penetration at frame ${i}`)
   assert.ok(g.speed<12.1,`unexpected sideways ejection at frame ${i}`)
  }
  assert.ok(g.grounded);close(g.p.y,o.h)
  keys(g,'KeyS');frames(g,75);assert.ok(g.grounded);close(g.p.y,0)
 }
})

test('both bridge decks cross continuously, brook crossings swim and return to shore',()=>{
 for(const b of bridges){
  const g=at(sim({terrain:valley}),b.x-8,b.z);keys(g,'KeyD')
  let peak=0
  for(let i=0;i<151;i++){
   g.tick(1/60);assert.ok(g.grounded && !g.swim)
   close(g.p.y,valley.floor(g.p.x,g.p.z));peak=Math.max(peak,g.p.y)
  }
  assert.ok(g.p.x>b.x+8);close(peak,1.36,.001);assert.equal(g.count('splash'),0)
 }
 for(const z of [20,47,59]){
  const x=river(z),g=at(sim({terrain:valley}),x-9,z)
  keys(g,'KeyD')
  let swimming=0
  for(let i=0;i<190;i++){
   g.tick(1/60)
   if(g.swim){
    swimming++;assert.ok(!g.grounded&&!g.glide&&g.p.y>=-.58)
    g.press('KeyF');assert.ok(!g.slam&&!g.swing)
   }
  }
  assert.ok(swimming>25 && g.count('splash')>0 && g.grounded && !g.swim)
  assert.ok(g.p.x>x+7)
 }
})

test('activations unlock each map destination once; progress survives reload',()=>{
 const g=sim({terrain:valley})
 for(const [i,b] of beacons.entries()){
  assert.equal(g.warp(i),false)
  g.press('KeyM');g.press('Digit'+(i+1));assert.equal(g.marker,i)
  at(g,b.x,b.z);g.press('KeyE');assert.ok(g.activated.has(i))
  g.press('KeyE');assert.equal(g.panel,'map')
  g.press('Digit0');assert.equal(g.panel,'')
  assert.equal(g.p.x,0);assert.equal(g.p.z,48)
  assert.equal(g.seeds,8*(i+1))
 }
 assert.equal(g.count('awaken'),5)
 const resumed=sim({terrain:valley,store:g.store})
 assert.equal(resumed.activated.size,5);assert.equal(resumed.marker,-1)
 for(const [i,spot] of beacons.entries()){
  resumed.press('KeyM');resumed.press('Digit'+(i+1))
  close(distance(resumed.p,spot),2.2)
  close(resumed.p.y,valley.floor(resumed.p.x,resumed.p.z))
 }
 resumed.press('KeyX');close(resumed.p.z,48)
})

test('paused simulation freezes and inaccessible storage does not stop play',()=>{
 const broken={getItem(){throw Error('unavailable')},setItem(){throw Error('unavailable')}}
 const g=sim({store:broken});keys(g,'KeyW');frames(g,20);g.press('KeyH')
 const last=g.p.clone(),t=g.time;frames(g,30)
 assert.equal(g.time,t);assert.deepEqual(g.p,last)
 g.press('Escape');g.press('KeyV');g.press('KeyT')
 assert.equal(g.mode,1);assert.equal(g.mute,true)
})

test('third person stays horizontally centred on PC with the tutorial trail on or off',()=>{
 const g=at(sim(),0,48)
 g.options={footprints:true,fov:54}
 g.journal={current:['cross'],enabled:true}
 const cam=new PerspectiveCamera(54,16/9,.067,708)
 for(const aspect of [4/3,16/9,21/9]){
  cam.aspect=aspect;cam.updateProjectionMatrix()
  for(const angle of [0,.52,1.72,-2.4])for(const enabled of [false,true]){
   g.aim=angle;g.options.footprints=enabled
   follow(g,cam,1/60,true)
   assert.ok(Math.abs(g.p.clone().project(cam).x)<1e-6)
  }
 }
 g.stick={x:0,z:0}
 follow(g,cam,1/60,true)
 assert.ok(g.shoulder>0,'touch layout keeps its trail framing')
})
test('camera pulls in before a solid, releases smoothly and stays above terrain',()=>{
 const o={x:0,z:52,r:1,h:8},g=sim({solids:[o]}),cam=new PerspectiveCamera()
 follow(g,cam,1/60,true)
 assert.ok(g.arm<3 && g.arm>2 && distance(cam.position,o)>o.r+.32)
 o.felled=true;const last=g.arm;follow(g,cam,1/60)
 assert.ok(g.arm>last && g.arm<g.zoom)
 for(let i=0;i<150;i++)follow(g,cam,1/60)
 close(g.arm,g.zoom)
 g.look(0,-1000);follow(g,cam,1/60,true);assert.ok(cam.position.y>=.24)
})

test('seeded runs at map boundary, across terrain and around obstacle fields',()=>{
 const random=rng(701),cam=new PerspectiveCamera()
 const solids=Array.from({length:64},(_,i)=>({x:i%8*5-17.5,z:Math.floor(i/8)*5+30,h:4+random()*4,r:.13+random()*.88}))
 const g=sim({terrain:valley,solids});keys(g,'KeyS','ShiftLeft')
 frames(g,660);close(Math.hypot(g.p.x,g.p.z),154,.01)
 g.press('KeyX')
 for(let i=0;i<12500;i++){
  if(i%500===0){
   g.press('KeyX')
   if(i%1000===0){
    const a=random()*TAU
    at(g,129*Math.sin(a),129*Math.cos(a))
   }
  }
  if(i%19===0){
   g.look((random()-.5)*970,(random()-.5)*380)
   keys(g,random()<.76?'KeyW':'KeyS',random()<.5?'KeyD':'KeyA','ShiftLeft')
   if(random()<.18)g.press('Space')
   if(random()<.23)g.keys.add('Space')
   if(random()<.08)g.press('KeyF')
  }
  const dt=1/[60,60,120,30][i%4]
  g.tick(dt);follow(g,cam,dt)
  assert.ok(g.p.toArray().every(Number.isFinite)&&cam.matrixWorld.elements.every(Number.isFinite))
  assert.ok(Math.hypot(g.p.x,g.p.z)<=154.001,`escaped map at ${i}`)
  assert.ok(g.p.y>=valley.floor(g.p.x,g.p.z)-.002,`under terrain at ${i}`)
  assert.ok(!g.touching(g.p,radius-.015),`inside obstacle at ${i}`)
  assert.ok(cam.position.y>=valley.floor(cam.position.x,cam.position.z)+.22)
 }
})
