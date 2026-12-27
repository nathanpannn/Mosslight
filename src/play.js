import {clamp,mix,distance,ease,PI,TAU,V,sites,lifts,beacons,summit,nest,destinations} from './land.js'

import {villageOrigin} from './villageMap.js'
import {readWardrobe} from './tailor.js'
import {makePickups} from './pickups.js'
import {choices,actionsForMenu} from './actions.js'
import {atPorch} from './home.js'
import {evolve,cycle} from './weather.js'
import {readClock,selectTime,advanceTime} from './clock.js'
export const radius=.63
export function readProgress(store){
 let save
 try{save=JSON.parse(store?.getItem('mosslight.save.v1'))}catch{}
 const ints=(a,max)=>new Set(Array.isArray(a)?a.filter(i=>Number.isInteger(i)&&i>=0&&i<max):[])
 return {landmark:['village','estate'].includes(save?.landmark)?save.landmark:'meadow',clock:readClock(save,[0,1,2].includes(save?.mode)?save.mode:0),wardrobe:readWardrobe(save?.wardrobe),pending:save?.pending,found:!!save?.found,trail:ints(save?.trail,7),activated:ints(save?.awakened,5),harvested:ints(save?.valley===2?save?.broken:[],4096),seeds:clamp(Math.floor(Number(save?.seeds)||0),0,99999),mode:[0,1,2].includes(save?.mode)?save.mode:0,mute:!!save?.mute}
}
export const home={x:0,z:48,name:'Sunbell Meadow'}
export function makePlay(terrain,items,solids,store,emit=()=>{}){
 const state=readProgress(store),keys=new Set()
 items.forEach((e,i)=>{e.id=i;e.felled=state.harvested.has(i);e.base=terrain.height(e.x,e.z);e.hp=e.max})
 solids.forEach(e=>e.base=terrain.height(e.x,e.z))
 const obstacles=[...items,...solids]
 const p=new V(0,terrain.floor(0,48),48),v=new V()
 const acorns=terrain.routes?Array.from({length:7},(_,i)=>{const v=terrain.routes.at(-1)[8+i*37];return new V(v.x,terrain.height(v.x,v.z),v.z)}):[]
 const g={weather:0,rain:0,wet:0,cloud:0,weatherTime:0,acorns,warpCount:0,rest:false,restTime:0,groupPhoto:0,cheer:0,...state,p,v,terrain,obstacles,items,keys,heading:0,aim:0,pitch:.224,zoom:9.35,time:0,speed:0,grounded:true,swim:false,glide:false,
  swing:0,wave:0,slam:false,grace:.13,launch:0,buffer:0,shake:0,hit:0,wind:0,attention:null,marker:1,focus:1,unlock:false,walk:0,toast:'',toastTime:0,title:'Sunbell Meadow',panel:'',free:false,resetTimer:0,dirty:false,activeLift:-1}
 const drops=g.drops=makePickups(g,state.pending,emit)
 function progress(){
  return {valley:2,landmark:g.landmark,found:g.found,trail:[...g.trail],awakened:[...g.activated],broken:[...g.harvested],pending:drops.serialize(),wardrobe:g.wardrobe,clock:{...g.clock},seeds:g.seeds,mode:g.mode,mute:g.mute}
 }
 function save(){
  try{store?.setItem('mosslight.save.v1',JSON.stringify(progress()))}catch{}
 }
 function message(msg,n=2.35){g.toast=msg;g.toastTime=n}
 function eyeHeight(o){return o.base+o.h}
 function overlap(a,b,r){return (a.x-b.x)**2+(a.z-b.z)**2<r*r}
 function touching(pos,r,exclude=null){
  if(g.village?.route.solid(pos.x,pos.z))return true
  for(let a of obstacles)if(!a.felled&&a!==exclude&&pos.y<eyeHeight(a)-.045&&overlap(pos,a,r+a.r))return true
  return false
 }
 function resolve(lastX,lastZ){
  for(let i=0;i<5;i++){
   let pushed=false
   for(const a of obstacles){
    const rr=a.r+radius
    if(a.felled||Math.abs(a.x-p.x)>rr||Math.abs(a.z-p.z)>rr||p.y>=eyeHeight(a)-.04)continue
    let dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)
    if(d>=rr-.00005)continue
    if(d<1e-6){dx=1;dz=0;d=1}
    const nx=dx/d,nz=dz/d
    p.x=a.x+nx*(rr+.0001);p.z=a.z+nz*(rr+.0001)
    let back=Math.min(0,v.x*nx+v.z*nz);v.x-=nx*back;v.z-=nz*back
    pushed=true
   }
   const r=Math.hypot(p.x,p.z)
   if(r>154){p.x*=154/r;p.z*=154/r}
   if(!pushed)return
  }
  if(touching(p,radius-.015)){p.x=lastX;p.z=lastZ}
 }
 function floorAt(x,z,previous){
  let h=terrain.floor(x,z)
  for(let e of obstacles){
   if(e.felled||previous<eyeHeight(e)-.085||!overlap({x,z},e,e.r+radius))continue
   h=Math.max(h,eyeHeight(e))
  }
  return h
 }
 function search(){
  let nearest=null,score=1e5
  for(const e of items){
   if(e.felled||Math.abs(p.y-e.base)>3.05)continue
   const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz)
   if(d-e.r>3.25)continue
   const angle=(dx*Math.sin(g.heading)+dz*Math.cos(g.heading))/(d||1)
   const priority=g.journal?.enabled&&g.journal.current?.[0]==='farm'&&!g.journal.override&&!g.farm?.pin?g.farm?.task:null
   const rank=d-e.r-.86*angle-(g.farm?.pin===e?20:0)-((priority==='wood'&&e.tree||priority==='bush'&&e.kind==='berry')?8:0)
   if(rank<score){score=rank;nearest=e}
  }
  g.nearGiant=distance(nest,p)<13.6&&p.y>56.5&&p.y<70;g.attention=nearest;g.totem=beacons.findIndex(s=>distance(s,p)<3.45&&Math.abs(terrain.height(s.x,s.z)-p.y)<3.8)
  g.lift=lifts.findIndex(s=>distance(s,p)<3.35&&p.y<terrain.floor(s.x,s.z)+5.2)
 }
 function crack(e,hard=false){
  if(e.felled)return
  e.hp-=hard?3:1;g.shake=hard?.095:.049;g.hit=.21
  emit('chip',e)
  if(e.hp>0){e.recoil=.23;return}
  e.felled=true;g.harvested.add(e.id)
  drops.spawn(e)
  g.journal?.record('smash');emit('smash',e);save()
 }
 function pulse(){
  let count=0
  for(const e of items){
   if(!e.felled&&distance(p,e)-e.r<4.55&&Math.abs(e.base-p.y)<4.7){crack(e,true);count++}
  }
  g.shake=.15;emit('pulse',p)
  if(!count)emit('thud',p)
 }
 function attack(){
  if(g.swing||g.swim||g.slam||g.panel||g.inside||g.farm?.placing)return
  if(!g.grounded){g.glide=false;g.slam=true;g.launch=0;v.y=-24;return}
  search()
  g.swing=.0001;g.strike=g.attention
  if(g.strike)g.heading=Math.atan2(g.strike.x-p.x,g.strike.z-p.z)
 }
 function warp(index){
  if(g.inside)return g.home.leave(true)
  let spot=index<0?home:destinations[index]
  if(!spot||index>=0&&!(index===5?g.found:g.activated.has(index)))return false
  const arrival=spot.z+(index<0?0:2.2)
  p.set(spot.x,terrain.floor(spot.x,arrival),arrival)
  if(touching(p,radius)){
   for(let i=0;i<100;i++){
    const u=spot.x+Math.sin(i*2.4)*Math.sqrt(i)*.6,w=spot.z+Math.cos(i*2.4)*Math.sqrt(i)*.6
    p.set(u,terrain.floor(u,w),w);if(!touching(p,radius))break
   }
  }
  g.greeting=null;g.warpCount++;g.rest=false;g.restTime=0;g.cheer=g.groupPhoto=0;v.set(0,0,0);keys.clear();g.slam=g.swim=g.glide=false;g.grounded=true;g.panel='';g.free=false;g.grace=.125
  g.buffer=g.swing=g.speed=g.aim=g.launch=g.shake=0;g.arm=null;g.airPitch=g.slopePitch=0;g.pitch=index<0?.224:.18;g.heading=index<0?0:PI;g.zoom=index<0?9.35:8.25
  g.activeLift=-1;g.wave=0;search();emit('warp',p);message(spot.name)
  return true
 }
 function select(i){
  if(g.village){
   g.village.tracking=i===7
   if(i===7){
    g.farm.pin=null;g.journal.override=true;g.marker=-1;g.panel=''
    message('Follow the paw prints south to Woodland Village',3)
    return
   }
  }
  if(g.farm)g.farm.pin=null
  if(g.journal)g.journal.override=i>=0&&!(i===5?g.found:g.activated.has(i))
  if(i<0){warp(-1);return}
  if(i===5?g.found:g.activated.has(i)){warp(i);return}
  g.marker=i;g.panel='';message('Following  ·  '+destinations[i].name)
 }
 function regrow(e){
  e.felled=false;e.hp=e.max;e.recoil=0;g.harvested.delete(e.id);emit('restore',e)
 }
 // Stumps use the existing broken-object IDs, including in older saves.
 function stump(at=p,aimed=false){
  let nearest=null,best=Infinity
  for(const id of g.harvested){
   const e=items[id]
   if(!e?.tree||!e.felled||(!aimed&&drops.all.has(id)))continue
   const d=distance(e,at)
   if(d<best&&d<=e.r+(aimed?.55:3.25)){nearest=e;best=d}
  }
  return nearest
 }
 function plantingError(e){
  if(!e?.tree||items[e.id]!==e||!e.felled)return 'Choose a stump'
  if(drops.all.has(e.id))return 'Collect the wood first'
  if(g.inside||g.valley?.zone||g.valley?.flight||g.rest||!g.grounded||g.swim||g.swing||g.slam)return 'Stand on dry ground to replant'
  if(distance(e,p)>7||Math.abs(p.y-e.base)>3.7)return 'Move closer to the stump'
  if(distance(e,p)<=e.r+radius+.43)return 'Step back to give the tree room'
  return g.seeds>=1||g.village?.skills?.master('forestry')?'':'Find 1 spirit seed to replant'
 }
 function replant(e){
  const error=plantingError(e)
  if(error){message(error);return false}
  const ancient=g.village?.skills?.master('forestry')
  if(!ancient)g.seeds--
  g.village?.skills?.earn('forestry',6);regrow(e);g.farm?.highlight(0)
  g.journal?.record('restore');save()
  message(ancient?'Tree replanted · Ancient timber':'Tree replanted   ·   −1 spirit seed')
  return true
 }
 function restore(all=false,treesOnly=false){
  let n=0
  for(const e of items){
   if(!!e.tree===treesOnly&&e.felled&&!drops.all.has(e.id)&&e.kind!=='berry'&&(all||distance(e,p)<11)&&distance(e,p)>e.r+radius+.43){
    regrow(e);n++
   }
  }
  if(n)g.journal?.record('restore')
  message(n?'Regrew '+n+(n===1?' object':' objects'):!treesOnly&&stump()?'Use 1 spirit seed on the stump to replant':'Nothing nearby to regrow')
  if(treesOnly){save();return n}
  save()
 }
 function nextTarget(){
  if(g.activated.has(1)&&!g.found&&g.activated.size<5){g.marker=5;return}
  let near=1e6;g.marker=-1
  beacons.forEach((s,i)=>{let d=distance(s,p);if(!g.activated.has(i)&&d<near){g.marker=i;near=d}})
 }
 if(g.activated.size||g.found)nextTarget()
 function actions(){
  keys.clear();g.panel='actions';g.actionFocus=0
 }
 function action(id){
  if(g.panel&&g.panel!=='actions')return
  if(!g.inside)search()
  const list=id===undefined?choices(g):actionsForMenu(g)
  if(id===undefined)id=list[0]?.id
  if(g.panel==='actions'){keys.clear();g.panel=''}
  if(!id||!list.some(a=>a.id===id))return
  if(id==='book'||id==='companions'||id==='guest')return g.valley.open(id==='guest'?g.valley.near()?.key:id)
  if(id==='bag'||id==='barber'||id==='shop'||id==='craft')return g.satchel?.open(id)
  if(id==='guideFarm'){
   const q=g.farm.lesson().target
   if(q){g.aim=Math.atan2(q.x-p.x,p.z-q.z);g.pitch=.24;g.message('Follow the footprints   ·   '+Math.round(distance(p,q))+' m')}
   return
  }
  if(id==='place')return g.farm.place()
  if(g.farm?.act(id))return
  if(id==='door')return g.inside?g.home.leave():g.home.enter()
  if(id==='tag')return g.home.press('KeyE')
  if(id==='invite'||id==='resume')return g.home.start()
  if(id==='clue')return g.home.hint()
  if(id==='talk')return g.chat(g.neighbor)
  if(id==='replant')return replant(stump())
  if(id==='restore')return restore()
  if(id==='rise'){g.rest=false;g.restTime=0;g.arm=null;g.toastTime=0;return}
  const shortcut={soar:'Space',porch:'KeyI',wind:'KeyQ',pose:'KeyB',view:'KeyZ',map:'KeyM'}[id]
  if(shortcut)return press(shortcut)
  if(id==='giant'){
   if(g.journal)g.journal.override=false
   if(!g.found){g.seeds+=15;g.found=true;save();nextTarget()}
   p.set(nest.x,nest.y,nest.z+7.72);g.warpCount++;g.rest=true;g.restTime=0;g.cheer=1;g.wave=0;g.swing=g.buffer=0;g.v.set(0,0,0);g.speed=0;g.keys.clear()
   g.heading=Math.atan2(nest.x-p.x,nest.z-p.z)
   emit('dream',p);message('A shared dream   ·   Wind call is now free',4)
  }else if(id==='stone'){
   const i=g.totem
   if(!g.activated.has(i)){
    if(g.journal)g.journal.override=false
    g.village?.skills?.earn('exploration',10);g.activated.add(i);g.seeds+=8;g.cheer=1.9;g.wave=.0001;emit('awaken',i);nextTarget();save()
    const next=g.activated.size===5&&g.journal?.guidance()
    message(g.activated.size===5?'All five spirits awake!'+(next?.story?'   ·   '+next.title:''):i===1&&!g.found?'Orchard spirit awake   ·   +8 seeds':sites[i].name+'  ·  Spirit awakened',3.6)
   }else{g.focus=i;g.panel='map';keys.clear()}
  }else if(id==='lift'){
   v.y=g.lift===1?30:27;g.activeLift=g.lift;g.launch=1.9;g.grounded=false;g.slam=false;g.grace=0;g.buffer=0;emit('lift',p)
  }
 }
 function press(key){
  if(g.valley?.press?.(key))return
  if(!g.panel&&!g.farm?.placing&&g.farm&&!g.rest&&!g.free){
   if(/^Digit[1-9]$/.test(key))return g.farm.selectSlot(+key.at(-1)-1)
   if(key==='KeyZ'&&!g.inside)return g.farm.rotate()
  }
  if(g.panel==='satchel'){g.satchel.key(key);return}
  if(!g.panel&&g.farm?.placing){
   if(key==='KeyE')g.farm.place()
   else if(key==='Escape'||key==='Tab'){g.farm.placing=false;keys.clear();g.message('Placement cancelled')}
   return
  }
  if(g.panel==='settings'){if(key==='Escape')g.settings?.close();return}
  if(g.panel==='actions'){
   const list=actionsForMenu(g)
   if(['ArrowUp','KeyW'].includes(key))g.actionFocus=(g.actionFocus+list.length-1)%list.length
   if(['ArrowDown','KeyS'].includes(key))g.actionFocus=(g.actionFocus+1)%list.length
   if(key==='Escape'||key==='Tab'){keys.clear();g.panel='';return}
   if(key==='KeyE'||key==='Enter')action(list[g.actionFocus]?.id)
   return
  }
  if(!g.panel&&key==='Escape'&&g.settings)return g.settings.open()
  if(!g.panel&&key==='Tab'&&actionsForMenu(g).length)return actions()
  if(!g.panel&&key==='KeyE')return action()
  if(g.panel==='map'&&key==='KeyE')key='Enter'
  if(g.greeting&&!['KeyN','KeyE','KeyP','KeyV','KeyT','KeyY'].includes(key)){g.greeting=null;g.arm=null}
  if(key==='KeyK'&&g.journal){g.panel=g.panel==='journal'?'':'journal';keys.clear();return}
  if(g.panel==='journal'&&(key==='Enter'||key==='KeyE')){
   if(g.farm?.pin)g.farm.pin=null
   else if(g.journal.override){g.journal.override=false;if(g.village)g.village.tracking=false}
   else g.journal.toggle()
   g.panel='';keys.clear();return
  }
  if(key==='KeyY'&&!g.panel){cycle(g);g.settings?.weather();return}
  if(g.home?.press(key))return
  if(key==='KeyL'&&g.settings){g.settings.quality();return}
  if(key==='KeyV'){g.mute=!g.mute;save();message(g.mute?'Sounds off':'Sounds on');return}
  if(key==='KeyM'||key==='Escape'||key==='KeyH'){
   const panel=key==='KeyM'?'map':'help'
   if(key==='Escape'&&g.panel||g.panel===panel)g.panel=''
   else{g.panel=panel;g.focus=g.marker<0||g.marker>5?0:g.marker}
   keys.clear();return
  }
  if(g.panel==='map'){
   if(/^Digit[0-7]$/.test(key))select(key==='Digit7'?7:+key.at(-1)-1)
   if(key==='ArrowUp'||key==='KeyW')g.focus=(g.focus+7)%8
   if(key==='ArrowDown'||key==='KeyS')g.focus=(g.focus+1)%8
   if(key==='Enter')select(g.focus===6?-1:g.focus)
   return
  }
  if(key==='KeyX'){if(g.journal)g.journal.override=false;warp(-1);return}
  if(g.panel)return
  if(g.rest&&['KeyE','KeyQ','Space','KeyW','KeyA','KeyS','KeyD','KeyF','Mouse0'].includes(key)){
   g.rest=false;g.restTime=0;g.arm=null;g.toastTime=0
   if(key==='KeyE')return
   if(key==='Space'||key==='KeyQ'){
    g.aim=PI;g.pitch=.19;g.heading=0
    g.journal?.record('soar');g.launch=5.2;g.grounded=false;v.y=32;v.z=7;g.grace=g.buffer=0;emit('lift',p);return
   }
  }
  if(key==='KeyN'&&g.neighbor>=0){g.chat(g.neighbor);return}
  if(key==='KeyB'&&!g.rest){g.groupPhoto=5;g.cheer=1.85;g.wave=.0001;g.heading=-g.aim;g.zoom=7.6;g.pitch=.066;emit('wave',p);return}
  if(key==='KeyG'){if(g.journal)g.journal.override=true;g.marker=5;message(g.found?'Dreaming Peak   ·   M then 6 to travel':'Follow the acorns to Dreaming Peak');return}
  if(key==='Space')g.buffer=.17
  if(key==='KeyF'||key==='Mouse0')attack()
  if(key==='KeyQ'&&g.grounded){
   const cost=g.activated.size===5||g.found?0:5
   if(g.seeds<cost){message('Gather 5 spirit seeds to summon a gust');return}
   g.seeds-=cost;v.y=26;g.launch=3.35;g.grounded=false;g.grace=g.buffer=g.swing=0;emit('lift',p);save()
   message(cost?'Wind call   ·   −5 seeds':'Wind call   ·   Gift of the spirits',1.45)
  }
  if(key==='KeyR')restore()
  if(key==='KeyT'){selectTime(g,(g.mode+1)%3);save();message(['Morning','Apricot dusk','Firefly night'][g.mode])}
  if(key==='KeyC'){g.aim= Math.atan2(Math.sin(g.heading),-Math.cos(g.heading));g.pitch=.151;g.zoom=8.25}
  if(key==='KeyP')g.free=!g.free
 }
 function look(dx,dy){
  if(g.panel||g.rest)return
  if(g.greeting&&(dx||dy)){g.greeting=null;g.arm=null}
  const speed=(g.options?.sensitivity??100)/100
  g.aim=(g.aim+dx*.0039*speed)%TAU;g.pitch=clamp(g.pitch+dy*.0035*speed*(g.options?.invert?-1:1),-.43,1.20)
 }
 function tick(dt){
  if(g.panel)return
  g.time+=dt;advanceTime(g,dt);evolve(g,dt);g.valley?.tick(dt);g.village?.tick(dt)
  if(!g.valley?.zone&&!g.valley?.flight){drops.tick(dt);g.farm?.tick(dt);g.journal?.tick(dt)}
  g.airPitch=mix(g.airPitch||0,g.launch>0||g.glide?.22:0,1-Math.exp(-3.75*dt))
  for(const key of ['toastTime','hit','grace','launch','buffer','cheer','groupPhoto'])g[key]=Math.max(0,g[key]-dt)
  g.shake*=Math.exp(-13*dt)
  if(g.wave>0){g.wave+=dt/1.7;if(g.wave>=1)g.wave=0}
  if(g.rest){g.restTime+=dt;return}
  if(g.swing){
   let old=g.swing;g.swing+=dt/.48
   if(old<.43&&g.swing>=.43){
    if(g.strike&&distance(g.strike,p)-g.strike.r<3.88)crack(g.strike)
    else emit('miss',p)
   }
   if(g.swing>=1){g.swing=0;if((keys.has('KeyF')||keys.has('Mouse0'))&&g.strike&&!g.strike.felled&&g.strike===g.attention)attack()}
  }
  const down=k=>Number(keys.has(k))
  look((down('ArrowRight')-down('ArrowLeft'))*dt*516,(down('ArrowDown')-down('ArrowUp'))*dt*343)
  let dx=down('KeyD')-down('KeyA'),dz=down('KeyS')-down('KeyW')
  const m=Math.max(1,Math.hypot(dx,dz)),c=Math.cos(g.aim),s=Math.sin(g.aim)
  let ux=(c*dx-s*dz)/m,uz=(s*dx+c*dz)/m
  if((dx||dz)&&!(g.swing>0&&g.swing<.55)){
   let turn=Math.atan2(ux,uz)-g.heading
   g.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-17*dt))
   g.wave=0;g.groupPhoto=0
  }
  if(g.valley?.move(dt,ux,uz,down))return
  if(g.inside)return g.home.tick(dt,ux,uz,down('ShiftLeft')||down('ShiftRight'))
  if(g.buffer>0&&(g.grace>0||g.grounded||g.swim)&&!g.slam){
   v.y=g.swim?8.5:10.1;g.buffer=g.grace=0;g.swim=g.grounded=false;emit('jump',p)
  }
  g.glide=!g.grounded&&!g.swim&&!g.slam&&v.y<.45&&(keys.has('Space')||g.launch>.05)
  if(!dx&&!dz&&g.launch>3.35){ux=Math.sin(g.aim);uz=-Math.cos(g.aim)}
  let boost=down('ShiftLeft')||down('ShiftRight')
  let top=g.glide?(g.valley?.done(5)?17:12):g.swim?5:boost?11.6:6.65
  if(g.swing)top*=.48
  if(g.slam)top*=.16
  if(g.glide&&g.village?.skills?.master('exploration'))top*=1.18
  if(g.glide&&g.village?.s.claimed&&g.village.age()>=1)top*=1.18
  if(g.glide&&g.village?.neighbours.bond(5))top*=1.2
  if(!g.glide&&g.village?.farmstead.active(g.swim?'swim':'stride'))top*=g.swim?1.6:1.25
  let friction=1-Math.exp(-(g.grounded?18:g.glide?4:7.3)*dt)
  v.x=mix(v.x,ux*top,friction);v.z=mix(v.z,uz*top,friction)
  const lastX=p.x,lastZ=p.z,lastY=p.y
  // Accelerate along the slope without gaining a large vertical speed
  // just from holding sprint against a steep wall.
  let dxStep=v.x*dt,dzStep=v.z*dt
  if(g.grounded){
   const rise=terrain.floor(p.x+dxStep,p.z+dzStep)-lastY
   const travel=Math.hypot(dxStep,dzStep)
   if(rise>travel*.65&&travel>0&&!g.village?.skills?.master('exploration')){
    const fraction=travel/Math.hypot(travel,rise-travel*.65)
    dxStep*=fraction;dzStep*=fraction
   }
  }
  p.x+=dxStep;p.z+=dzStep;g.village?.route.collide(lastX,lastZ);resolve(lastX,lastZ)
  let ground=floorAt(p.x,p.z,lastY)
  let water=ground<-.53
  if(water)ground=-.57
  v.y=Math.max(g.glide?(g.valley?.done(5)?-1.29:-2.03):g.slam?-37:-28,v.y-(g.slam?62:23.5)*dt)
  p.y+=v.y*dt
  if(p.y<=ground||(g.grounded&&lastY-ground<.19&&v.y<=0)){
   if(!g.grounded&&!g.swim){if(g.slam)pulse();else if(v.y<-5||water)emit(water?'splash':'land',p)}
   if(water&&!g.swim&&g.grounded)emit('splash',p)
   p.y=ground;v.y=0;g.grounded=!water;g.swim=water;g.glide=g.slam=false;g.grace=.125;g.launch=0
  }else{g.grounded=false;g.swim=false}
  if(p.y<terrain.floor(p.x,p.z))p.y=terrain.floor(p.x,p.z)
  g.speed=Math.hypot(lastX-p.x,lastZ-p.z)/dt
  if(g.grounded||g.swim){
   g.walk+=dt*g.speed
   if(g.walk> (g.swim?2.24:2.04)){g.walk=0;emit(g.swim?'splash':'step',p)}
  }
  if(g.speed>1.4&&Math.hypot(p.x,p.z)>153.43&&g.toastTime<=0)message('Valley edge  ·  M for your map')
  if(!Number.isFinite(p.x+p.y+p.z)||p.y<-8)warp(-1)
  if(p.z<-57)for(let i=0;i<acorns.length;i++){
   let a=acorns[i]
   if(g.trail.has(i)||distance(a,p)>2.38||Math.abs(p.y-a.y)>3.1)continue
   g.trail.add(i);g.seeds+=2;g.cheer=1.6;g.marker=5;emit('find',a);save()
   message(g.trail.size===7?'Full satchel   ·   +14 spirit seeds along the trail':'Mountain acorn   '+g.trail.size+' / 7   ·   +2 seeds',1.89)
  }
  g.title='Sunbell Meadow'
  let closest=39
  for(const site of sites){
   const d=distance(site,p);if(d<closest){closest=d;g.title=site.label}
  }
  if(closest===39){
   if(terrain.shore(p.x,p.z)<3.4)g.title=p.z<19?'Mirror Lake':'Willow Brook'
   else if(p.z<-30)g.title='The High Fields'
   else if(p.z>77)g.title='Hilltop Glades'
  }
  if(distance(nest,p)<54)g.title=distance(nest,p)<18?'Dreaming Peak':'Acorn Pass'
  g.village?.route.walk()
  search()
 }
 return Object.assign(g,{actions,attack,tick,look,warp,select,press,search,restore,stump,plantingError,replant,action,save,progress,touching,message})
}

