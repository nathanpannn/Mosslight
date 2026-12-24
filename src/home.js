import {clamp,distance,V,PI,ease} from './land.js'

const floorHeight=4.8,body=.69
const touch=(x,z,b,r)=>Math.max(0,Math.abs(x-b.x)-b.w*.5)**2+Math.max(0,Math.abs(z-b.z)-b.d*.5)**2<r*r
const roomAt=(rooms,x,z,level)=>rooms.find(r=>r.level===level&&Math.abs(r.x-x)<=r.w/2+.01&&Math.abs(r.z-z)<=r.d/2+.01)
export function atPorch(g){
 return Math.abs(g.p.x-73)<2.65&&g.p.z>=26.6&&g.p.z<30.96&&g.grounded&&g.p.y<g.terrain.floor(73,30)+2
}
export function connectHouse(g,house,store,fx=()=>{}){
 const {rooms,blocks,stairs:s,hides}=house,{p,v,keys}=g
 const floorBlocks=[0,1].map(l=>blocks.filter(b=>b.level===l))
 let best=0
 try{best=clamp(Number(store?.getItem('mosslight.seek.seconds'))||0,0,36000)}catch{}
 const game={state:'ready',elapsed:0,count:0,left:0,clue:0,best,targets:[],round:0}
 const home={...house,game,level:0,stairsNow:false,plan:0,visited:new Set(),first:false}
 g.inside=false;g.home=home
 const within=(x,z)=>Math.abs(x-s.x)<s.w/2&&z<s.z0&&z>s.z1
 const height=(x,z,level)=>within(x,z)?floorHeight*clamp((s.z0-z+.16)/(s.z0-s.z1),0,1):floorHeight*level
 function canStand(x,z,level,r=body){
  if(Math.abs(x)>17.84-r||Math.abs(z)>12.84-r)return false
  if(within(x,z)&&Math.abs(x-s.x)>s.w/2-r-.075)return false
  return !floorBlocks[level].some(b=>touch(x,z,b,r))
 }
 function where(){
  home.stairsNow=within(p.x,p.z)
  home.level=Number(p.y>=floorHeight/2)
  const r=roomAt(rooms,p.x,p.z,home.level)
  g.title=home.stairsNow?'Staircase':r?.name??(home.level?'Upper Landing':'Stair Hall')
  if(r&&!home.stairsNow)home.visited.add(r.name)
  home.exit=!home.level&&Math.abs(p.x)<2.1&&p.z>=10.8
 }
 function reset(){
  v.set(0,0,0);keys.clear();g.panel='';g.greeting=null;g.grounded=true;g.free=g.glide=g.swim=g.slam=g.rest=false
  g.speed=g.groupPhoto=g.cheer=g.wave=g.swing=g.launch=g.airPitch=g.slopePitch=g.shake=g.walk=g.buffer=0
  g.activeLift=-1;g.arm=null;g.grace=.125;g.strike=null;g.warpCount++
 }
 function enter(){
  reset();g.inside=true;home.first=false
  p.set(house.start.x,0,house.start.z);g.zoom=5.5;g.pitch=.17;g.heading=PI;g.aim=0
  where();g.journal?.record('enter');g.message('Orchard House   ·   E   Hide and seek',2.7)
  fx('warp')
 }
 function leave(meadow=false){
  reset();g.inside=false
  if(game.state==='won')game.targets=[]
  if(meadow)return g.warp(-1)
  p.set(73,g.terrain.floor(73,29.83),29.83)
  g.heading=0;g.aim=0;g.zoom=7.8;g.pitch=.056;g.title='Orchard House'
  g.search();g.message('Orchard House   ·   Front porch',1.7);fx('warp')
 }
 function start(){
  if(!g.inside)enter()
  if(game.state==='count'||game.state==='seek'){hint();return}
  const previous=game.targets
  let flip=game.round%2
  game.targets=[0,1].map(i=>{
   const level=Number(i!==flip)
   const choices=hides.filter(h=>h.level===level&&previous.every(a=>a.x!==h.x||a.z!==h.z||a.level!==level))
   const h=choices[Math.floor(Math.random()*choices.length)]
   return {...h,room:roomAt(rooms,h.x,h.z,h.level)?.name||h.name,who:i?'White Totoro':'Blue Totoro',found:false}
  })
  Object.assign(game,{state:'count',count:0,elapsed:0,clue:0,left:3,round:game.round+1})
  g.journal?.record('meet');keys.clear();v.set(0,0,0);g.speed=g.toastTime=0;g.free=false;g.wave=.001;fx('wave')
 }
 function nearest(){
  return game.targets.filter(h=>!h.found).sort((a,b)=>(distance(p,a)+26*Math.abs(a.level-home.level))-(distance(p,b)+26*Math.abs(b.level-home.level)))[0]
 }
 function hint(){
  if(game.state!=='seek')return
  game.clue=10;fx('find')
  const h=nearest()
  if(g.options?.footprints)home.faceClue?.(h)
  g.message((h.level?'Upstairs':'Downstairs')+'   ·   '+h.room+'   ·   '+h.name,4)
 }
 function canTag(){
  if(game.state!=='seek'||home.stairsNow)return
  const h=nearest()
  if(!h||h.level!==home.level||distance(h,p)>2.46)return
  // Sample the line between the two bodies so one can't tag through a partition.
  for(let i=1;i<14;i++){
   const x=p.x+(h.x-p.x)*i/14,z=p.z+(h.z-p.z)*i/14
   if(floorBlocks[home.level].some(b=>b.h>.68&&touch(x,z,b,.045)))return
  }
  return h
 }
 function tag(h){
  h.found=true;game.clue=0;game.count++;g.wave=.001;g.cheer=1.4
  if(game.count===2){
   game.state='won';g.journal?.record('seek');g.seeds+=12;g.save();fx('dream')
   const win=!game.best||game.elapsed<game.best
   if(win){
    game.best=game.elapsed
    try{store?.setItem('mosslight.seek.seconds',String(game.best))}catch{}
   }
   g.message('Both found!   '+game.elapsed.toFixed(1)+' s'+(win?'   ·   New best!':'')+'   ·   +12 seeds   ·   U  Companions',5)
  }else{fx('find');g.message(h.who+' found!   ·   One more to go',2.6)}
 }
 function press(k){
  if(k==='KeyI'){if(g.inside)leave();else enter();return true}
  if(!g.panel&&k==='KeyJ'){start();return true}
  if(!g.inside)return false
  if(k==='KeyX'){leave(true);return true}
  if(k==='KeyM'&&g.panel!=='map')home.plan=home.level
  if(g.panel==='map'&&k!=='KeyK'&&!['KeyM','KeyH','Escape','KeyV'].includes(k)){
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','Digit1','Digit2'].includes(k)){
    home.plan=k==='Digit1'?0:k==='Digit2'?1:1-home.plan
   }
   return true
  }
  if(g.panel||['KeyH','Escape','KeyM','KeyV','KeyT','KeyP','KeyK'].includes(k))return false
  if(game.state==='count')return true
  if(k==='KeyZ'){home.first=!home.first;g.arm=null;g.message(home.first?'First person':'Follow camera',1.1)}
  if(k==='KeyC'){g.aim=Math.atan2(Math.sin(g.heading),-Math.cos(g.heading));g.pitch=.17;g.zoom=5.5}
  if(k==='KeyQ')hint()
  if(['KeyE','Mouse0','KeyF','KeyB'].includes(k)){
   const h=canTag()
   if(h&&k!=='KeyB')tag(h)
   else if(home.exit&&k==='KeyE')leave()
   else{
    if(k==='KeyB'){g.heading=-g.aim;home.first=false}
    g.wave=.001;g.cheer=1.4;fx('wave')
   }
  }
  return true
 }
 function tick(dt,ux,uz,boost){
  if(game.state==='count'){
   game.left=Math.max(0,game.left-dt)
   if(!game.left){game.state='seek';fx('find');g.message('Ready or not!   ·   Find one on each floor',2.9)}
   return
  }
  if(game.state==='seek'){game.elapsed+=dt;game.clue=Math.max(0,game.clue-dt)}
  let speed=boost?6.72:4.36,smooth=1-Math.exp(-24*dt)
  const oldX=p.x,oldZ=p.z
  function go(axis,n){
   v[axis]+=(n*speed-v[axis])*smooth
   const next=p[axis]+v[axis]*dt
   const x=axis==='x'?next:p.x,z=axis==='z'?next:p.z,y=height(x,z,home.level)
   if(Math.abs(p.y-y)<.19&&canStand(x,z,home.level)){
    p[axis]=next;p.y=y
   }else v[axis]=0
  }
  go('x',ux);go('z',uz)
  g.speed=Math.hypot(p.x-oldX,p.z-oldZ)/dt
  g.walk+=g.speed*dt
  if(g.walk>1.69){g.walk=0;fx('step')}
  where()
 }
 // A short camera boom retracts at walls, furnishings, the stair opening
 // and the ceiling. At very close range it blends to eye height.
 function follow(camera,dt,snap){
  // Follow the grade gradually so that the entry transom stays above the lens
  // as we climb, and the top step stays in view on the way down.
  const face=Math.cos(g.aim)
  const ramp=ease(s.z0+1.2,s.z0-2,p.z)*ease(s.z1-1.3,s.z1+2.45,p.z)*ease(2.55,1.47,Math.abs(p.x-s.x))
  const pitch=clamp(g.pitch-ramp*face*(face>0?.365:.303),-.64,1.08),slope=Math.cos(pitch)
  const dir=new V(-Math.sin(g.aim)*slope,Math.sin(pitch),Math.cos(g.aim)*slope)
  const target=p.clone();target.y+=1.61
  const max=home.first?0:clamp(g.zoom,3.2,7.25)
  let arm=max
  for(let k=.06;k<max;k+=.094){
   const x=p.x+dir.x*k,z=p.z+dir.z*k,y=target.y+dir.y*k
   const level=Number(y>=4.8)
   if(y<.27||y>9.21||((y%4.8)>3.36&&!within(x,z)&&(
     Math.abs(Math.abs(x)-5.5)<.43||!level&&Math.abs(z-4)<.45||
     Math.abs(x)>5.5&&(level?Math.abs(z)<.43:Math.abs(z+4.4)<.43)))||
     (!within(x,z)&&Math.abs(y-4.66)<.43)||
     Math.abs(x)<2.42&&Math.abs(z-s.z0)<.4&&y>4.28&&y<6.19||
     within(x,z)&&y<height(x,z,level)+.27||
     floorBlocks[level].some(b=>y<level*4.8+b.h+.27&&touch(x,z,b,.28))){
    arm=Math.max(0,k-.12);break
   }
  }
  g.arm=snap||g.arm==null?arm:Math.min(arm,g.arm+(arm-g.arm)*(1-Math.exp(-7*dt)))
  camera.position.copy(target).addScaledVector(dir,g.arm)
  camera.rotation.set(-pitch,-g.aim,0,'YXZ');camera.updateMatrixWorld()
 }
 return Object.assign(home,{enter,leave,start,hint,canTag,nearest,press,tick,follow,where,canStand,height})
}
