// All lengths are metres. Keep simulation independent of presentation rate
// and the active graphics preset. Each obstacle has a swept depth, not a
// single test at the row centre.
export const laneWidth=2.2,step=1/120,shift=.22,jump=.70,slide=.80,buffer=.12
export const maxSpeed=12.5,dropTime=.14,impactTime=.48
const horizon=55
export const modes=['Festival','Practice','Infinite']
export const records=()=>({festival:0,practice:0,infinite:0,lantern:false})
export function validRecords(r){
 return r!==null&&typeof r==='object'&&typeof r.lantern==='boolean'&&
  modes.every(k=>Number.isSafeInteger(r[k.toLowerCase()])&&r[k.toLowerCase()]>=0)
}
export function recordRun(r,run){
 r[run.mode]=Math.max(r[run.mode],run.score)
 if(run.mode==='festival'&&run.finished&&run.time>=60&&!r.lantern){r.lantern=true;return true}
 return false
}
export function speedAt(t,mode){
 if(mode==='practice')return 5.5
 if(mode==='festival')return 6+Math.min(3,t/20)
 if(t<30)return 7+.8*t/30
 if(t<90)return 7.8+1.7*(t-30)/60
 if(t<180)return 9.5+1.5*(t-90)/90
 return Math.min(maxSpeed,11+(t-180)/200)
}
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
const depth={cart:.94,log:.47,arch:.49}
export const obstacleOffset=(row,key)=>row.combo&&key==='cart'?1.3:0
function contactLane(row,p,prevX,low,duck,before,after){
 for(let i=0;i<3;i++){
  const hazard=row.lanes[i],z=depth[hazard],x=(i-1)*laneWidth
  const offset=obstacleOffset(row,hazard)
  if(!hazard||before+offset< -z||after+offset>z||Math.min(prevX,p.x)>x+1.16||Math.max(prevX,p.x)<x-1.16)continue
  if(hazard==='cart'||hazard==='log'&&Math.min(low,lift(p))<.48||hazard==='arch'&&Math.min(duck,crouch(p))<.92)return i
 }
 return -1
}
export function collision(row,p,prevX,low,duck,before,after){
 return row.lanes[contactLane(row,p,prevX,low,duck,before,after)]||''
}

