import {runner,move,advance,lift,crouch,step,contactLane,jump,slide,shift} from './lanternMotion.js'

export const maxSpeed=17
const seconds=[0,30,90,180,300,480],speeds=[7,9,11.5,13.5,15.5,maxSpeed]
export const rates=[28.5,33,37.5,40.5,43.5,45],objectRates=[72,81.36,84.46,101.62,107.62,112.07]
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
const lead={log:.36,arch:.40,cart:0},duration={log:jump,arch:slide,cart:0}
export function gapTicks(from,to){
 const finish=duration[from]-lead[from]
 return Math.ceil((Math.max(finish+lead[to],shift)+.05)/step-1e-8)
}
const clonePose=p=>({...p,queued:p.queued&&{...p.queued},drop:p.drop&&{...p.drop}})
const starts=[-1,0,1].map(runner)
const routes=row=>row.alternate===undefined?[row.lane]:[row.lane,row.alternate]

// Simulate from the previous rear face through the next rear face. Travel
// bounds include the actual acceleration. An exit can still be mid-action.
function route(row,entry,target,start,offset=0,reaction=0){
 const p=clonePose(entry),hazard=row.lanes[target+1],action=actions[hazard]
 const end=row.tail,delta=target-p.lane,dir=delta<0?'left':'right'
 const steer=Math.max(start+reaction,(Math.abs(delta)>1?-79:-56)+offset)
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
  if(n>=-20&&contactLane(row,p,x,h,d,-n*step*(n<0?row.fast:row.slow),
   -(n+1)*step*(n<0?row.slow:row.fast),n*step)>=0)return false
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
const heights={C:'cart',P:'cart',H:'cart',T:'cart',t:'cart',L:'log',R:'log',r:'log',W:'log',j:'log',A:'arch',B:'arch',S:'arch',s:'arch'}
const motions={R:'roll',r:'roll',W:'roll',j:'box',t:'box',s:'box',B:'banner',T:'stop'}
const rollSpeed=[0,4,5,6,7,8],boxSpeed=[0,0,8,8.7,9.4,10]
// Layout reads left to right at contact. Repeated lower-case r or W
// cells are one body. P/H/S are a plank, shutter and sloping beam.
export function layout(row,plan,target,sign=1,direction=sign){
 const {band,index}=row
 const cells=plan.split('')
 if(sign<0)cells.reverse()
 row.lanes=cells.map(c=>heights[c]||'')
 row.lane=sign*target||0
 row.type=row.lanes[row.lane+1]||'cart'
 row.combo=row.type!=='cart'&&!row.lanes.every(k=>k===row.type)
 row.hazards=[null,null,null]
 row.motion='';row.objects=0
 for(let i=0;i<3;i++){
  const shape=cells[i],key=row.lanes[i]
  if(!key)continue
  const motion=motions[shape]||'',span=shape==='r'?2:shape==='W'?3:1
  const speed=motion==='roll'?rollSpeed[band]:motion==='box'?boxSpeed[band]:0
  row.hazards[i]={shape,key,id:index*4+i,motion,speed,direction,span,lane:i-1+(span-1)/2,width:1.16+(span-1)*1.1}
  if(motion)row.motion=motion
  row.objects++
  i+=span-1
 }
 return row
}
export function diagnostics(){
 return {lastMinute:{rows:0,actions:0},planned:0,rests:0,rejected:0,replacements:[],crossed:0,objects:0,required:0,firstHit:null,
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
  q.taken=false;q.power=''
 }
 if(row.offer)row.pickups[3].power=row.offer
}

// Fill a finite band with a fractional row budget. At the cap each
// 20-second cycle contains eleven quick beats and four slower ones.
function schedule(startAt,phase,rate,random){
 const times=[]
 for(let b=bandAt(startAt);b<5;b++){
  const begin=Math.max(startAt,seconds[b]),end=seconds[b+1]
  const quota=(end-begin)*rates[b]/60+phase,count=Math.floor(quota)
  phase=quota-count
  const mean=(end-begin)/count,first=begin===startAt?3.25:mean/2
  for(let k=0;k<count;k++){
   const jitter=k&&k<count-1?(random()-.5)*Math.min(.32,mean-1.16):0
   times.push(Math.round((begin+first+k*(end-begin-first-mean/2)/Math.max(1,count-1)+jitter)*120))
  }
 }
 let next=Math.round((startAt>=480?startAt+3.25:480.6)*120)
 function cycle(){
  const gaps=[126,135,130,128,136,129,132,125,133,138,128,236,244,231,249]
  const offset=Math.floor(random()*11)
  let ticks=0
  for(let i=0;i<15;i++){
   times.push(next+Math.round(ticks*45/(rate||45)))
   ticks+=gaps[i<11?(i+offset)%11:i]
  }
  next+=Math.round(2400*45/(rate||45))
 }
 return ()=>{
  if(times.length<2)cycle()
  const tick=times.shift()
  return {due:tick/120,gap:(times[0]-tick)/120}
 }
}

export function course(seed,stats,options={}){
 const {cap=maxSpeed,rate=0,movement=3,rewards=3,startAt=0}=options
 const original=seed>>>0,phase=original*.61803398875%1
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const choose=a=>a[Math.floor(random()*a.length)]
 const clock=schedule(startAt,phase,rate,random)
 const times=[]
 let index=0,last='',nextOffer=startAt+36+random()*8,afterMagnet=false
 let stretch=0,since=startAt,sign=1,pattern=-1,boxes=0,budget=phase,group=0
 const pool=[],pending=[]
 function groupPlan(band){
  const n=group++%2?7:8
  sign=choose([-1,1])
  const sequence=[]
  if(band>1){
   pattern=(pattern+1+Math.floor(random()*(motifs.length-1)))%motifs.length
   sequence.push(...motifs[pattern].slice(0,n))
   if(sequence.length===4&&n===8)sequence.push(...motifs[(pattern+1)%4])
  }
  for(let i=0;i<n;i++){
   const time=clock(),b=bandAt(time.due)
   times.push(time)
   budget+=objectRates[b]/rates[b]
  }
  let left=Math.floor(budget)
  // Keep as much of the chosen motif as fits. Fill the balance with
  // matching physical counts, including across band and rhythm changes.
  for(let i=0;i<n;i++){
   const remaining=n-1-i,min=Math.max(1,left-3*remaining),max=Math.min(3,left-remaining)
   let slot=sequence[i]
   if(!band)slot=[['-CC',-1],['LLL',0],['AAA',0],['CC-',1],['CAL',0],['LCC',-1],['-CC',-1],['CAC',0]][i]
   if(band===1)slot=[['R-C',-1,0],['CAC',0],['CCL',1],['-CC',-1],['ALA',0],['C-R',1,0],['CCA',1],['LCA',-1]][i]
   const count=Math.min(max,Math.max(min,slot?size(slot[0]):Math.round(left/(remaining+1))))
   if(!slot||size(slot[0])!==count)slot=choose(fillers[count])
   if(!band&&count===2&&i>2)slot=choose([['CC-',1],['-CC',-1],['C-C',0]])
   if(!band&&count===1)slot=['-L-',0]
   if(band===1&&count===2)slot=choose([['R-C',-1,0],['C-R',1,0],['-CC',-1],['CC-',1]])
   pending.push(slot)
   left-=count
  }
 }
 function next(previous,origin){
  if(!pending.length)groupPlan(previous?bandAt(previous.due+previous.gap):bandAt(startAt))
  const {due,gap}=times.shift(),band=bandAt(due)
  let [plan,target,alt]=pending.shift()
  if(due-since>=20+original%3&&(due-since>=26||previous?.gap>=1.9)){stretch=(stretch+1)%3;since=due}
  const row=pool.pop()||{pickups:[-6,-3,0,3].map(offset=>({offset}))}
  const slow=Math.min(cap,speeds[bandAt(due-.4)])
  Object.assign(row,{at:distanceAt(due,cap)-origin,due,band,index,gap,stretch,offer:'',
   hit:false,crossed:false,bypass:false,announced:false,checkpoint:null,exits:null,group,groupEnd:!pending.length,
   slow,fast:cap,tail:Math.ceil(2.24/slow/step)+1})
  stats.planned++
  if(afterMagnet||rewards&&due>=nextOffer){
   const choices=powerKeys.slice(0,rewards).filter(k=>(k!==last||rewards===1)&&(k!=='guard'||band>=2&&random()<.38))
   if(!afterMagnet&&choices.length){
    row.offer=last=choose(choices);nextOffer=due+25+random()*10
   }
   afterMagnet=row.offer==='magnet'
   plan=size(plan)===3?'LCA':size(plan)===2?'L-C':'L--'
   target=-1;alt=plan==='LCA'?1:0
  }
  if(band===5&&plan==='-T-'&&random()<.6)plan='WWW'
  if(band>=2&&plan==='-j-'&&index%7===1){plan='rr-';target=0;alt=1}
  if(band<3&&plan==='WWW')plan='-j-'
  if(band<2||movement<2)plan=plan.replace(/[js]/g,'L').replace(/[Tt]/g,'C')
  if(band<2||movement<3)plan=plan.replaceAll('B','A')
  if(!band||!movement)plan=plan.replaceAll('R','L').replace('rr',target<0?'L-':'-L').replace('WWW',target<0?'L--':target>0?'--L':'-L-')
  if(band===1&&plan.includes('R')&&!plan.includes('-'))plan=plan.replace('R','L')
  if(!boxes&&/[st]/.test(plan)){
   plan=plan.replace(/[st]/,'j');target=plan.indexOf('j')-1
  }
  const direction=/[sjt]/.test(plan)?(++boxes%2?1:-1):sign
  row.alternate=alt===undefined?undefined:alt*sign||0
  layout(row,plan,target,sign,direction)
  let exits=reachable(row,previous)
  if(!exits){
   stats.rejected++
   if(stats.replacements.length<12)stats.replacements.push({seed:original,index,due,plan})
   row.alternate=undefined;row.offer=''
   layout(row,['','-L-','C-C','CLC'][row.objects],0)
   exits=reachable(row,previous)
   if(!exits)throw Error('No safe Lantern Run route at '+due)
  }
  // Charge only the physical bodies in the certified layout.
  budget-=row.objects
  row.exits=exits
  if(gap>=1.9)stats.rests++
  trail(row)
  index++
  return row
 }
 return {next,recycle:row=>pool.push(row)}
}
