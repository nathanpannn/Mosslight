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
 const steer=Math.max(start+reaction,(row.slalom>1?-37:row.pit?-84:Math.abs(delta)>1?-79:-56)+offset)
 const press=Math.max(start+reaction,-Math.round(lead[hazard]/step)+offset)
 if(action&&press>-19||delta&&steer>-(Math.abs(delta)>1?53:26))return false
 for(let n=start;n<end;n++){
  // Fast-forward only an idle pose between swept volumes.
  if(!p.action&&!p.changing&&!p.queued&&(p.lane===target||n<=steer)&&n< -20){
   n=Math.min(-20,p.lane!==target&&steer>=n?steer:0,action&&press>=n?press:0)
  }
  if(p.lane!==target&&n>=steer&&!p.changing&&!p.used&&!move(p,dir))return false
  if(action&&n===press&&!move(p,action))return false
  const x=p.x,h=lift(p),d=crouch(p)
  advance(p)
  if(n>=-20){
   const a=row.pit||row.split?travel(row,n):-n*step*(n<0?row.fast:row.slow)
   const b=row.pit||row.split?travel(row,n+1):-(n+1)*step*(n<0?row.slow:row.fast)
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
  if(previous&&row.slalom<=1)for(const p of starts)if(!route(row,p,target,start))return false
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
  families:{},fallbacks:{},misses:0,cancelled:0,offers:0,collected:0,extra:0,prevented:0,bypassed:0,missed:0,clean:0}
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
// Reserve slots before any filler, pickup or scenery choices. A single
// origin per score keeps rounded 120 Hz offsets from accumulating drift.
export const patterns={
 jump:[2,'J',[0]],slide:[2,'S',[0]],double:[4,'JS',[0,1.55]],landing:[3,'JA',[0,1.05]],
 slalom:[3,'CCC',[0,.55,1.10]],relay:[2,'js',[0,1.05]],broken:[2,'II',[0,.97]],
 overlay:[1,'O',[0]],split:[2,'P',[0]],
 original:[4,'WAIW',[0,.90,1.85,2.80]],reverse:[4,'AWIA',[0,1,1.92,2.88]],
 five:[5,'WIAWA',[0,.92,1.90,2.90,3.86]],six:[6,'IAWAIW',[0,.98,1.98,2.94,3.94,4.86]]
}
function stream(seed,salt){
 let x=Math.imul(seed^salt,2654435761)>>>0
 x^=x>>>16
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
function schedule(startAt,phase,rate,clock,shape,challenges){
 const times=[],pending=[],history=[]
 const pick=a=>a[Math.floor(shape()*a.length)]
 const range=(a,b)=>a+Math.floor(shape()*(b-a+1))
 const lessons=[
  [[10,12,'single'],[6,6,'diagonal'],[16,16,'bank']],
  [[4,13,'pair'],[23,30,'wide'],[36,43,'jump'],[17,17,'accelerate'],[32,32,'split']],
  [[8,21,'slide'],[30,42,'original']]
 ].map(entries=>new Map(entries.map(([a,b,key])=>[range(a,b),key])))
 let previousSide=0,streak=0
 function exitSide(){
  const same=[.5,.5,.25,0][streak]
  const side=!previousSide?pick([-1,1]):shape()<same?previousSide:-previousSide
  streak=side===previousSide?streak+1:1
  return previousSide=side
 }
 for(let b=bandAt(startAt);b<5;b++){
  const begin=Math.max(startAt,seconds[b]),end=seconds[b+1]
  const quota=(end-begin)*rates[b]/60+phase,count=Math.floor(quota)
  phase=quota-count
  const mean=(end-begin)/count,first=begin===startAt?1.90:mean/2
  for(let k=0;k<count;k++){
   const jitter=k&&k<count-1?(clock()-.5)*Math.max(0,Math.min(.20,mean-1)):0
   const due=begin+first+k*(end-begin-first-mean/2)/Math.max(1,count-1)+jitter
   times.push({due:Math.round(due*120)*step,lesson:lessons[b]?.get(k)})
  }
 }
 let next=Math.round((startAt>=480?startAt+1.9:480.5)*120)
 function cycle(){
  const gaps=[114,118,115,120,133,115,116,121,119,129,117,120,116,122,125,118,116,114,120,132]
  for(let i=19;i>0;i--){
   const j=Math.floor(clock()*(i+1))
   ;[gaps[i],gaps[j]]=[gaps[j],gaps[i]]
  }
  const scale=60/(rate||60)
  let ticks=0
  for(const gap of gaps){
   times.push({due:(next+Math.round(ticks*scale))*step})
   ticks+=gap
  }
  next+=Math.round(2400*scale)
 }
 let eligible=startAt>=180?startAt+8:Infinity,serial=0
 function reserve(){
  if(times.length<10)cycle()
  const first=times[0],b=bandAt(first.due)
  if(!challenges){pending.push({due:times.shift().due});return}
  let name=first.lesson,family=name
  if(name&&!patterns[name]){
   const pit={single:1,pair:2,wide:3}[name]
   pending.push({due:times.shift().due,pit,variant:pit?'':name})
   return
  }
  if(!name&&first.due>=eligible&&bandAt(times[5].due)===b){
   const options={jump:['jump','landing'],slide:['slide'],rapid:['original','reverse'],slalom:['slalom'],relay:['relay'],broken:['broken'],split:['split']}
   if(b>=3){options.paired=['double'];options.rapid.push('five')}
   if(b>=4){options.overlay=['overlay'];options.rapid.push('six')}
   const choices=Object.keys(options).filter(k=>history.at(-1)!==k&&history.filter(v=>v===k).length<2)
   family=pick(choices)
   name=pick(options[family])
  }
  if(!name){pending.push(times.shift());return}
  if(name==='original')family='rapid'
  history.push(family)
  if(history.length>4)history.shift()
  const [cost,notes,beats]=patterns[name]
  const reserved=times.splice(0,cost).map(q=>q.due)
  const base=Math.round((reserved[0]+reserved.at(-1)-beats.at(-1))*60)
  const sign=pick([-1,1]),id=++serial
  for(let j=0;j<notes.length;j++){
   const due=(base+Math.round(beats[j]*120))*step,key=notes[j]
   const slots=key==='J'||key==='S'||key==='P'?2:1
   pending.push({id,due,slots,family,name,sign,key,part:j+1,length:notes.length,
    rapid:family==='rapid'?j+1:0,exit:key==='J'||key==='S'?exitSide():0,
    original:reserved,delay:key==='P'?range(54,78)*step:0})
  }
  if(name==='original'||Number.isFinite(eligible)){
   const [min,max]=b<3?[16,22]:b===3?[13,18]:b===4?[10,15]:[8,13]
   eligible=first.due+min+shape()*(max-min)
  }
 }
 function take(){
  if(!pending.length)reserve()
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
function trail(row){
 // Each beat has one state, including when it has two visible branches.
 // Move the final beat earlier before a tight shift or an entry gate.
 const last=Math.min(.405,row.gap-.61)
 let offsets=[-.015,.125,Math.min(.265,last-.09),last]
 if(row.slalom&&row.part<3)offsets=[-.075,0,.082,.165]
 if(row.exit)offsets=[-.36,-.19,.18,.34]
 for(let j=0;j<4;j++){
  const q=row.pickups[j]
  q.lane=row.exit&&j>=2?row.exit:row.lane
  q.other=row.alternate
  q.time=offsets[j]
  q.offset=distanceAt(row.due+q.time,row.cap)-distanceAt(row.due,row.cap)
  q.taken=false;q.power='';q.state='pending';q.id=row.index*4+j
 }
 if(row.offer){row.pickups[3].power=row.offer;row.pickups[3].other=undefined}
}
function authored(row,time){
 const {key,sign,part,variant,pit}=time
 if(pit)return layout(row,['','I-C','II-','III'][pit],pit===1?-1:0,sign)
 if(variant){
  const bank=variant==='bank'
  layout(row,bank?'R-C':'CR-',bank?-1:0,sign)
  row.hazards.find(h=>h?.motion==='roll').path=variant
  if(bank)row.hazards.find(h=>h?.motion==='roll').direction=sign
  return
 }
 if(time.exit)return linkedTurn(row,time.exit,key==='S')
 if(key==='C'){
  const lane=(2-part)*sign
  return layout(row,['-CC','C-C','CC-'][lane+1],lane)
 }
 if(key==='j'||key==='s')return layout(row,key==='j'?'-j-':'--s',key==='j'?0:1,sign,key==='j'?sign:-sign)
 if(key==='P'){
  layout(row,'RR-',-1,sign)
  const late=row.hazards[1],early=row.hazards[1-sign]
  late.speed=Math.max(3,early.speed-3)
  late.delay=time.delay
  late.offset=distanceAt(row.due+time.delay,row.cap)-distanceAt(row.due,row.cap)
  row.tail=Math.ceil((time.delay+.10)*120)
  row.split=true;row.combo=false
  return
 }
 layout(row,key==='A'?'AAA':key==='W'?'WWW':'III',0)
 if(key==='O'){
  const offset=distanceAt(row.due-.12,row.cap)-distanceAt(row.due,row.cap)
  row.hazards.push({key:'log',shape:'j',motion:'box',lane:0,direction:sign,speed:10,span:1,width:1.16,id:row.index*8+3,offset,delay:-.12})
  row.objects++;row.motion='box'
 }
}
function fixedCount(t){
 if(t.exit)return t.key==='S'?6:5
 if(t.variant||t.pit===1||'COP'.includes(t.key))return 2
 return t.key==='A'?3:1
}
export function course(seed,stats,options={}){
 const {cap=maxSpeed,rate=0,movement=3,rewards=3,startAt=0,challenges=true,retry=false}=options
 const phase=(seed>>>0)*.61803398875%1
 const random=stream(seed,0x481dd77),power=stream(seed,0x5eaf73),decor=stream(seed,0x77f215)
 const choose=a=>a[Math.floor(random()*a.length)]
 const clock=schedule(startAt,phase,rate,stream(seed,0x622aad),stream(seed,0x854d1b),challenges)
 const opener=retry?choose([['AAA','-CC','LLL'],['LLL','AAA','-CC'],['-CC','LLL','AAA']]):['-CC','LLL','AAA']
 let index=0,last='',nextOffer=startAt+36+power()*8,afterMagnet=false
 let stretch=0,since=startAt,pattern=-1,boxes=0,budget=phase,group=0,sceneryAt=20+decor()*2
 let cleanGroup=1,quietUntil=0
 const pool=[],pending=[],confirmed=[]
 function groupPlan(){
  const n=group++%2?7:8,sign=choose([-1,1]),times=[]
  let fixed=0,remaining=0
  for(let i=0;i<n;i++){
   const time=clock(),band=bandAt(time.due)
   times.push(time)
   budget+=objectRates[band]/rates[band]*(time.slots||1)
   if(time.name||time.variant||time.pit)fixed+=fixedCount(time)
   else remaining++
  }
  let left=Math.floor(budget)-fixed
  pattern=(pattern+1+Math.floor(random()*(motifs.length-1)))%motifs.length
  const sequence=motifs[pattern].concat(motifs[(pattern+1)%4])
  for(const [i,time] of times.entries()){
   const band=bandAt(time.due)
   let slot
   if(!time.name&&!time.variant&&!time.pit){
    remaining--
    const min=Math.max(1,left-3*remaining),max=Math.min(3,left-remaining)
    slot=sequence[i]
    if(!band)slot=[['-CC',-1],['LLL',0],['AAA',0],['CC-',1],['CAL',0],['LCC',-1],['-CC',-1],['CAC',0]][i]
    if(band===1)slot=[['R-C',-1,0],['CAC',0],['CCL',1],['-CC',-1],['ALA',0],['C-R',1,0],['CCA',1],['LCA',-1]][i]
    const count=Math.max(1,Math.min(3,max,Math.max(min,size(slot[0]))))
    if(size(slot[0])!==count)slot=choose(fillers[count])
    if(!band&&count===2&&i>2)slot=choose([['CC-',1],['-CC',-1],['C-C',0]])
    if(!band&&count===1)slot=['-L-',0]
    if(!band&&group===1&&i<3)slot=[opener[i],opener[i]==='-CC'?-1:0]
    if(band===1&&count===2)slot=choose([['R-C',-1,0],['C-R',1,0],['-CC',-1],['CC-',1]])
    left-=size(slot[0])
   }
   pending.push({time,slot,sign,group,groupEnd:i===n-1})
  }
 }
 function build(){
  if(!pending.length)groupPlan()
  const {time,slot,sign,group,groupEnd}=pending.shift()
  const {due,gap}=time,band=bandAt(due),slots=time.slots||1
  if(due-since>=sceneryAt){stretch=(stretch+1)%3;since=due;sceneryAt=20+decor()*2}
  const row=pool.pop()||{pickups:Array.from({length:4},()=>({}))}
  const slow=Math.min(cap,speeds[bandAt(due-.4)])
  Object.assign(row,{at:distanceAt(due,cap),due,band,index,gap,stretch,offer:'',
   hit:false,crossed:false,bypass:false,announced:false,checkpoint:null,exits:null,group,groupEnd,
   slots,original:time.original,rapid:time.rapid||0,alternate:undefined,cap,speed:speedAt(due,'infinite',cap),
   acceleration:speedAt(due+.5,'infinite',cap)-speedAt(due-.5,'infinite',cap),
   slow,fast:cap,tail:Math.ceil(2.24/slow/step)+1,
   family:time.family||'',pattern:time.name||'',part:time.part||0,length:time.length||0,
   slalom:time.name==='slalom'?time.part:0,split:false})
  stats.planned+=slots
  if(!slot){
   if(time.pit<3)row.alternate=time.pit===1?0:sign
   if(time.variant)row.alternate=time.variant==='bank'?0:sign
   if(time.key==='P')row.alternate=time.sign
   authored(row,{sign,...time})
   if(row.exit)quietUntil=due+1.92
   if(row.part===1)stats.families[row.pattern]=(stats.families[row.pattern]||0)+1
   if(!movement)for(const h of row.hazards)if(h?.motion){
    h.motion='';h.speed=0;h.path=''
    row.motion=''
   }
  }else{
   let [plan,target,alt]=slot
   // Keep the exit instruction exclusive. A moving warning needs a
   // full 1.6 seconds on screen after the gate clears.
   if(due<quietUntil){
    plan=['','-L-','C-C','CLC'][size(plan)];target=0;alt=undefined
   }
   if((afterMagnet||rewards&&due>=nextOffer)){
    const choices=powerKeys.slice(0,rewards).filter(k=>(k!==last||rewards===1)&&(k!=='guard'||band>=2&&power()<.38))
    if(!afterMagnet&&choices.length){
     // Leave room for a four-beat challenge before the next free row.
     row.offer=last=choices[Math.floor(power()*choices.length)];nextOffer=due+25+power()*6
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
   if(challenges&&band>=2&&row.motion==='roll'){
    const h=row.hazards.find(o=>o?.motion==='roll'&&o.span===1)
    if(h){
     if(!h.lane&&index%3===0)h.path='diagonal'
     else if(h.lane&&index%3===1){h.path='bank';h.direction=-h.lane}
     else if(index%3===2)h.path='accelerate'
    }
   }
  }
  budget-=row.objects
  index+=slots
  return row
 }
 // Keep the whole pattern private until both joins have been tested.
 function certify(previous){
  for(const row of confirmed){
   row.exits=reachable(row,previous)
   if(!row.exits)return false
   previous=row
  }
  return true
 }
 function replaceGroup(first){
  const last=confirmed.at(-1)
  const times=first.original||[first.due]
  const count=first.original?confirmed.length-1:1
  const removed=confirmed.splice(0,count)
  const restored=times.map((due,i)=>{
   const r={...first,index:first.index+i,due,at:distanceAt(due,cap),gap:(times[i+1]??(first.original?last.due:due+first.gap))-due,
    slots:1,groupEnd:i===times.length-1,alternate:undefined,rapid:0,slalom:0,split:false,
    pattern:'',family:'',length:0,part:0,offer:'',pickups:Array.from({length:4},()=>({}))}
   layout(r,i%2?'C-C':'CLC',0)
   return r
  })
  for(const row of removed){budget+=row.objects;pool.push(row)}
  for(const row of restored)budget-=row.objects
  confirmed.unshift(...restored)
  stats.substitutions+=restored.length
 }
 function next(previous,origin){
  if(!confirmed.length){
   const first=build()
   confirmed.push(first)
   for(let i=0;i<first.length;i++)confirmed.push(build())
   if(!certify(previous)){
    stats.rejected++
    const key=first.pattern||'ordinary'
    stats.fallbacks[key]=(stats.fallbacks[key]||0)+1
    if(stats.replacements.length<12)stats.replacements.push({seed,index:first.index,due:first.due,key})
    replaceGroup(first)
    if(!certify(previous))throw Error('No safe Lantern Run route at '+first.due)
   }
   for(const row of confirmed)trail(row)
  }
  const row=confirmed.shift()
  row.at-=origin
  if(row.part===1)cleanGroup++
  row.cleanGroup=cleanGroup
  row.cleanEnd=(row.length?row.part===row.length:row.groupEnd)?cleanGroup++:0
  return row
 }
 return {next,recycle:row=>pool.push(row)}
}
