import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,linkedTurn,course,diagnostics,newRun,move,advance,runner,lift,crouch,step,collision,distanceAt} from '../src/lanternRun.js'
import {pilot} from './lanternPilot.js'

const speeds=[7,9,11.5,13.5,15.5,17],lanes=[-1,0,1]
const rates=[30,60,120],phases=[0,.25,.5,.75],offsets=[-.05,0,.05]
const side=d=>d===1?'right':'left'
const body=(speed,index=0)=>({index,due:600,cap:speed,speed,band:5,acceleration:0,tail:21})
// Independent input sampling at the display rate. Sweep the real collision
// model at the simulation rate, with no guard or post-contact immunity.
function replay(rows,speed,fps,phase,lane,events,end=.55){
 const p=runner(lane)
 let now=-1.4+phase/fps,i=0
 while(now<end){
  while(i<events.length&&events[i][0]<=now+1e-9){
   const key=events[i++][1]
   if(!move(p,key))return 'rejected '+key
  }
  for(let k=0;k<120/fps;k++){
   const x=p.x,h=lift(p),d=crouch(p)
   advance(p)
   for(const row of rows){
    const t=now-(row.beat||0)
    if(Math.abs(t)>.55)continue
    const hit=collision(row,p,x,h,d,-speed*t,-speed*(t+step),t)
    if(hit)return hit
   }
   now+=step
  }
 }
 return ''
}

test('Pits require sustained lift across both edges at six speeds, including a late Drop',()=>{
 let cases=0
 for(const speed of speeds){
  const pit=layout(body(speed),'III',0)
  assert.ok(Math.abs(pit.pit.far-pit.pit.near-speed*.32)<1e-8)
  assert.equal(pit.objects,1)
  for(const lane of lanes)for(const fps of rates)for(const phase of phases)for(const off of offsets){
   const jump=[-.35+off,'up']
   const play=events=>replay([pit],speed,fps,phase,lane,events)
   assert.equal(play([jump]),'')
   assert.equal(play([]),'pit')
   assert.equal(play([[-.36,'down']]),'pit')
   assert.equal(play([jump,[-.12,'down']]),'pit')
   assert.equal(play([jump,[.2,'down']]),'')
   cases++
  }
  const narrow=layout(body(speed),'II-',0)
  assert.equal(replay([narrow],speed,60,0,1,[]),'')
  assert.equal(replay([narrow],speed,60,0,1,[[-.20,'left']]),'pit')
  assert.equal(replay([narrow],speed,60,0,-1,[[-.35,'up'],[-.13,'right']]),'')
 }
 assert.equal(cases,648)
})

test('Linked turns need a sideways input at every entry, exit and display phase',()=>{
 for(const roof of [false,true]){
  let cases=0
  for(const speed of speeds.slice(3))for(const exit of [-1,1]){
   const row=linkedTurn(body(speed),exit,roof)
   if(roof)assert.equal(row.hazards[0].id,row.hazards[1].id)
   for(const lane of lanes)for(const fps of rates)for(const phase of phases)
   for(const delay of [.075,.125,.20,.25,.30])for(const off of offsets){
    const events=lane?[[-.92+off,side(-lane)]]:[]
    events.push([-.35+off,roof?'down':'up'])
    const play=()=>replay([row],speed,fps,phase,lane,events)
    assert.equal(play(),'cart')
    events.push([-.35+off+delay,side(exit)])
    assert.equal(play(),'',JSON.stringify({speed,lane,fps,phase,delay,off,roof,exit}))
    cases++
   }
  }
  assert.equal(cases,3240)
 }
})

test('Four rapid actions in one lane tolerate independently early and late presses',()=>{
 let cases=0
 for(const speed of speeds.slice(3)){
  const rows=['WWW','AAA','III','WWW'].map((plan,i)=>layout({...body(speed,i),beat:[0,.9,1.85,2.8][i]},plan,0))
  for(const lane of lanes)for(const fps of rates)for(const phase of phases)
  for(const a of offsets)for(const b of offsets){
   const inputs=[[-.35+a,'up'],[.50+b,'down'],[1.5+a,'up'],[2.45+b,'up']]
   assert.equal(replay(rows,speed,fps,phase,lane,inputs,3.1),'')
   cases++
  }
 }
 assert.equal(cases,972)
})

