import {runner,move,advance,lift,crouch,step,contactLane,jump,slide,shift} from './lanternMotion.js'

export const maxSpeed=17
const seconds=[0,30,90,180,300,480],speeds=[7,9,11.5,13.5,15.5,maxSpeed]
export const rates=[40,45,50,54,57,60]
const oldRates=[28.5,33,37.5,40.5,43.5,45]
export const objectRates=[72,81.36,84.46,101.62,107.62,112.07].map((v,i)=>v*rates[i]/oldRates[i])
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

const actions={log:'up',pit:'up',arch:'down'}
const lead={pit:.35,log:.36,arch:.40,cart:0},duration={pit:jump,log:jump,arch:slide,cart:0}
export function gapTicks(from,to){
 const finish=duration[from]-lead[from]
 return Math.ceil((Math.max(finish+lead[to],shift)+.05)/step-1e-8)
}
const clonePose=p=>({...p,queued:p.queued&&{...p.queued},drop:p.drop&&{...p.drop}})
const starts=[-1,0,1].map(runner)
const routes=row=>row.alternate===undefined?[row.lane]:[row.lane,row.alternate]

// The linked shapes have stored spatial offsets, so use the same exact
// distance curve as the game instead of widening every child to 7–17 m/s.
function travel(row,n){
 const t=n*step
 return -t*(row.speed+row.acceleration*t*.5)
}
function turnRoute(row,entry,start,offset,reaction){
 const p=clonePose(entry),press=-42+offset,side=row.exit<0?'left':'right'
 const align=Math.max(start+reaction,-110+offset)
 if(start+reaction>press||p.lane&&align> -80)return false
 for(let n=start;n<row.tail;n++){
  if(n===align&&p.lane&&!move(p,p.lane>0?'left':'right'))return false
  if(n===press&&!move(p,actions[row.type]))return false
  if(n===press+24&&!move(p,side))return false
  const x=p.x,h=lift(p),d=crouch(p)
  advance(p)
  if(n>=-56&&contactLane(row,p,x,h,d,travel(row,n),travel(row,n+1),n*step)>=0)return false
 }
 return p.lane===row.exit?p:false
}

// Simulate from the previous rear face through the next rear face. Travel
// bounds include the actual acceleration. An exit can still be mid-action.
function route(row,entry,target,start,offset=0,reaction=0){
 if(row.exit)return turnRoute(row,entry,start,offset,reaction)
 const p=clonePose(entry),hazard=row.lanes[target+1],action=actions[hazard]
 const end=row.tail,delta=target-p.lane,dir=delta<0?'left':'right'
 const steer=Math.max(start+reaction,(row.pit?-84:Math.abs(delta)>1?-79:-56)+offset)
 const press=Math.max(start+reaction,-Math.round(lead[hazard]/step)+offset)
 if(action&&press>-19||delta&&steer>-(Math.abs(delta)>1?53:26))return false
 for(let n=start;n<end;n++){
  // Fast-forward only an idle pose between swept volumes.
  if(!p.action&&!p.changing&&!p.queued&&(p.lane===target||n<=steer)&&n< -20){
   n=Math.min(-20,p.lane!==target&&steer>=n?steer:0,action&&press>=n?press:0)
  }
  if(p.lane!==target&&n>=steer&&!p.changing&&!move(p,dir))return false
  if(action&&n===press&&!move(p,action))return false
  const x=p.x,h=lift(p),d=crouch(p)
  advance(p)
  if(n>=-20){
   const a=row.pit?travel(row,n):-n*step*(n<0?row.fast:row.slow)
   const b=row.pit?travel(row,n+1):-(n+1)*step*(n<0?row.slow:row.fast)
   if(contactLane(row,p,x,h,d,a,b,n*step)>=0)return false
  }
 }
 return p.lane===target?p:false
}
export function reachable(row,previous,entries=previous?.exits||starts){
 const gap=previous?Math.round((row.due-previous.due)/step):240
 const start=(previous?.tail||0)-gap
 const exits=[]
 for(const target of routes(row)){
  const to=row.lanes[target+1]||'cart'
  for(const entry of entries){
   const from=previous?.lanes[entry.lane+1]||'cart'
   if(previous&&gap<gapTicks(from,to))return false
   for(const margin of [-6,0,6]){
    const p=route(row,entry,target,start,margin)
    if(!p)return false
    if(!exits.some(q=>q.lane===p.lane&&q.action===p.action&&q.age===p.age&&
     q.x===p.x&&q.used===p.used&&!p.changing&&!q.changing&&!p.queued&&!q.queued&&!p.drop&&!q.drop))exits.push(p)
   }
  }
  // Also check off-route lane choices and joins between groups.
  if(previous)for(const p of starts)if(!route(row,p,target,start))return false
 }
 return exits
}
export function recoverable(row,s){
 const start=-Math.floor((row.due-s.time)/step)
 // Allow a fresh reaction and keep any buffered move, drop or active turn.
 for(const target of new Set([...routes(row),-1,0,1])){
  if(row.lanes[target+1]!=='cart'&&route(row,s.p,target,start,0,18))return true
 }
 return false
}

