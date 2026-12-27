import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,runner,step,move,advance,stroke,course,diagnostics,reachable,speedAt,distanceAt,collision,lift,crouch,maxSpeed,dropTime,recordRun,records} from '../src/lanternRun.js'


test('Diagonal, fresh swipe and bent swipe each deliver exactly the intended actions',()=>{
 const moves=[],touch=()=>stroke(100,100,k=>moves.push(k))
 const diagonal=touch();diagonal(130,67);diagonal(190,0)
 assert.deepEqual(moves,['up'])
 const bent=touch();bent(102,132);bent(64,134);bent(28,133)
 touch()(160,100)
 assert.deepEqual(moves,['up','down','left','right'])
})
test('Eight moves, short and long gaps, legal and blocked edges at 30/60/120 Hz',()=>{
 for(const fps of [30,60,120])for(const lane of [-1,0,1])for(const dir of [-1,1])for(const action of ['up','down'])for(const delay of [.067,.30,.53]){
  const p=runner(lane),horizontal=dir>0?'right':'left',legal=Math.abs(lane+dir)<=1
  move(p,action)
  const n=Math.round(fps*delay)*120/fps
  for(let i=0;i<n;i++)advance(p)
  assert.equal(move(p,horizontal),legal)
  assert.equal(p.action,action);assert.ok(Math.abs(p.age-step*n)<.0001)
  if(legal)assert.equal(move(p,dir>0?'left':'right'),false)
  for(let i=0;i<120;i++)advance(p)
  assert.equal(p.lane,legal?lane+dir:lane)
  assert.equal(p.x,p.lane*2.2)
 }
 const p=runner();move(p,'down')
 for(let i=0;i<85;i++)advance(p)
 move(p,'up')
 for(let i=0;i<14;i++)advance(p)
 assert.equal(p.action,'up')
})
test('Sweep includes departure lane and far edge, even after the centre has passed',()=>{
 const p=runner(1)
 for(const hazard of ['cart','arch','log']){
  const row={lanes:['',hazard,'']}
  assert.equal(collision(row,p,0,0,0,-.16,-.29),hazard)
  assert.equal(collision(row,p,2.2,0,0,-.16,-.29),'')
 }
})
test('The same input timeline gives the same score and hits at all rates',()=>{
 function replay(fps,mode){
  const run=newRun(mode,82)
  for(let i=0;i<fps*60&&!run.finished;i++){
   if(i%fps===0)run.input(['left','up','right','down'][i/fps%4])
   run.tick(1/fps)
  }
  return [run.p.lane,run.p.x,run.score,run.hits,run.metres,run.lanterns,run.finished]
 }
 for(const mode of ['infinite','festival','practice']){
  const a=replay(30,mode)
  assert.deepEqual(replay(60,mode),a)
  assert.deepEqual(replay(120,mode),a)
  assert.ok(a[3]>0)
 }
})
test('Long runs rebase without accumulating sections. First full festival awards exactly once',()=>{
 const r=records(),s=newRun('infinite',10)
 for(let i=0;i<1200;i++){
  s.shield=2;s.tick(1)
  assert.ok(s.local<256&&s.rows.length===8)
 }
 assert.ok(s.origin>12000&&s.score>=s.metres-1)
 const festival=newRun('festival',32)
 festival.tick(30);assert.equal(recordRun(r,festival),false)
 festival.tick(30);assert.equal(festival.finished,true)
 assert.equal(recordRun(r,festival),true);assert.equal(recordRun(r,festival),false)
 assert.equal(r.rush,0)
})

test('Drop is continuous, consumes down through landing and preserves a lane change',()=>{
 for(let frame=1;frame<84;frame++){
  const p=runner()
  move(p,'up')
  for(let i=0;i<frame;i++)advance(p)
  move(p,'left')
  const height=lift(p)
  assert.equal(move(p,'down'),true)
  assert.equal(lift(p),height)
  assert.equal(move(p,'down'),false)
  assert.equal(p.queued,null)
  let previous=height,steps=0
  while(p.action){
   advance(p)
   assert.ok(lift(p)<=previous&&lift(p)>=0)
   assert.equal(crouch(p),0)
   assert.ok(++steps<=Math.ceil(dropTime/step))
   previous=lift(p)
  }
  assert.ok(steps<=Math.ceil((84-frame)*.55))
  for(let i=0;i<36;i++)advance(p)
  assert.equal(p.x,-2.2)
  assert.equal(p.action,'')
  assert.equal(move(p,'down'),true)
  assert.equal(p.action,'down')
 }
})

