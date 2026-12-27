import {resolvePickup,award} from './lanternScore.js'
// The original Infinite field stays readable by v0.7.1 on rollback.
import {runner,move,advance,lift,crouch,step,laneWidth,impactTime,contactLane,ahead,hazardX,collision,until} from './lanternMotion.js'
import {course,diagnostics,recoverable,speedAt,maxSpeed,distanceAt} from './lanternCourse.js'
export * from './lanternMotion.js'
export * from './lanternCourse.js'
export const modes=['Festival','Practice','Infinite']
export const revision=84
export function seedFor(value){
 let hash=2166136261
 for(const c of String(value))hash=Math.imul(hash^c.charCodeAt(0),16777619)
 return hash>>>0
}
export const dayKey=(date=new Date())=>date.toISOString().slice(0,10)
// Four illustrated dates each month. A retry keeps the original UTC day.
const themes={1:['Maple night',0xff8739],8:['Firefly fair',0xf9ee68],15:['Ice garden',0xa4e6ff],22:['Petal rain',0xffaecf]}
export const dailyTheme=day=>day?themes[Number(day.slice(-2))]:undefined
export const dailySeed=day=>seedFor(revision+'/'+day)
export const recordKey=mode=>mode==='infinite'?'v084':mode
export const commandKeys=['left','right','up','down','clear']
export function validGhost(g){
 return !!g&&Number.isSafeInteger(g.revision)&&Number.isSafeInteger(g.seed)&&typeof g.retry==='boolean'&&
  Number.isSafeInteger(g.end)&&g.end>0&&Array.isArray(g.commands)&&g.commands.length<=16000&&
  g.commands.every((v,i,a)=>Array.isArray(v)&&v.length===2&&Number.isSafeInteger(v[0])&&v[0]>=0&&v[0]<=g.end&&
   (!i||v[0]>=a[i-1][0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<commandKeys.length)
}
export const records=()=>({festival:0,practice:0,infinite:0,rush:0,surge:0,flight:0,v083:0,v084:0,badges:0,lantern:false})
export function validRecords(r){
 const score=v=>Number.isSafeInteger(v)&&v>=0
 return r!==null&&typeof r==='object'&&typeof r.lantern==='boolean'&&
  modes.every(k=>score(r[k.toLowerCase()]))&&(r.rush===undefined||score(r.rush))&&(r.surge===undefined||score(r.surge))&&
  (r.flight===undefined||score(r.flight))&&(r.v083===undefined||score(r.v083))&&
  (r.v084===undefined||score(r.v084))&&(r.badges===undefined||score(r.badges)&&r.badges<=15)&&
  (r.daily===undefined||r.daily&&/^\d{4}-\d{2}-\d{2}$/.test(r.daily.day)&&score(r.daily.best))&&
  (r.career===undefined||r.career&&['since','metres','daily','chain'].every(k=>score(r.career[k]))&&
   typeof r.career.receipt==='string'&&r.career.receipt.length<=100&&Array.isArray(r.career.accuracy)&&r.career.accuracy.length===3&&r.career.accuracy.every(n=>score(n)&&n<=100))&&
  (r.ghost===undefined||validGhost(r.ghost))
}
export function finishStats(records,run,now=Date.now()){
 if(!run.finished||run.unranked||run.counted||run.time<=0)return false
 const log=records.career??={since:now,metres:0,chain:0,daily:0,accuracy:[0,0,0]}
 if(run.runId&&log.receipt===run.runId)return false
 run.counted=true
 log.receipt=run.runId||String(now)
 log.metres+=Math.floor(Math.max(0,run.metres-run.initial))
 log.chain=Math.max(log.chain,run.bestChain)
 log.daily+=Number(!!run.day)
 const k=modes.findIndex(m=>m.toLowerCase()===run.mode),beats=run.lanterns+run.stats.misses
 if(k>=0&&beats)log.accuracy[k]=Math.max(log.accuracy[k],Math.round(100*run.lanterns/beats))
 return true
}
export function recordRun(r,run){
 if(run.unranked)return false
 if(run.day){
  r.daily={day:run.day,best:Math.max(run.score,r.daily?.day===run.day?r.daily.best:0)}
  return false
 }
 const key=recordKey(run.mode)
 if(run.mode==='infinite'){
  if(run.score>=(r[key]??0)&&run.journal){
   const g={revision,seed:run.seed,retry:run.retry,end:run.ticks,commands:run.journal.commands.slice()}
   if(validGhost(g))r.ghost=g
  }
  for(const [i,n] of [20,100,200,500].entries())if(run.bestChain>=n)r.badges=(r.badges||0)|(1<<i)
 }
 r[key]=Math.max(r[key]??0,run.score)
 if(run.mode==='festival'&&run.finished&&run.time>=60&&!r.lantern){r.lantern=true;return true}
 return false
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
function section(index,time,mode,random,previous){
 const practice=mode==='practice',band=practice?-1:time<16?0:1
 const [slow,fast]=practice?[5.5,5.5]:[speedAt(band?16:0,mode)*.67,9]
 const spacing=practice?3.5:band===0?3.18:2.85
 const at=(previous?.at||0)+fast*spacing
 const lesson=index%8
 let type=['cart','cart','log','arch','log','log','arch','arch'][lesson]
 let lane=[-1,0,0,0,-1,0,1,0][lesson],combo=lesson>=4
 if(!practice){
  if(band===0){
   type=['cart','log','arch'][index%3];lane=type==='cart'?(index%2?1:-1):0;combo=false
  }else{
   lane=random()<.5?-1:1
   type=['cart','log','arch'][Math.floor(random()*3)];combo=type!=='cart'
  }
 }
 const lanes=[-1,0,1].map(i=>type==='cart'?(i===lane?'':'cart'):combo&&i!==lane?(band===1?'':'cart'):type)
 const row={at,type,lane,lanes,combo,band,index}
 row.pickups=[-6,-3,0,3].map(offset=>({offset,lane,taken:false}))
 return safeSection(row,previous,slow,fast)?row:{...row,lanes:['','',''],type:'',combo:false}
}

// Both the visual pull and the score use this distance from the runner.
export const pickupRadius=.47

export function newRun(mode,seed=1,options={}){
 const infinite=mode==='infinite',start=infinite?options.startAt||0:0,cap=options.cap??maxSpeed
 const journal=infinite&&options.record?{revision,commands:[],checkpoints:[]}:null
 const initial=distanceAt(start,cap),stats=diagnostics()
 const chains=infinite&&options.chains!==false
 const road=infinite?course(seed,stats,options):null
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const state={mode,seed,scenery:options.scenery!==false,cues:options.cues!==false,stats,journal,ticks:0,retry:!!options.retry,day:options.day,unranked:!!(options.drill||options.lab||options.practice),
  drill:options.drill,lab:options.lab,maxTier:options.expanded===false?5:8,bonusPoints:0,topTime:0,longestTop:0,combos:0,
  near:-10,expired:-10,lastJump:-10,precision:0,p:runner(),rows:[],lastTrail:null,score:0,hearts:3,metres:initial,initial,goldPoints:0,lanterns:0,streak:0,chain:0,bestChain:0,multiplier:1,lanternPoints:0,award:0,awardTime:-1,tierTime:-1,time:start,slow:0,shield:0,hits:0,
  effect:'',expires:0,landed:-10,flash:0,recoil:0,stepBack:0,impact:null,notice:'',noticeTime:0,finished:false,origin:initial,local:0,speed:speedAt(start,mode,cap)}
 // Minimum necessary moves over the trailing minute. A jump or slide
 // is one action, each lane change costs one. A crossing cart ends at
 // centre. Start with all lanes free so an optional detour costs nothing.
 const recent=[]
 function countRow(row){
  const costs=row.lanes.map(type=>type==='cart'?Infinity:type?1:0)
  recent.push({time:state.time,costs,exit:row.exit,entry:row.lane,end:row.destination,slots:row.slots})
  stats.slots+=row.slots
  if(row.exit)stats.linked++
  else if(row.rapid){if(row.rapid===1)stats.rapid++}
  else stats.ordinary++
  stats.contacts+=row.exit?3:1
  const prev=stats.lastOrdinary
  stats.lastOrdinary=row.exit||row.rapid?null:{index:row.index,due:row.due,band:row.band,
   gap:prev&&prev.band===row.band&&prev.index+1===row.index?row.due-prev.due:0}
  measure()
 }
 function measure(){
  while(recent.length&&recent[0].time<=state.time-60)recent.shift()
  let moves=[0,0,0]
  let slots=0
  for(const {costs,exit,entry,end,slots:count} of recent){
   slots+=count
   if(exit){
    const cost=Math.min(...moves.map((n,i)=>n+Math.abs(i-1-entry)))+2
    moves=[Infinity,Infinity,Infinity];moves[end+1]=cost
    continue
   }
   moves=costs.map((cost,i)=>cost+Math.min(moves[0]+i,moves[1]+Math.abs(i-1),moves[2]+2-i))
  }
  stats.lastMinute.rows=slots
  stats.lastMinute.actions=Math.min(...moves)
 }
 let broken=-1,fraction=0,bonus=0,index=0,ticks=0
 function fill(){
  const s=state
  if(road){
   while(s.rows.length<8)s.rows.push(road.next(s.rows.at(-1),s.origin))
  }else while(!s.rows.length||s.rows.at(-1).at<s.local+55)s.rows.push(section(index++,s.time,mode,random,s.rows.at(-1)))
 }
 function tell(text,seconds){state.notice=text;state.noticeTime=seconds}
 function collect(s,row,q){
  const branch=q.other!==undefined&&Math.abs(s.p.x-q.other*laneWidth)<=.83
  const x=(branch?q.other:q.lane)*laneWidth
  const direct=Math.abs(s.p.x-x)<=.83
  const magnet=s.effect==='magnet'&&!q.power
  if(!direct&&!magnet)return
  if(q.power){
   if(s.effect)return
   s.effect=q.power;s.effectStart=s.time;s.expires=s.time+(q.power==='guard'?8:5)
   stats.collected++
   q.state='collected'
  }else if(chains){
   const points=resolvePickup(s,q,'collected')
   if(s.effect==='gold')s.goldPoints+=10
   stats.extra+=direct?(s.effect==='gold'?10:0):points
  }else{
   const gold=s.effect==='gold'?10:0
   const points=10+gold+Math.min(5,s.streak++)
   bonus+=points;s.lanterns++
   stats.extra+=direct?gold:points
  }
  // Fork copies share one beat. The magnet consumes both visuals, but
  // only a physical lane choice qualifies for the optional diamond.
  q.magnetized=magnet
  q.pickedLane=branch?q.other:q.lane
  if(!q.power&&row.bonus&&row.chosen===undefined&&direct)row.chosen=q.pickedLane
  q.taken=true;s.pickupTime=s.time;s.pickupX=magnet?s.p.x:x
  s.pickupY=magnet?.85+lift(s.p)-.33*crouch(s.p):.74
 }
 function impact(s,row,i,after){
  const hit=row.hazards?.[i]?.key||row.lanes[i],phase=s.time-row.due
  s.hits++;s.streak=0;s.flash=.32
  stats.firstHit??=s.time
  if(mode==='practice'){
   const action=hit==='cart'?'Change lane':hit==='log'?'Jump':'Slide'
   tell(action+' · Try again',1.55)
   s.local=row.at-14;s.metres=s.origin+s.local
   s.p=runner(row.checkpoint.lane);bonus=row.checkpoint.bonus;s.lanterns=row.checkpoint.count
   for(const q of row.pickups)q.taken=false
   return
  }
  row.hit=true
  if(infinite)for(const q of row.pickups)if(!q.taken){
   // A passed opportunity stays missed. Future beats removed by the
   // collision, including the exit trail, have no effect on the chain.
   resolvePickup(s,q,after+q.offset< -pickupRadius?'missed':'cancelled')
  }
  if(!infinite){
   s.shield=1.65;s.slow=1.1
   tell(hit==='log'?'Jump over logs':hit==='arch'?'Slide under arches':'Dodge the carts',1.1)
   return
  }
  const guarded=s.effect==='guard'
  s.recoil=s.flash=impactTime;s.shield=.68;broken=row.cleanGroup
  const hazard=row.hazards[i]
  s.impact={pitEnd:hit==='pit'?row.due+.16:0,id:hazard.id,shape:hazard.shape,direction:hazard.direction,kind:hit,row:row.index,lane:i,guarded,z:-ahead(row,i,after,phase),
   pattern:row.pattern,action:hit==='cart'?'Change lane':hit==='arch'?'Slide':'Jump',at:s.time,
   x:(s.p.x+hazardX(row,i,phase))/2,y:hit==='log'?.45:hit==='arch'?1.16:.94}
  if(s.drill)s.drillEnd=s.time+.5
  if(guarded){stats.prevented++;s.effect='';s.expires=0}
  else if(!--s.hearts)s.finished=true
  if(s.lab==='heart'&&!s.heartUsed&&s.time>=120&&s.hearts>0&&s.hearts<3){
   s.heartUsed=true;s.hearts++;tell('Heart Blossom · +1 heart',1)
  }
  // The stagger is cosmetic. Only retire a follow-up if the actual
  // pose, including a pending input, has no recoverable route.
  const next=s.rows.find(q=>q.index>row.index)
  if(!s.finished&&next&&!recoverable(next,s)){
   for(const q of next.pickups)if(!q.taken)resolvePickup(s,q,'cancelled')
   next.bypass=true;stats.bypassed++;broken=next.cleanGroup
  }
 }
 function simulate(){
  const s=state,p=s.p
  s.ticks=++ticks
  if(s.lab&&s.lab!=='heart'&&!s.trialUsed&&s.rows.some(r=>r.pattern===s.drill&&r.due-s.time<=1.65)){
   s.trialUsed=true;s.effect=s.lab;s.effectStart=s.time
   p.fastShift=s.lab==='wind'
   s.expires=s.time+({time:2.4,wind:5,rain:6,spirit:15,rhythm:6}[s.lab]||5)
  }
  s.time=start+ticks*step
  s.slow=Math.max(0,s.slow-step);s.shield=Math.max(0,s.shield-step)
  recover(s,step)
  s.noticeTime=Math.max(0,s.noticeTime-step)
  if(s.effect&&s.time>=s.expires){s.effect='';s.expired=s.time;p.fastShift=false}
  if(s.multiplier===8)s.longestTop=Math.max(s.longestTop,s.topTime+=step)
  else s.topTime=0
  const x=p.x,h=lift(p),duck=crouch(p),old=s.local,drop=!!p.drop
  advance(p)
  if(p.action==='up'&&!p.age)s.lastJump=s.time
  if((drop&&!p.drop)||(h>0&&!p.action))s.landed=s.time
  const speed=speedAt(s.time,mode,cap)*(s.slow>0?.67:1)
  s.local+=(infinite?(speed+s.speed)*.5:speed)*step
  s.speed=speed;s.metres=s.origin+s.local
  for(const row of s.rows){
   if(row.bypass)continue
   const before=row.at-old,after=row.at-s.local,eta=until(row,s)
   // A scheduled moving object is centred at its due time. All swept
   // extents (including the trailing carts) lie inside this interval.
   if(infinite&&eta>2.45)break
   if(row.offer&&!row.announced){stats.offers++;row.announced=true}
   if(!row.crossed&&(infinite?eta<=1e-9:before>0&&after<=0)&&row.type){
    row.crossed=true
    stats.crossed++;if(infinite){stats.objects+=row.objects;countRow(row)}
    if(row.lanes.every(Boolean))stats.required++
   }
   if(after>(row.exit?8:7))break
   if(!row.checkpoint&&mode==='practice')row.checkpoint={bonus,count:s.lanterns,lane:p.lane}
   if(!row.hit&&!s.shield){
    const i=contactLane(row,p,x,h,duck,before,after,-eta-step)
    if(i>=0){
     impact(s,row,i,after)
     if(mode==='practice'||s.finished)break
    }
   }
   if(!row.hit)for(const q of row.pickups){
    if(q.taken)continue
    const z=after+q.offset
    if(Math.abs(z)<=pickupRadius)collect(s,row,q)
    if(infinite&&!q.taken&&z< -pickupRadius)resolvePickup(s,q,'missed')
   }
   if(!infinite||row.hit)continue
   const prize=row.bonus
   if(prize&&!prize.taken&&(!prize.rain||s.effect==='rain'&&s.precision<6)&&Math.abs(after+prize.offset)<=.47&&
    Math.abs(p.x-prize.lane*laneWidth)<=.83&&(row.alternate===undefined||row.chosen===prize.lane)){
    prize.taken=true;if(prize.rain)s.precision++;s.bonusPoints+=prize.points;award(s,prize.points)
    s.pickupTime=s.time;s.pickupX=prize.lane*laneWidth;s.pickupY=.74
   }
   if(!row.cleared&&eta<=-row.tail*step){
    if(s.drill&&row.pattern===s.drill&&row.part===row.length)s.drillEnd=s.time+.47
    row.cleared=true
    if(row.close)s.near=s.time
   }
   if(Math.abs(eta)<.06&&!row.close)for(let j=0;j<row.hazards.length;j++){
    const o=row.hazards[j]
    if(!o)continue
    const margin=Math.abs(p.x-hazardX(row,j,-eta))-o.width
    if(margin>0&&margin<.20)row.close=true
   }
  }
  if(recent.length&&recent[0].time<=s.time-60)measure()
  s.score=Math.floor(s.metres-initial)+bonus+s.lanternPoints+s.bonusPoints
  if(mode==='festival'&&ticks>=7200||s.drillEnd&&s.time>=s.drillEnd)s.finished=true
  if(s.rows[0].at<s.local-(s.rows[0].split?15:9)){
   const oldRow=s.rows.shift()
   if(oldRow.cleanEnd&&oldRow.cleanEnd>broken){stats.clean++;if(oldRow.pattern) s.combos++}
   // The last few lanterns may still be in the foreground. Keep one
   // retired row for drawing only, outside the active course and scoring.
   if(s.lastTrail)road?.recycle(s.lastTrail)
   s.lastTrail=oldRow
  }
  if(s.local>=256){
   s.local-=256;s.origin+=256
   for(const row of s.rows)row.at-=256
   if(s.lastTrail)s.lastTrail.at-=256
  }
  fill()
  if(journal&&boundary(s)&&!s.finished)capture()
 }
 let lastGroup=-1
 function boundary(s){
  const row=s.rows.find(r=>!r.crossed)
  if(!row||row.group===lastGroup&&row.part!==1)return false
  if(lastGroup===row.group&&journal.checkpoints.at(-1)?.index===row.index)return false
  lastGroup=row.group
  return true
 }
 function capture(){
  const {input,tick,journal,restore,ghost,...snapshot}=state
  const points=journal.checkpoints
  const index=state.rows.find(r=>!r.crossed)?.index
  points.push({index,tick:ticks,offset:journal.commands.length,road:road.save(),snapshot:structuredClone(snapshot),
   broken,bonus,recent:structuredClone(recent),mark:signature(state)})
  while(points.length>2&&points[1].tick<ticks-1200)points.shift()
 }
 function restore(point){
  const copy=structuredClone(point.snapshot)
  Object.assign(stats,copy.stats)
  Object.assign(state,copy,{stats,unranked:true,finished:false})
  road.load(point.road);ticks=point.tick;broken=point.broken;bonus=point.bonus;fraction=0
  recent.splice(0,recent.length,...structuredClone(point.recent))
 }
 fill()
 if(journal)capture()
 return Object.assign(state,{
  restore,
  input(key){
   if(state.finished)return false
   if(journal)journal.commands.push([ticks,commandKeys.indexOf(key)])
   if(key==='clear'){state.p.queued=null;return true}
   const prior=state.p.queued,accepted=move(state.p,key)
   if(accepted&&key==='up')state.lastJump=state.time
   if(accepted&&state.effect==='rhythm'&&state.precision<6){
    const row=state.rows.find(r=>r.due>=state.time)
    const lead=key==='up'?.35:key==='down'?.4:row?.exit?.92:.65
    if(row&&Math.abs(row.due-state.time-lead)<=.045&&row.rewardTick!==ticks){
     row.rewardTick=ticks;state.precision++;state.bonusPoints+=5;award(state,5)
    }
   }
   if(!accepted&&state.p.queued===prior)stats.missed++
   return accepted
  },
  tick(dt){
   fraction+=dt*(state.effect==='time'?.8:1)
   while(fraction+1e-9>=step&&!state.finished){fraction-=step;simulate()}
  }
 })
}

function signature(s){
 return JSON.stringify([s.ticks,s.p,s.hearts,s.score,s.chain,s.effect,s.rows.map(r=>[r.index,r.hit,r.bypass,r.lane,
  r.hazards.map(h=>h?.id),r.pickups.map(q=>[q.id,q.state,q.pickedLane])])])
}
export function practiceLast(source){
 const log=source.journal
 if(log?.revision!==revision||!source.impact||!log.checkpoints.length)return
 const goal=Math.max(0,Math.round((source.impact.at-7)*120))
 const point=log.checkpoints.findLast(p=>p.tick<=goal)
 if(!point)return
 const run=newRun('infinite',source.seed,{retry:source.retry,practice:true})
 run.restore(point)
 let i=point.offset
 const marks=new Map(log.checkpoints.map(p=>[p.tick,p.mark]))
 while(run.ticks<goal&&!run.finished){
  if(marks.has(run.ticks)&&marks.get(run.ticks)!==signature(run))return
  while(log.commands[i]?.[0]===run.ticks)run.input(commandKeys[log.commands[i++][1]])
  run.tick(step)
 }
 if(run.finished||marks.has(goal)&&marks.get(goal)!==signature(run))return
 run.drillEnd=source.impact.at+1.2
 run.notice=source.impact.action+' · '+source.impact.kind;run.noticeTime=1.5
 return run
}
export function replayGhost(g){
 if(!validGhost(g)||g.revision!==revision)return
 const r=newRun('infinite',g.seed,{retry:g.retry})
 let i=0
 return tick=>{
  while(r.ticks<tick&&r.ticks<g.end&&!r.finished){
   while(g.commands[i]?.[0]===r.ticks)r.input(commandKeys[g.commands[i++][1]])
   r.tick(step)
  }
  return tick<=g.end?r:undefined
 }
}

export function recover(s,dt){
 s.flash=Math.max(0,s.flash-dt)
 s.recoil=Math.max(0,s.recoil-dt)
 if(s.recoil&&s.p.action==='up'&&!s.impact.guarded)s.stepBack=.14
 else if(s.p.action!=='up')s.stepBack=Math.max(0,s.stepBack-dt)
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
