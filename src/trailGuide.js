import {zoneLimits} from './zoneMotion.js'

const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=({x,z})=>({x,z})
function clear(a,b,safe){
 const count=Math.max(1,Math.ceil(length(a,b)/.15))
 for(let j=1;j<=count;j++)if(!safe(a.x+(b.x-a.x)*j/count,a.z+(b.z-a.z)*j/count))return false
 return true
}

// Route only the next few metres. Greedy best-first expansion is bounded
// even for an enclosed goal. A failed probe means wait, never teleport.
function detour(start,goal,safe){
 const open=[{...point(start),ix:0,iz:0}],seen=new Set([0])
 for(let n=0;n<96&&open.length;n++){
  const a=open.pop()
  if(n&&clear(a,goal,safe)){
   const route=[]
   for(let p=a;p.prev;p=p.prev)route.unshift(p)
   return route
  }
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const ix=a.ix+dx,iz=a.iz+dz,k=ix*256+iz
   if(seen.has(k))continue
   const b={x:a.x+.4*dx,z:a.z+.4*dz,ix,iz,prev:a}
   if(!clear(a,b,safe))continue
   seen.add(k);b.cost=length(b,goal)+.08*(Math.abs(ix)+Math.abs(iz))
   open.push(b)
  }
  open.sort((a,b)=>b.cost-a.cost)
 }
 return []
}

