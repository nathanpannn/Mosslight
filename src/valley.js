import {zoneStride,zoneLimits} from './zoneMotion.js'
import {nextStory} from './storyGuide.js'
import {areas,people,sites,stories,work,finale,resources} from './stories.js'
import {V,clamp,distance} from './land.js'
const id='mosslight.valley.v1'
const gate={bath:'bathgate',cottage:'cabin',deep:'dive',castle:'castleGate',rose:'castleGate',ice:'castleGate',sun:'castleGate'}
export const realms=['rose','ice','sun']
const num=(n,max=999999)=>Number.isSafeInteger(n)?clamp(n,0,max):0
export function makeValley(g,store){
 let raw
 try{raw=JSON.parse(store?.getItem(id))}catch{}
 const bag=Object.fromEntries(Object.keys(resources).map(k=>[k,num(raw?.bag?.[k])]))
 const state={
  village:raw?.village,
  steps:stories.map((s,i)=>num(raw?.steps?.[i],s.length)),bag,
  gifts:people.map((_,i)=>num(raw?.gifts?.[i],3)),festival:!!raw?.festival,
  active:Number.isInteger(raw?.active)?clamp(raw.active,-1,6):-1,
  company:['roam','follow','hidden'].includes(raw?.company)?raw.company:'roam',
  outfit:num(raw?.outfit,3),hat:!!raw?.hat,sash:!!raw?.sash,decor:num(raw?.decor,3),
  mint:num(raw?.mint,Date.now()+10000),income:Number.isFinite(raw?.income)?clamp(raw.income,0,90):0,gold:!!raw?.gold,
  light:!!raw?.light,festivalCount:num(raw?.festivalCount),choice:num(raw?.choice,2)
 }
 const {steps,gifts}=state,points={},pos=new V(),floor=(x,z)=>g.terrain.floor(x,z)
 const v=g.valley={state,points,pos,zone:'',flight:'',alt:0,ring:0,rings:[],bag,steps}
 const done=i=>steps[i]===stories[i]?.length
 const ready=()=>stories.every((_,i)=>done(i))
 const step=(i=state.active)=>i===6?ready()&&!state.festival?finale:null:stories[i]?.[steps[i]]
 const friends=i=>done(i)?5:Math.min(4,1+Math.ceil((steps[i]||0)*3/stories[i].length)+gifts[i])
 const unlocked=()=>!!(g.home.game.best||g.home.game.state==='won'||g.journal.marks.has('seek'))
 const company=()=>unlocked()?state.company:'roam'
 if(!step())state.active=-1
 function save(){try{store?.setItem(id,JSON.stringify(state))}catch{}}
 function setCompany(value){
  if(!unlocked()||!['roam','hidden','follow'].includes(value))return
  state.company=value;g.greeting=null;g.neighbor=-1;save()
 }
 function track(i){
  g.village?.guardian?.clear()
  if(g.village)g.village.tracking=false
  state.active=step(i)?i:-1
  g.journal.override=false;g.farm.pin=null
  if(!g.journal.enabled)g.journal.toggle()
  save()
 }
 function safe(x,z,r=.7,max=160){
  for(let i=0;i<max;i++){
   const a=i*2.4,d=i===0?0:.43*Math.sqrt(i)
   const u=x+Math.sin(a)*d,w=z+Math.cos(a)*d,y=floor(u,w)
   if(y>-.46&&Math.hypot(u,w)<153.8&&!g.touching({x:u,y,z:w},r))return new V(u,y,w)
  }
 }
 const buildings=[]
 for(const [x,z,r,h,owner] of [[48,73,3.95,10,-1],[-75,47,3.5,6,1],[92,69,3.2,5,3]]){
  const obj={x,z,r,h,owner,base:floor(x,z),building:true}
  buildings.push(obj);g.obstacles.push(obj)
 }
 const castleHull={x:-39,z:79,r:4.36,h:11.4,base:floor(-39,79),building:true}
 v.castle=castleHull;v.march=0
 g.obstacles.push(castleHull)
 const sync=()=>{buildings[1].felled=steps[1]<4;buildings[2].felled=steps[3]<4}
 sync()
 for(const [key,[x,z,name,area='']] of Object.entries(sites)){
  const q=area?new V(x,0,z):safe(x,z,.64)||new V(x,floor(x,z),z)
  points[key]={key,name,area,x:q.x,y:q.y,z:q.z,home:q}
 }
 const districts=[['bathgate',18,'Lantern Village'],['noface',8,'Vermilion Bridge'],['cabin',17,'Mistwood Forest'],['haku',15,'Whispering River'],['stall',15,'Flower Valley'],['castleGate',19,'Wandering Highlands']]
 v.district=()=>districts.find(([key,r])=>distance(points[key].home,g.p)<r)?.[2]
 const peopleKeys=['chihiro','noface','haku','sophie','calcifer','howl']
 const zones={bathgate:'bath',cabin:'cottage',dive:'deep',castleGate:'castle'}
 function available(k){
  if((k==='calcifer'||k==='howl')&&g.village?.walks?.reserved===peopleKeys.indexOf(k))return false
  if(k==='patient')return steps[0]<7
  if(k==='peak')return ready()&&(!state.festival||v.arrived===points.peak&&g.time<v.arriveUntil+20)
  if(k==='cabin')return steps[1]>=3
  if(k==='market')return done(0)
  if(k==='dive')return steps[2]>=2
  if(k==='stall')return steps[3]>=3
  return true
 }
 function goal(i=state.active){
  if(i<0&&g.journal?.enabled&&!g.journal.override&&!g.farm?.pin&&!g.village?.s?.guardian?.trail)i=nextStory(g)
  const q=points[step(i)?.[0]]
  if(!q)return
  if(q.area===v.zone)return q
  if(!v.zone)return points[gate[q.area]]
  if(v.zone==='castle'&&realms.includes(q.area))return points.portal
  if(v.zone==='castle')return points.exit
 }
 function near(){
  if(v.zone==='sanctuary')return g.village.sanctuaries.near()
  if(v.zone==='expedition')return g.village.journeys.near()
  if(v.zone==='estate')return g.village.estate.near()
  if(v.zone==='dwelling')return g.village.dwelling.near()
  if(v.zone==='loft')return pos.z< -1.42?{key:'read',name:'Read the tree’s story',x:0,z:-3}:null
  if(v.zone==='village')return g.village.near()
  if(v.zone==='castle'&&g.village?.social?.hearth()&&g.village.s.social.shared!==g.village.social.current.round)
   return {...points.calcifer,key:'field:social:meet',name:'Share hearth supper'}
  if(g.inside||v.flight||g.free||g.rest||g.farm.placing)return
  if(!v.zone&&g.village?.walks?.outside())return g.village.walks.target()
  let win,rank=Infinity
  const p=v.zone?pos:g.p,priority=goal()
  for(const q of Object.values(points)){
   if(q.area!==v.zone||!available(q.key)||Math.abs(q.y-p.y)>3.7)continue
   const d=distance(p,q)
   if(d>(v.zone?2.65:3.2))continue
   const score=d-(q===priority?1.2:0)-(q===v.arrived&&g.time<v.arriveUntil?4:0)
   if(score<rank){rank=score;win=q}
  }
  if(!v.zone&&g.village)for(const e of g.village.extras){
   const q=e.outside?.()
   if(q&&distance(p,q)<rank){win=q;rank=distance(p,q)}
  }
  return win||g.village?.forest.near()
 }
 function count(k){return k==='wood'?g.farm.wood:k==='fruit'?g.farm.fruit.reduce((a,b)=>a+b,0):bag[k]}
 const missing=cost=>Object.keys(cost||{}).find(k=>count(k)<cost[k])
 // Preflight both sides before advancing a receipt, cooldown or stamp.
 // Fruit is distributed across three independently capped varieties.
 function roomFor(cost,reward){
  for(const [key,n] of Object.entries(reward||{})){
   const cap=key==='wood'?99999:key==='fruit'?3*99999:999999
   if(count(key)-(cost?.[key]||0)+n<=cap)continue
   const message='Make room for '+n+' · '+resources[key]+'.'
   if(g.village)g.village.notice=message
   g.message?.(message)
   return false
  }
  return true
 }
 function pay(cost,reward){
  if(missing(cost)||cost&&!roomFor(cost,reward))return false
  let farm=false
  for(const [recipe,sign] of [[cost,-1],[reward,1]])for(const [k,n]of Object.entries(recipe||{})){
   if(k==='wood'){g.farm.wood=Math.min(99999,g.farm.wood+n*sign);farm=true}
   else if(k==='fruit'){
    let left=n
    for(let i=0;left&&i<3;i++){
     const amt=sign>0?Math.min(left,99999-g.farm.fruit[i]):Math.min(left,g.farm.fruit[i])
     g.farm.fruit[i]+=amt*sign;left-=amt
    }
    farm=true
   }else bag[k]=Math.min(999999,bag[k]+sign*n)
  }
  if(farm)g.farm.change()
  save();return true
 }
 function giftOffer(i){
  if(!people[i]||!steps[i])return null
  const n=g.village?.neighbours,d=state.village?.neighbours?.[i]
  if(done(i)&&n&&n.home(i)>=0&&d.xp<20){
   return {resident:true,xp:Math.min(2,20-d.xp),coins:1,used:d.given===n.day()}
  }
  return {resident:false,xp:0,coins:2,used:gifts[i]>=3}
 }
 function gift(i){
  const offer=giftOffer(i)
  if(!offer||offer.used)return false
  if(offer.resident)return g.village.neighbours.help(i,'gift')
  if(!roomFor({},{coin:2}))return false
  if(!steps[i]||gifts[i]>=3||!pay({[people[i].gift]:1},{coin:2}))return false
  gifts[i]++;save();return true
 }
 function reset(){
  g.walkSeat=null;g.seat=null;g.greeting=null;g.rest=g.free=g.swim=g.glide=g.slam=false;g.grounded=true;g.v.set(0,0,0)
  g.keys.clear();g.arm=null;g.aim=g.launch=g.speed=g.swing=g.buffer=g.shake=g.groupPhoto=0;g.pitch=.20;g.heading=Math.PI
  g.warpCount++;g.activeLift=-1;g.neighbor=-1;g.farm.pin=null
 }
 function land(x,z){
  const q=safe(x,z,.69,500)||safe(0,48,.7,500)
  if(!q)return false
  reset();v.zone=v.flight='';g.p.copy(q);g.search();return true
 }
 function go(q){
  if(!q||g.inside)return false
  if(q.area)return enter(q.area,q)
  let best=-Infinity,target
  // Frame both characters side by side. Test the full camera boom before
  // choosing which side of the visitor the player should arrive on.
  const castle=q.key==='castleGate',walk=q.key==='field:walks:meet'
  for(let j=0;j<20;j++){
   const a=j*Math.PI/10,x=q.x+Math.sin(a)*2.41,z=q.z+Math.cos(a)*2.41,u=safe(x,z,.73,1)
   if(!u||Math.abs(u.y-q.y)>2.6||walk&&u.y<.24)continue
   for(const sign of walk?[0]:[-1,1]){
    const aim=-a+sign*.85
    let len=0
    for(;len<(castle?11:walk?9:7);len+=.44){
     const x=u.x-Math.sin(aim)*len,z=u.z+Math.cos(aim)*len,y=u.y+1.9+(castle?-.105:.235)*len
     if(floor(x,z)>y-.4||g.touching({x,z,y},.53))break
    }
    const score=len*3+Math.cos(a)*.74+Math.cos(aim)*(walk?6:1.2)-1.8*Math.abs(q.y-u.y)
    if(score>best){best=score;target={u,aim}}
   }
  }
  if(!land(target?.u.x??q.x,target?.u.z??q.z))return false
  g.aim=target?.aim||0;g.heading=Math.atan2(q.x-g.p.x,q.z-g.p.z)
  g.zoom=7.3;g.pitch=.236;g.toastTime=0
  if(walk){g.aim=Math.atan2(q.x-g.p.x,g.p.z-q.z);g.pitch=.33;g.zoom=9.6}
  if(q.key==='peak'){g.aim=0;g.pitch=-.13;g.zoom=10}
  if(castle){g.pitch=-.105;g.zoom=10.8}
  v.arrived=q;v.arriveUntil=g.time+2
  return true
 }
 function enter(area,q){
  if(!areas[area]||g.inside)return false
  reset();v.flight='';v.zone=area
  pos.set(q?.x||0,0,q?Math.min(8.6,q.z+1.95):area==='castle'?5.85:area==='bath'?4.45:area==='cottage'?3.78:5)
  // Stand alongside the hearth so a tall hat cannot cover Calcifer.
  if(q?.key==='calcifer'){pos.x+=2.06;pos.z=q.z+1.15}
  if(blocked(pos.x,pos.z)){
   for(let i=1;i<=150;i++){
    const x=pos.x+.2*Math.sqrt(i)*Math.cos(2.4*i),z=pos.z+.2*Math.sqrt(i)*Math.sin(2.4*i)
    if(Math.abs(x)>(area==='castle'?11.4:7.2)||Math.abs(z)>(area==='castle'?8.9:6.5)||blocked(x,z))continue
    pos.set(x,0,z);break
   }
  }
  v.arrived=q;v.arriveUntil=g.time+1.6
  g.message(areas[area]);return true
 }
 function leave(){
  if(v.zone==='sanctuary')return g.village.sanctuaries.leave()
  if(v.zone==='dwelling')return g.village.dwelling.leave()
  if(v.zone==='village'&&g.village.route.mapped)return g.village.route.exit()
  if(v.zone==='loft'){g.village.enter();pos.set(0,0,-5.7);return true}
  if(realms.includes(v.zone))return enter('castle',points.portal)
  return land(g.p.x,g.p.z)
 }
 function visit(i){
  track(i)
  const dest=points[step(i)?.[0]||peopleKeys[i]]
  return go(dest.area!==v.zone&&dest.area?points[gate[dest.area]]:dest)
 }
 function complete(act,option=0,repeat=false){
  if(!act||!repeat&&step()!==act)return false
  v.arrived=null
  const [key,title,,mode,cost,reward]=act
  if(repeat&&!work[key]||mode==='harvest'&&Date.now()<state.mint)return false
  if(mode!=='soar'&&(points[key]?.area!==v.zone||distance(v.zone?pos:g.p,points[key])>3.35))return false
  const prize=mode==='giftChoice'&&option?{coin:3}:reward
  if(!roomFor(cost,prize)||!pay(cost,prize))return false
  if(repeat){g.message(title+'  ·  Stored in your pack');return true}
  if(mode==='grow')state.mint=Date.now()+6000
  if(mode==='dye'){state.outfit=option+1;state.hat=true}
  if(mode==='giftChoice')state.gold=!!option
  if(mode==='shelter')state.choice=option
  const i=state.active
  if(i===6){
   if(!g.found){g.found=true;g.seeds=(g.seeds||0)+15;g.journal.record?.('dream')}
   state.festival=true;state.festivalCount++;state.active=-1;g.mode=2;if(g.journal.enabled)g.village?.guardian?.pin('goal0');g.save()
   g.message('The Great Awakening   ·   The valley remembers',6)
  }else{
   steps[i]++;sync()
   if(mode==='repair'&&g.touching(g.p,.63)&&!v.zone)land(g.p.x,g.p.z)
   if(done(i)){
    bag.coin+=8;if(i===0)state.sash=true
    if(i===4){state.light=true;v.march=0}
    state.active=ready()?6:-1
    g.message(people[i].name+'   ·   Best friends!   +8 coins',4)
   }else g.message('Next   ·   '+step()[1],3.5)
  }
  g.cheer=1.9;g.wave=.001;save();return true
 }
 function fly(kind){
  if(g.inside||v.zone||kind==='dragon'&&!done(2)||kind==='storm'&&step()?.[3]!=='soar')return
  reset();v.flight=kind;v.alt=18;g.p.y=Math.max(0,floor(g.p.x,g.p.z))+v.alt;g.grounded=false
  v.ring=0;v.rings=[]
  if(kind==='storm'){
   g.aim=Math.PI;g.heading=0
   for(let j=1;j<=5;j++){
    const z=g.p.z+j*17,x=g.p.x+3*Math.sin(j*1.5)
    v.rings.push(new V(x,Math.max(0,floor(x,z))+18,z))
   }
  }
 }
 function blocked(x,z){
  if(v.zone==='sanctuary')return Math.hypot(x,z)>6.48
  if(v.zone==='estate')return g.village.estate.blocked(x,z)
  if(v.zone==='dwelling')return g.village.dwelling.blocked(x,z)
  if(v.zone==='loft')return Math.hypot(x,z)>6.55||z< -3.47
  if(g.village?.forest.room())return Math.hypot(x,z)>6.94
  if(v.zone==='village')return g.village.blocked(x,z)
  const hit=(u,w,rx,rz)=>Math.abs(x-u)<rx&&Math.abs(z-w)<rz
  if(v.zone==='castle'){
   if(Math.abs(Math.abs(x)-1.15)<.52&&z>8.72)return true
   if(Math.abs(x)>10.13&&Math.abs(z-Math.round(z/2.72)*2.72)<.99&&Math.abs(z)<6.52)return true
   if(z< -7.73||hit(-8,-6.1,2.38,.9)||hit(0,-5,1.52,1.03))return true
   for(const side of [-1,1]){
    if(hit(side*8,7.43,1.92,1))return true
    if(hit(side*4,6.92,.52,2.14)||hit(side*4,-6.92,.52,2.14))return true
   }
   for(let j=0;j<state.decor;j++)if(hit(5.77+j*1.84,1.44,.89,.69))return true
  }
  if((v.zone==='bath'||v.zone==='cottage')&&(z< -5.51||Math.abs(z)>4.77&&Math.abs(x)<.55))return true
  if(v.zone==='bath'&&z>4.64)return true
  if(['bath','cottage'].includes(v.zone)&&Math.abs(x)>6.06&&Math.abs(z-Math.round(z/2.72)*2.72)<.99)return true
  if(v.zone==='cottage'&&z< -3.92&&(Math.abs(x-3.55)<1.69||Math.abs(x+3.7)<1.53))return true
  if(realms.includes(v.zone)||v.zone==='sky'||v.zone==='deep'){
   if(z< -5.57&&[-6.53,0,6.53].some(n=>Math.abs(x-n)<.84))return true
   if(v.zone==='sky'&&hit(1,-5.41,.86,.86))return true
   if(v.zone==='rose'&&Math.abs(x)>5.92&&Math.abs(z+3)<.75)return true
  }
  for(const q of Object.values(points)){
   if(q.area!==v.zone||['porch','exit'].includes(q.key)||q.key==='patient'&&steps[0]>=7)continue
   if(['bed','kitchen','reception','meal','basin'].includes(q.key)){
    if(hit(q.x,q.z,1.85,q.key==='bed'?1.54:1.17))return true
   }else if(['loom','portal','red','blue','amber'].includes(q.key)){
    if(hit(q.x,q.z,1.61,.666))return true
   }else if(Math.hypot(x-q.x,z-q.z)<.91)return true
  }
  return false
 }
 function move(dt,x,z,down){
  if(v.zone==='expedition')return g.village.journeys.move(dt,down)
  if(v.zone==='village'&&g.village.route.mapped)return false
  if(v.zone){
   const [r,d]=zoneLimits(v.zone)
   const dx=down('KeyD')-down('KeyA'),dz=down('KeyS')-down('KeyW'),m=Math.max(1,Math.hypot(dx,dz))
   g.aim=0
   const stride=zoneStride(g,down('ShiftLeft'))
   const nx=clamp(pos.x+dx/m*dt*stride,-r,r),nz=clamp(pos.z+dz/m*dt*stride,-d,d)
   const prevX=pos.x,prevZ=pos.z
   if(!blocked(nx,pos.z))pos.x=nx
   if(!blocked(pos.x,nz))pos.z=nz
   if(v.zone==='dwelling'&&dz>0&&nz>=4.62&&Math.abs(pos.x)<1.22){
    g.village.dwelling.leave();return true
   }
   g.speed=Math.hypot(pos.x-prevX,pos.z-prevZ)/dt;g.swim=v.zone==='deep'
   return true
  }
  if(!v.flight)return false
  const p=g.p
  v.alt=clamp(v.alt+dt*12*(down('Space')-down('ShiftLeft')),13,46)
  const speed=v.flight==='storm'?13:21
  p.x+=x*dt*speed;p.z+=z*dt*speed
  const limit=Math.max(1,Math.hypot(p.x,p.z)/151)
  p.x/=limit;p.z/=limit
  const base=Math.max(0,floor(p.x,p.z))
  p.y=Math.max(base+11,p.y+(base+v.alt-p.y)*(1-Math.exp(-dt*5)))
  g.speed=0
  if(v.flight==='storm'){
   const dest=v.rings[v.ring]
   if(distance(p,dest)<5.4&&Math.abs(p.y-dest.y)<7){
    if(++v.ring===v.rings.length){
     complete(step());land(p.x,p.z);g.message('Five feathers! Return to Howl in the castle.',4)
    }
   }
  }
  return true
 }
 function march(dt){
  const c=castleHull
  const a=v.march+dt*(done(4)?.115:.038)
  const f=(1-Math.cos(a))*.5
  const x=-39+(done(4)?3.5*Math.min(f*2.85,1):1.4)*f**.24
  const z=79-(done(4)?22:2.3)*f
  // Stop before reaching the player or anything they built, keeping the
  // boarding bell available regardless of the castle's current position.
  const dst={x,z}
  const ahead=distance(g.p,dst)
  if(ahead<5.49&&ahead<distance(c,g.p)&&g.p.y<c.base+c.h)return
  if(g.farm.beds.some(b=>distance(dst,b)<6&&distance(dst,b)<distance(c,b)))return
  if(g.farm.pieces?.some(b=>distance(dst,b)<5.41&&distance(dst,b)<distance(c,b)))return
  v.march=a;c.x=x;c.z=z;c.base=floor(x,z)
 }
 let last=-1
 function tick(dt){
  if(!v.zone&&!g.inside&&dt>0)march(dt)
  if(done(0)){
   state.income+=dt
   if(state.income>=90){state.income=0;bag.coin=Math.min(999999,bag.coin+2);save();g.message('Bathhouse guests left 2 spirit coins')}
  }
  const period=Math.floor(g.time/12)+g.mode*5000
  if(last===period)return
  last=period
  for(const [i,key]of peopleKeys.entries()){
   const q=points[key],home=q.home
   if(q.outing||i===4||q.area===v.zone&&distance(q,v.zone?pos:g.p)<4.2)continue
   let at=home
   if(i===0&&g.mode===1)at=points.mint.home
   if(i===2&&g.mode===1&&done(2))at=points.fish.home
   if(i===3&&g.mode===1&&done(3))at=points.flowers.home
   if(i===1&&done(1))at=g.mode===1&&g.farm.beds.length?g.farm.beds[0]:points.cabin.home
   const a=period*2.1+i*3,dx=1.8*Math.cos(a),dz=1.5*Math.sin(a)
   const dest=q.area?new V(at.x+dx*.48,0,at.z+dz*.49):safe(at.x+dx,at.z+dz,.48,22)||home
   q.x=dest.x;q.z=dest.z;q.y=dest.y
  }
 }
 Object.assign(v,{safe,sync,blocked,buildings,peopleKeys,zones,unlocked,company,setCompany,step,done,ready,track,goal,near,visit,go,enter,leave,land,fly,move,tick,save,friends,count,missing,roomFor,pay,gift,giftOffer,complete})
 tick(0)
 return v
}
