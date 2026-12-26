import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,runner,step,move,advance,stroke,safeSection,section,speedAt,collision,recordRun,records} from '../src/lanternRun.js'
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
 for(const [time,slow,fast] of [[0,6,7.5],[40,7,9.5],[130,9,11],[360,11,11]]){
  let previous=null
  for(let i=0;i<10000;i++){
   const row=section(i,time,'infinite',random,previous)
   assert.equal(!!row.type,time<90||i%3!==2)
   assert.ok(safeSection(row,previous,slow,fast))
   if(previous)assert.equal(safeSection({...row,at:previous.at+.1},previous,slow,fast),false)
   previous=row
  }
 }
 assert.equal(speedAt(3600,'infinite'),11)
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