test('A hit costs exactly one heart and reports the actual contact, including the final obstacle',()=>{
 const run=newRun('infinite')
 for(const kind of ['cart','log','arch']){
  const old=run.hearts
  for(let n=0;n<600&&run.hearts===old;n++)run.tick(step)
  assert.equal(run.hearts,old-1)
  assert.equal(run.impact.kind,kind)
  assert.equal(run.impact.x,0)
  assert.equal(run.impact.lane,1)
  assert.equal(run.impact.row,run.hits-1)
  assert.ok(run.flash>0&&run.impact.y>0)
  run.tick(.5)
  assert.equal(run.hearts,old-1)
 }
 assert.equal(run.finished,true)
 assert.equal(run.hits,3)
})

test('Unassisted Infinite replays survive the full acceleration and sustained cap at 30, 60 and 120 Hz',()=>{
 // Steer only from visible obstacles and current speed. No shield, row
 // edits or access to future random rolls. Exercise vertical-first combos
 // as well as crossing two lanes on the ground from the opposite side.
 for(const fps of [30,60,120])for(const seed of [3,404,9103]){
  const r=newRun('infinite',seed)
  let crossed=0,combos=0,atCap=0,vertical=-1,shiftAt=0

  for(let n=0;n<fps*600;n++){
   const next=r.rows.find(row=>row.at>r.local)
   const left=next.due-r.time
   if(next.index!==crossed){crossed=next.index;if(r.speed===maxSpeed)atCap++}
   if(next.type){
    const delta=next.lane-r.p.lane,combo=next.combo&&Math.abs(delta)===1
    if(next.type!=='cart'&&vertical!==next.index&&left<=(combo?.49:.39)){
     r.input(next.type==='log'?'up':'down')
     vertical=next.index
     if(combo){shiftAt=r.time+[.08,.18,.30][next.index%3];combos++}
    }
    if(delta&&!r.p.changing&&(combo?vertical===next.index&&r.time>=shiftAt:left<=1.08)){
     r.input(delta<0?'left':'right')
    }
   }
   r.tick(1/fps)
   if(r.hits)assert.fail(JSON.stringify({fps,seed,time:r.time,next,impact:r.impact}))
  }
  assert.equal(r.hearts,3)
  assert.ok(crossed>170&&combos>45&&atCap>=40)
 }
})

test('A slow second swipe still has a usable timing window at the speed cap',()=>{
 // Centre to outer lane with carts flanking the log or arch. The first
 // move varies by one simulation tick at a time, then the swipe follows
 // 300 ms later. Require 200 ms of consecutive valid starts on each side.
 for(const side of [.2,.8])for(const pick of [.1,.9]){
  const lane=side<.5?-1:1,type=pick<.5?'log':'arch'
  const row={type,lane,combo:true,lanes:[-1,0,1].map(i=>i===lane?type:'cart')}
  assert.ok(row.combo&&row.lanes.filter(k=>k==='cart').length===2)
  let consecutive=0,longest=0
  for(let lead=36;lead<=90;lead++){
   const p=runner()
   let hit=false
   for(let n=-lead;n<=60;n++){
    if(n===-lead)move(p,row.type==='log'?'up':'down')
    if(n===36-lead)move(p,row.lane<0?'left':'right')
    const x=p.x,h=lift(p),d=crouch(p)
    advance(p)
    if(collision(row,p,x,h,d,-n*step*maxSpeed,-(n+1)*step*maxSpeed)){hit=true;break}
   }
   consecutive=hit?0:consecutive+1
   longest=Math.max(longest,consecutive)
  }
  assert.ok((longest-1)*step>=.2)
 }
})

