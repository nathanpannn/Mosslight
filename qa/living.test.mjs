import test from 'node:test'
import assert from 'node:assert/strict'
import {readClock,selectTime,advanceTime,clockLabel,sunlight} from '../src/clock.js'

test('Auto time wraps midnight and respects manual selection, story cues, pause and old saves',()=>{
 const g={mode:0,clock:readClock(null,0),options:{},save(){}}
 assert.equal(clockLabel(g),'08:00')
 advanceTime(g,600);assert.equal(g.mode,1)
 advanceTime(g,360);assert.equal(clockLabel(g),'00:00')
 g.panel='settings';advanceTime(g,600);assert.equal(g.mode,2)
 g.panel='';selectTime(g,0);advanceTime(g,600);assert.equal(clockLabel(g),'08:00')
 selectTime(g,3);g.mode=2;advanceTime(g,60);assert.equal(clockLabel(g),'23:00')
 assert.equal(readClock({mode:2},2).auto,false)
 for(let i=0;i<1440;i++){
  const q=sunlight(i/60)
  assert.ok(q.y>0&&Math.abs(q.night+q.day+q.dusk-1)<1e-6)
 }
})
import {makeValley} from '../src/valley.js'
import {makeVillage,validVillage,lots} from '../src/village.js'
import {arrange,spots,furniture} from '../src/cottageFurniture.js'
import {stories} from '../src/stories.js'
import {Vector3,Scene,PerspectiveCamera} from 'three'
import {villageOrigin} from '../src/villageMap.js'
import {follow} from '../src/play.js'
import {fieldPins,pinTrail} from '../src/fieldPins.js'
import {destinations} from '../src/land.js'
import {gate} from '../src/villageMap.js'
import {home} from '../src/play.js'

test('Map badges keep a pinned homestead visible, preserve the goal and avoid numbered stops',()=>{
 const {g,s,guardian,estate}=start(),places=[...destinations,home,gate]
 const pins=size=>fieldPins(g,places,size/320)
 g.journal.enabled=true;g.panel='map';g.keys=new Set(['KeyW'])
 assert.ok(guardian.pin('goal0'))
 const [pin]=pins(240)
 assert.equal(pins(240).length,1)
 assert.ok(pin.combined);assert.equal(pin.id,'goal0')
 assert.equal(pin.q,estate.gate)
 pinTrail(g,pin.id)
 assert.equal(s.guardian.trail,'goal0');assert.equal(g.panel,'');assert.equal(g.keys.size,0)
 guardian.clear()
 for(const width of [178,240,320,400]){
  const [a,b]=pins(width)
  assert.equal(a.symbol,'H');assert.equal(b.symbol,'★')
  for(const p of [a,b])for(const q of places){
   assert.ok(Math.hypot(p.x-q.x,p.z-q.z)*width/320>=23)
  }
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)*width/320>=23)
 }
 pinTrail(g,'home');assert.equal(s.guardian.trail,'home')
})
function start(){
 const records=new Map()
 const store={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}
 const g={p:new Vector3(),v:new Vector3(),keys:new Set(),time:0,mode:0,obstacles:[],options:{season:1},
  farm:{wood:0,fruit:[0,2,1],beds:[],change(){}},journal:{marks:new Set()},home:{game:{}},
  message(){},save(){},search(){},touching(){return false},terrain:{floor(){return 1}}}
 function load(){makeValley(g,store);return makeVillage(g)}
 const t=load();assert.ok(t.enter())
 return {...t,load}
}

test('Sanctuary requires a visit, respects weather and saves each recovered habitat',()=>{
 const {s,v,g,wildlife:w,load}=start()
 g.farm.wood=14;g.farm.fruit=[21,0,0];g.wet=.2
 for(let i=0;i<7;i++){
  g.mode=i>=5?2:1
  assert.ok(v.go(w.sites[i]))
  assert.equal(v.near().key,'field:wildlife:look:'+i)
  assert.ok(w.act('look',i));assert.ok(w.act('build',i));assert.ok(!w.act('build',i))
  for(let j=0;j<3;j++){assert.ok(w.act('feed',i));assert.ok(!w.act('feed',i));w.tick(31)}
  assert.equal(w.rare(i),true)
 }
 assert.equal(w.count(),7);assert.equal(load().wildlife.count(),7);assert.equal(g.farm.wood,0)
 s.wildlife.nests[0].trust=4;assert.equal(validVillage(s),false)
})