export const powerNames={gold:'Golden lantern',magnet:'Firefly magnet',guard:'Leaf guard'}
const powerKeys=Object.keys(powerNames)
const heights={I:'pit',C:'cart',P:'cart',H:'cart',T:'cart',t:'cart',L:'log',R:'log',r:'log',W:'log',j:'log',A:'arch',B:'arch',S:'arch',s:'arch'}
const motions={R:'roll',r:'roll',W:'roll',j:'box',t:'box',s:'box',B:'banner',T:'stop'}
const rollSpeed=[5,6,7,9,10,12],boxSpeed=[0,0,8,8.7,9.4,10]
// Layout reads left to right at contact. Repeated lower-case r or W
// cells are one body. P/H/S are a plank, shutter and sloping beam.
export function layout(row,plan,target,sign=1,direction=sign){
 const {band,index}=row
 const cells=plan.split('')
 if(sign<0)cells.reverse()
 row.pit=null;row.exit=0
 row.lanes=cells.map(c=>heights[c]||'')
 row.lane=sign*target||0
 row.type=row.lanes[row.lane+1]||'cart'
 row.combo=row.type!=='cart'&&!row.lanes.every(k=>k===row.type)
 row.hazards=[null,null,null]
 row.motion='';row.objects=0
 for(let i=0;i<3;i++){
  const shape=cells[i],key=row.lanes[i]
  if(!key)continue
  const motion=motions[shape]||'',span=shape==='I'?cells.filter(c=>c==='I').length:shape==='r'?2:shape==='W'?3:1
  const speed=motion==='roll'?rollSpeed[band]:motion==='box'?boxSpeed[band]:0
  row.hazards[i]={shape,key,id:index*8+i,motion,speed,direction,span,lane:i-1+(span-1)/2,width:1.16+(span-1)*1.1}
  if(shape==='I'){
   const mid=distanceAt(row.due,row.cap)
   const near=distanceAt(row.due-.16,row.cap)-mid,far=distanceAt(row.due+.16,row.cap)-mid
   row.pit=Object.assign(row.hazards[i],{near,far,offset:(near+far)/2,width:span*1.1})
   row.combo=false
   row.tail=Math.max(21,row.tail||0)
  }
  if(motion)row.motion=motion
  row.objects++
  i+=span-1
 }
 return row
}
// Timed children share their parent row. Both roof beams share an ID,
// but are separate physical bodies in the object budget.
export function linkedTurn(row,exit,roof){
 layout(row,roof?'AAA':'III',0)
 const mid=distanceAt(row.due,row.cap)
 const position=t=>distanceAt(row.due+t,row.cap)-mid
 row.exit=exit;row.tail=44;row.motion='turn'
 const children=[]
 function add(key,lane,t,id=children.length){
  const span=key==='arch'?3:1
  children.push({shape:key==='arch'?'roof':'C',key,lane,span,width:1.16+(span-1)*1.1,
   id:row.index*8+id,time:t,offset:position(t)})
 }
 if(roof){add('arch',0,-.105);add('arch',0,.105,0)}
 else children.push(row.pit)
 for(const lane of [-1,1])add('cart',lane,-.35)
 for(const lane of [-1,0,1])if(lane!==exit)add('cart',lane,.25)
 row.objects=children.length;row.hazards=children
 return row
}

