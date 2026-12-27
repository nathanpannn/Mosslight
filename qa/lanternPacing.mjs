import assert from 'node:assert/strict'
import {pilot} from './lanternPilot.js'
import {newRun,rates,objectRates} from '../src/lanternRun.js'
// Count delivered encounters, including only one contact for a shared trunk.
// Use a second policy to measure mistakes without mixing shorter runs into
// the rate denominators.
const seeds=Number(process.argv[2]||100),fps=Number(process.argv[3]||60)
assert.ok([30,60,120].includes(fps))
for(const policy of ['chase','survive','miss']){
 const seconds=[30,60,90,120,180,240],counts=seconds.map(()=>0),objects=seconds.map(()=>0),widths=[0,0,0]
 const totals={offers:0,collected:0,rejected:0,crossed:0,objects:0,extra:0,prevented:0,bypassed:0,missed:0,slots:0,misses:0,ordinary:0,linked:0,rapid:0,contacts:0,substitutions:0},out=[]
 const gaps=seconds.map(()=>[])
 const actions=[0,0,0,0],minutes=[60,180,240,720]
 let mixed=0,moving=0,duplicates=0
 for(let seed=1;seed<=seeds;seed++){
  const r=newRun('infinite',seed)
  const driver=pilot(fps,{chase:policy!=='survive',miss:policy==='miss'})
  let last=-1,hits=0
  for(let frame=0;frame<720*fps&&!r.finished;frame++){
   const q=r.rows.find(q=>!q.crossed&&!q.bypass)
   driver.play(r)
   const prev=r.stats.crossed
   r.tick(1/fps)
   if(minutes.includes((frame+1)/fps))actions[minutes.indexOf((frame+1)/fps)]+=r.stats.lastMinute.actions
   if(prev!==r.stats.crossed){
    if(r.stats.lastOrdinary?.index===q.index&&r.stats.lastOrdinary.gap)gaps[q.band].push(r.stats.lastOrdinary.gap)
    counts[q.band]+=q.slots;objects[q.band]+=q.objects
    if(q.band===5){
     if(q.motion)moving++
     if(q.lanes.includes('arch')&&q.lanes.includes('log'))mixed++
     for(const h of q.hazards)if(h?.motion==='roll')widths[h.span-1]++
    }
   }
   if(r.hits!==hits){
    if(last===r.impact.id)duplicates++
    last=r.impact.id;hits=r.hits
    if(policy!=='miss')throw Error(JSON.stringify({seed,index:q.index,shape:q.hazards.map(h=>h?.shape),due:q.due,exit:q.exit,lane:q.lane,p:r.p,impact:r.impact,now:r.time}))
   }
  }
  out.push(r.time)
  for(const k in totals)totals[k]+=r.stats[k]
 }
 out.sort((a,b)=>a-b)
 const perMinute=a=>a.map((v,i)=>Number((v*60/seeds/seconds[i]).toFixed(2)))
 const rowsPerMinute=perMinute(counts),objectsPerMinute=perMinute(objects)
 const medianGaps=gaps.map(a=>Number(a.sort((x,y)=>x-y)[Math.floor(a.length/2)]?.toFixed(3)))
 console.log(policy,{fps,...totals,duplicates,medianSeconds:(out[Math.floor(out.length/2)]+out[Math.floor((out.length-1)/2)])/2,finished:out.filter(t=>t<720).length,
  ...(policy==='miss'?{}:{medianGaps,actions:actions.map(n=>n/seeds),rowsPerMinute,objectsPerMinute,mixed:mixed/counts[5],moving:moving/counts[5],widths})})
 assert.equal(duplicates,0)
 if(policy!=='miss'&&seeds>=100){
  assert.equal(totals.missed+totals.bypassed+totals.rejected+totals.substitutions,0)
  assert.equal(totals.misses,0)
  assert.ok(Math.abs(totals.slots/seeds-659)<1)
  for(const i of seconds.keys()){
   assert.ok(Math.abs(rowsPerMinute[i]/rates[i]-1)<.02)
   // With the guaranteed branch and closing gate, the 30-second
   // introductory route averages 49 physical objects, including the two panels.
   // Keep all later budgets, and test the actual opening separately.
   const target=i===0?98:objectRates[i]
   assert.ok(Math.abs(objectsPerMinute[i]/target-1)<.02)
  }
 }
}