test('Invitations wait for story completion, share rewards once and respond to rain',()=>{
 const {v,s,g,load,social:o}=start()
 o.tick();assert.equal(o.current,null)
 v.steps[0]=stories[0].length;v.steps[2]=stories[2].length;o.tick()
 assert.ok(v.go(o.current.at));assert.ok(o.join());assert.ok(!o.join())
 assert.equal(load().s.social.visits,1)
 g.rain=.8;s.wildlife.time+=101;o.tick();assert.equal(o.current.i,5)
 assert.equal(o.join(),false)
})

test('All eight events cycle, pay once, survive saves and bring the lost kit home',()=>{
 const {v,s,g,events:e,load}=start()
 g.farm.beds.push({crop:1,age:0})
 for(let i=0;i<8;i++){
  s.wildlife.time=i*150;e.tick()
  for(let j=0;j<3&&e.target();j++){
   assert.ok(v.go(e.target()));assert.ok(e.finish());assert.equal(e.finish(),false)
  }
  assert.equal(s.events.count,i+1)
 }
 assert.equal(g.farm.beds[0].age,32);assert.equal(load().s.events.seen,255)
})

test('Private home shares stock and saves improvements without changing any village cottage',()=>{
 const {v,g,estate:e,dwelling:h,s,load}=start()
 g.farm.wood=200;assert.ok(e.enter())
 for(let i=0;i<10;i++)assert.ok(e.build(i,i+1))
 assert.ok(e.use(2));assert.ok(!e.use(2))
 assert.ok(h.enter(-2));assert.ok(h.style(1,2))
 assert.ok(arrange(g.village,'craft',1,'sofa'))
 assert.ok(h.leave());assert.equal(v.zone,'estate')
 assert.equal(load().s.estate.room.layout[1].kind,'sofa')
 assert.ok(s.plots.every(p=>!p))
})

test('Practice earns permanent mastery and stops at level twenty',()=>{
 const {skills:k,v,load}=start()
 for(const key of ['care','farming','crafting','fishing','forestry','exploration','cooking']){
  assert.ok(k.earn(key,40));assert.equal(k.level(key),5)
  assert.ok(k.earn(key,150));assert.equal(k.level(key),20);assert.ok(!k.earn(key,1))
 }
 assert.equal(load().skills.total(),140);assert.ok(!k.earn('invalid',5))
})

test('Ancient Heart and seven different seals are required to bloom exactly once',()=>{
 const {s,v,g,guardian:q,load}=start()
 assert.ok(!q.seal(1));assert.ok(!q.blossom())
 s.memory=90;s.estate.plots.fill(2);s.wildlife.nests.forEach(p=>p.trust=3)
 s.neighbours.forEach(p=>p.xp=5);s.estate.harvest=17;s.forest.seen=255;s.fair.rounds.fill(1);s.events.seen=255
 for(let i=0;i<7;i++){assert.ok(q.seal(i));assert.ok(!q.seal(i))}
 assert.ok(!q.blossom());v.pos.set(0,0,-5);assert.ok(q.blossom())
 assert.ok(!q.blossom());assert.equal(load().s.guardian.bloom,true)
})

test('Walk or sail all routes, reject wrong runes and retain the six expedition trophies',()=>{
 const {journeys:r,s,g,v,load}=start()
 g.wardrobe={owned:[]}
 for(let i=0;i<6;i++){
  assert.ok(r.enter(i));assert.ok(!r.collect())
  for(let j=0;j<3;j++){
   const p=r.goal()
   for(let n=0;n<900&&s.journeys.steps[i]===j;n++){
    const dx=p.x-v.pos.x,dz=p.z-v.pos.z
    if(Math.hypot(dx,dz)<1.6&&i!==5)break
    r.move(1/60,key=>({KeyA:dx<-.12,KeyD:dx>.12,KeyW:dz<-.12,KeyS:dz>.12}[key]||false))
   }
   if(i===0||i===1)for(let n=0;n<55;n++)r.move(1/60,()=>false)
   if(i===4)assert.ok(!r.collect(3))
   if(i!==5)assert.ok(r.collect([2,0,1][j]))
   assert.equal(s.journeys.steps[i],j+1)
  }
  assert.ok(v.leave())
 }
 assert.equal(g.wardrobe.owned.length,6)
 assert.deepEqual(load().s.journeys.awards,[1,1,1,1,1,1])
})

