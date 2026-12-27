import {runner,move,advance,lift,crouch,step,contactLane,laneWidth} from './lanternMotion.js'

export const maxSpeed=17
const seconds=[0,30,90,180,300,480],speeds=[7,9,11.5,13.5,15.5,maxSpeed]
const rates=[19,22,25,27,29,30]
export const bandAt=t=>t<30?0:t<90?1:t<180?2:t<300?3:t<480?4:5
export function speedAt(t,mode='infinite',cap=maxSpeed){
 if(mode==='practice')return 5.5
 if(mode==='festival')return 6+Math.min(3,t/20)
 const i=bandAt(t)
 if(i===5)return cap
 const start=Math.min(cap,speeds[i]),end=Math.min(cap,speeds[i+1])
 return start+(end-start)*(t-seconds[i])/(seconds[i+1]-seconds[i])
}
// Exact area under the piecewise linear speed curve. Timings and absolute
// distance stay in sync at transitions, on frame skips and after rebasing.
export function distanceAt(t,cap=maxSpeed){
 let metres=0
 for(let i=0;i<seconds.length&&seconds[i]<t;i++){
  const a=seconds[i],b=Math.min(t,seconds[i+1]??t)
  metres+=(b-a)*(speedAt(a,'infinite',cap)+speedAt(b,'infinite',cap))*.5
 }
 return metres
}

const actions={log:'up',arch:'down'}
// Walk the controller through a swept envelope containing all speeds, even
// if the player accelerates inside the crossing. One extra tick at either
// side covers fractional contact phases. Inputs are deliberately off-centre.
function route(row,entry,target,delay,margin){
 const p={...entry,queued:entry.queued&&{...entry.queued},drop:entry.drop&&{...entry.drop}}
 const delta=target-p.lane,key=delta<0?'left':'right'
 const action=actions[row.lanes[target+1]]
 const combo=action&&row.combo&&Math.abs(delta)===1
 const lead=(combo?.48:action==='down'?.40:.36)+margin
 const steer=combo?lead-delay:.95+margin
 let shifts=0,acted=false
 for(let n=-124;n<65;n++){
  const t=n*step
  if(action&&!acted&&t>=-lead){if(!move(p,action))return false;acted=true}
  if(shifts<Math.abs(delta)&&t>=-steer+.31*shifts){if(!move(p,key))return false;shifts++}
  const x=p.x,h=lift(p),d=crouch(p)
  advance(p)
  if(n>=-22&&n<=45){
   const a=-(t-step),b=-(t+2*step)
   if(contactLane(row,p,x,h,d,Math.max(7*a,maxSpeed*a),Math.min(7*b,maxSpeed*b),t)>=0)return false
  }
 }
 return p.lane===target&&!p.action&&!p.changing&&!p.queued?p:false
}
const certified=new Map()
function checkPath(row,entry,target){
 // Only cache settled states. Phase, travel direction and the complete
 // motion profile are fixed before a warning can be displayed.
 const settled=!entry.action&&!entry.changing&&!entry.queued
 const id=settled&&entry.x===entry.lane*laneWidth&&!entry.used?[row.lanes.join(','),row.combo,row.motion,row.moving,row.direction,row.roll,entry.lane,target].join(':'):null
 if(id&&certified.has(id))return certified.get(id)
 let exit
 for(const gap of [.075,.20,.30])for(const slack of [-.05,.05]){
  exit=route(row,entry,target,gap,slack)
  if(!exit)return false
 }
 if(id)certified.set(id,exit)
 return exit
}
// Each row leaves a settled runner after 65 ticks. The next approach
// starts 124 ticks before impact. Carry those exact exit states across
// joins; never reset a player in the middle of a slide or a lane change.
export function reachable(row,previous,entries=previous?.exits||[-1,0,1].map(runner)){
 if(previous&&row.due-previous.due<(124+65)*step-1e-8)return false
 if(!row.type)return entries
 const targets=row.alternate===undefined?[row.lane]:[row.lane,row.alternate]
 const exits=[]
 for(const target of targets){
  for(const entry of entries){
   const exit=checkPath(row,entry,target)
   if(!exit)return false
   if(!exits.some(o=>o.lane===exit.lane))exits.push(exit)
  }
  // Any lane reached by a player departing from the recommended path
  // must still have a way through, without a guard or magnet.
  for(let k=-1;k<=1;k++)if(!checkPath(row,runner(k),target))return false
 }
 return exits
}

