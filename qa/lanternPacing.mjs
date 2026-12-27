import assert from 'node:assert/strict'
import {newRun,until,rates,objectRates} from '../src/lanternRun.js'
// Count delivered encounters, including only one contact for a shared trunk.
// Use a second policy to measure mistakes without mixing shorter runs into
// the rate denominators.
const seeds=Number(process.argv[2]||100)
for(const policy of ['chase','survive','miss']){
 const seconds=[30,60,90,120,180,240],counts=seconds.map(()=>0),objects=seconds.map(()=>0),widths=[0,0,0]
 const totals={offers:0,collected:0,rejected:0,crossed:0,objects:0,extra:0,prevented:0,bypassed:0,missed:0},out=[]
 let actions=0,mixed=0,moving=0,duplicates=0
 for(let seed=1;seed<=seeds;seed++){
  const r=newRun('infinite',seed)
  let vertical=-1,shiftAt=0,last=-1,hits=0
  for(let frame=0;frame<720*60&&!r.finished;frame++){
   const q=r.rows.find(q=>q.due>r.time&&!q.bypass)
   const t=until(q,r),target=policy==='survive'&&q.alternate!==undefined?q.alternate:q.lane
   const delta=target-r.p.lane,key=q.lanes[target+1],combo=key&&q.combo&&Math.abs(delta)===1
   if(!(policy==='miss'&&(seed+q.index)%9===0)){
    if(key&&vertical!==q.index&&t<=(combo?.54:.39)){
     r.input(key==='log'?'up':'down')
     vertical=q.index;shiftAt=frame+18
    }
    if(delta&&!r.p.changing&&(combo?vertical===q.index&&frame>=shiftAt:t<=.68))r.input(delta<0?'left':'right')
   }
   const prev=r.stats.crossed
   r.tick(1/60)
   if(prev!==r.stats.crossed){
    counts[q.band]++;objects[q.band]+=q.objects
    if(q.band===5){
     if(q.motion)moving++
     if(q.lanes.includes('arch')&&q.lanes.includes('log'))mixed++
     for(const h of q.hazards)if(h?.motion==='roll')widths[h.span-1]++
    }
   }
   if(r.hits!==hits){
    if(last===r.impact.id)duplicates++
    last=r.impact.id;hits=r.hits
    if(policy!=='miss')throw Error(JSON.stringify({seed,shape:q.hazards.map(h=>h?.shape),p:r.p,impact:r.impact,now:r.time}))
   }
  }
  out.push(r.time)
  actions+=r.stats.lastMinute.actions
  for(const k in totals)totals[k]+=r.stats[k]
 }
 out.sort((a,b)=>a-b)
 const perMinute=a=>a.map((v,i)=>Number((v*60/seeds/seconds[i]).toFixed(2)))
 const rowsPerMinute=perMinute(counts),objectsPerMinute=perMinute(objects)
 console.log(policy,{...totals,duplicates,medianSeconds:out[Math.floor(out.length/2)],finished:out.filter(t=>t<720).length,
  ...(policy==='miss'?{}:{finalMinuteActions:actions/seeds,rowsPerMinute,objectsPerMinute,mixed:mixed/counts[5],moving:moving/counts[5],widths})})
 assert.equal(duplicates,0)
 if(policy!=='miss'&&seeds>=100){
  assert.equal(totals.missed+totals.bypassed,0)
  for(const i of seconds.keys()){
   assert.ok(Math.abs(rowsPerMinute[i]/rates[i]-1)<.02)
   assert.ok(Math.abs(objectsPerMinute[i]/objectRates[i]-1)<.02)
  }
 }
}