test('A pit spans a rebase, takes one heart or guard and leaves a reachable exit',()=>{
 for(const guarded of [true,false])for(const pass of [true,false]){
  const s=newRun('infinite',4,{startAt:480})
  s.local=251;s.origin=s.metres-251
  for(const q of s.rows)q.at+=251
  const q=s.rows[0]
  q.at=256;q.due=s.time+5/17
  layout(q,'III',0)
  if(guarded){s.effect='guard';s.expires=s.time+5}
  if(pass)s.input('up')
  s.tick(.70)
  assert.ok(s.local<10)
  assert.equal(s.hits,pass?0:1)
  assert.equal(s.hearts,guarded||pass?3:2)
  assert.equal(s.stats.prevented,guarded&&!pass?1:0)
  assert.equal(s.rows[1].bypass,false)
  if(!pass)assert.equal(s.impact.id,q.pit.id)
 }
})

test('New clock, gradual introductions, uninterrupted groups and mirrored turns',()=>{
 for(let seed=1;seed<=12;seed++){
  const stats=diagnostics(),road=course(seed,stats),counts=speeds.map(()=>0)
  let prev,exit,kind,lastPit=-Infinity,wide=false,rapid=0,first=0
  for(;;){
   const q=road.next(prev,0)
   if(q.due>=720)break
   counts[q.band]+=q.slots
   if(!prev)assert.ok(Math.abs(q.due-1.9)<1e-8)
   if(q.index<3)assert.equal(q.motion,'')
   if(prev?.exit&&q.motion)assert.ok(q.due-prev.due>=1.92)
   if(q.band===0&&q.motion==='roll')assert.equal(q.hazards.filter(h=>h?.motion==='roll').length,1)
   if(q.band===0)assert.equal(q.pit,null)
   if(q.band===1&&q.pit){
    assert.equal(q.pit.span,1)
    assert.ok(q.due-lastPit>=12)
    lastPit=q.due;first++
   }
   if(q.band===2&&q.pit?.span===3)wide=true
   if(q.exit||q.rapid){
    assert.ok(wide&&q.due>=180&&!q.offer)
    assert.equal(q.alternate,undefined)
   }
   if(q.exit||q.rapid===1){
    const next=q.exit?q.type:'rapid'
    assert.notEqual(next,kind);kind=next
   }
   if(q.exit){
    if(exit)assert.equal(q.exit,-exit)
    exit=q.exit
    assert.ok(q.exits.every(p=>p.lane===exit))
   }
   if(q.rapid){
    if(q.rapid===1)rapid=q.due
    assert.ok(Math.abs(q.due-rapid-[0,.9,1.85,2.8][q.rapid-1])<1e-7)
   }
   if(prev&&prev.band===5&&!q.rapid&&!prev.rapid&&!prev.exit&&!q.exit)assert.ok(q.due-prev.due<=1.11)
   prev=q
  }
  assert.equal(first,2)
  assert.deepEqual(counts,[20,45,75,108,171,240])
  assert.equal(stats.rejected,0)
 }
})

test('A gate, pit and exit cannot stack penalties or award a clean group after one mistake',()=>{
 for(const roof of [true,false])for(const guard of [true,false]){
  const s=newRun('infinite',14,{startAt:480})
  const first=s.rows[0]
  linkedTurn(first,1,roof)
  first.cleanEnd=first.cleanGroup
  s.p=runner(-1)
  if(guard){s.effect='guard';s.expires=s.time+5}
  s.tick(2.53)
  assert.equal(s.hits,1)
  assert.equal(s.hearts,guard?3:2)
  assert.equal(s.stats.clean,0)
  assert.equal(s.stats.prevented,guard?1:0)
 }
})

test('Boost timers never change the route, including a boost active across the first gate',()=>{
 for(const fps of rates)for(const effect of ['guard','magnet','gold']){
  const s=newRun('infinite',19,{startAt:480}),driver=pilot(fps)
  let started=false
  for(let i=0;i<fps*16;i++){
   const turn=s.rows.find(q=>q.exit)
   if(!started&&turn&&turn.due-s.time<1.7){
    s.effect=effect;s.expires=s.time+5;started=true
   }
   driver.play(s);s.tick(1/fps)
  }
  assert.ok(started&&s.stats.linked===1)
  assert.equal(s.hits+s.stats.bypassed+s.stats.missed,0)
  assert.equal(s.stats.clean>0,true)
 }
})

test('No timing overrides leak into Practice or Festival',()=>{
 for(const mode of ['practice','festival']){
  const a=newRun(mode,73),b=newRun(mode,73,{startAt:480,challenges:true,cap:17,rate:60})
  for(let n=0;n<120;n++){
   a.tick(.5);b.tick(.5)
   assert.equal(b.time,a.time)
   assert.equal(b.score,a.score)
   assert.deepEqual(b.rows,a.rows)
   assert.ok(b.rows.every(r=>!r.pit&&!r.rapid&&!r.exit))
  }
  assert.equal(a.finished,mode==='festival')
 }
})
