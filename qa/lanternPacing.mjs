// Compare the same 100 courses. A skipped row means the controller sends
// no input for that row, even if the current lane happens to be safe.
import {newRun,until} from '../src/lanternRun.js'
for(const policy of ['chase','survive','miss']){
 const intervals=[30,90,180,300,480,720],cnt=intervals.map(()=>0)
 const totals={offers:0,collected:0,rejected:0,crossed:0,extra:0,prevented:0},out=[]
 let actions=0
 for(let seed=1;seed<=100;seed++){
  const r=newRun('infinite',seed)
  let vertical=-1,shiftAt=0,idx=-1
  for(let frame=0;frame<720*60&&!r.finished;frame++){
   const q=r.rows.find(q=>q.due>r.time)
   const t=until(q,r),detour=policy==='survive'&&q.alternate!==undefined
   const delta=(detour?0:q.lane)-r.p.lane,combo=!detour&&q.combo&&Math.abs(delta)===1
   if(!(policy==='miss'&&(seed+q.index)%9===0)){
    if(!detour&&q.type!=='cart'&&vertical!==q.index&&t<=(combo?.49:.39)){
     r.input(q.type==='log'?'up':'down')
     vertical=q.index;shiftAt=frame+18
    }
    if(delta&&!r.p.changing&&(combo?vertical===q.index&&frame>=shiftAt:t<=.97))r.input(delta<0?'left':'right')
   }
   r.tick(1/60)
   if(r.time>=q.due&&idx!==q.index){idx=q.index;cnt[intervals.findIndex(v=>r.time<=v)]++}
   if(r.hits&&policy!=='miss')throw Error(JSON.stringify({seed,q,impact:r.impact,now:r.time}))
  }
  out.push(r.time)
  actions+=r.stats.lastMinute.actions
  for(const k in totals)totals[k]+=r.stats[k]
 }
 out.sort((a,b)=>a-b)
 const medianSeconds=(out[49]+out[50])/2
 console.log(policy,{...totals,medianSeconds,finished:out.filter(t=>t<720).length,
  ...(policy==='miss'?{}:{finalMinuteActions:actions/100,
   rowsPerMinute:cnt.map((v,i)=>Number((v*.6/(intervals[i]-(intervals[i-1]||0))).toFixed(2)))})})
}