export function diagnostics(){
 return {lastMinute:{rows:0,actions:0},planned:0,lastOrdinary:null,ordinary:0,linked:0,rapid:0,contacts:0,slots:0,substitutions:0,rejected:0,replacements:[],crossed:0,objects:0,required:0,firstHit:null,
  offers:0,collected:0,extra:0,prevented:0,bypassed:0,missed:0,clean:0}
}
// Each motif is mirrored as a unit. The second field is the guided
// lane, the third (when present) is an independently certified exit.
const market=[['RCA',-1,1],['CCA',1],['CLB',0],['ACC',-1]]
const shutters=[['rrC',0],['CH-',1],['LCA',-1],['CAC',0]]
const parcel=[['-j-',0],['--s',1],['ALC',-1],['CCL',1]]
const bridge=[['PCS',1],['LCP',-1],['CAB',0],['CLA',0]]
const switchback=[['CRA',0],['ACC',-1],['RCC',-1],['-j-',0],['CAC',0],['ACR',1],['WWW',1],['CAC',0]]
const gallery=[['LCA',1],['-tC',-1],['CCB',1],['Crr',0],['ACL',-1],['CCA',1],['-T-',-1]]
const motifs=[market,shutters,parcel,bridge,gallery,switchback]
const fillers={
 1:[['WWW',0],['-j-',0],['s--',-1],['-T-',1]],
 2:[['rrC',-1],['CC-',1],['-CC',-1],['Crr',1],['-tC',-1],['R-C',-1,0]],
 3:[['LCA',-1],['CAL',0],['ACL',1],['CBL',0],['CLC',0],['CCB',1],['ACC',-1],['ARC',0]]
}
function size(plan){
 return plan.replaceAll('-','').replace('rr','r').replace('WWW','W').length
}
function trail(row){
 for(let j=0;j<4;j++){
  const q=row.pickups[j]
  q.lane=!row.offer&&row.alternate!==undefined&&(j===0||j===3)?row.alternate:row.lane
  if(row.exit)q.lane=j<2?0:row.exit
  q.offset=row.exit?[-.36,-.16,.16,.34][j]*row.speed:row.pit?[-.30,-.12,.12,.30][j]*row.speed:(j-2)*3
  q.taken=false;q.power=''
 }
 if(row.offer)row.pickups[3].power=row.offer
}

// One slot per ordinary row. A turn spends two, a rapid sequence four.
// Keep the surrounding slots fixed so challenges never accumulate drift.
function schedule(startAt,phase,rate,random,challenges){
 const times=[]
 let side=random()<.5?1:-1,last='',linked=0
 const gaps=[114,118,115,120,133,115,116,121,119,129,117,120,116,122,125,118,116,114,120,132]
 const rotation=Math.floor(random()*gaps.length)
 function add(tick,b,k){
  const time={due:tick*step}
  if(challenges){
   if(b===1&&(k===9||k===29))time.pit=1
   if(b===2&&k%14===8)time.pit=k===64?3:2
   const period=[0,0,0,19,14,12][b]
   if(period&&k%period===7){
    const choices=['jump','slide','rapid'].filter(kind=>kind!==last)
    last=linked<3?['jump','slide','rapid'][linked]:choices[Math.floor(random()*choices.length)]
    time.kind=last
    if(last!=='rapid'){time.exit=side;side*=-1}
    linked++
   }
  }
  times.push(time)
 }
 for(let b=bandAt(startAt);b<5;b++){
  const begin=Math.max(startAt,seconds[b]),end=seconds[b+1]
  const quota=(end-begin)*rates[b]/60+phase,count=Math.floor(quota)
  phase=quota-count
  const mean=(end-begin)/count,first=begin===startAt?1.90:mean/2
  for(let k=0;k<count;k++){
   const jitter=k&&k<count-1?(random()-.5)*Math.max(0,Math.min(.20,mean-1)):0
   add(Math.round((begin+first+k*(end-begin-first-mean/2)/Math.max(1,count-1)+jitter)*120),b,k)
  }
 }
 let next=Math.round((startAt>=480?startAt+1.9:480.5)*120),capIndex=0
 function cycle(){
  const scale=60/(rate||60)
  let ticks=0
  for(let i=0;i<20;i++){
   add(next+Math.round(ticks*scale),5,capIndex++)
   ticks+=gaps[(i+rotation)%20]
  }
  next+=Math.round(2400*scale)
 }
 const pending=[]
 function take(){
  if(!pending.length){
   if(times.length<5)cycle()
   const first=times.shift()
   if(first.kind==='rapid'){
    const others=times.splice(0,3)
    const start=Math.round(((first.due+others[2].due)-2.8)*60)
    for(const [i,tick] of [0,108,222,336].entries())
     pending.push({due:(start+tick)*step,rapid:i+1})
   }else if(first.exit){
    const second=times.shift()
    first.original=[first.due,second.due]
    first.due=Math.round((first.due+second.due)*60)*step
    pending.push(first)
   }else pending.push(first)
  }
  return pending.shift()
 }
 let current=take()
 return ()=>{
  const time=current
  current=take()
  time.gap=current.due-time.due
  return time
 }
}

