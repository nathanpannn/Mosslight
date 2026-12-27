import {course,diagnostics} from '../src/lanternRun.js'
import assert from 'node:assert/strict'
const n=Number(process.argv[2]||1000)
const sequences={},firsts=[],seconds=[],rapid=[]
let left=0,jumps=0,replacements=0
for(let seed=1;seed<=n;seed++){
 const stats=diagnostics(),road=course(seed,stats)
 let last,lane=0,keys='',turn=0
 while(!last||last.due<78){
  const q=road.next(last,0)
  if(q.exit&&!turn){left+=q.exit<0;jumps+=!!q.pit;firsts.push(q.due)}
  if(q.exit&&++turn===2)seconds.push(q.due)
  if(q.rapid===1&&rapid.length<seed)rapid.push(q.due)
  const d=q.lane-lane,side=(d<0?'L':'R').repeat(Math.abs(d)),action=q.type==='cart'?'':q.type==='arch'?'S':'J'
  keys+=q.combo&&Math.abs(d)===1?action+side:side+action
  lane=q.lane;last=q
 }
 const start=keys.slice(0,8)
 sequences[start]=(sequences[start]||0)+1
 replacements+=stats.rejected
}
const range=a=>[Math.min(...a),Math.max(...a)]
const top=Object.entries(sequences).sort((a,b)=>b[1]-a[1]).slice(0,3)
console.log({n,left,jumps,first:range(firsts),second:range(seconds),rapid:range(rapid),minGap:Math.min(...seconds.map((t,i)=>t-firsts[i])),distinct:Object.keys(sequences).length,top,replacements})
assert.ok(firsts.length===n&&seconds.length===n&&rapid.length===n)
assert.ok(firsts.every((t,i)=>t>=25&&t<=40&&seconds[i]>=35&&seconds[i]<=55&&seconds[i]-t>=8&&rapid[i]>=50&&rapid[i]<=75))
assert.ok([left,jumps].every(v=>v>=n*.4&&v<=n*.6))
assert.ok(Object.keys(sequences).length>=20&&top[0][1]<=.15*n&&!replacements)
