import test from 'node:test'
import assert from 'node:assert/strict'
import {patterns,combinations,layout,linkedTurn,course,diagnostics,newRun,move,advance,runner,lift,crouch,step,collision,distanceAt} from '../src/lanternRun.js'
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
  for(const speed of [10.875,11.5,12.5,13.5,15.5,17])for(const exit of [-1,1]){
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
  assert.equal(cases,6480)
 }
})

test('All rapid patterns tolerate early and late presses at every entry and frame phase',()=>{
 for(const name of ['original','reverse','five','six']){
  let cases=0
  const [cost,notes,beats]=patterns[name]
  assert.equal(cost,notes.length)
  for(const speed of speeds.slice(2)){
   const rows=[...notes].map((c,i)=>layout({...body(speed,i),beat:Math.round(beats[i]*120)*step},c.repeat(3),0))
   for(const lane of lanes)for(const fps of rates)for(const phase of phases)
   for(const a of offsets)for(const b of offsets){
    const inputs=rows.map((row,i)=>[row.beat+(i%2?b:a)-(row.type==='arch'?.4:.35),row.type==='arch'?'down':'up'])
    assert.equal(replay(rows,speed,fps,phase,lane,inputs,beats.at(-1)+.45),'')
    cases++
   }
  }
  assert.equal(cases,1296)
 }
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

test('Teaching reservations, history, repeats and uninterrupted authored groups',()=>{
 const seen=new Set(),paths=new Set()
 let repeats=0
 for(let seed=1;seed<=16;seed++){
  const stats=diagnostics(),road=course(seed,stats),counts=speeds.map(()=>0),history=[],first={}
  let prev,exit,streak=0,origin=0
  for(;;){
   const q=road.next(prev,0)
   if(q.due>=720)break
   const slot=counts[q.band]
   counts[q.band]+=q.slots
   if(!prev)assert.ok(Math.abs(q.due-1.9)<1e-8)
   if(q.index<3)assert.equal(q.motion,'')
   for(const h of q.hazards)if(h?.path)paths.add(h.path)
   if(prev?.exit&&q.motion&&!q.part)assert.ok(q.due-prev.due>=1.92)
   const lesson=q.exit?(q.pit?'jump':'slide'):q.pit?'pit'+q.pit.span:q.rapid?'rapid':''
   if(lesson)first[lesson]??=q.due
   if(q.part===1){
    origin=q.due
    assert.notEqual(history.at(-1),q.family)
    assert.ok(history.filter(k=>k===q.family).length<2)
    if(history.push(q.family)>4)history.shift()
    seen.add(q.pattern)
   }
   if(q.part){
    assert.equal(q.offer,'')
    assert.equal(Math.round(120*(q.due-origin)),Math.round(120*patterns[q.pattern][2][q.part-1]))
    if(q.part>1)assert.equal(q.part,prev.part+1)
    if(q.pattern==='five')assert.ok(q.due>=90)
    if(q.pattern==='six')assert.ok(q.due>=120)
   }
   if(q.split){
    const pair=q.hazards.filter(Boolean)
    assert.equal(new Set(pair.map(h=>h.id)).size,2)
    assert.ok(pair[0].speed!==pair[1].speed)
    assert.ok(q.hazards[1].delay>=.45&&q.hazards[1].delay<=.65)
   }
   if(q.exit){
    // Only the independent direction picker owns this limit. The turns
    // inside a named sequence take their directions from its mirrored path.
    if(!combinations[q.pattern]){
     if(q.exit===exit)repeats++
     streak=q.exit===exit?streak+1:1
     assert.ok(streak<=3)
     exit=q.exit
    }
    assert.ok(q.exits.every(p=>p.lane===q.destination))
   }
   prev=q
  }
  const [early,later]=[first.jump,first.slide].sort((a,b)=>a-b)
  assert.ok(early>=25&&early<=40&&later>=35&&later<=55&&later-early>=8)
  assert.ok(first.rapid>=50&&first.rapid<=75)
  assert.ok(first.pit1<30&&first.pit2<90&&first.pit3<100)
  assert.deepEqual(counts.slice(0,5),[20,45,75,108,171])
  assert.ok(Math.abs(counts[5]-240)<=1)
  assert.equal(stats.rejected,0)
 }
 assert.deepEqual(seen,new Set(Object.keys(patterns)))
 for(const path of ['bank','accelerate','diagonal','branch','gates','charge','bamboo','rotor','bounce','cargo','bridge','pad'])assert.ok(paths.has(path),path)
 assert.ok(repeats>0)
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
  const s=newRun('infinite',19),driver=pilot(fps)
  let started=false
  for(let i=0;i<fps*91;i++){
   const turn=s.rows.find(q=>q.exit)
   if(!started&&turn&&turn.due-s.time<1.7){
    s.effect=effect;s.expires=s.time+5;started=true
   }
   driver.play(s);s.tick(1/fps)
  }
  assert.ok(started&&s.stats.linked>=2)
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
