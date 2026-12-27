import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,records,recordRun,validRecords} from '../src/lanternRun.js'
import {bestScores,resolvePickup,tier,chainTarget} from '../src/lanternScore.js'

test('A tier starts on its threshold. Gold is additive and a miss leaves past points intact',()=>{
 const s=newRun('infinite')
 for(let n=1;n<=101;n++){
  const expected=[20,40,60,100,200,350,500].filter(i=>i<=n).length+1
  const q={state:'pending'}
  assert.equal(resolvePickup(s,q,'collected'),expected*10)
  assert.equal(resolvePickup(s,q,'missed'),0)
  assert.equal(tier(n),expected)
  assert.equal(s.multiplier,expected)
  assert.equal(chainTarget(n),[20,40,60,100,200,350,500].find(i=>i>n))
  if(n===20)assert.equal(500+s.lanternPoints,710)
  if(n===100)assert.equal(s.lanternPoints,2840)
 }
 s.effect='gold'
 const beat=state=>resolvePickup(s,{state:'pending'},state)
 assert.equal(beat('collected'),60)
 beat('cancelled')
 resolvePickup(s,{state:'pending',power:'magnet'},'missed')
 assert.equal(s.chain,102)
 const before=s.lanternPoints
 beat('missed')
 assert.equal(s.multiplier,1);assert.equal(s.lanternPoints,before)
 assert.equal(beat('collected'),20)
 assert.equal(s.bestChain,102)
 assert.equal(s.stats.misses,1)
})

test('An award covers 180 ms. A fresh run does not inherit the chain',()=>{
 const s=newRun('infinite')
 for(const [time,amount] of [[.1,10],[.28,20],[.29,10]]){
  s.time=time
  resolvePickup(s,{state:'pending'},'collected')
  assert.equal(s.award,amount)
 }
 assert.equal(newRun('infinite').chain,0)
})

test('Ties favour the current record, then the newest earlier version',()=>{
 const r=records()
 assert.deepEqual(bestScores(r),{current:0,older:0,version:''})
 Object.assign(r,{infinite:7500,flight:9100,surge:9100})
 assert.deepEqual(bestScores(r),{current:0,older:9100,version:'v0.8.2'})
 assert.deepEqual(bestScores(r,9100),{current:9100,older:0,version:''})
 recordRun(r,{mode:'infinite',score:12000})
 recordRun(r,{mode:'infinite',score:10})
 assert.deepEqual(bestScores(r),{current:12000,older:0,version:''})
 delete r.v084
 assert.ok(validRecords(r))
 assert.equal(bestScores(r).older,9100)
})

test('An impact cancels future pickups without charging a missed beat',()=>{
 const s=newRun('infinite')
 s.chain=25;s.multiplier=2
 const row=s.rows[0]
 s.tick(row.due)
 assert.equal(s.hits,1)
 assert.equal(s.chain,25)
 assert.equal(s.multiplier,2)
 assert.ok(row.pickups.every(q=>q.state==='cancelled'))
 assert.equal(s.stats.cancelled,4)
})

test('A skipped optional gem preserves a 100-chain through Gold and a later miss starts from one',()=>{
 const s=newRun('infinite')
 s.chain=99;s.multiplier=4
 const beat=state=>resolvePickup(s,{state:'pending'},state)
 assert.equal(beat('collected'),50)
 s.effect='gold'
 assert.equal(beat('collected'),60)
 beat('missed');s.effect=''
 assert.equal(beat('collected'),10)
 assert.equal(s.chain,1)
 assert.equal(s.lanternPoints,120)
})