test('Pinning a goal keeps a trail across reload and grants one short event grace period',()=>{
 const {t,v,g,s,guardian,events,load}=start()
 g.journal.enabled=true
 s.wildlife.time=148
 assert.ok(guardian.pin('goal6'))
 assert.equal(guardian.guide().target,events.target())
 s.wildlife.time=163;events.tick()
 assert.equal(s.events.index,0);assert.equal(guardian.grace('event'),12)
 s.wildlife.time=176;events.tick();assert.equal(s.events.index,1)
 assert.equal(load().s.guardian.trail,'goal6')
})

test('Firefly grace belongs to the round, survives travel and cannot repeat its payout',()=>{
 const {s,g,v,guardian,events,load}=start()
 g.journal.enabled=true;s.wildlife.time=135;guardian.pin('goal6')
 for(const now of [138,142]){
  s.wildlife.time=now;assert.ok(v.go(events.target()));assert.ok(events.finish())
 }
 s.wildlife.time=163;events.tick()
 assert.ok(v.go(events.target()));guardian.clear()
 assert.equal(guardian.grace('event'),12)
 const a=load()
 assert.equal(a.events.grace(),12)
 assert.ok(a.events.finish())
 assert.equal(a.s.events.paid,0)
 const b=load()
 for(const now of [163.02,163.03,174.99,175,176]){
  b.s.wildlife.time=now;b.events.tick()
  assert.equal(b.s.events.round,1)
  assert.ok(!b.events.finish())
 }
 assert.equal(b.s.events.count,1);assert.equal(b.v.bag.flower,3);assert.equal(b.v.bag.coin,3)
 b.s.wildlife.time=1200;b.events.tick()
 for(let i=0;i<3;i++){assert.ok(b.v.go(b.events.target()));assert.ok(b.events.finish())}
 assert.equal(b.s.events.paid,8);assert.equal(b.v.bag.coin,6)
})
test('Completing under a live pin advances once and calling the next event consumes grace',()=>{
 for(const finishAt of [144,151]){
  const {s,v,g,events,guardian,load}=start()
  g.journal.enabled=true;s.wildlife.time=135;guardian.pin('event')
  for(const now of [138,141,finishAt]){
   s.wildlife.time=now;assert.ok(v.go(events.target()));assert.ok(events.finish())
  }
  if(finishAt===144){
   const noop=()=>''
   events.page({btn:noop,row:noop,card:noop,button:noop,primary:noop},'next')
  }
  const a=load()
  a.s.wildlife.time=151.01
  for(let n=0;n<5;n++)a.events.tick()
  assert.equal(a.s.events.round,finishAt===144?2:1)
  assert.equal(a.events.grace(),0);assert.equal(a.s.events.count,1)
 }
})
test('Sanctuary points to an action now while manual habitat pins stay put',()=>{
 const {g,s,guardian,wildlife:w}=start()
 g.mode=0;g.journal.enabled=true
 Object.assign(s.wildlife.nests[0],{station:true,seen:true,next:25})
 guardian.pin('goal1')
 assert.equal(guardian.guide().target,w.sites[2])
 guardian.pin('wild0');assert.equal(guardian.guide().target,w.sites[0])
 s.wildlife.time=25;assert.equal(w.suggest(),w.sites[0])
})
test('Pantry feeding respects capacity, cooldown and a saved harvest',()=>{
 const {g,v,s,estate:e,load}=start()
 e.enter();s.estate.rank=2;s.estate.plots[0]=3;s.estate.pantry=[0,0,2]
 g.farm.fruit.fill(0);v.bag.meal=999998
 assert.equal(e.use(0,true),false);assert.equal(s.estate.pantry[2],2)
 v.bag.meal=0
 const text=(...args)=>args.join(' ')
 const ctx={card:text,row:text,btn:text,primary:text}
 const menu=e.page(ctx,'lot','0')
 assert.match(menu,/Bag · 0 fruit/);assert.match(menu,/Pantry · 2 fruit/);assert.match(menu,/Withdraw one and feed/)
 assert.ok(e.use(0,true));assert.equal(e.use(0,true),false)
 assert.equal(v.bag.meal,2);assert.equal(v.count('fruit'),0)
 const b=load();assert.equal(b.s.estate.pantry[2],1);assert.equal(b.s.estate.harvest,1)
})

