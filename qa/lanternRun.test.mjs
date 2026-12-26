import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,runner,step,move,advance,stroke,safeSection,section,speedAt,speedRange,collision,lift,crouch,maxSpeed,dropTime,recordRun,records} from '../src/lanternRun.js'
import {rng} from '../src/land.js'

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
test('10,000 seeded sections per band use proven crossings and recovery joins',()=>{
 const random=rng(938)
 for(const [band,time] of [0,40,130,360].entries()){
  const [slow,fast]=speedRange(band)
  let previous=null
  for(let i=0;i<10000;i++){
   const row=section(i,time,'infinite',random,previous)
   assert.equal(row.band,band)
   assert.equal(!!row.type,time<90||i%3!==2)
   assert.ok(safeSection(row,previous,slow,fast))
   if(previous)assert.equal(safeSection({...row,at:previous.at+.1},previous,slow,fast),false)
   previous=row
  }
 }
 assert.equal(speedAt(3600,'infinite'),12.5)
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
  assert.ok(s.local<256&&s.rows.length<=6)
 }
 assert.ok(s.origin>12000&&s.score>=s.metres-1)
 const festival=newRun('festival',32)
 festival.tick(30);assert.equal(recordRun(r,festival),false)
 festival.tick(30);assert.equal(festival.finished,true)
 assert.equal(recordRun(r,festival),true);assert.equal(recordRun(r,festival),false)
 assert.equal(r.infinite,0)
})

test('Infinite accelerates continuously, then gains only 0.1 m/s per 20 seconds after three minutes',()=>{
 const speed=t=>speedAt(t,'infinite')
 for(const [t,value] of [[0,7],[30,7.8],[90,9.5],[180,11],[200,11.1],[380,12],[480,12.5],[3600,12.5]]){
  assert.equal(speed(t),value)
 }
 for(let i=0;i<500/step;i++){
  const t=i*step,difference=speed(t+step)-speed(t)
  assert.ok(difference>=0&&difference<=step*(t>=180?.005:.029)+1e-12)
 }
 assert.equal(speedAt(0,'festival'),6)
 assert.equal(speedAt(0,'practice'),5.5)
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

test('Every Infinite row layout is viable from every lane throughout its approach speed range',()=>{
 // Enumerate the generator branches rather than relying on sample frequency.
 // Independently cross them with ground lane changes before the vertical move.
 for(const [band,time] of [0,30,90,180].entries()){
  const [min,max]=speedRange(band),patterns=new Map()
  for(let i=0;i<6;i++)for(const side of [.1,.9])for(const pick of [.12,.4,.8]){
   const rolls=[side,pick,pick]
   const row=section(i,time,'infinite',()=>rolls.shift(),null)
   assert.equal(!!row.type,band<2||i%3!==2)
   if(row.type)patterns.set(row.lanes.join('/')+row.lane,row)
  }
  assert.equal(patterns.size,[4,6,6,6][band])
  for(const row of patterns.values())for(const start of [-1,0,1]){
   for(let j=0;j<=Math.ceil((max-min)*20);j++){
    const speed=Math.min(max,min+j/20)
    for(const early of [-.08,.08]){
     const p=runner(start)
     for(let n=-144;n<120;n++){
      if((n===-126||n===-84)&&p.lane!==row.lane)move(p,row.lane<p.lane?'left':'right')
      if(n===Math.round(120*(early-.38))&&row.type!=='cart')move(p,row.type==='log'?'up':'down')
      const x=p.x,h=lift(p),duck=crouch(p)
      advance(p)
      const hit=collision(row,p,x,h,duck,-n*step*speed,-(n+1)*step*speed)
      if(hit)assert.fail(JSON.stringify({row,start,speed,early,n,hit}))
     }
     assert.equal(p.lane,row.lane)
     assert.ok(!p.action&&!p.queued&&!p.changing)
    }
   }
  }
 }
})

test('Unassisted Infinite replays survive the full acceleration and sustained cap at 30, 60 and 120 Hz',()=>{
 // Steer only from visible obstacles and current speed. No shield, row
 // edits or access to future random rolls. Exercise vertical-first combos
 // as well as crossing two lanes on the ground from the opposite side.
 for(const fps of [30,60,120])for(const seed of [3,404,9103]){
  const r=newRun('infinite',seed)
  let crossed=0,combos=0,atCap=0,vertical=-1,shiftAt=0
  const bounds=new Map()
  for(let n=0;n<fps*600;n++){
   const next=r.rows.find(row=>row.at>r.local)
   const left=(next.at-r.local)/r.speed
   if(next.index!==crossed){crossed=next.index;if(r.speed===maxSpeed)atCap++}
   if(!bounds.has(next.band))bounds.set(next.band,speedRange(next.band))
   const [low,high]=bounds.get(next.band)
   assert.ok(r.speed>=low-1e-8&&r.speed<=high+1e-8)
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
  const rolls=[side,pick,pick]
  const row=section(0,480,'infinite',()=>rolls.shift(),null)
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
