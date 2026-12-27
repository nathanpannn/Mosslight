// All lengths are metres. Keep simulation independent of presentation rate
// and the active graphics preset. Each obstacle has a swept depth, not a
// single test at the row centre.
export const laneWidth=2.2,step=1/120,shift=.22,jump=.70,slide=.80,buffer=.12
export const dropTime=.14,impactTime=.48
export function runner(lane=0){
 return {lane,x:lane*laneWidth,from:lane*laneWidth,age:0,action:'',drop:null,changing:0,used:false,queued:null}
}
export function move(p,key,queue=true){
 // Down in the air is consumed by this jump, even in its input buffer.
 // Keep the lateral interpolation intact and require a new press to slide.
 if(key==='down'&&p.action==='up'){
  if(p.drop)return false
  const height=lift(p)
  p.drop={height,start:p.age,duration:Math.min(dropTime*Math.sqrt(height/1.65),(jump-p.age)*.55)}
  if(p.queued?.key==='up')p.queued=null
  return true
 }
 const vertical=key==='up'||key==='down'
 const wait=vertical?remaining(p):p.changing
 if(wait>0){
  if(queue&&wait<=buffer)p.queued={key,left:buffer}
  return false
 }
 if(vertical){
  p.action=key;p.age=0;p.used=false
 }else{
  const lane=p.lane+(key==='left'?-1:1)
  if(Math.abs(lane)>1||p.used)return false
  p.from=p.x;p.lane=lane;p.changing=shift;p.used=!!p.action
 }
 return true
}
function remaining(p){
 if(!p.action)return 0
 const end=p.drop?p.drop.start+p.drop.duration:p.action==='up'?jump:slide
 return end-p.age
}
export function advance(p){
 if(p.action){
  p.age+=step
  if(remaining(p)<=1e-8){p.action='';p.drop=null;p.age=0;p.used=false}
 }
 if(p.changing){
  p.changing=Math.max(0,p.changing-step)
  const t=1-p.changing/shift
  p.x=p.from+(p.lane*laneWidth-p.from)*t*t*(3-2*t)
 }
 if(p.queued&&((p.queued.left-=step)<-1e-8||move(p,p.queued.key,false)))p.queued=null
}
export function lift(p){
 if(p.drop){
  const t=(p.age-p.drop.start)/p.drop.duration
  return p.drop.height*(1-t)*(.45*t+1)
 }
 return p.action==='up'?6.6*p.age/jump*(1-p.age/jump):0
}
export const crouch=p=>p.action==='down'?Math.min(1,p.age/.065,(slide-p.age)/.07):0
// Motion is expressed relative to the intended centre crossing, in seconds.
// The renderer, validator and collision sweep share these paths.
export const depth={cart:.94,log:.47,arch:.49}
export const obstacleOffset=(row,key)=>row.combo&&key==='cart'?1.3:0
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function hazardX(row,i,t){
 return (i-1)*laneWidth+(row.motion==='cross'&&i===row.moving?row.direction*laneWidth*ease((t+1.45)/.85):0)
}
export const hazardY=(row,i,t)=>row.motion==='banner'&&i===row.moving?1.85*(1-ease((t+1.5)/.85)):0
export const ahead=(row,i,delta,t)=>delta+obstacleOffset(row,row.lanes[i])-(row.roll&&i===row.moving?row.roll*t:0)
export const until=(row,s)=>row.due===undefined?(row.at-s.local)/s.speed:row.due-s.time

// Sweep both axes over the same tick. A moving cart cannot snap its hitbox
// to the destination, and the far face still counts during a drop.
export function contactLane(row,p,prevX,low,duck,before,after,t=0){
 let first=2,lane=-1
 for(let i=0;i<3;i++){
  const key=row.lanes[i]
  if(!key)continue
  const z=depth[key],a=ahead(row,i,before,t),b=ahead(row,i,after,t+step)
  if(a< -z||b>z)continue
  const x=prevX-hazardX(row,i,t),y=p.x-hazardX(row,i,t+step)
  if(Math.min(x,y)>1.16||Math.max(x,y)<-1.16)continue
  if(key==='log'&&Math.min(low,lift(p))>=.48)continue
  if(key==='arch'&&Math.min(duck,crouch(p))+hazardY(row,i,t+step)>=.92)continue
  const enter=Math.max(0,a>z?(a-z)/(a-b):0,Math.abs(x)>1.16?(Math.abs(x)-1.16)/Math.abs(y-x):0)
  const leave=Math.min(1,b< -z?(a+z)/(a-b):1,Math.abs(y)>1.16?(1.16-Math.sign(y)*x)/Math.abs(y-x):1)
  if(enter<=leave&&enter<first){first=enter;lane=i}
 }
 return lane
}
export function collision(row,p,prevX,low,duck,before,after,t){
 return row.lanes[contactLane(row,p,prevX,low,duck,before,after,t)]||''
}