test('At least 10,000 validated joins per band from every lane, without relying on boosts',()=>{
 const starts=[0,30,90,180,300,480]
 for(const [band,startAt] of starts.entries()){
  const stats=diagnostics(),types=new Set()
  let joins=0
  for(let seed=1;joins<10000;seed++){
   const road=course(seed*7163,stats,{startAt})
   let prev=road.next(null,0)
   for(let i=0;i<130;i++){
    const row=road.next(prev,0)
    if(row.band!==band)break
    assert.ok(row.type&&row.due-prev.due>=1.6-1e-8)
    assert.ok(reachable(row,prev,[-1,0,1].map(runner)))
    assert.ok(row.exits.every(p=>!p.action&&!p.changing&&!p.queued&&!p.drop))
    if(row.offer)assert.ok(row.exits.some(p=>p.lane===0))
    for(const q of row.pickups)assert.ok(q.lane===row.lane||q.lane===row.alternate)
    types.add(row.motion||row.type);joins++
    road.recycle(prev);prev=row
   }
  }
  assert.equal(stats.rejected,0)
  for(const kind of ['log','arch','cart','roll','banner','cross'].slice(0,band===0?3:band===1?4:6))
   assert.ok(types.has(kind))
 }
})

test('Eight-row cap example in both directions at three rates, three swipe delays, five offsets and four phases',()=>{
 const gaps=[1.8,1.65,1.90,2.35,1.7,1.6,1.9,3.10]
 const pattern=[['cart',-1],['log',0],['arch',1],['cart',-1],['log',-1],['arch',0],['cart',1],['log',0]]
 for(const roll of [0,4])for(const fps of [30,60,120])for(const dir of [-1,1])
 for(const lane of [-1,0,1])for(const delay of [.075,.2,.3])for(const off of [-.05,-.025,0,.025,.05])
 for(const phase of [0,.25,.5,.75]){
  const p=runner(lane)
  let now=phase/fps,due=1.5
  for(const [j,[type,side]] of pattern.entries()){
   const target=dir*side||0,delta=target-p.lane,combo=type!=='cart',bend=combo&&Math.abs(delta)===1
   const row={type,lane:target,combo,motion:j===4&&roll?'roll':'',roll:j===4?roll:0,moving:target+1,
    lanes:[-1,0,1].map(i=>i===target&&combo?type:i===target?'':'cart')}
   const lead=(bend?.49:.39)+off
   let count=0,acted=false
   while(now<due+gaps[j]-1.07){
    if(combo&&!acted&&now>=due-lead){assert.ok(move(p,type==='log'?'up':'down'));acted=true}
    if(count<Math.abs(delta)&&now>=due-(bend?lead-delay:.95+off)+.31*count){
     assert.ok(move(p,delta<0?'left':'right'));count++
    }
    for(let k=0;k<120/fps;k++){
     const t=now-due,x=p.x,h=lift(p),c=crouch(p)
     advance(p);now+=step
     if(collision(row,p,x,h,c,-t*17,-(t+step)*17,t))
      assert.fail(JSON.stringify({p,j,dir,fps,delay,off,phase,roll}))
    }
   }
   assert.equal(p.lane,target)
   due+=gaps[j]
  }
 }
})

test('Time-integrated speed, varied cap rhythms and the lower-cap comparison builds',()=>{
 for(const [i,t] of [0,30,90,180,300,480,720].entries()){
  assert.equal(speedAt(t),[7,9,11.5,13.5,15.5,17,17][i])
  if(t)assert.ok(Math.abs((distanceAt(t+.001)-distanceAt(t-.001))/.002-speedAt(t))<.0001)
 }
 for(const rate of [24,30])for(const cap of [12.5,15.5,17])for(let movement=0;movement<=3;movement++){
  const stats=diagnostics(),road=course(581,stats,{startAt:480,cap,rate,movement,rewards:0})
  let prev=road.next(null,0),total=0
  const gaps=new Set(),motions=new Set()
  for(let i=0;i<80;i++){
   const row=road.next(prev,0)
   assert.ok(Math.abs(row.at-prev.at-prev.gap*cap)<1e-6)
   assert.ok(!row.offer)
   if(row.motion)motions.add(row.motion)
   total+=prev.gap;gaps.add(prev.gap)
   prev=row
  }
  assert.equal(motions.size,movement)
  assert.ok(gaps.size>=7&&Math.abs(4800/total-rate)<.55)
  assert.equal(stats.rejected,0)
 }
})