test('Alternate trails retain records and bought finishes across saves',()=>{
 const {journeys:r,s,load}=start(),j=s.journeys
 j.gems[0]=j.gems[1]=3
 assert.ok(r.paint(0)&&r.paint(1)&&r.paint(0))
 assert.equal(load().s.journeys.paints,3)
 assert.equal(j.gems[0],0);assert.ok(!r.paint(2))
 const first=r.route(4)[0].x
 j.awards[4]=1;j.steps[4]=3
 assert.equal(r.route(4)[0].x,first)
 j.steps[4]=0;assert.notEqual(r.route(4)[0].x,first);assert.equal(r.rune(0),1)
})

test('Replay wind shortcuts stop at the next task, work on both routes and can be cancelled',()=>{
 const {journeys:r,v,s,g}=start(),state=s.journeys
 const rest=()=>false
 for(let i=0;i<6;i++){
  state.steps[i]=1;assert.ok(r.enter(i));assert.equal(r.current(),null)
  for(const n of [1,2]){
   state.awards[i]=n;state.steps[i]=1;assert.ok(r.enter(i))
   const a=r.current(),b=r.goal()
   assert.ok(a&&b)
   v.pos.set(a.x,0,a.z)
   r.move(.016,rest);assert.equal(r.current(),null)
   r.move(.016,k=>k===(a.x<b.x?'KeyA':'KeyD'))
   assert.equal(g.speed,0)
   r.page({close(){}},'retry')
   assert.deepEqual(r.current(),a)
   v.pos.set(a.x,0,a.z)
   for(let j=0;j<50;j++)r.move(.023,rest)
   assert.equal(state.steps[i],i===5?2:1)
   assert.ok(Math.hypot(b.x-v.pos.x,b.z-v.pos.z)<=2.55)
   assert.equal(g.speed,0)
   assert.equal(r.current(),null)
   assert.ok(Number.isFinite(g.heading))
  }
  assert.ok(v.leave())
 }
})

test('Only successful trades count toward the merchant hat and rain counts newly ripe beds',()=>{
 const {events:e,v,g,s,load}=start();g.wardrobe={owned:[]}
 for(let j=0;j<4;j++){
  s.wildlife.time=150*(1+8*j);e.tick();assert.ok(v.go(e.target()))
  v.bag.coin=0;assert.ok(!e.finish());v.bag.coin=2;assert.ok(e.finish())
 }
 assert.deepEqual(g.wardrobe.owned,['topper']);assert.equal(s.events.trades,4)
 g.farm.beds.push({crop:0,age:0},{crop:1,age:32},{crop:-1,age:0})
 s.wildlife.time=150*29;e.tick();assert.ok(v.go(e.target()));assert.ok(e.finish())
 assert.match(g.village.notice,/^1 berry bed/);assert.equal(load().s.events.trades,4)
})

test('Net timber, safe undo, pantry varieties and private loft survive a reload',()=>{
 const {estate:e,dwelling:h,s,g,load}=start()
 g.farm.wood=6;assert.ok(e.enter());assert.ok(e.build(0,6))
 assert.equal(g.farm.wood,0);assert.deepEqual(e.quote(0,3),{refund:3,net:0})
 assert.ok(e.build(0,3));assert.ok(e.undo(0));assert.equal(s.estate.plots[0],6)
 assert.equal(g.farm.wood,0);assert.ok(!e.undo(0))
 assert.ok(e.build(0,3));assert.ok(e.use(0));assert.ok(!e.undo(0))
 assert.ok(!e.build(0,1));assert.ok(e.build(0,2));assert.ok(!e.use(0))
 s.estate.rank=3
 const before=g.farm.fruit.slice()
 assert.ok(e.pantry(1));assert.ok(e.pantry(-1));assert.deepEqual(g.farm.fruit,before)
 assert.ok(h.enter(-2));assert.ok(h.floor());g.farm.wood=32
 assert.ok(arrange(g.village,'craft',1,'chair'));assert.ok(h.floor())
 assert.ok(!h.room().layout);assert.equal(load().s.estate.loft.room.layout[1].kind,'chair')
})

