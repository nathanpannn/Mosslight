// Infinite records use their original units. Later versions win historical ties.
export const legacy=[['infinite','Classic'],['rush','v0.8.0'],['surge','v0.8.1'],['flight','v0.8.2'],['v083','v0.8.3']]
export function bestScores(records,live=0){
 const current=Math.max(records.v084??0,live)
 let older=0,version=''
 for(const [key,label] of legacy)if(records[key]>current&&records[key]>=older){
  older=records[key];version=label
 }
 return {current,older,version}
}
export const thresholds=[20,40,60,100,200,350,500]
export const chainTarget=n=>thresholds.find(x=>x>n)
export function tier(n){
 const next=thresholds.findIndex(x=>n<x)
 return next<0?thresholds.length+1:next+1
}
export function award(s,points){
 if(s.time-s.awardTime>.18+1e-9){s.award=0;s.awardTime=s.time}
 s.award+=points
}
export function resolvePickup(s,q,state){
 if(q.state!=='pending')return 0
 q.state=state;q.taken=true
 if(q.power)return 0
 if(state==='cancelled'){s.stats.cancelled++;return 0}
 if(state==='missed'){
  s.stats.misses++
  if(s.effect==='spirit'){
   s.effect='';s.notice='Spirit saved the chain';s.noticeTime=.8
   return 0
  }
  s.chain=0;s.multiplier=1
  return 0
 }
 s.lanterns++;s.chain++
 s.bestChain=Math.max(s.bestChain,s.chain)
 const level=Math.min(s.maxTier??8,tier(s.chain))
 if(level!==s.multiplier)s.tierTime=s.time
 s.multiplier=level
 const points=10*level+(s.effect==='gold'?10:0)
 s.lanternPoints+=points
 award(s,points)
 return points
}