function runCourse(seed,fps,chase,options={},duration=720){
 const s=newRun('infinite',seed,options)
 let shifted=0,acted=-1,offers=0,last='',prior=0
 const counts=[0,0,0,0,0,0]
 for(let n=0;n<fps*duration;n++){
  const row=s.rows.find(o=>o.due>s.time)
  const left=row.due-s.time,detour=!chase&&row.alternate!==undefined
  const delta=(detour?row.alternate:row.lane)-s.p.lane,bend=!detour&&row.combo&&Math.abs(delta)===1
  if(!detour&&row.type!=='cart'&&acted!==row.index&&left<=(bend?.49:.39)){
   assert.ok(s.input(row.type==='log'?'up':'down'))
   acted=row.index;shifted=n+Math.ceil(.30*fps)
  }
  if(delta&&!s.p.changing&&(bend?acted===row.index&&n>=shifted:left<=.97))assert.ok(s.input(delta<0?'left':'right'))
  s.tick(1/fps)
  if(s.hits)assert.fail(JSON.stringify({seed,fps,row,impact:s.impact,time:s.time}))
  if(s.time>=row.due){
   counts[row.band]++
   if(row.offer){
    assert.notEqual(last,row.offer)
    const gap=row.due-prior
    assert.ok(offers?gap>=25&&gap<40:gap>=35&&gap<=50)
    last=row.offer;prior=row.due;offers++
   }
  }
 }
 assert.equal(s.stats.rejected,0)
 assert.ok(Math.abs(s.metres-distanceAt(s.time,options.cap))<1e-6)
 assert.ok(s.stats.lastMinute.actions>25)
 assert.equal(s.stats.collected,chase?offers:0)
 // Each rate samples the controller on its own frame boundaries. This
 // can change which optional lanterns are collected near a lane edge.
 return {counts,hearts:s.hearts,collected:s.stats.collected}
}

test('Twelve-minute pickup and survival routes at every speed with a 300 ms second swipe',()=>{
 for(const seed of [22,415,5359,49216])for(const chase of [false,true]){
  const expected=runCourse(seed,30,chase)
  assert.deepEqual(runCourse(seed,60,chase),expected)
  assert.deepEqual(runCourse(seed,120,chase),expected)
  for(const [i,count] of expected.counts.entries()){
   const rate=count*60/[30,60,90,120,180,240][i]
   assert.ok(Math.abs(rate-[19,22,25,27,29,30][i])<=1.5)
  }
 }
})

// Isolate each pickup at the normal collection radius before the first
// obstacle, using the live collector, clock and hit rules.
function gift(s,power='',lane=0,offset=0,blocked=false){
 const row=s.rows[0],q=row.pickups[0]
 row.at=s.local-offset+.15;row.due=s.time+.01
 row.lanes=['','',blocked?'cart':'']
 for(const p of row.pickups)p.taken=true
 Object.assign(q,{taken:false,power,lane,offset})
 s.tick(step)
 return q.taken
}
test('Gold only doubles the base, effects expire in simulation time and never stack',()=>{
 const s=newRun('infinite')
 s.streak=4
 assert.ok(gift(s,'gold'))
 assert.equal(s.score,0)
 assert.equal(gift(s,'guard'),false)
 assert.ok(gift(s))
 assert.equal(s.score,24)
 assert.equal(s.stats.extra,10)
 const expires=s.expires
 s.tick(0);assert.equal(s.expires,expires)
 s.tick(5)
 assert.equal(s.effect,'')
 assert.equal(s.score,Math.floor(s.metres)+24)
 assert.equal(newRun('infinite').effect,'')
})
test('The magnet respects distance, blocked lanes, power-ups and single collection',()=>{
 const s=newRun('infinite')
 assert.ok(gift(s,'magnet'))
 assert.equal(gift(s,'guard',1),false)
 assert.equal(gift(s,'',1,0,true),false)
 assert.ok(gift(s,'',1))
 s.tick(4*step)
 assert.equal(s.lanterns,1)
 s.p=runner(-1)
 assert.equal(gift(s,'',1),false)
 assert.equal(s.stats.extra,10)
 s.tick(5);assert.equal(s.effect,'')
})
test('Guard blocks one heart loss, resets streak and clears any committed follow-up',()=>{
 const s=newRun('infinite')
 assert.ok(gift(s,'guard'))
 const first=s.rows[0],next=s.rows[1]
 s.streak=4
 first.lanes=['','cart','']
 next.due=s.time+1.4;next.at=s.local+10
 s.tick(step)
 assert.ok(s.impact.guarded&&s.stats.prevented===1&&!s.effect)
 assert.equal(s.hearts,3);assert.equal(s.streak,0)
 assert.ok(next.bypass)
 s.tick(2.75)
 assert.equal(s.lanterns,0);assert.equal(s.hits,1)
 assert.equal(s.score,Math.floor(s.metres))
 const late=newRun('infinite')
 late.effect='guard';late.expires=8
 late.tick(10)
 assert.equal(late.stats.prevented,1);assert.equal(late.hearts,1)
 const expire=newRun('infinite')
 assert.ok(gift(expire,'guard'))
 expire.shield=10;expire.tick(8)
 assert.equal(expire.effect,'')
})

