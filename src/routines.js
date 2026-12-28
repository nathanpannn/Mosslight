import {lots} from './lots.js'

// Walk the same one-metre lanes that are clear for the player. Check the
// midpoint as well, so a diagonal cannot clip a pond or squeeze past a post.
export function routeBetween(t,start,end){
 const code=(x,z)=>(z+19)*53+x+26
 const queue=[{x:Math.round(start.x),z:Math.round(start.z),previous:null}]
 const seen=new Set([code(queue[0].x,queue[0].z)])
 for(let i=0;i<queue.length;i++){
  const p=queue[i]
  if(p.x===end.x&&p.z===end.z){
   const path=[]
   for(let q=p;q;q=q.previous)path.push({x:q.x,z:q.z})
   return path.reverse()
  }
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=p.x+dx,z=p.z+dz,id=code(x,z)
   if(seen.has(id)||t.blocked(x,z)||t.blocked(x-dx*.5,z-dz*.5))continue
   seen.add(id);queue.push({x,z,previous:p})
  }
 }
 return []
}
const names={cafe:'Village café',workshop:'Workshop',stall:'Market hall',seat:'Picnic bench',garden:'Wild garden',pond:'Lily pond',lamp:'Lantern walk'}
const preferences=['garden','seat','pond','garden','lamp','lamp']
export function villageDay(t){
 const cache=new Map()
 const {s}=t
 function plan(i){
  const house=s.plots.findIndex(q=>q?.guest===i)
  if(house<0)return null
  const d=Math.floor(s.clock/120)
  const key=house+'-'+d+'-'+s.plots.map(o=>o?.kind||'').join(',')
  // Let residents finish a walk already in progress. Start a parade route at
  // the cottage so a change of event cannot move them across a wall or ford.
  const parade=s.events?.index===6,old=cache.get(i)
  if(old?.key===key&&(old.parade===parade||s.clock%120>=8+i*1.4))return old
  const l=lots[house],home={x:l.x,z:l.z+3,label:'Cottage '+l.label}
  const sites=lots.filter(p=>names[s.plots[p.i]?.kind])
  const best=sites.filter(p=>s.plots[p.i].kind===preferences[i])
  const choices=best.length?best:sites
  const host=lots.find(p=>s.plots[p.i]?.guest>=0&&s.plots[p.i]?.guest!==i)
  const site=parade?null:host&&(d+i)%3===2?host:choices[(d+i)%choices.length]
  const a=i*Math.PI/3
  const gathering={x:Math.round(3.2*Math.cos(a)),z:Math.round(-9+3.2*Math.sin(a)),label:'Heart Tree'}
  const visit=site?{x:site.x,z:site.z+3,label:(names[s.plots[site.i].kind]||'Cottage')+' '+site.label}:gathering
  const road=routeBetween(t,home,visit)
  const result={key,parade,home,visit:road.length?visit:home,road:road.length?road:[home]}
  cache.set(i,result);return result
 }
 function at(i){
  const trip=plan(i)
  if(!trip)return null
  const {home,visit,road}=trip
  const time=s.clock%120-i*1.4
  const away=time>=42&&time<68
  const walk=time>=8&&time<42||time>=68&&time<102
  const alpha=Math.min(1,Math.max(0,Math.min((time-8)/34,(102-time)/34)))
  const u=alpha*(road.length-1),index=Math.floor(u),p=road[index],q=road[index+1]||p
  const dir=time<68?1:-1,moving=walk&&road.length>1
  return {x:p.x+(q.x-p.x)*(u-index),z:p.z+(q.z-p.z)*(u-index),moving,
   yaw:moving?Math.atan2(dir*(q.x-p.x),dir*(q.z-p.z)):0,
   label:moving?'Walking to '+(dir>0?visit:home).label:(away?visit:home).label,
   lantern:trip.parade,visit:visit.label}
 }
 return at
}
