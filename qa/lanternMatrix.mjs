import {newRun} from '../src/lanternRun.js'
import {pilot} from './lanternPilot.js'
const fps=Number(process.argv[2]||60),a=Number(process.argv[3]||1),n=Number(process.argv[4]||10)
let failed=0,sub=0,miss=0,blocked=0,slots=0,lanterns=0
const reasons={},families={}
for(let seed=a;seed<a+n;seed++)for(const chase of [true,false]){
 const r=newRun('infinite',seed,{retry:seed%2===0})
 const d=pilot(fps,{chase})
 const log=[],send=r.input
 r.input=key=>{if(log.length>=8)log.shift();log.push([r.time,key]);return send(key)}
 for(let f=0;f<720*fps&&!r.finished;f++){
  d.play(r)
  const old=r.stats.misses
  r.tick(1/fps)
  if(r.hits||old!==r.stats.misses){
   const q=r.rows.find(q=>q.index===r.impact?.row)||r.rows.find(q=>q.pickups.some(p=>p.state==='missed'&&Math.abs(q.at+p.offset-r.local)<1.2))
   const reason=(r.hits?'hit':'miss')+' '+(q?.pattern||q?.motion||q?.type)+' '+(q?.part||0)
   reasons[reason]=(reasons[reason]||0)+1
   if(reasons[reason]===1)console.log(seed,chase,r.time,reason,q?.index,q?.lane,q?.alternate,q?.pickups.map(p=>p.state[0]),q?.gap,r.p.x,r.p.action,r.impact?.shape,log)
   if(r.hits)break
  }

 }
 if(!r.stats.linked||r.hits||r.stats.bypassed||Math.abs(r.stats.slots-659)>1)failed++
 if(r.stats.rejected&&!sub)console.log('replaced',r.stats.replacements.slice(0,2))
 sub+=r.stats.rejected;miss+=r.stats.misses;blocked+=r.stats.missed;slots+=r.stats.slots;lanterns+=r.lanterns
 for(const [k,v] of Object.entries(r.stats.families))families[k]=(families[k]||0)+v
}
console.log(JSON.stringify({fps,a,n,failed,sub,miss,blocked,slots,lanterns,reasons,families}))
if(failed+sub+miss+blocked)process.exitCode=1
