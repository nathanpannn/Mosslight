import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,records,recordRun,validRecords,dayKey,dailyTheme,dailySeed,practiceLast,replayGhost,labels,speedAt,distanceAt,step} from '../src/lanternRun.js'
import {resolvePickup,bestScores} from '../src/lanternScore.js'
import {settingAt} from '../src/lanternArt.js'
import {pilot} from './lanternPilot.js'

const trace=r=>[r.ticks,r.score,r.hearts,r.chain,r.p,r.effect,r.rows.map(q=>[q.index,q.lane,q.bypass,q.hit,q.hazards.map(h=>h?.id),q.pickups.map(p=>[p.id,p.state,p.pickedLane])])]
test('Ghost and failed section reproduce simulation ticks across display rates, road rebases and checkpoints',()=>{
 for(const fps of [30,60,120]){
  const s=newRun('infinite',41,{record:true,retry:true}),d=pilot(fps)
  while(s.time<101){d.play(s);s.tick(1/fps)}
  while(!s.finished&&s.time<140)s.tick(1/fps)
  assert.ok(s.finished&&s.impact&&s.journal.checkpoints.length<12)
  const r=records()
  recordRun(r,s)
  assert.ok(validRecords(r))
  const rival=replayGhost(JSON.parse(JSON.stringify(r.ghost)))
  const replay=practiceLast(s),before=structuredClone(r)
  assert.ok(replay?.unranked)
  assert.ok(Math.abs(s.impact.at-replay.time-7)<step)
  assert.deepEqual(trace(rival(replay.ticks)),trace(replay))
  assert.deepEqual(trace(rival(s.ticks)),trace(s))
  assert.equal(rival(s.ticks+1),undefined)
  assert.equal(replayGhost({...r.ghost,revision:83}),undefined)
  assert.equal(validRecords({...r,ghost:{...r.ghost,commands:[[-1,0]]}}),false)
  recordRun(r,replay);assert.deepEqual(before,r)
  s.journal.checkpoints.forEach(p=>p.mark='invalid')
  assert.equal(practiceLast(s),undefined)
 }
})
test('Every named drill can be cleared at all three rates without changing the best',()=>{
 const r=records()
 for(const drill of Object.keys(labels))for(const rate of [.7,.85,1]){
  const s=newRun('infinite',7,{drill,startAt:180}),driver=pilot(60)
  for(let n=0;n<1800&&!s.finished;n++){driver.play(s);s.tick(rate/60)}
  assert.ok(s.finished&&!s.hits&&s.unranked&&s.stats.families[drill],drill+'/'+rate+' '+JSON.stringify(s.impact))
  recordRun(r,s)
 }
 assert.deepEqual(r,records())
})
test('Trial effects are confined to unranked sessions and do not alter ranked rewards',()=>{
 for(const lab of ['time','wind','rain','spirit','rhythm','heart']){
  const s=newRun('infinite',83,{drill:'forest',startAt:180,lab}),player=pilot(60)
  for(let i=0;i<1200&&!s.finished;i++){if(lab!=='heart')player.play(s);s.tick(1/60)}
  assert.ok(s.finished&&s.unranked&&s.precision<=6)
  if(lab==='heart')assert.ok(s.heartUsed&&s.hearts===3)
  else assert.ok(s.trialUsed&&!s.hits,lab)
 }
 const s=newRun('infinite',9,{practice:true})
 s.chain=99;s.effect='spirit'
 assert.equal(resolvePickup(s,{state:'pending'},'missed'),0)
 assert.equal(s.chain,99);assert.equal(s.effect,'')
})
test('Daily scores, records in older units, cosmetics and the eighth tier stay independent',()=>{
 const day=dayKey(new Date('2026-12-29T01:00:00+08:00'))
 assert.equal(day,'2026-12-28')
 assert.notEqual(dailySeed(day),dailySeed('2026-12-29'))
 const r={...records(),v083:25000},s=newRun('infinite',dailySeed(day),{day})
 for(const score of [40,32]){s.score=score;recordRun(r,s)}
 assert.deepEqual(r.daily,{day,best:40})
 assert.equal(r.v084,0);assert.equal(bestScores(r).version,'v0.8.3')
 const normal=newRun('infinite',13)
 for(let i=0;i<500;i++)resolvePickup(normal,{state:'pending'},'collected')
 assert.equal(normal.lanternPoints,27370)
 assert.equal(normal.multiplier,8)
 normal.score=27370;recordRun(r,normal)
 assert.equal(r.badges,15);assert.equal(bestScores(r).older,0)
 assert.equal(validRecords({...r,badges:16}),false)
})
test('Course speed integrates across every knot, independent of landscape',()=>{
 for(const [i,t] of [0,60,120,180,300,420,600].entries())assert.equal(settingAt(t,18),i)
 for(const t of [30,90,180,300,330,480,600])assert.ok(Math.abs((distanceAt(t+step)-distanceAt(t-step))/(step*2)-speedAt(t))<.0005)
 assert.equal(speedAt(330),17)
 assert.equal(new Set(Array.from({length:7},(_,i)=>settingAt(720+120*i,34853))).size,7)
})

test('Daily art is bound to the start date and leaves the course and score revision alone',()=>{
 const day=dayKey(new Date('2026-12-22T23:59:59Z')),key=dailySeed(day)
 const run=newRun('infinite',key,{day})
 assert.equal(dailyTheme(run.day)[0],'Petal rain')
 assert.equal(dailyTheme(dayKey(new Date('2026-12-23T00:00:00Z'))),undefined)
 assert.equal(run.seed,key)
 assert.equal(dailySeed(run.day),key)
 assert.equal(dailyTheme(run.day)[0],'Petal rain')
})
