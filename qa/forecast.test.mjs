import test from 'node:test'
import assert from 'node:assert/strict'
import {forecast,draw,validDeck} from '../src/forecast.js'
test('1,000 calendars preserve the forecast, exclude recent events and cover all eight even across cycles',()=>{
 const orders=new Set()
 for(let seed=1;seed<=1000;seed++){
  let s={index:0},last=[]
  forecast(s,[seed%8],Math.imul(seed,2654435761))
  for(let k=0;k<5;k++){
   const pool=[]
   for(let j=0;j<8;j++){
    assert.ok(!last.includes(s.index))
    last=[s.index,...last.slice(0,1)];pool.push(s.index)
    const next=forecast(s,[4])
    assert.ok(validDeck(s.deck))
    if(j===3)s=JSON.parse(JSON.stringify(s))
    draw(s,[(j+k)%8]);assert.equal(s.index,next)
   }
   assert.equal(new Set(pool).size,8)
   orders.add(pool.join(''))
  }
 }
 assert.ok(orders.size>1900)
})

import {newRun,records,finishStats,validRecords} from '../src/lanternRun.js'
test('Career numbers use completed runs once and exclude practice sections',()=>{
 const s=newRun('infinite',1234,{day:'2026-12-27'}),r=records()
 Object.assign(s,{runId:'abc',metres:132,time:12,bestChain:10,lanterns:12})
 s.stats.misses=4
 assert.equal(finishStats(r,s),false)
 s.finished=true
 assert.ok(finishStats(r,s));assert.ok(!finishStats(r,{...s,counted:false}))
 assert.deepEqual(r.career.accuracy,[0,0,75]);assert.equal(r.career.daily,1);assert.equal(r.career.metres,132)
 assert.ok(validRecords(r))
 assert.ok(!finishStats(r,{...s,runId:'practice',counted:false,unranked:true}))
})
