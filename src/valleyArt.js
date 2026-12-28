import {seasonRoom} from './seasonArt.js'
import * as T from 'three'
import {treetop} from './heart.js'
import {fieldLife,hideaway} from './forestArt.js'
import {crossing} from './regionArt.js'
import {estateArt,trailGate} from './estateArt.js'
import {dwellingArt} from './dwellingArt.js'
import {villageWorld} from './villageArt.js'
import {walker} from './walkingHouse.js'
import {assembly} from './magic.js'
import {figure,wings,dragon} from './visitors.js'
import {bridges,distance,V} from './land.js'
import {roomDetails} from './roomDetails.js'
const cedar=0x84432c,red=0xc63d29,cream=0xffe2a3,brass=0xe69f43,slate=0x30445b,teal=0x278985,dark=0x40343a
const place=(world,o,x=0,y=0,z=0)=>{o.position.set(x,y,z);world.add(o);return o}
function building(i){
 const a=assembly(),{box,ball,cylinder}=a
 for(let l=0;l<(i?1:3);l++){
  const w=(i?5:6.7)-l*1.04,y=l*2.56,h=i?3:2.48
  box(i?0xf7d493:red,0,y+h/2-.47,0,w,h+1,w*.79)
  for(let k=-2;k<=2;k++){
   const x=k*w*.193
   box(cedar,x,y+h*.5,w*.411,.16,h,.19)
   if(k!==2)box(l||k!==0?cream:dark,x+w*.09,y+1.33,w*.403,w*.15,1.45,.075)
   box(cedar,x,y+h*.5,-w*.405,.18,h,.22)
  }
  for(let k=0;k<4;k++)box(cedar,0,y+.55+k*.52,w*.422,w,.066,.11)
  for(const side of [-1,1]){
   for(const k of [-1,0,1]){
    box(brass,side*w*.507,y+1.35,k*w*.238,.12,1.09,w*.154)
    box(cedar,side*w*.525,y+1.35,k*w*.238,.13,1.26,.065)
   }
   const x=side*w*.407
   cylinder(dark,x,y+1.95,w*.49,.056,1,.056)
   ball(0xff683a,x,y+1.58,w*.49,.252,.41,.252)
   for(const sign of [-1,1])cylinder(brass,x,y+1.58+sign*.327,w*.49,.21,.085,.21)
  }
  box(dark,0,y+h,0,w+1,.25,w*.88+.58)
  a.add(new T.CylinderGeometry(.31,1,1,4),i===2?0x9b4440:slate,0,y+h+.625,0,(w+1.34)*.71,1.37,(w+1.43)*.615,0,Math.PI/4)
  box(brass,0,y+h-.09,w*.44+.28,w+1.22,.086,.18)
 }
 for(let k=0;k<3;k++)box(cedar,0,.39-k*.22,2.18+k*.34,3+k*.4,.27,.61)
 return a.done()
}
function cog(){
 const a=assembly()
 a.add(new T.TorusGeometry(.9,.19,7,22),brass,0,0,0,1,1,1)
 for(let k=0;k<12;k++){
  const angle=k*Math.PI/6
  a.box(brass,Math.cos(angle)*1.086,Math.sin(angle)*1.086,0,.33,.213,.3,0,0,angle)
  if(k<3)a.box(cedar,0,0,0,.163,1.88,.193,0,0,2*angle)
 }
 a.ball(brass,0,0,.05,.24,.24,.25)
 return a.done()
}
function prop(k){
 const a=assembly(),{box,ball,cylinder}=a
 if(['flowers','mint','reeds'].includes(k)){
  for(let i=0;i<15;i++){
   const x=Math.sin(i*5)*.711,z=Math.cos(i*14)*.72,y=.63+Math.cos(i*9)*.29
   cylinder(0x579052,x,y*.48,z,.035,y,.035)
   ball(k==='flowers'?i%2?0xfc6695:cream:k==='reeds'?brass:0x49d896,x,y,z,.115,.185,.12,0,0,.49*Math.sin(i))
  }
 }else if(k==='bench'){
  box(cedar,0,.57,0,2.7,.231,.85);box(cedar,0,1,-.4,2.65,.55,.126)
  for(const s of [-1,1])box(dark,s*1.16,1.37,0,.12,2.74,.14)
  box(red,0,2.71,0,3.12,.235,1.58)
 }else if(k==='patient'){
  ball(0x926249,0,.82,0,.947,.942,.79)
  for(const s of [-1,1]){ball(cream,.33*s,1.17,.69,.187,.19,.12);ball(dark,.33*s,1.17,.81,.071,.085,.06)}
 }else if(k==='market'){
  box(cedar,0,.63,0,3,1.26,1.55)
  for(const s of [-1,1])box(cedar,1.39*s,1.81,-.5,.14,2,.14)
  for(let i=-3;i<=3;i++){
   box(i%2?cream:red,.46*i,2.71,0,.46,.153,2.25,.24)
   ball(i%2?red:brass,.39*i,1.43,0,.203,.209,.22)
  }
 }else if(k==='loom'){
  for(const s of [-1,1])box(cedar,s*1,1.26,0,.187,2.5,.21)
  for(let i=0;i<10;i++)box(i%2?cream:teal,0,1+i*.11,0,2.12,.118,.121)
  for(let i=0;i<12;i++)box(brass,-.9+i*.16,1.47,.078,.028,1.53,.035)
 }else if(k==='engine'||k==='portal'||['red','amber','blue'].includes(k)){
  const color={red:0xfe7b9f,amber:0xff8225,blue:0x66ddff,portal:0x754493,engine:cedar}[k]
  ball(color,0,1.65,0,1.18,1.57,.331)
  a.add(new T.TorusGeometry(1,.109,8,25),brass,0,1.65,.13,1.24,1.63,1)
  for(const s of [-1,1])cylinder(cedar,s*1.3,1.75,0,.14,3.65,.14)
 }else if(['bed','meal','reception','kitchen','basin'].includes(k)){
  const bed=k==='bed'
  box(cedar,0,.425,0,3,.891,bed?2.4:1.64)
  box(bed?0x6883aa:k==='basin'?0x51bbca:cream,0,.916,0,2.91,.144,bed?2.32:1.57)
  if(bed)ball(cream,.867,1.116,0,.56,.216,.826)
  else for(const s of [-1,1])cylinder(s<0?slate:teal,s*.9,1.13,0,.28,.307,.28)
 }else if(k==='castleGate'){
  // A flared bronze bell on an oak yoke. Keep the post beside the
  // activation point, leaving the approach and the sightline clear.
  cylinder(slate,-.77,.136,0,.321,.269,.392)
  box(cedar,-.77,1.343,0,.207,2.37,.224)
  box(dark,-.77,2.361,0,.258,.245,.26)
  box(cedar,-.052,2.466,0,1.864,.176,.237)
  box(cedar,-.495,2.136,0,.112,.827,.174,0,0,-.774)
  for(const h of [.43,.627,2.303])cylinder(brass,-.77,h,0,.168,.061,.168)
  for(const x of [-.77,.717])ball(brass,x,2.472,.121,.058,.058,.025)
  const profile=[[.036,.41],[.186,.384],[.268,.311],[.291,.153],[.336,-.063],[.411,-.196],[.473,-.229],[.475,-.286],[.411,-.284],[.317,-.157],[.201,.106],[.064,.288]]
  a.add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)).reverse(),24),brass,.22,1.741,0,1,1,1)
  for(const [h,r] of [[1.508,.469],[1.616,.387],[1.982,.301]])a.add(new T.TorusGeometry(r,.026,5,24),0x91502d,.22,h,0,1,1,1,Math.PI/2)
  a.add(new T.TorusGeometry(.148,.045,7,16),dark,.22,2.232,0,1,1,1)
  cylinder(dark,.22,1.569,0,.045,.611,.045)
  ball(0x99572a,.22,1.37,0,.096,.097,.096)
  cylinder(red,.22,1.061,0,.028,.48,.028)
  ball(0xecc585,.22,.825,0,.051,.067,.051)
  for(let j=-1;j<=1;j++)box(red,.22+.031*j,.701,0,.033,.172,.039,0,0,j*.193)
 }else{
  cylinder(slate,0,.14,0,.57,.31,.57)
  cylinder(cedar,0,.62,0,.174,1.15,.174)
  a.add(new T.OctahedronGeometry(.44),['meteor','storm','peak'].includes(k)?brass:0x47e2e0,0,1.537,0,1,1.42,1)
  cylinder(brass,0,1.082,0,.37,.141,.37)
 }
 return a.done()
}
function interior(zone){
 const world=new T.Scene(),a=assembly(),{box,cylinder,ball}=a
 const wide=zone==='castle',w=wide?12:8,d=wide?9.6:7.2
 const nature=['deep','rose','sun','ice','sky'].includes(zone)
 const palette={deep:[0x41859b,0x195775,0x7dfbfc],rose:[0x87b163,0xe6bdc3,0xfd7790],ice:[0x8fc6eb,0x56789c,0xd8ffff],sun:[0xa25640,0xf2a475,0xffcb48],sky:[0x8bbe66,0x93cdfd,0xffeba4]}
 const [ground,bg,accent]=palette[zone]||[0xb6794c,0x463136,0xffc662]
 world.background=new T.Color(bg);world.fog=new T.Fog(bg,21,52)
 world.add(new T.HemisphereLight(nature?0xeeffff:0xffebc6,nature?0x799793:0xbd7956,1.85))
 const sun=place(world,new T.DirectionalLight(zone==='deep'?0x94fbff:0xffefd3,2.17),6,14,7)
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-16,top:16});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035
 box(ground,0,-.361,0,2*w,.7,2*d)
 if(!nature){
  for(let k=-d;k<d;k+=.6)box(0x8e5735,0,-.011,k,2*w,.012,.021)
  box(cedar,0,2.8,-d,2*w,6,.31)
  for(let j=-w+1;j<w;j+=2){
   box(0xf1ae59,j,3.21,-d+.194,1.79,3.62,.13)
   for(let k=0;k<5;k++)box(dark,j,1.47+k*.861,-d+.279,2,.07,.096)
   box(dark,j,3.26,-d+.281,.094,3.71,.098)
   box(dark,j+.91,2.76,-d+.27,.22,5.79,.22)
  }
  for(const s of [-1,1]){
   box(cedar,w*s,.48,0,.25,1,2*d)
   for(let i=-d;i<d;i+=2.79){
    cylinder(dark,w*s,1.129,i,.1,2.5,.11)
    ball(accent,w*s,2.08,i,.27,.44,.28)
   }
  }
  for(const x of wide?[-8,0,8]:[-4,4])for(const z of [-4,4]){
   const c=x<0?0x974635:x===0?0x44646c:0x4b735c
   box(cream,x,.008,z,6.23,.021,5.35);box(c,x,.023,z,6,.018,5.11)
   for(const k of [-1,1])box(brass,x,.038,z+2.34*k,5.69,.025,.093)
  }
  for(const x of wide?[-4,4]:[0]){
   for(const s of [-1,1]){
    box(dark,x,.446,s*6.92,.28,.892,3.47)
    box(brass,x,.94,s*6.92,.32,.141,3.53)
    cylinder(cedar,x,1.12,s*5.12,.21,2.26,.21)
    ball(cream,x,2.36,s*5.12,.34,.44,.34)
   }
  }
  for(let k=-w+1;k<w;k+=3){
   box(dark,k,.731,-d+.72,2.43,1.42,.77)
   for(let i=-2;i<=2;i++)cylinder(i%2?teal:cream,k+.37*i,1.64,-d+.76,.158,.6+.25*Math.sin(i+k),.155)
  }
  if(wide){
   box(slate,-8,1.485,-6.253,3.94,3.21,.691)
   box(dark,-8,1.13,-5.89,3.19,2.06,.26)
   box(cedar,-8,2.59,-5.786,4.05,.271,1.413)
   for(const x of [-10,-6])cylinder(cedar,x,1.19,-5.68,.26,2.74,.26)
   for(const s of [-1,1]){
    box(0x849362,s*8,.56,7.43,3.1,1.09,1.094)
    for(let i=-1;i<=1;i++)ball(cream,s*8+i*.83,1.24,7.57,.444,.179,.35)
   }
   for(const side of [-1,1]){
    box(cedar,side*3.14,.56,9.24,3.93,.13,.15)
    for(let j=0;j<4;j++)cylinder(cedar,side*(1.29+j*1.23),.44,9.24,.089,.93,.089)
    box(red,side*1.15,1.48,9.24,.23,2.95,.226)
    ball(brass,side*1.15,3.09,9.24,.231,.253,.235)
   }
   box(cedar,0,2.87,9.24,2.75,.24,.24)
   place(world,new T.PointLight(0xff6c1b,19,7),-8,1.45,-4.45)
  }
  if(zone==='bath'){
   for(let k=-2;k<=2;k++){
    cylinder(cedar,k*2.44,.38,5.9,1.13,.83,1.06)
    cylinder(0x5fded2,k*2.44,.804,5.9,.994,.085,.926)
   }
  }
 }else{
  for(let j=0;j<84;j++){
   const u=j*2.4,x=Math.sin(u)*(13+j%13),z=Math.cos(u)*(14+j%14)
   if(zone==='sky'){
    ball(0xfff2da,x,-1.5+j%3,z,3.64,1,2.72)
   }else a.add(new T.ConeGeometry(1,1,6),j%3?bg:ground,x,-2,z,2+j%3,6+j%15,3)
  }
  for(let j=0;j<81;j++){
   const x=Math.sin(2.4*j)*7.83,z=Math.cos(j*5.9)*6.94
   if(Math.abs(x)<6.3&&Math.abs(z)<5.73)continue
   const h=.32+(j%7)*.259
   if(zone==='rose'||zone==='sky'){
    cylinder(0x2f7353,x,h*.43,z,.046,h,.05)
    for(let k=0;k<4;k++)ball(k%2?accent:cream,x+.136*Math.sin(k*1.57),h,z+.136*Math.cos(k*1.57),.17,.153,.175)
   }else a.add(new T.OctahedronGeometry(1),j%2?ground:accent,x,h*.38,z,.46,h,.55)
  }
  for(const x of [-6.53,0,6.53]){
   cylinder(ground,x,2.54,-6.44,.438,5.33,.438)
   for(const y of [.32,4.79])box(accent,x,y,-6.44,1.47,.32,1.42)
  }
  box(ground,0,5.41,-6.44,15.28,.65,1)
  if(zone==='sky'){
   cylinder(cedar,1,1.849,-5.41,.415,3.77,.41)
   ball(0x3f924b,1,3.944,-5.41,2.37,1.48,1.849)
  }
 }
 world.add(a.done())
 roomDetails(world,zone)
 return world
}
export function valleyArt(scene,g,hero,halo,party,grains){
 trailGate(scene,g.village.estate.gate)
 const v=g.valley,s=v.state,worlds={},t=g.terrain
 const player=hero.root.getObjectByName('Fur and face')
 const hat=assembly()
 hat.cylinder(0xffd084,0,2.45,0,1.035,.085,.927);hat.cylinder(0xf3ba69,0,2.584,0,.645,.301,.549);hat.cylinder(red,0,2.552,0,.652,.113,.556)
 const hatMesh=hat.done();player.add(hatMesh)
 const scarf=new T.Mesh(new T.TorusGeometry(.799,.115,9,37),new T.MeshStandardMaterial());player.add(scarf);scarf.position.y=1.62;scarf.rotation.x=1.57;scarf.scale.y=.91
 const sash=assembly()
 sash.box(red,0,1.089,-.718,1.5,.284,.134,0,0,.61)
 for(const j of [-1,1])sash.ball(cream,.191*j,.983,-.86,.254,.126,.14,0,0,.41*j)
 const belt=sash.done();player.add(belt)
 const lantern=new T.Mesh(new T.SphereGeometry(.187,12,9),new T.MeshBasicMaterial({color:0xffcf55}))
 player.add(lantern);lantern.position.set(1.18,1.084,0)
 const glow=()=>new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffcc57,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 const flame=place(lantern,glow());flame.scale.setScalar(2.1)
 const feather=place(player,wings(),0,1.37,-.5)
 hatMesh.name='Straw hat';belt.name='Red sash';scarf.name='Ribbon scarf'
 lantern.name='Star lantern';feather.name='Flight feathers'
 function flap(pair,t,amount){
  for(const [j,wing] of pair.children.entries())
   wing.rotation.z=(j?1:-1)*amount*Math.sin(t*4.65)
 }
 function wear(){
  if(v.zone!=='village')hero.root.rotation.x=0
  const {coat,hat}=g.wardrobe.equipped
  hatMesh.visible=s.hat&&!hat;scarf.visible=s.outfit>0&&!coat;belt.visible=s.sash&&!coat;lantern.visible=s.light&&v.bag.lamp>0
  flame.material.opacity=g.mode===2?1:.48
  if(s.outfit)scarf.material.color.set([0,0xcf3b52,0x2779bc,0xfab53d][s.outfit])
  feather.visible=v.done(5)&&g.glide
  if(feather.visible)flap(feather,g.time,.167)
 }
 const structures=v.buildings.map(({x,z,base},i)=>place(scene,building(i),x,base-.2,z))
 const bridge=bridges[1],rails=assembly()
 for(const s of [-1,1])for(let j=-5;j<=5;j++){
  const x=bridge.x+j,z=bridge.z+s*1.99,h=t.floor(x,bridge.z)
  rails.box(red,x,h+.86,z,1.13,.172,.167);rails.box(red,x,h+.42,z,1.1,.093,.14)
  if(j%2){rails.cylinder(red,x,h+.54,z,.096,1.18,.096);rails.ball(brass,x,h+1.19,z,.119,.129,.112)}
 }
 scene.add(rails.done())
 const castle=walker(grains);scene.add(castle.root)
 const ride=dragon();scene.add(ride.root)
 const howling=figure(5,false,true),spread=place(howling,wings(),0,1.539,-.166)
 scene.add(howling)
 const rings=Array.from({length:5},()=>place(scene,new T.Mesh(new T.TorusGeometry(5.45,.147,8,60),new T.MeshBasicMaterial({color:0xffce57}))))
 const lanterns=new T.InstancedMesh(new T.CylinderGeometry(.244,.211,.58,6),new T.MeshBasicMaterial({color:0xffba46}),1000)
 lanterns.frustumCulled=false;scene.add(lanterns)
 const mark=glow();scene.add(mark);mark.scale.setScalar(3.44)
 const sophie=figure(3,true)
 function addVisitors(world,area){
  for(const q of Object.values(v.points)){
   if(q.area!==area)continue
   const i=v.peopleKeys.indexOf(q.key)
   if(['peak','porch','exit'].includes(q.key))continue
   q.root=i>=0?figure(i):prop(q.key)
   place(world,q.root,q.x,q.y,q.z)
   if(i===3){
    const group=new T.Group()
    group.add(q.root,sophie);q.elder=q.root;q.root.position.set(0,0,0)
    q.root=place(world,group,q.x,q.y,q.z)
   }
  }
 }
 addVisitors(scene,'')
 const guests=v.peopleKeys.map((_,i)=>place(scene,figure(i,i===3),-10+Math.sin(i*1.047)*6,58,-105+Math.cos(i*1.047)*3))
 const obj=new T.Object3D()
 const wild=fieldLife(g,scene,halo)
 let started=0,festivalNo=-1
 let village
 function update(dt,camera){
  wild()
  const time=g.time
  if(!village){
   village=villageWorld(g,halo,grains)
   scene.add(village.world)
  }
  village.world.visible=distance(g.p,village.world.position)<147
  if(village.world.visible)village.update(dt,camera)
  if(g.walkSeat&&g.village.walks.outside()){
   const chair=g.walkSeat
   hero.root.position.copy(chair)
   hero.root.rotation.y=Math.atan2(camera.position.x-chair.x,camera.position.z-chair.z)
  }
  const pose=g.village.pose,u=pose?(time-pose.at)/2:1
  const anim=v.zone==='village'&&u<1&&g.speed<.1
  hero.root.rotation.x=anim&&pose.a==='bow'?Math.sin(Math.PI*u)*.61:0
  if(anim&&pose.a==='dance'){
   hero.root.rotation.y=g.heading+u*4*Math.PI
   hero.root.position.y+=.33*Math.abs(Math.sin(u*Math.PI*4))
  }
  for(const q of Object.values(v.points)){
   if(q.area||!q.root)continue
   const {root,key,x,y,z}=q,i=v.peopleKeys.indexOf(key)
   root.visible=distance(q,g.p)<78
   if(key==='market')root.visible&&=v.done(0)
   if(key==='cabin'||key==='stall')root.visible&&=v.steps[key==='cabin'?1:3]===3
   if(i>=0){
    const outing=g.village.social
    const arrive=outing.away(i)?Math.min(1,Math.max(.01,(time-outing.current.start)*1.31)):outing.atHome(i)
    root.position.set(x,y-1.33*(1-arrive),z)
    root.rotation.y=Math.atan2(g.p.x-x,g.p.z-z)
    if(i===3){
     sophie.visible=v.steps[3]>=5;q.elder.visible=!sophie.visible
    }
    const actor=i===3?(sophie.visible?sophie:q.elder):root
    if(root.visible)actor.userData.pose(time,false,distance(q,g.p)<4,false,g.conversation)
   }
  }
  for(const [i,o]of structures.entries())o.visible=!v.buildings[i].felled
  castle.root.position.set(v.castle.x,v.castle.base+.37,v.castle.z)
  castle.root.rotation.y=.33*Math.cos(v.march);castle.walk(time*(v.done(4)?1:.6),g,distance(g.p,v.castle))
  const q=v.goal()
  mark.visible=!!q&&q===g.journal.destination()&&!v.flight&&!g.free&&g.journal.enabled&&!g.journal.override&&!g.farm.pin
  if(q){
   mark.position.set(q.x,q.y+2.71+.23*Math.sin(time*2),q.z)
   mark.material.opacity=v.peopleKeys.includes(q.key)?T.MathUtils.smoothstep(distance(g.p,q),3,6):1
  }
  const flight=v.flight
  ride.root.visible=flight==='dragon'
  if(ride.root.visible){
   ride.root.position.copy(g.p);ride.root.rotation.y=g.heading;ride.swim(time)
  }else if(v.steps[2]>0&&!v.done(2)&&distance(g.p,v.points.haku)<58){
   ride.root.visible=true
   ride.root.position.set(42+17*Math.sin(time*.39),12+3*Math.cos(time*.72),-15+12*Math.cos(time*.39))
   ride.root.rotation.y=Math.atan2(17*Math.cos(time*.39),-12*Math.sin(time*.39));ride.swim(time)
  }
  howling.visible=flight==='storm'||v.steps[5]>0&&time%95<26
  if(flight==='storm'){
   howling.position.copy(v.rings[v.ring]);howling.position.y+=1.69+Math.sin(time)
  }else howling.position.set(76*Math.cos(time*.088),42+6*Math.sin(time*.49),50*Math.sin(time*.088))
  howling.rotation.y=flight==='storm'?0:-time*.088
  if(howling.visible){
   howling.userData.pose(time)
   flap(spread,time,.32)
  }
  for(const [j,n]of rings.entries()){
   n.visible=flight==='storm'&&j>=v.ring
   if(n.visible){n.position.copy(v.rings[j]);n.material.color.set(j===v.ring?0xffcc33:0xffead4)}
  }
  const celebrating=s.festival&&g.mode===2
  for(const [i,n] of guests.entries()){
   n.visible=celebrating&&g.village.walks.reserved!==i
   if(!celebrating)continue
   n.position.y=t.floor(n.position.x,n.position.z)
   n.rotation.y=Math.atan2(g.p.x-n.position.x,g.p.z-n.position.z)
   n.userData.pose(time)
  }
  lanterns.visible=celebrating
  if(celebrating){
   if(festivalNo!==s.festivalCount){started=time;festivalNo=s.festivalCount}
   for(let i=0;i<1000;i++){
    const age=((time-started)*.035+i*.6484)%1,r=8+(i%113)*.62
    obj.position.set(-10+r*Math.sin(i*2.39)+age*4,55+age*47,-110+r*Math.cos(i*2.39))
    obj.rotation.z=.14*Math.sin(i+time);obj.scale.setScalar(.4+.73*Math.sin(age*Math.PI));obj.updateMatrix()
    lanterns.setMatrixAt(i,obj.matrix)
   }
   lanterns.instanceMatrix.needsUpdate=true
  }
 }
 let current
 const marker=glow(),gear=cog(),decor=[]
 function room(dt,camera){
  const zone=v.zone,wide=zone==='castle',time=g.time
  if(zone==='sanctuary'||zone==='expedition'||zone==='estate'||zone==='dwelling'||zone==='loft'||g.village.forest.room()){
   const region=g.village.s.journeys.area
   const place=worlds[zone==='expedition'?zone+region+g.village.journeys.variant(region):zone]??=zone==='sanctuary'?seasonRoom(g):zone==='expedition'?crossing(g,region,hero):zone==='estate'?estateArt(g,grains):zone==='dwelling'?dwellingArt(g,grains,halo):zone==='loft'?treetop(g):hideaway(g,zone,halo)
   current=place.world
   if(hero.root.parent!==current)current.add(hero.root,...party.friends.map(f=>f.root))
   hero.root.scale.setScalar(zone==='dwelling'?.76:1);hero.root.position.copy(v.pos)
   hero.root.position.y=.04+(zone==='sanctuary'?g.village.sanctuaries.height:0)
   if(g.seat&&(zone!=='dwelling'||g.seat.plot!==g.village.dwelling.plot()||g.speed>.1))g.seat=null
   if(g.seat){hero.root.position.set(g.seat.x,.48,g.seat.z);g.heading=g.seat.turn*Math.PI/2}
   hero.root.rotation.set(0,g.heading,0);g.vy=0;hero.update(dt,g);wear()
   place.update(dt,camera);party.local(dt,camera,true);return
  }
  if(!worlds[zone]){
   const world=worlds[zone]=interior(zone)
   addVisitors(world,zone)
   if(wide){
    place(world,gear,0,1.63,-4.5)
    for(let j=0;j<3;j++)decor.push(place(world,prop(['flowers','loom','meal'][j]),5.77+j*1.84,0,1.44))
   }
  }
  current=worlds[zone]
  current.userData.animation(time)
  if(hero.root.parent!==current)current.add(hero.root,marker,...party.friends.map(f=>f.root))
  hero.root.scale.setScalar(.77);hero.root.position.copy(v.pos)
  if(zone==='deep')hero.root.position.y=.37+.34*Math.sin(time*2.26)
  hero.root.rotation.y=g.heading;g.vy=0;hero.update(dt,g);wear()
  const q=v.goal()||v.near()
  marker.visible=!!q
  if(q){
   marker.position.set(q.x,2.79+.19*Math.sin(3*time),q.z);marker.scale.setScalar(3.31)
   // Near a doorway the glowing exit can line up with the player's face.
   // Fade it into the interaction prompt just as we do around visitors.
   marker.material.opacity=T.MathUtils.smoothstep(distance(v.pos,q),2.8,5)
  }
  for(const p of Object.values(v.points)){
   if(p.area!==zone||!p.root)continue
   if(p.key==='howl'||p.key==='calcifer'){
    p.root.visible=g.village.walks.reserved!==v.peopleKeys.indexOf(p.key)
    p.root.position.set(p.x,.035,p.z)
    const turn=Math.atan2(v.pos.x-p.x,v.pos.z-p.z)
    // The hearth stays planted. Keep the flame's face tilted toward the room.
    p.root.rotation.y=p.key==='calcifer'?Math.sin(turn)*.49:turn
    p.root.userData.pose(time,false,distance(p,v.pos)<4,true,g.conversation)
   }
   if(p.key==='patient')p.root.visible=v.steps[0]<7
  }
  if(wide){
   gear.rotation.z=time*.65
   decor.forEach((o,i)=>o.visible=s.decor>i)
  }
  const zoom=Math.max(1,1.22/camera.aspect)
  camera.position.set(v.pos.x*.78,10.2*zoom,v.pos.z*.78+9.29*zoom)
  camera.lookAt(v.pos.x*.78,.44,v.pos.z*.78-1.36);camera.updateMatrixWorld();g.arm=14
  party.local(dt,camera,true)
 }
 return {wear,update,room,get current(){return current}}
}