function challenge(time){
 if(time.pit===1)return ['I-C',-1,0]
 if(time.pit===2)return ['II-',0,1]
 if(time.pit===3)return ['III',0]
 if(time.rapid)return [['WWW',0],['AAA',0],['III',0],['WWW',0]][time.rapid-1]
}
const physical=time=>time.exit?(time.kind==='slide'?6:5):time.rapid===2?3:time.pit===1?2:1

export function course(seed,stats,options={}){
 const {cap=maxSpeed,rate=0,movement=3,rewards=3,startAt=0,challenges=true}=options
 const original=seed>>>0,phase=original*.61803398875%1
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const choose=a=>a[Math.floor(random()*a.length)]
 const clock=schedule(startAt,phase,rate,random,challenges)
 let index=0,last='',nextOffer=startAt+36+random()*8,afterMagnet=false
 let stretch=0,since=startAt,pattern=-1,boxes=0,budget=phase,group=0
 let cleanGroup=1,quietUntil=0
 const pool=[],pending=[],confirmed=[]
 function groupPlan(){
  const n=group++%2?7:8,sign=choose([-1,1]),times=[]
  let fixed=0,remaining=0
  for(let i=0;i<n;i++){
   const time=clock(),band=bandAt(time.due)
   times.push(time)
   budget+=objectRates[band]/rates[band]*(time.exit?2:1)
   if(time.exit||time.pit||time.rapid)fixed+=physical(time)
   else remaining++
  }
  let left=Math.floor(budget)-fixed
  pattern=(pattern+1+Math.floor(random()*(motifs.length-1)))%motifs.length
  const sequence=motifs[pattern].concat(motifs[(pattern+1)%4])
  for(const [i,time] of times.entries()){
   const band=bandAt(time.due)
   let slot=challenge(time)
   if(!slot&&!time.exit){
    remaining--
    const min=Math.max(1,left-3*remaining),max=Math.min(3,left-remaining)
    slot=sequence[i]
    if(!band)slot=[['-CC',-1],['LLL',0],['AAA',0],['CC-',1],['CAL',0],['LCC',-1],['-CC',-1],['CAC',0]][i]
    if(band===1)slot=[['R-C',-1,0],['CAC',0],['CCL',1],['-CC',-1],['ALA',0],['C-R',1,0],['CCA',1],['LCA',-1]][i]
    const count=Math.max(1,Math.min(3,max,Math.max(min,size(slot[0]))))
    if(size(slot[0])!==count)slot=choose(fillers[count])
    if(!band&&count===2&&i>2)slot=choose([['CC-',1],['-CC',-1],['C-C',0]])
    if(!band&&count===1)slot=['-L-',0]
    if(band===1&&count===2)slot=choose([['R-C',-1,0],['C-R',1,0],['-CC',-1],['CC-',1]])
    left-=count
   }
   pending.push({time,slot,sign,group,groupEnd:i===n-1})
  }
 }
 function build(){
  if(!pending.length)groupPlan()
  const {time,slot,sign,group,groupEnd}=pending.shift()
  const {due,gap}=time,band=bandAt(due),slots=time.exit?2:1
  if(due-since>=20+original%3){stretch=(stretch+1)%3;since=due}
  const row=pool.pop()||{pickups:Array.from({length:4},()=>({}))}
  const slow=Math.min(cap,speeds[bandAt(due-.4)])
  Object.assign(row,{at:distanceAt(due,cap),due,band,index,gap,stretch,offer:'',
   hit:false,crossed:false,bypass:false,announced:false,checkpoint:null,exits:null,group,groupEnd,
   slots,original:time.original,rapid:time.rapid||0,alternate:undefined,cap,speed:speedAt(due,'infinite',cap),
   acceleration:speedAt(due+.5,'infinite',cap)-speedAt(due-.5,'infinite',cap),
   slow,fast:cap,tail:Math.ceil(2.24/slow/step)+1})
  stats.planned+=slots
  if(time.exit){
   linkedTurn(row,time.exit,time.kind==='slide')
   quietUntil=due+.32+1.6
  }else{
   let [plan,target,alt]=slot
   // Keep the exit instruction exclusive. A moving warning needs a
   // full 1.6 seconds on screen after the gate clears.
   if(due<quietUntil){
    plan=['','-L-','C-C','CLC'][size(plan)];target=0;alt=undefined
   }
   if(!time.pit&&!time.rapid&&(afterMagnet||rewards&&due>=nextOffer)){
    const choices=powerKeys.slice(0,rewards).filter(k=>(k!==last||rewards===1)&&(k!=='guard'||band>=2&&random()<.38))
    if(!afterMagnet&&choices.length){
     // Leave room for a four-beat challenge before the next free row.
     row.offer=last=choose(choices);nextOffer=due+25+random()*8
    }
    afterMagnet=row.offer==='magnet'
    plan=size(plan)===3?'LCA':size(plan)===2?'L-C':'L--'
    target=-1;alt=plan==='LCA'?1:0
   }
   if(band===5&&plan==='-T-'&&random()<.6)plan='WWW'
   if(band>=2&&plan==='-j-'&&index%7===1){plan='rr-';target=0;alt=1}
   if(band<3&&plan==='WWW')plan='-j-'
   if(band<2||movement<2)plan=plan.replace(/[js]/g,'L').replace(/[Tt]/g,'C')
   if(!band&&index>=3&&plan.includes('L')&&index%3!==2)plan=plan.replace('L','R')
   if(band<2||movement<3)plan=plan.replaceAll('B','A')
   if(!movement)plan=plan.replaceAll('R','L').replace('rr',target<0?'L-':'-L').replace('WWW','LLL')
   if(band===1&&plan.includes('R')&&!plan.includes('-'))plan=plan.replace('R','L')
   if(!boxes&&/[st]/.test(plan)){
    plan=plan.replace(/[st]/,'j');target=plan.indexOf('j')-1
   }
   const direction=/[sjt]/.test(plan)?(++boxes%2?1:-1):sign
   row.alternate=alt===undefined?undefined:alt*sign||0
   layout(row,plan,target,sign,direction)
  }
  budget-=row.objects
  index+=slots
  return row
 }
 // Keep a linked turn or a four-beat run private until both joins
 // have passed. A failed group is replaced as a unit before any cue.
 function certify(previous){
  for(const row of confirmed){
   row.exits=reachable(row,previous)
   if(!row.exits)return false
   previous=row
  }
  return true
 }
 function next(previous,origin){
  if(!confirmed.length){
   const first=build()
   confirmed.push(first)
   const extra=first.exit?1:first.rapid?4:0
   for(let i=0;i<extra;i++)confirmed.push(build())
   if(!certify(previous)){
    stats.rejected++
    if(stats.replacements.length<12)stats.replacements.push({seed:original,index:first.index,due:first.due})
    if(first.exit){
     const [a,b]=first.original
     // Restore both reserved beats if a turn fails either join.
     const second={...first,index:first.index+1,due:b,at:distanceAt(b,cap),gap:confirmed[1].due-b,
      slots:1,objects:3,pickups:Array.from({length:4},()=>({}))}
     Object.assign(first,{slots:1,objects:first.objects-3,due:a,at:distanceAt(a,cap),gap:b-a,groupEnd:false})
     confirmed.splice(1,0,second)
    }
    for(const row of confirmed){
     const count=Math.min(row.objects,3)
     row.alternate=undefined;row.offer='';row.rapid=0
     budget+=row.objects-count
     layout(row,['','-L-','C-C','CLC'][count],0)
     stats.substitutions++
    }
    if(!certify(previous))throw Error('No safe Lantern Run route at '+first.due)
   }
   for(const row of confirmed)trail(row)
  }
  const row=confirmed.shift()
  if(row.exit||row.rapid===1)cleanGroup++
  row.cleanGroup=cleanGroup
  row.cleanEnd=(row.exit||row.rapid===4||!row.rapid&&row.groupEnd)?cleanGroup++:0
  row.at-=origin
  return row
 }
 return {next,recycle:row=>pool.push(row)}
}
