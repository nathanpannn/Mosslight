import test from 'node:test'
import assert from 'node:assert/strict'
import {newRun,runner,laneWidth,layout} from '../src/lanternRun.js'
import {drawTrail} from '../src/lanternArt.js'

function lights(row,s,back=9.5){
 const visible=[]
 drawTrail(row,s,back,true,(kind,x,y,z)=>{
  if(kind==='light')visible.push({lane:x/laneWidth,z})
 })
 return visible
}

function fork(){
 const s=newRun('infinite',1,{startAt:480})
 const row=s.rows[0]
 layout(row,'---',0)
 for(const q of row.pickups){q.lane=-1;q.other=1}
 s.chain=19
 return {s,row}
}

test('Either fork keeps one chain and leaves the untouched lights scrolling past',()=>{
 for(const lane of [-1,1]){
  const {s,row}=fork()
  s.p=runner(lane)
  s.tick(row.due-s.time+.50)
  assert.equal(s.lanterns,4)
  assert.equal(s.chain,23)
  assert.equal(s.lanternPoints,80)
  assert.equal(s.stats.misses,0)
  assert.deepEqual(lights(row,s).map(o=>o.lane),Array(4).fill(-lane))
  s.p=runner(-lane)
  s.tick(.2)
  assert.equal(s.lanterns,4)
  assert.equal(s.chain,23)
  assert.equal(s.lastTrail,row)
  assert.ok(lights(row,s).some(o=>o.z>2.1))
 }
})

test('A missed lantern closes on time and survives row retirement and a road rebase',()=>{
 const {s,row}=fork()
 const shift=256-row.at-11
 s.local+=shift;s.origin-=shift
 for(const r of s.rows)r.at+=shift
 s.tick(row.due-s.time+.50)
 assert.equal(s.stats.misses,4)
 assert.equal(s.chain,0)
 assert.equal(lights(row,s).length,8)
 s.tick(.16)
 assert.equal(s.lastTrail,row)
 assert.ok(s.local<2)
 assert.ok(lights(row,s,5.65).some(o=>o.z>2.1))
 s.tick(.1)
 assert.equal(lights(row,s,5.65).length,0)
 assert.ok(lights(row,s).length>0)
 s.tick(.2)
 assert.equal(lights(row,s).length,0)
 assert.equal(s.stats.misses,4)
 assert.equal(s.lanterns,0)
})

test('Cancelled lights stay hidden and Practice still removes collected lights',()=>{
 const s=newRun('infinite')
 const row=s.rows[0]
 s.tick(row.due)
 assert.equal(row.hit,true)
 assert.deepEqual(lights(row,s),[])
 const p=newRun('practice'),first=p.rows[0]
 p.p=runner(first.lane)
 p.tick((first.at-6)/p.speed)
 assert.equal(p.lanterns,1)
 assert.equal(lights(first,p).length,3)
})

test('Diamonds stay exclusive to a single fork without changing either chain',()=>{
 for(const lane of [-1,1]){
  const {s,row}=fork()
  row.bonus={lane:-1,quantity:3,points:75,taken:false,offset:s.speed*.205}
  s.p=runner(lane)
  s.tick(row.due-s.time+.50)
  assert.equal(row.chosen,lane)
  assert.equal(s.chain,23)
  assert.equal(s.bonusPoints,lane===-1?75:0)
  assert.equal(s.score,Math.floor(s.metres-s.initial)+80+s.bonusPoints)
 }
})