// Solve the four projected edge inequalities at the reveal's final pose.
// Crown positions are local to (villageOrigin.x, villageOrigin.y, z-9).
export function blossomDistance(view,cam){
 const p=cam.projectionMatrix.elements
 if(!view.crownPoints)return 0
 if(view.sx===p[0]&&view.sy===p[5]&&view.cx===p[8]&&view.cy===p[9])return view.extra
 const back=new V(8,11,40),length=back.length()
 back.normalize()
 const right=new V().crossVectors(cam.up,back).normalize()
 const up=new V().crossVectors(back,right),point=new V()
 let extra=0
 for(let i=0;i<view.crownPoints.count;i++){
  point.fromBufferAttribute(view.crownPoints,i);point.y-=15
  const x=p[0]*point.dot(right),y=p[5]*point.dot(up),depth=length-point.dot(back)
  extra=Math.max(extra,Math.abs(x)/Math.max(.01,.9+Math.sign(x)*p[8])-depth,
   Math.abs(y)/Math.max(.01,.9+Math.sign(y)*p[9])-depth)
 }
 view.sx=p[0];view.sy=p[5];view.cx=p[8];view.cy=p[9]
 return view.extra=extra?extra+.002:0
}

// Spring arm with a swept clearance probe. Camera yaw is independent of movement.
export function follow(g,cam,dt,snap=false){
 if(g.blossomView){
  const elapsed=g.time-g.blossomView.start
  if(g.valley.zone==='village'&&elapsed<7&&g.speed<.36){
   const q=Math.min(1,Math.max(0,elapsed/2.7)),f=q*q*(3-2*q)
   const {x,y,z}=villageOrigin
   cam.position.set(x+f*8,y+4+f*22,z+5+f*26)
   const extra=blossomDistance(g.blossomView,cam)*f/Math.hypot(8,11,40)
   if(extra)cam.position.addScaledVector(new V(8,11,40),extra)
   cam.lookAt(x,y+6+f*9,z-9);cam.updateMatrixWorld();g.arm=25;return true
  }
  g.blossomView=null;g.arm=null
 }
 let p=g.p
 if(g.valley?.flight){
  const yaw=g.aim
  cam.position.set(p.x-Math.sin(yaw)*13,p.y+5+g.pitch*7,p.z+Math.cos(yaw)*13)
  cam.lookAt(p.x+Math.sin(yaw)*6,p.y-.6,p.z-Math.cos(yaw)*6);cam.updateMatrixWorld();g.arm=14;return true
 }
 if(g.inside)return g.home.follow(cam,dt,snap)
 if(g.greeting&&g.talkView?.(cam))return true
 if(g.rest){
  const a=.19*Math.sin(g.restTime*.27)+.142
  const d=cam.aspect<1?26:23.4
  cam.position.set(nest.x+Math.sin(a)*d,66.3+.6*Math.cos(g.restTime*.4),nest.z+Math.cos(a)*d)
  cam.lookAt(nest.x,62.26,nest.z+1.13);cam.updateMatrixWorld()
  g.arm=cam.position.distanceTo(p);return true
 }
 let focus=p.clone().add(new V(0,g.swim?1.47:1.91,0))
 const mt=distance(p,nest)
 const uphill=mt<55&&mt>16&&g.grounded?clamp((g.terrain.floor(p.x+Math.sin(g.aim)*3,p.z-Math.cos(g.aim)*3)-p.y)/3,-.86,1.1):0
 const facing=((nest.x-p.x)*Math.sin(g.aim)-(nest.z-p.z)*Math.cos(g.aim))/(mt||1)
 const approach=ease(21,13,mt)*ease(.4,.91,facing)*ease(65,59,p.y)
 const tilt=-.14*approach-.39*uphill
 focus.y+=2.7*approach
 g.slopePitch=mix(g.slopePitch||0,tilt,snap?1:1-Math.exp(-4*dt))
 // Phone controls keep the wider sight line to the paw trail. Desktop movement
 // and the clearance probe share the same axis, even during guided quests.
 const guiding=!g.farm?.placing&&g.options?.footprints&&!g.free&&!g.groupPhoto&&!g.swim&&!g.glide&&mt>17&&(g.journal?.current||g.journal?.override)
 const side=g.stick&&guiding?.255*clamp((cam.aspect-.67)/.86,0,1)*clamp(g.options.fov/54,.8,1)*clamp((g.zoom-4)/4,0,1):0
 g.shoulder=g.stick?mix(g.shoulder||0,side,snap?1:1-Math.exp(-5*dt)):0
 const gardenView=!g.valley?.step()&&guiding&&g.journal?.enabled&&g.farm?.task&&!g.journal.override&&!g.farm.pin
 const detail=gardenView?(g.farm.task==='fence'?g.farm.nearby():g.journal.destination()):null
 const close=detail?ease(6,2.4,distance(detail,p)):0
 const aim=detail?((detail.x-p.x)*Math.sin(g.aim)-(detail.z-p.z)*Math.cos(g.aim))/Math.max(.1,distance(p,detail)):0
 const lift=close*ease(.35,.92,aim)*Math.max(0,.64-g.pitch)
 g.gardenPitch=mix(g.gardenPitch||0,lift,snap?1:1-Math.exp(-4*dt))
 // A little more headroom for the skyline at walking height. Ease away
 // when looking at the ground or framing a close-up. Use the same arm for
 // the collision probe and final camera and keep the horizontal aim intact.
 const framing=g.options?.quality==='anime'&&!g.free&&!g.farm?.placing&&!g.groupPhoto&&!g.swim&&!g.glide?
  ease(4.8,8.1,g.zoom)*ease(.6,.23,g.pitch)*ease(-.34,-.03,g.pitch)*(1-approach)*(1-close):0
 focus.y+=.33*framing
 const pitch=g.farm?.placing?.67:clamp(g.pitch+(g.airPitch||0)+g.slopePitch+g.gardenPitch-.113*framing,-.56,1.24),boom=g.aim+g.shoulder
 const arm=new V(-Math.sin(boom)*Math.cos(pitch),Math.sin(pitch),Math.cos(boom)*Math.cos(pitch))
 let len=g.zoom+.45*framing+(g.glide?1.7:0)+approach*2.84,safe=len
 const horiz=arm.x**2+arm.z**2
 for(const a of g.obstacles){
  if(a.felled||Math.abs(a.x-focus.x)>len+a.r||Math.abs(a.z-focus.z)>len+a.r)continue
  let dx=a.x-focus.x,dz=a.z-focus.z,t=(arm.x*dx+arm.z*dz)/horiz
  if(t<0)continue
  let disc=(a.r+.38)**2-(dx*dx+dz*dz-t*t*horiz);if(disc<0)continue
  let entry=t-Math.sqrt(disc/horiz)
  if(entry<safe&&focus.y+arm.y*entry<a.base+a.h+.35)safe=Math.max(.35,entry)
 }
 for(let k=.3;k<safe;k+=.28){
  const x=focus.x+k*arm.x,z=focus.z+k*arm.z,y=focus.y+k*arm.y
  if(y<Math.max(.26,g.terrain.floor(x,z)+.37)){safe=Math.max(.4,k-.32);break}
 }
 if(snap||g.arm==null)g.arm=safe
 g.arm=Math.min(safe,mix(g.arm,safe,1-Math.exp(-8*dt)))
 cam.position.copy(focus).addScaledVector(arm,g.arm)
 cam.position.y=Math.max(cam.position.y,g.terrain.floor(cam.position.x,cam.position.z)+.23,.25)
 const kick=g.options?.shake===false?0:g.shake
 cam.rotation.set(-pitch+kick*.34*Math.sin(g.time*97),-g.aim+kick*.29*Math.cos(g.time*71),0,'YXZ')
 cam.updateMatrixWorld()
 return g.arm>1.96
}