// Every certified row starts and ends at rest, with a full recovery
// interval. Thus proofs compose for every lane at a join, including the
// mirrored patterns. Bound the entire distance swept in each tick relative
// to the row centre, including acceleration and a sub-tick crossing time.
function crossing(row,start,slow,fast,delay,margin){
 const p=runner(start),delta=row.lane-start,dir=delta<0?'left':'right'
 const action=row.type==='arch'?'down':row.type==='log'?'up':''
 const combo=action&&row.combo&&Math.abs(delta)===1
 const lead=(combo?.486:action==='down'?.4:.35)+margin
 const first=combo?lead-delay:1.02+margin
 let shifted=0,acted=false
 for(let frame=-144;frame<=120;frame++){
  const t=frame*step
  if(!acted&&action&&t>=-lead){if(!move(p,action))return false;acted=true}
  if(shifted<Math.abs(delta)&&t>=-first+.31*shifted){if(!move(p,dir))return false;shifted++}
  const x=p.x,h=lift(p),duck=crouch(p)
  advance(p)
  const before=Math.max(-t*slow,-t*fast)+step*fast
  const after=Math.min(-(t+step)*slow,-(t+step)*fast)-step*fast
  if(collision(row,p,x,h,duck,before,after))return false
 }
 return !p.action&&!p.changing&&!p.queued&&p.lane===row.lane
}
const proven=new Map()
export function safeSection(row,previous,slow,fast){
 if(previous&&row.at-previous.at<2.6*fast-1e-6)return false
 if(!row.type)return true
 const key=[...row.lanes,row.type,row.lane,row.combo,slow,fast].join('/')
 if(proven.has(key))return proven.get(key)
 let ok=true
 for(const lane of [-1,0,1])for(const gap of [.075,.2,.30])for(const spare of [-.026,.026]){
  if(!crossing(row,lane,slow,fast,gap,spare))ok=false
 }
 proven.set(key,ok);return ok
}
// A row can be laid up to one full interval beyond the visible course.
// Include the acceleration while it approaches, even over a band boundary.
const limits=[0,30,90,180,Infinity]
const leadTime=(horizon+3.18*maxSpeed)/speedAt(0,'infinite')
export function speedRange(band){
 return [speedAt(limits[band],'infinite'),speedAt(limits[band+1]+leadTime,'infinite')]
}
export function section(index,time,mode,random,previous){
 const practice=mode==='practice',festival=mode==='festival'
 const band=practice?-1:festival?(time<16?0:1):time<30?0:time<90?1:time<180?2:3
 const [slow,fast]=practice?[5.5,5.5]:festival?[speedAt(band?16:0,mode)*.67,9]:speedRange(band)
 const spacing=practice?3.5:festival?(band===0?3.18:2.85):[3,2.85,2.75,2.65][band]
 const at=(previous?.at||0)+fast*spacing
 const lesson=index%8
 let type=['cart','cart','log','arch','log','log','arch','arch'][lesson]
 let lane=[-1,0,0,0,-1,0,1,0][lesson],combo=lesson>=4
 if(!practice){
  if(band===0){
   type=['cart','log','arch'][index%3];lane=type==='cart'?(index%2?1:-1):0;combo=false
  }else{
   const direction=random()<.5?-1:1
   type=['cart','log','arch'][Math.floor(random()*3)];lane=direction;combo=type!=='cart'
   if(band>=2){
    // Alternate centre and outside to teach both directions. Every third
    // row is open even when the player missed a preceding combination.
    type=index%3===2?'':random()<.5?'log':'arch'
    lane=index%3===1?0:direction;combo=!!type
   }
  }
 }
 const lanes=[0,0,0].map((_,i)=>!type?'':type==='cart'?(i-1===lane?'':'cart'):
  combo&&i-1!==lane?(band===1?'':'cart'):type)
 const row={at,type,lane,lanes,combo,band,index}
 if(!safeSection(row,previous,slow,fast))return {...row,lanes:['','',''],type:'',combo:false}
 return row
}
export function newRun(mode,seed=1){
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const state={mode,p:runner(),rows:[],score:0,hearts:3,metres:0,lanterns:0,streak:0,time:0,slow:0,shield:0,hits:0,
  flash:0,impact:null,notice:'',noticeTime:0,finished:false,origin:0,local:0,speed:speedAt(0,mode)}
 let fraction=0,bonus=0,index=0,ticks=0
 function fill(){
  while(!state.rows.length||state.rows.at(-1).at<state.local+horizon){
   const row=section(index++,state.time,mode,random,state.rows.at(-1))
   // A moving trail leads to the advertised crossing. Use a compact
   // fixed window so old sections and pickups cannot accumulate.
   row.pickups=[-6,-3,0,3].map(offset=>({offset,taken:false}))
   state.rows.push(row)
  }
 }
 function tell(text,seconds){state.notice=text;state.noticeTime=seconds}
 function simulate(){
  const s=state,p=s.p
  s.time=++ticks*step
  s.slow=Math.max(0,s.slow-step);s.shield=Math.max(0,s.shield-step)
  s.flash=Math.max(0,s.flash-step);s.noticeTime=Math.max(0,s.noticeTime-step)
  s.speed=speedAt(s.time,mode)*(s.slow>0?.67:1)
  const x=p.x,h=lift(p),duck=crouch(p),old=s.local
  advance(p)
  s.local+=s.speed*step;s.metres=s.origin+s.local
  for(const row of s.rows){
   const before=row.at-old,after=row.at-s.local
   if(after>7)break
   if(!row.checkpoint&&after<=7)row.checkpoint={bonus,count:s.lanterns,lane:p.lane}
   const lane=s.shield||row.hit?-1:contactLane(row,p,x,h,duck,before,after)
   if(lane>=0){
    const hit=row.lanes[lane]
    s.hits++;s.streak=0;s.flash=.32
    if(mode==='practice'){
     const action=hit==='cart'?'Change lane':hit==='log'?'Jump':'Slide'
     tell(action+' · Try again',1.55)
     s.local=row.at-14;s.metres=s.origin+s.local
     s.p=runner(row.checkpoint.lane);bonus=row.checkpoint.bonus;s.lanterns=row.checkpoint.count
     for(const q of row.pickups)q.taken=false
     break
    }
    row.hit=true;s.shield=1.65
    if(mode==='infinite'){
     s.hearts--;s.flash=impactTime
     s.impact={kind:hit,row:row.index,lane,z:-after-obstacleOffset(row,hit),
      x:(p.x+(lane-1)*laneWidth)/2,y:hit==='log'?.45:hit==='arch'?1.16:.94}
     if(!s.hearts)s.finished=true
    }else s.slow=1.1
    tell(hit==='log'?'Jump over logs':hit==='arch'?'Slide under arches':'Dodge the carts',1.1)
   }
   if(!row.hit)for(const q of row.pickups){
    if(q.taken||Math.abs(after+q.offset)>.47||Math.abs(p.x-row.lane*laneWidth)>.83)continue
    q.taken=true;s.pickupTime=s.time;s.pickupX=row.lane*laneWidth;s.lanterns++;bonus+=10+Math.min(5,s.streak++)
   }
  }
  s.score=Math.floor(s.metres)+bonus
  if(mode==='festival'&&ticks>=7200)s.finished=true
  if(s.rows[0].at<s.local-9)s.rows.shift()
  if(s.local>=256){s.local-=256;s.origin+=256;for(const row of s.rows)row.at-=256}
  fill()
 }
 fill()
 return Object.assign(state,{
  input(key){if(!state.finished)return move(state.p,key)},
  tick(dt){
   fraction+=dt
   while(fraction+1e-9>=step&&!state.finished){fraction-=step;simulate()}
  }
 })
}

// A bend needs fresh horizontal motion after a primarily vertical stroke.
// A continuous diagonal cannot spend two actions.
export function stroke(x,y,dispatch){
 let phase=0,lastX=x,lastY=y
 return (u,v)=>{
  const dx=u-x,dy=v-y,ax=Math.abs(dx),ay=Math.abs(dy)
  if(!phase&&Math.max(ax,ay)>=21){
   if(ax>ay){dispatch(dx<0?'left':'right');phase=2}
   else{dispatch(dy<0?'up':'down');phase=ax*1.8<ay?1:2}
   x=u;y=v
  }else if(phase===1){
   if(Math.abs(v-lastY)*2>Math.abs(u-lastX)){x=u;y=v}
   else if(ax>=24&&ax>ay*2.5){phase=2;dispatch(dx<0?'left':'right')}
  }
  lastX=u;lastY=v
 }
}
