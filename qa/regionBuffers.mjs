// node --expose-gc qa/regionBuffers.mjs. Keep construction peaks separate
// from retained geometry and never treat JS process memory as GPU memory.
import {crossing} from '../src/regionArt.js'
import {journeys} from '../src/journeys.js'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
if(process.argv[2]){
 const indexed=process.argv[2]==='indexed'
 const start=process.resourceUsage().maxRSS
 const runs=[]
 for(let j=0;j<4;j++){
  global.gc?.()
  let total=0,bytes=0
  for(const i of [1,2,4,5])for(const dir of [-1,1]){
   const state=journeys.fresh()
   state.area=i;state.awards[i]=dir<0?1:0
   const g={village:{s:{journeys:state},journeys:journeys.create({},state)}}
   const t=performance.now()
   const geo=crossing(g,i,{},indexed).world.getObjectByName('Region landscape').geometry
   total+=performance.now()-t
   bytes+=geo.index?.array.byteLength||0
   for(const a of Object.values(geo.attributes))bytes+=a.array.byteLength
  }
  runs.push({ms:Math.round(total),bytes})
 }
 console.log(JSON.stringify({indexed,runs,peakDeltaKiB:process.resourceUsage().maxRSS-start}))
}else for(const variant of ['expanded','indexed']){
 const result=spawnSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),variant],{encoding:'utf8'})
 if(result.status)throw Error(result.stderr)
 console.log(result.stdout.trim())
}