const rhythms=[
 [1.8,1.65,1.90,2.35,1.7,1.6,1.9,3.10],
 [1.6,1.9,2.5,1.65,1.85,2.1,1.7,2.7],
 [1.85,1.6,2.35,1.8,2.15,1.65,1.8,2.8]
]
const patterns=[
 [['cart',-1],['log',0],['arch',1],['cart',-1],['log',-1],['arch',0],['cart',1],['log',0]],
 [['arch',0],['cart',1],['log',-1],['cart',0],['log',1],['arch',1],['cart',-1],['arch',0]],
 [['log',1],['arch',0],['cart',-1],['log',0],['cart',1],['arch',-1],['log',-1],['cart',0]]
]
export const powerNames={gold:'Golden lantern',magnet:'Firefly magnet',guard:'Leaf guard'}
const powerKeys=Object.keys(powerNames)
const buildLanes=(lane,key)=>[-1,0,1].map(i=>i===lane?key:'cart')
function obstacle(row,key,lane,combo){
 row.type=key;row.lane=lane;row.combo=combo
 row.motion='';row.direction=0;row.roll=0;row.moving=lane+1
 row.lanes=key==='cart'?buildLanes(lane,''):combo?buildLanes(lane,key):[key,key,key]
}
function moving(row,kind,sign){
 if(kind==='cross'){
  obstacle(row,'cart',sign,false)
  row.motion=kind;row.direction=sign;row.moving=1-sign
  row.lanes=['','',''];row.lanes[row.moving]='cart'
 }else{
  const introductory=row.band<3
  obstacle(row,kind==='roll'?'log':'arch',introductory?sign:row.lane,true)
  row.motion=kind
  if(kind==='roll')row.roll=row.band<2?2:row.band<4?3:4
  if(introductory)row.lanes[1]=''
 }
}
function fork(row,sign,offer){
 obstacle(row,'log',sign,true)
 row.lanes[1]='';row.alternate=0;row.offer=offer
}
function trail(row){
 const lane=row.lane
 for(let j=0;j<4;j++){
  const q=row.pickups[j]
  // Only split the trail when both routes are legal. An ordinary
  // lantern must never point into a blocked lane just before impact.
  q.lane=!row.offer&&row.alternate!==undefined&&(j===0||j===3)?row.alternate:lane
  q.taken=false;q.power=''
 }
 if(row.offer)row.pickups[3].power=row.offer
}
export function diagnostics(){
 return {lastMinute:{rows:0,actions:0},planned:0,rests:0,rejected:0,replacements:[],crossed:0,required:0,firstHit:null,
  offers:0,collected:0,extra:0,prevented:0,bypassed:0,missed:0}
}

// Only eight lightweight row descriptions are kept ahead. Shapes, poses
// and effects are attached by the renderer strictly inside its visible range.
export function course(seed,stats,options={}){
 const {cap=maxSpeed,rate=0,movement=3,rewards=3,startAt=0}=options
 const original=seed>>>0
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let due=startAt+3.25,index=0,sign=1,group=-1,rhythm=0,last='',nextOffer=startAt+36+random()*8
 let stretch=0,since=startAt,afterMagnet=false
 const scenerySeed=(original%23)/23
 const pool=[]
 function recycle(row){pool.push(row)}
 function next(previous,origin){
  const j=index%8,band=bandAt(due)
  if(!j){
   sign=random()<.5?1:-1
   group=group<0?Math.floor(random()*3):(group+1+Math.floor(random()*2))%3
   rhythm=Math.floor(random()*3)
  }
  const row=pool.pop()||{pickups:[-6,-3,0,3].map(offset=>({offset}))}
  const interval=band===0?60/19:rhythms[rhythm][j]*30/(rate||rates[band])
  if(due-since>=20+scenerySeed*2&&(due-since>=26||previous?.gap>=2.25)){
   stretch=(stretch+1)%3;since=due
  }
  Object.assign(row,{at:distanceAt(due,cap)-origin,due,band,index,gap:interval,stretch,offer:'',
   hit:false,bypass:false,announced:false,checkpoint:null,alternate:undefined,exits:null})
  const [kind,target]=patterns[group][j]
  const lane=target*sign||0
  stats.planned++
  if(band===0){
   const type=['cart','log','arch'][index%3]
   obstacle(row,type,type==='cart'?(index%2?1:-1):0,false)
  }else{
   obstacle(row,kind,lane,kind!=='cart'&&(band>=2||j%2===1))
   // Keep the first encounters simple. Rotate later moving slots so
   // knowing the previous eight beats cannot predict the next cart.
   const slot=band<3||index<8?j:(j+2*((rhythm+group)%3))%8
   if(movement>=1&&(slot===4||band>3&&slot===1&&group===2))moving(row,'roll',sign)
   if(movement>=2&&band>=2&&slot===6)moving(row,'cross',sign)
   if(movement>=3&&band>=2&&slot===2)moving(row,'banner',sign)
   if(afterMagnet){fork(row,-sign,'');afterMagnet=false}
   if(rewards&&due>=nextOffer){
    const choices=powerKeys.slice(0,rewards).filter(k=>(k!==last||rewards===1)&&(k!=='guard'||band>=2&&random()<.38))
    const offer=choices[Math.floor(random()*choices.length)]
    if(offer){
     fork(row,sign,offer);last=offer
     afterMagnet=offer==='magnet'
     nextOffer=due+25+random()*10
    }
   }
  }
  let exits=reachable(row,previous)
  if(!exits){
   stats.rejected++
   const cause=previous&&row.due-previous.due<189*step?'gap':'crossing'
   row.alternate=undefined;row.offer=''
   obstacle(row,'cart',0,false)
   exits=reachable(row,previous)
   if(!exits){
    obstacle(row,'',0,false);row.lanes=['','','']
    exits=previous?.exits||[-1,0,1].map(runner)
   }
   if(stats.replacements.length<12)stats.replacements.push({seed:original,index,due,cause,replacement:row.type||'rest'})
  }
  row.exits=exits
  if(interval>=2.5)stats.rests++
  trail(row)
  due+=interval;index++
  return row
 }
 return {next,recycle}
}