export function trailGuide(g){
 let path=[],last,zone,inside,warp,travel=0,pace=0,leader,reset,clock=0
 const relocations=[],agents=[{},{}]
 function begin(dt,indoors,active){
  if(!active){last=null;return}
  zone=g.valley.zone==='village'?'':g.valley.zone
  inside=indoors&&!zone
  leader=zone?g.valley.pos:g.p
  const area=zone||(inside?'house'+g.home.level:'world')
  const d=last?length(last,leader):0
  reset=!last?'join':area!==last.area?'scene':warp!==g.warpCount&&d>.5?'travel':
   dt>0&&dt<=.15&&d>Math.max(20,dt*24)?'displacement':''
  warp=g.warpCount
  if(reset){
   travel=pace=0
   // Only initialise the trail direction on entry. Turning or orbiting
   // the camera in place can never move a settled root.
   path=[{x:leader.x-4*Math.sin(g.heading),z:leader.z-4*Math.cos(g.heading),s:-4},
    {...point(leader),s:0,time:clock,area}]
   relocations.push({reason:reset,area,time:g.time})
   if(relocations.length>40)relocations.shift()
  }else if(dt>0&&dt<=.15){
   clock+=dt
   pace=Math.max(Math.min(12,d/dt),pace*Math.exp(-dt*1.65))
   const tail=path.at(-1)
   if(d>.00001){
    const dx=(leader.x-last.x)/d,dz=(leader.z-last.z)/d
    if(last.dx!==undefined&&dx*last.dx+dz*last.dz<.93&&travel>tail.s+.01)path.push(last)
    travel+=d
    last={...point(leader),area,s:travel,time:clock,dx,dz}
    if(travel-path.at(-1).s>=.2)path.push(last)
    while(path.length>2&&(travel-path[1].s>14||path.length>120))path.shift()
    return
   }
   return
  }
  last={...point(leader),area,s:travel,time:clock}
 }
 function step(i,root,dt,other){
  const rad=i?.25:.43,pos=root.position,a=agents[i]
  const [r,d,minZ=-d]=zoneLimits(zone,g.village?.s.journeys?.area)
  const floor=(x,z)=>zone?(zone==='deep'?.42+.19*Math.sin(g.time*3+i):.04):inside?g.home.height(x,z,g.home.level):Math.max(-.12,g.terrain.floor(x,z))
  function safe(x,z){
   if(zone)return Math.abs(x)<=r&&z>=minZ&&z<=d&&!g.valley.blocked(x,z)
   const y=floor(x,z)
   if(inside)return Math.abs(y-leader.y)<1.32&&g.home.canStand(x,z,g.home.level,rad)
   return Math.hypot(x,z)<154&&!g.touching({x,y,z},rad)
  }
  if(reset)Object.assign(a,{watch:null,next:clock+5+4*i,speed:0,lag:0,settled:false,route:[],retry:0,stuck:0,spawn:true})
  const s=travel-(i?2.7:2)
  let k=1
  while(k<path.length-1&&path[k].s<s)k++
  const u=path[k-1],v=path[k],span=v.s-u.s
  const dx=(v.x-u.x)/span,dz=(v.z-u.z)/span
  const base={x:u.x+dx*(s-u.s),z:u.z+dz*(s-u.s)}
  const side=i?-.72:.72
  let goal={x:base.x+dz*side,z:base.z-dx*side}
  const bridge=!zone&&!inside&&g.terrain.deck?.(base.x,base.z)>-1
  if(bridge||inside||zone||!safe(goal.x,goal.z)||!safe(base.x-dz*side,base.z+dx*side))goal=base
  // Keep sampling the leader while Blue investigates or White waits by a flower.
  const wander=!inside&&!zone&&!bridge&&!g.greeting&&!g.valley?.flight&&pace<1.45&&length(pos,leader)<5
  if(!wander||clock>=a.until)a.watch=null
  if(wander&&!a.spawn&&!a.watch&&clock>=a.next){
   a.next=clock+48
   const clue=g.village?.walks?.target?.()
   const points=i?g.farm?.beds||[]:[clue,...(g.acorns||[])].filter(Boolean)
   const p=points.find(q=>length(q,leader)<3&&length(q,leader)>1&&safe(q.x,q.z)&&clear(pos,q,safe))
   if(p){a.watch={x:p.x,z:p.z};a.until=clock+(i?4:2.8);a.route=[]}
  }
  if(a.watch&&safe(a.watch.x,a.watch.z))goal=a.watch
  if(!safe(goal.x,goal.z)||a.spawn){
   let found=false
   for(const p of [goal,base,...path.slice(k),leader]){
    if(safe(p.x,p.z)&&(!a.spawn||length(p,leader)>.8&&(!i||length(p,other)>.65))){goal=p;found=true;break}
   }
   if(!found&&a.spawn)for(let j=0;j<32;j++){
    const angle=j*2.4,r=1+j%4*.45,x=leader.x+r*Math.sin(angle),z=leader.z+r*Math.cos(angle)
    if(safe(x,z)&&(!i||length({x,z},other)>.69)){goal={x,z};found=true;break}
   }
   if(!found){if(a.spawn)root.visible=false;return 0}
  }
  if(a.spawn){
   pos.set(goal.x,floor(goal.x,goal.z),goal.z);a.spawn=false;root.rotation.y=g.heading
  }
  const gap=length(pos,goal)
  a.lag=gap>3?a.lag+dt:gap<1.2?0:a.lag
  a.settled=gap<(a.settled?.65:.35)&&pace<.35&&safe(pos.x,pos.z)
  a.retry=Math.max(0,a.retry-dt)
  if(a.settled||dt<=0||dt>.15){a.speed=0;a.route=[];pos.y=floor(pos.x,pos.z);return 0}
  while(a.route.length&&length(pos,a.route[0])<.04)a.route.shift()
  let target=a.route[0]||goal
  const speed=Math.min(Math.max(4.7,pace*(a.lag>.4?1.31:1.03)),Math.sqrt(44*gap))
  a.speed=Math.min(speed,a.speed+24*dt)
  function advance(){
   const amount=Math.min(1,dt*a.speed/Math.max(.00001,length(pos,target)))
   return {x:pos.x+(target.x-pos.x)*amount,z:pos.z+(target.z-pos.z)*amount}
  }
  let next=advance()
  if(!clear(pos,next,safe)||a.stuck>.6){
   if(a.retry>0)return 0
   const nearer=path.find(p=>p.s<s&&length(pos,p)>.5&&length(p,goal)<gap&&clear(pos,p,safe))
   a.route=nearer?[nearer]:detour(pos,goal,safe)
   a.retry=.35;a.stuck=0;target=a.route[0]
   if(!target){a.speed=0;return 0}
   next=advance()
   if(!clear(pos,next,safe))return 0
  }
  if(i&&length(next,other)<.68&&length(next,other)<length(pos,other)&&!agents[0].settled)return 0
  const moved=length(pos,next)
  a.stuck=moved<.01*dt&&gap>.65?a.stuck+dt:0
  if(moved>1e-5){
   const turn=Math.atan2(next.x-pos.x,next.z-pos.z)-root.rotation.y
   root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*9))
   pos.set(next.x,floor(next.x,next.z),next.z)
  }
  return moved/dt
 }
 return {begin,step,relocations,get leader(){return leader}}
}
