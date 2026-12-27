// All lengths are metres. Keep simulation independent of presentation rate
// and the active graphics preset. Each obstacle has a swept depth, not a
// single test at the row centre.
export const laneWidth=2.2,step=1/120,shift=.22,jump=.70,slide=.80,buffer=.12
export const dropTime=.14,impactTime=.42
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
  p.from=p.x;p.lane=lane;p.changing=p.shiftTime=p.fastShift?.20:shift;p.used=!!p.action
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
  const t=1-p.changing/(p.shiftTime||shift)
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
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function hazardX(row,i,t){
 const h=row.hazards?.[i]
 if(h?.path==='branch')return (h.lane-h.direction*1.35*(1-ease((t+1.4)/1.24)))*laneWidth
 if(h?.path==='gates')return h.lane*laneWidth+h.direction*2.5*(1-ease((t+1.25)/.8))
 if(h?.path==='diagonal')return (h.lane-h.direction*(1-ease((t+.58)/.58)))*laneWidth
 if(h?.path==='bank')return (h.lane-h.direction*1.15*(1-ease((t+1.18)/.6)))*laneWidth
 if(h?.motion==='box')return Math.min(4.4,Math.max(-4.4,h.lane*laneWidth+h.direction*h.speed*(t-(h.delay||0))))
 if(h?.motion==='stop')return h.direction*laneWidth*(ease((t+1.45)/.85)-1)
 return (h?h.lane:i-1)*laneWidth
}
export function hazardY(row,i,t){
 const h=row.hazards?.[i]
 if(h?.motion==='banner')return 1.85*(1-ease((t+1.5)/.85))
 if(h?.path==='cargo')return 3.25*(1-ease((t+1.05)/.72))
 if(h?.path==='bounce')return Math.abs(Math.sin(5.3*(t+.25)))*Math.min(1,Math.max(0,-t-.25))*2.1
 return 0
}
// Approach motion ends before contact. The final angle stays locked through the sweep.
export function hazardAngle(h,t){
 if(h.path==='bamboo')return -h.direction*1.35*(1-ease((t+1.55)/1.22))
 if(h.path==='rotor')return h.direction*Math.PI*(1-ease((t+1.7)/1.35))
 if(h.path==='branch')return h.direction*.85*(1-ease((t+1.4)/1.24))
 return 0
}
// Signed roll travel from this object's contact. The accelerating trunk
// reaches its terminal speed at contact, then holds it.
export function rollTravel(h,t){
 const elapsed=t-(h.delay||0)
 if(h.path!=='accelerate'||elapsed>=0)return h.speed*elapsed
 const ramp=Math.max(-2,elapsed)
 return h.speed*(elapsed+.19*ramp*(2*elapsed-ramp))
}
export function ahead(row,i,delta,t){
 const h=row.hazards?.[i]
 if(h?.path==='charge'){
  const ramp=Math.max(-1.55,Math.min(0,t))
  return delta+(h.offset||0)-8*(t+.28*ramp*(2*t-ramp))
 }
 return delta+(h?.offset??(row.combo&&row.lanes[i]==='cart'&&h?.motion!=='box'?1.3:0))-(h?.motion==='roll'?rollTravel(h,t):0)
}
export const until=(row,s)=>row.due===undefined?(row.at-s.local)/s.speed:row.due-s.time

// Intersect entry and exit times on both axes. A shared trunk occupies
// several lanes on the route map but has a single swept body and ID.
export function contactLane(row,p,prevX,low,duck,before,after,t=0){
 let first=2,lane=-1
 for(let i=0;i<(row.hazards?.length??3);i++){
  const h=row.hazards?.[i],key=h?.key||row.lanes[i]
  if(!key||row.hazards&&!h)continue
  // A pit is an unsupported interval, including its trailing lip.
  // Its bounds are local to row.at and survive a road rebase.
  if(h?.path==='bank'&&t+step<-.58)continue
  if((h?.path==='bamboo'||h?.path==='bridge')&&t+step<-.32)continue
  const pit=key==='pit'
  const z=pit?(h.far-h.near)*.5:h?.shape==='t'?.61:depth[key]
  const a=ahead(row,i,before,t),b=ahead(row,i,after,t+step)
  if(a< -z||b>z)continue
  const x=prevX-hazardX(row,i,t),y=p.x-hazardX(row,i,t+step),w=h?.width??1.16
  if(Math.min(x,y)>w||Math.max(x,y)<-w)continue
  if(pit&&Math.min(low,lift(p))>=.10)continue
  if(key==='log'&&Math.min(low,lift(p))>=.48)continue
  if(key==='arch'&&Math.min(duck,crouch(p))+hazardY(row,i,t+step)>=.92)continue
  const enter=Math.max(0,a>z?(a-z)/(a-b):0,Math.abs(x)>w?(Math.abs(x)-w)/Math.abs(y-x):0)
  const leave=Math.min(1,b< -z?(a+z)/(a-b):1,Math.abs(y)>w?(w-Math.sign(y)*x)/Math.abs(y-x):1)
  if(enter<=leave&&enter<first){first=enter;lane=i}
 }
 return lane
}
export function collision(row,p,prevX,low,duck,before,after,t){
 const i=contactLane(row,p,prevX,low,duck,before,after,t)
 return row.hazards?.[i]?.key||row.lanes[i]||''
}

// Visual recoil is measured in metres and never feeds back into physics.
export function recoilAt(t){
 if(t<=0||t>=impactTime)return 0
 if(t<.055)return .03*ease(t/.055)
 if(t<.145)return .03+.19*ease((t-.055)/.09)
 if(t<.29)return .22-.135*ease((t-.145)/.145)
 return .085*(1-ease((t-.29)/.13))
}