test('Moving contacts follow the crossing cart and lowering banner, with one hit per rebase',()=>{
 const cart={motion:'cross',moving:0,direction:1,lanes:['cart','','']}
 assert.equal(collision(cart,runner(-1),-2.2,0,0,.02,-.04,-1.6),'cart')
 assert.equal(collision(cart,runner(-1),-2.2,0,0,.02,-.04,0),'')
 assert.equal(collision(cart,runner(),0,0,0,.02,-.04,0),'cart')
 for(const lane of [-1,0])assert.equal(collision(cart,runner(lane),lane*2.2,0,0,.02,-.04,-1.025),'cart')
 const arch={motion:'banner',moving:1,lanes:['','arch','']}
 assert.equal(collision(arch,runner(),0,0,0,.02,-.04,-2),'')
 assert.equal(collision(arch,runner(),0,0,0,.02,-.04,0),'arch')
 const s=newRun('infinite',0,{startAt:480})
 s.local=255.96
 const row=s.rows[0]
 Object.assign(row,{at:256,due:s.time+.04/17,motion:'roll',moving:1,roll:4,lanes:['','log','']})
 for(const q of s.rows.slice(1))q.at+=256
 s.tick(.35)
 assert.equal(s.hits,1)
 assert.ok(s.impact.kind==='log'&&s.local<10)
})

test('Skipping controls repeatedly is costly even with original hearts at each speed',()=>{
 for(const startAt of [0,30,90,180,300,480])for(let seed=1;seed<=20;seed++){
  const s=newRun('infinite',seed,{startAt})
  s.tick(32)
  assert.equal(s.finished,true);assert.equal(s.hearts,0)
  assert.equal(s.hits,3);assert.ok(s.stats.firstHit>startAt+3)
 }
})

test('Ground-first route for every generated shape and lane from 7 to 17 m/s in 0.05 m/s steps',()=>{
 // Independent of the course validator. Shift before jumping or sliding,
 // with early and late inputs on both sides of the target time.
 const shapes=new Map()
 for(const movement of [0,1,2,3])for(let seed=1;seed<=12;seed++){
  const road=course(seed*371,diagnostics(),{movement})
  let prev
  for(let k=0;k<360;k++){
   const row=road.next(prev,0)
   for(const target of new Set([row.lane,row.alternate??row.lane])){
    const id=[...row.lanes,target,row.combo,row.motion,row.moving,row.roll].join('/')
    shapes.set(id,{row,target})
   }
   prev=row
  }
 }
 assert.ok(shapes.size>=25)
 for(const {row,target} of shapes.values())for(const lane of [-1,0,1]){
  const hazard=row.lanes[target+1]
  for(let j=0;j<=200;j++)for(const off of [-10,10]){
   const speed=7+j/20,p=runner(lane)
   for(let n=-124;n<=65;n++){
    if((n===-119||n===-81)&&p.lane!==target)move(p,target<p.lane?'left':'right')
    if(n===off-46&&hazard)move(p,hazard==='log'?'up':'down')
    const x=p.x,h=lift(p),d=crouch(p)
    advance(p)
    if(collision(row,p,x,h,d,-n*step*speed,-(n+1)*step*speed,n*step))
     assert.fail(JSON.stringify({lane,target,speed,off,n,row}))
   }
   if(p.lane!==target||p.changing||p.action||p.queued)assert.fail('Unsettled exit')
  }
 }
})