test('Completed castle stories open a supper for two with memories and single payouts',()=>{
 const {g,s,v,social,load}=start()
 v.steps[4]=stories[4].length;v.steps[5]=stories[5].length;g.mode=2
 social.tick();assert.deepEqual(social.current.ids,[4,5]);assert.ok(!social.join())
 assert.ok(v.go(v.points.calcifer));assert.ok(social.hearth())
 assert.ok(social.join());assert.ok(!social.join());s.wildlife.time+=101;social.tick()
 assert.ok(social.join());assert.match(g.village.notice,/crispy/)
 assert.equal(load().s.social.hearth,2)
})

test('The real blossom canopy fits the postcard edge on rotation and movement releases it',()=>{
 const {v,g,guardian}=start(),world=new Scene()
 guardian.art(world)
 const crownPoints=world.children[0].children[0].geometry.attributes.position
 g.blossomView={crownPoints,start:0};g.time=3;g.speed=0;g.valley=v
 const camera=new PerspectiveCamera(),p=new Vector3()
 for(const [w,h] of [[390,844],[360,800],[1920,1080],[844,390]])for(const fov of [48,59,70]){
  camera.aspect=w/h;camera.fov=fov+Math.min(14,Math.max(0,(1.25-camera.aspect)*16))
  camera.updateProjectionMatrix()
  assert.equal(follow(g,camera,0),true)
  let extent=0
  for(let i=0;i<crownPoints.count;i++){
   p.fromBufferAttribute(crownPoints,i)
   p.x+=villageOrigin.x;p.y+=villageOrigin.y;p.z+=villageOrigin.z-9;p.project(camera)
   extent=Math.max(extent,Math.abs(p.x),Math.abs(p.y))
  }
  assert.ok(extent<=.90001,w+' × '+h+' extent '+extent)
  if(w>h)assert.equal(g.blossomView.extra,0)
 }
 g.speed=1;g.inside=true;g.home.follow=()=>true
 follow(g,camera,0)
 assert.equal(g.blossomView,null)
})

test('Overlapping homestead lots follow the nearest centre with a small stable tie zone',()=>{
 const {estate:e,v,s}=start();e.enter()
 s.estate.plots[4]=1;s.estate.plots[5]=2
 const at=x=>{v.pos.set(x,0,0);return e.near()?.name}
 assert.equal(at(-6.8),'Flower patch')
 assert.equal(at(-7.01),'Flower patch')
 assert.equal(at(-7.2),'Orchard')
 assert.equal(at(-6.99),'Orchard')
 assert.equal(at(-6.8),'Flower patch')
})
test('Storage limits preserve the merchant offer, stamps and wallet through reload',()=>{
 for(const space of [0,1,2]){
  const {v,events:e,s,g,load}=start()
  g.wardrobe={owned:[]};s.events.trades=2
  s.wildlife.time=150;e.tick();assert.ok(v.go(e.target()))
  v.bag.coin=2;v.bag.cloth=999999-space;v.save()
  const accepted=space===2
  assert.equal(e.finish(),accepted)
  assert.equal(g.wardrobe.owned.length,+accepted)
  const b=load()
  assert.equal(b.v.bag.coin,accepted?0:2)
  assert.equal(b.v.bag.cloth,accepted?999999:999999-space)
  assert.equal(b.s.events.trades,accepted?3:2)
  assert.equal(b.s.events.stage,accepted?3:0)
 }
})
test('Workshop full wallet cannot spend timber or start a wait, even one coin short',()=>{
 const {v,estate:e,s,g,load}=start();e.enter();s.estate.plots[0]=6;g.farm.wood=1
 for(const coin of [999999,999995]){
  v.bag.coin=coin;v.save();assert.equal(e.use(0),false)
  assert.equal(g.farm.wood,1);assert.equal(s.estate.next[0],0)
  assert.match(g.village.notice,/Spirit coins/)
 }
 v.bag.coin=999994;assert.ok(e.use(0));assert.equal(g.farm.wood,0)
 const b=load();assert.equal(b.s.estate.next[0],75);assert.equal(b.v.bag.coin,999999)
 assert.ok(b.v.pay({coin:2},{coin:2}))
 assert.ok(!b.v.pay({coin:1},{coin:2}))
})
test('Replacing a workshop cannot discard any of the timber refund',()=>{
 const {g,estate:e,s}=start();e.enter();s.estate.plots[0]=6
 g.farm.wood=99998
 assert.equal(e.build(0,9),false);assert.equal(s.estate.plots[0],6)
 g.farm.wood=99997
 assert.ok(e.build(0,9));assert.equal(g.farm.wood,99999)
})
