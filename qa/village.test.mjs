import test from 'node:test'
import assert from 'node:assert/strict'
import {makeValley} from '../src/valley.js'
import {makeVillage,validVillage,lots} from '../src/village.js'
import {arrange,spots,furniture} from '../src/cottageFurniture.js'
import {stories} from '../src/stories.js'
import {Vector3} from 'three'
test('Residents visit built projects across the ford and return on clear lanes',()=>{
 const {v,build,change,tick,neighbours,s,blocked}=start()
 v.state.steps[0]=stories[0].length
 assert.ok(build(0,'home')&&change(0,'invite',0)&&build(34,'garden'))
 assert.equal(neighbours.at(0).label,'Cottage A1')
 let crossed=false
 for(let k=0;k<240;k++){
  const p=neighbours.at(0)
  assert.ok(!blocked(p.x,p.z))
  if(p.z>6&&p.z<8){assert.ok(Math.abs(p.x)<1.31);crossed=true}
  if(k===99)assert.match(neighbours.today(),/Wild garden G5/)
  tick(.5)
 }
 assert.ok(crossed);assert.equal(neighbours.at(0).label,'Cottage A1')
 assert.equal(s.clock,120)
})
test('The personal cabin and farm buildings cannot block the village or its ford',()=>{
 const {s,estate,blocked}=start()
 assert.ok(estate.blocked(0,-12)&&!blocked(0,-12))
 assert.ok(blocked(-2.6,-1)&&blocked(2.5,-1))
 const before=[]
 for(let x=-25;x<=25;x++)for(let z=-18;z<=18;z++)before.push(blocked(x,z))
 s.estate.plots.fill(4)
 assert.ok(estate.blocked(3.5,7))
 let i=0
 for(let x=-25;x<=25;x++)for(let z=-18;z<=18;z++)assert.equal(blocked(x,z),before[i++])
})
test('Parade trips use clear lanes to the Heart Tree and never retarget a walker mid-trip',()=>{
 const {v,s,g,build,change,blocked,neighbours}=start()
 g.farm.wood=99
 for(const [id,h]of [0,5,28,34,1,20].entries()){
  v.steps[id]=stories[id].length
  assert.ok(build(h,'home')&&change(h,'invite',id))
 }
 assert.ok(build(12,'garden'))
 s.clock=30
 const walker=neighbours.at(0)
 s.events.index=6
 assert.deepEqual(neighbours.at(0),walker)
 s.clock=120
 for(let i=0;i<6;i++)assert.ok(neighbours.at(i).lantern)
 for(let k=0;k<240;k++){
  s.clock=120+k/2
  if(k===75)s.events.index=7
  for(let i=0;i<6;i++){
   const p=neighbours.at(i)
   assert.ok(!blocked(p.x,p.z))
   if(k===106)assert.equal(p.label,'Heart Tree')
  }
 }
 s.clock=240
 assert.equal(neighbours.at(0).lantern,false)
})
test('An outing removes the village interaction until the resident gets home',()=>{
 const {v,build,change,neighbours,s,social,g}=start()
 v.state.steps[0]=stories[0].length
 assert.ok(build(0,'home')&&change(0,'invite',0))
 g.village.residents.push({id:0,position:new Vector3()})
 social.tick()
 assert.match(neighbours.today(),/On an outing/)
 assert.equal(neighbours.targets().length,0)
 assert.ok(v.go(social.current.at)&&social.join())
 assert.ok(g.village.enter())
 assert.equal(neighbours.targets()[0].key,'friend:0')
 assert.doesNotMatch(neighbours.today(),/On an outing/)
 s.wildlife.time+=101;social.tick()
 assert.equal(neighbours.targets().length,0)
})
test('Market deliveries respect daily limits, prices, storage caps and reloads',()=>{
 const {g,v,s,farmstead:f,load}=start()
 g.seeds=0
 assert.equal(f.deliver(2,0),false)
 assert.ok(f.deliver(2,1))
 assert.equal(g.seeds,5);assert.equal(v.bag.coin,3)
 assert.equal(g.farm.fruit[1],0)
 const next=load(),bag=next.s.farmstead
 bag.caught[3]=1
 assert.ok(!next.farmstead.deliver(1,3))
 next.tick(120);g.seeds=99999
 assert.ok(!next.farmstead.deliver(1,3));assert.equal(bag.caught[3],1)
 g.seeds=5;assert.ok(next.farmstead.deliver(1,3))
 assert.equal(next.v.bag.coin,11);assert.equal(g.seeds,9)
 next.tick(120);bag.harvest[0]=2
 assert.ok(next.farmstead.deliver(0,0));assert.equal(bag.orders,3)
 assert.equal(bag.harvest[0],0);assert.equal(g.seeds,12)
 assert.ok(validVillage(next.s))
})
test('Cottage designs validate each digit and survive moving, painting and reloading',()=>{
 const {s,change,build,g,load}=start()
 assert.ok(build(16,'home')&&build(0,'garden'))
 const wood=g.farm.wood
 assert.ok(!change(0,'finish','2132'))
 for(const n of ['1101','4314','3333x',[],1121,null])assert.ok(!change(16,'finish',n))
 assert.ok(change(16,'finish','4322')&&change(16,'move',1)&&change(1,'paint'))
 assert.equal(g.farm.wood,wood)
 assert.deepEqual(load().s.plots[1],{kind:'home',rank:1,paint:0,guest:-1,trim:'322'})
 s.plots[1].trim='0xx';assert.ok(!validVillage(s))
})
test('Each cottage has its own interior, with a walkable door and protected fireplace',()=>{
 const {s,build,change,dwelling:h,v,load}=start()
 assert.ok(build(16,'home')&&build(1,'home'))
 assert.equal(h.doorway(-7,2.43),16)
 assert.equal(h.doorway(-7,-2.43),-1)
 assert.equal(h.doorway(-5.8,2.43),-1)
 assert.ok(!h.enter(0)&&h.enter(16))
 assert.ok(!v.blocked(v.pos.x,v.pos.z)&&v.blocked(0,-4)&&v.blocked(6,0))
 assert.ok(h.style(0,3)&&h.style(1,2)&&h.style(2,1))
 assert.ok(!change(16,'clear')&&!h.style(3,1)&&!h.style(1,4))
 for(let i=0;i<22&&v.zone==='dwelling';i++)v.move(1/60,0,1,k=>Number(k==='KeyS'))
 assert.equal(v.zone,'village')
 assert.equal(v.pos.x,-7)
 assert.ok(h.enter(1));assert.deepEqual(h.room().style,[0,0,0])
 assert.ok(v.leave()&&change(16,'move',2))
 assert.deepEqual(load().s.plots[2].room.style,[3,2,1])
 s.plots[2].room.style[0]=4;assert.ok(!validVillage(s))
})
test('Workshop validates purchases and carries existing furniture between homes',()=>{
 const t=start(),{s,g,dwelling:h,v}=t
 assert.ok(t.build(16,'home')&&t.build(1,'home')&&h.enter(16))
 g.seeds=4
 for(const args of [['buy',0,'bed'],['craft',1,'bed'],['place',0,'chest'],['buy',10,'plant'],['buy',1,'constructor']])
  assert.equal(arrange(t,...args),false)
 assert.equal(g.seeds,4);assert.equal(g.farm.wood,2)
 assert.ok(arrange(t,'buy',1,'chair')&&arrange(t,'craft',1,'lamp'))
 assert.equal(s.furniture.chair,1);assert.equal(g.seeds,0);assert.equal(g.farm.wood,0)
 assert.ok(arrange(t,'place',3,'chair')&&arrange(t,'move',3,1))
 assert.equal(h.room().layout[1].kind,'chair')
 assert.ok(arrange(t,'rotate',1)&&arrange(t,'store',1))
 assert.ok(v.leave()&&t.change(16,'clear')&&h.enter(1))
 assert.equal(s.furniture.lamp,1);assert.equal(s.furniture.chair,1)
 assert.ok(arrange(t,'place',4,'lamp')&&!arrange(t,'place',5,'lamp'))
 assert.equal(t.load().s.plots[1].room.layout[4].kind,'lamp')
 assert.ok(validVillage(s));s.furniture.lamp=-1;assert.ok(!validVillage(s))
 s.furniture.lamp=0;h.room().layout[4].turn=4;assert.ok(!validVillage(s))
})
test('A fully furnished room keeps the main walkway open in all orientations',()=>{
 const t=start(),{g,dwelling:h,v}=t
 t.build(16,'home');h.enter(16);g.seeds=5000
 for(const kind in furniture){
  for(const [i,[x,z]] of spots.entries()){
   v.pos.set(x,0,z);assert.ok(arrange(t,'buy',i,kind))
   assert.ok(!h.blocked(v.pos.x,v.pos.z)&&h.blocked(x,z))
  }
  for(let j=0;j<4;j++){
   for(let k=-32;k<=48;k++)for(const x of [-.42,0,.42])assert.ok(!h.blocked(x,k/10))
   for(let i=0;i<spots.length;i++)assert.ok(arrange(t,'rotate',i))
  }
 }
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
test('Tutorial follows completed activities, keeps settings, and upgrades an old village',()=>{
 const {s,guide,build,change,farmstead:f,save,load}=start()
 assert.equal(guide.current(),'home')
 assert.ok(f.plant(0)&&build(16,'home'))
 assert.equal(guide.current(),'bridge')
 assert.ok(change(16,'paint'))
 assert.equal(f.trade('sell',1),false)
 assert.ok(!s.guide.marks.includes('sell'))
 s.guide.enabled=false;s.guide.track='meal';save()
 const resumed=load()
 assert.equal(resumed.guide.current(),'meal')
 assert.equal(resumed.guide.tip(),'')
 resumed.tick(40);assert.ok(resumed.farmstead.pick(0))
 assert.ok(resumed.farmstead.trade('sell',1)&&resumed.farmstead.cook(2))
 const latest=load()
 assert.equal(latest.guide.current(),'bridge')
 assert.ok(latest.s.guide.marks.includes('sell'))
 assert.ok(latest.change(16,'clear'))
 assert.ok(latest.s.guide.marks.includes('home'))
 delete latest.s.guide
 assert.ok(validVillage(latest.s))
 latest.v.save()
 const upgraded=load()
 assert.ok(upgraded.s.guide.marks.includes('meal')&&upgraded.s.guide.marks.includes('pick'))
 assert.equal(upgraded.guide.current(),'home')
 upgraded.s.guide.marks.push('bad-key')
 assert.equal(validVillage(upgraded.s),false)
})
test('Beds remember their season, purchase costs and buffs survive reloads',()=>{
 const {s,g,v,farmstead:f,tick,load}=start()
 assert.ok(f.plant(0)&&!f.plant(0)&&!f.pick(0))
 g.options.season=2;tick(38);assert.ok(f.pick(0)&&!f.pick(0))
 assert.equal(s.farmstead.harvest[1],2)
 assert.ok(f.trade('sell',1)&&f.cook(2)&&!f.cook(2))
 assert.equal(v.bag.coin,2)
 assert.ok(f.trade('timber',0)&&!f.trade('craft',0)&&!f.trade('buy',5))
 const re=load()
 assert.ok(re.farmstead.active('grow'))
 re.tick(91);assert.ok(!re.farmstead.active('grow'))
 assert.ok(validVillage(re.s))
})
test('Fishing timing, one catch per cast, fillets, craft once and eat',()=>{
 const {farmstead:f,s,v}=start()
 f.castAt(100);assert.ok(!f.reel(101))
 f.castAt(100);assert.ok(f.reel(1300)&&!f.reel(1300))
 const slot=s.farmstead.caught.findIndex(Boolean)
 assert.ok(f.trade('fillet',slot)&&!f.trade('fillet',slot)&&f.cook(1))
 v.bag.coin=18
 assert.ok(f.trade('craft',1)&&!f.trade('craft',1))
 assert.equal(v.bag.coin,6)
})
test('Friendships require a resident and cannot repeat a gift or a birthday on reload',()=>{
 const {g,v,neighbours:n,load,build,change,tick}=start()
 assert.ok(!n.help(0,'celebrate'))
 v.steps[0]=stories[0].length;v.bag.tea=30
 assert.ok(build(0,'home')&&change(0,'invite',0))
 assert.ok(n.help(0,'celebrate')&&!n.help(0,'celebrate'))
 assert.ok(n.help(0,'gift')&&!n.help(0,'gift'))
 assert.equal(n.level(0),6)
 for(let i=0;i<8;i++){tick(120);n.help(0,'gift')}
 assert.equal(n.level(0),10)
 const re=load()
 assert.ok(re.neighbours.bond(0)&&!re.neighbours.help(0,'gift'))
 assert.equal(g.valley.bag.tea,21)
})
test('Conditions, four sightings, daily samples, sky travel and safe exits',()=>{
 const {g,v,forest:f,s,tick}=start()
 assert.ok(!f.visible(0)&&!f.visible(1)&&!f.visible(3)&&!f.visible(5))
 g.cloud=.7;g.mode=2;g.options.season=3;g.wet=.4
 assert.ok(!f.observe(0))
 for(const i of [0,1,2,3]){
  assert.ok(f.visible(i)&&v.go(f.sites[i])&&f.observe(i))
  const coins=v.bag.coin
  assert.ok(f.observe(i));assert.equal(v.bag.coin,coins)
 }
 assert.ok(f.visible(5)&&v.go(f.sites[5])&&f.observe(5))
 assert.equal(v.zone,'isle');assert.ok(v.blocked(7,0))
 v.pos.set(3,0,-2)
 assert.ok(f.observe(7)&&v.leave())
 assert.ok(v.go(f.sites[4])&&f.observe(4))
 v.pos.set(-3,0,-2);assert.ok(f.observe(6)&&f.observe(6))
 assert.equal(s.forest.quartz,1)
 tick(120);f.observe(6);assert.equal(s.forest.quartz,2)
 assert.ok(validVillage(s));assert.equal(s.forest.seen,255)
})
test('Mature tree unlocks hats, heavy loads and the treetop library',()=>{
 const {v,g,power:p,s,tick,load}=start()
 assert.ok(!p.climb()&&!p.hat(0))
 s.memory=90;g.journal.marks.add('seek')
 assert.ok(p.hat(0)&&p.hat(1))
 v.pos.set(0,0,16);assert.ok(p.haul(true)&&!p.haul(false))
 v.pos.set(0,0,-5.8);assert.ok(p.haul(false)&&!p.haul(false))
 assert.equal(g.farm.wood,18);assert.ok(!p.available())
 tick(120);assert.ok(p.available()&&p.climb())
 assert.ok(v.leave()&&v.zone==='village'&&validVillage(s))
 assert.deepEqual(load().s.power.hats,[1,1])
})
test('Four replayable festivals, physical range, item costs and progress on season changes',()=>{
 const {s,g,v,fair,build,load}=start()
 const doIt=fair.play
 g.options.season=0
 assert.ok(doIt('face',0)&&!doIt('finish')&&!doIt('find',0))
 for(const q of fair.locations()){
  v.pos.set(q.x,0,q.z)
  assert.ok(!v.blocked(q.x,q.z)&&doIt('find',q.i)&&!doIt('find',q.i))
 }
 assert.ok(doIt('finish')&&!doIt('finish'))
 g.options.season=1;assert.ok(doIt('start')&&!doIt('start'));s.farmstead.casts+=2
 assert.ok(!doIt('finish'))
 g.options.season=2;assert.ok(doIt('gift')&&!doIt('gift'))
 for(const q of fair.locations()){v.pos.set(q.x,0,q.z);doIt('find',q.i)}
 assert.ok(doIt('finish')&&s.fair.rounds[2]===1)
 g.options.season=3
 assert.ok(!doIt('flower',0)&&build(0,'garden'))
 for(let i of [0,2,0])doIt('flower',i)
 assert.ok(!doIt('finish')&&doIt('undo')&&doIt('flower',1)&&doIt('finish'))
 g.options.season=1;s.farmstead.casts++
 assert.ok(doIt('finish')&&doIt('start'))
 const state=load().s;assert.ok(validVillage(state));assert.deepEqual(state.fair.rounds,[1,1,1,1])
 state.fair.found[2]=100;assert.ok(!validVillage(state))
})
test('Starter logs, refunds, survival of the ford and older village saves',()=>{
 const {g,v,load,change,build,s,blocked,score}=start()
 assert.equal(g.farm.wood,12)
 assert.ok(!build(3,'home')&&!build(24,'bridge')&&!build(1,'bridge'))
 assert.ok(build(23,'bridge')&&change(23,'upgrade'))
 assert.equal(g.farm.wood,5)
 assert.ok(!change(23,'upgrade'))
 v.pos.set(-7,0,7);assert.ok(!blocked(-7,7)&&change(23,'clear')&&blocked(-7,7))
 assert.ok(!blocked(v.pos.x,v.pos.z)&&!blocked(0,7))
 assert.equal(g.farm.wood,12)
 const town=load();town.enter();assert.equal(g.farm.wood,12)
 assert.equal(town.score(),score())
 const bad=structuredClone(s);bad.plots[24]={kind:'bridge',rank:1,guest:-1,paint:1}
 assert.ok(!validVillage(bad))
})
test('Rating, guest uniqueness, home moves and eviction protection',()=>{
 const {g,v,build,change,stars,blocked,s,load}=start()
 g.farm.wood=500
 const land=lots.filter(l=>!l.green&&!l.stream)
 for(const [i,l]of land.entries())assert.ok(build(l.i,['home','garden','lamp','path'][i%4]))
 assert.equal(stars(),3)
 assert.ok(!change(0,'invite',0))
 for(let i=0;i<3;i++){
  v.steps[i]=stories[i].length
  assert.ok(change(land[i*4].i,'invite',i))
 }
 assert.ok(!change(0,'clear')&&!change(land[12].i,'invite',0))
 assert.ok(change(0,'upgrade')&&change(0,'upgrade')&&!change(0,'upgrade'))
 assert.equal(stars(),5)
 assert.ok(change(1,'clear')&&change(0,'move',1)&&!blocked(v.pos.x,v.pos.z))
 assert.ok(validVillage(s));assert.equal(load().s.plots[1].guest,0)
})
