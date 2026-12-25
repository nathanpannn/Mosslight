import * as T from 'three'
import {assembly} from './magic.js'
import {bud,rod,wood,gold,cream,fern} from './villageArt.js'
import {rng,distance} from './land.js'
const {sin,cos,PI}=Math
function crystals(a,x,z,size){
 for(let i=-2;i<=2;i++){
  const k=size*(1-Math.abs(i)*.2)
  a.add(new T.OctahedronGeometry(1),i%2?0xad8cff:0x54e1ec,x+i*.35*size,.86*k,z+.17*cos(i),.41*k,1.31*k,.45*k,0,0,-.22*i)
 }
}
function specimen(i,halo){
 const root=new T.Group(),a=assembly(),teal=0x69ffe0
 if(i===0){
  for(const d of [-1,1]){
   a.ball(gold,d*.28,0,0,.31,.074,.23,0,0,d*.54)
   a.ball(0xff7c23,d*.16,-.01,.21,.23,.07,.155,0,0,d*.43)
   bud(a,cream,d*.421,.151,0,.06)
  }
  a.ball(wood,0,0,0,.046,.057,.31)
 }else if(i===1){
  a.ball(teal,0,1.19,0,.39,.48,.79)
  rod(a,teal,[0,1.17,.41],[0,2,.82],.32,.195)
  a.ball(cream,0,2,.86,.266,.281,.381)
  bud(a,wood,0,1.99,1.206,.08)
  for(const d of [-1,1]){
   for(const n of [-1,1])rod(a,cream,[d*.24,.02,n*.44],[d*.21,1.16,n*.49],.052,.139)
   bud(a,wood,d*.204,2.077,1.015,.051)
   rod(a,teal,[d*.16,2.13,.89],[d*.47,2.34,.69],.113,.029)
   rod(a,cream,[d*.127,2.21,.81],[d*.54,2.98,.64],.052,.024)
   for(let j=0;j<3;j++)rod(a,cream,[d*(.21+j*.12),2.39+j*.19,.76],[d*(.51+j*.11),2.6+j*.19,.58],.045,.012)
  }
 }else if(i===2){
  a.add(new T.DodecahedronGeometry(.51),gold,0,.67,0,1,1,1)
  for(let k=0;k<6;k++)bud(a,cream,.55*sin(k*PI/3),.67+.55*cos(k*PI/3),0,.24,.32,.21)
 }else if(i===3){
  for(let j=0;j<3;j++){
   const x=(j-1)*1.32,h=j===1?2.4:1.19
   rod(a,cream,[x,0,0],[x,h,0],h*.17,h*.09)
   a.ball(j===1?0xc73546:0xff822d,x,h,0,h*.65,h*.32,h*.65)
   for(let k=0;k<9;k++)bud(a,cream,x+h*.43*sin(k*2.4),h*1.22,h*.43*cos(k*2.4),.129*h,.048*h,.129*h)
  }
 }else if(i===4||i===5){
  for(let j=0;j<11;j++){
   const u=PI*j/10,c=i===4?0x59636f:cream
   bud(a,c,1.77*cos(u),.38+2.92*sin(u),0,.76,.91,.73)
  }
  crystals(a,0,0,.62)
 }else if(i===6)crystals(a,0,0,1.17)
 else{
  a.ball(gold,0,.62,0,.56,.69,.56)
  bud(a,fern,.25,1.13,0,.39,.19,.16)
 }
 root.add(a.done())
 const sprite=new T.Sprite(new T.SpriteMaterial({color:i===1?teal:gold,map:halo,transparent:true,opacity:.77,blending:T.AdditiveBlending,depthWrite:false}))
 sprite.position.set(0,i===0?0:i===1?1.56:1,0);sprite.scale.setScalar(i===0?1.41:4)
 root.add(sprite)
 return root
}
export function fieldLife(g,scene,halo){
 const f=g.village.forest
 let models,streak
 return ()=>{
  if(!g.village.s.claimed)return
  if(!models){
   models=f.sites.slice(0,6).map((q,i)=>{
    const o=specimen(i,halo);scene.add(o);return o
   })
   const a=assembly()
   rod(a,0xfff695,[0,0,0],[-7,4,-2],.185,.011)
   streak=a.done();streak.material=new T.MeshBasicMaterial({color:0xffefa6})
   streak.castShadow=false;scene.add(streak)
  }
  const n=g.time
  models.forEach((o,i)=>{
   const q=f.sites[i]
   o.visible=f.visible(i)&&distance(q,g.p)<84
   if(!o.visible)return
   o.position.set(q.x,q.y,q.z)
   if(i===0){
    o.position.add(new T.Vector3(sin(n*1.64),1.65+.52*cos(n*2),cos(n*1.64)))
    o.rotation.set(.25*sin(n*13),n*1.64,.47*sin(n*7))
   }
   if(i===1)o.rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
   if(i===2){o.position.y+=.29+.26*sin(n*2);o.rotation.y=n}
  })
  streak.visible=g.mode===2&&n%13<2.5
  if(streak.visible){
   const q=f.sites[2],d=(2.5-n%13)/2.5
   streak.position.set(q.x-63*d,q.y+1+36*d,q.z-18*d)
  }
 }
}
export function hideaway(g,zone,halo){
 const isle=zone==='isle',world=new T.Scene(),a=assembly(),rand=rng(871)
 const bg=isle?0x97dcef:0x12182e
 world.background=new T.Color(bg);world.fog=new T.Fog(bg,14,38)
 const sun=new T.DirectionalLight(isle?0xffe7c1:0x83d6fa,2.6)
 sun.position.set(6,12,9);world.add(sun,new T.HemisphereLight(0xfff8e7,0xac78c7,isle?1.92:1.06))
 a.cylinder(isle?0x91c45d:0x66507a,0,-.24,0,9,.48,9)
 a.add(new T.ConeGeometry(9,8,15),0x866243,0,-4.47,0,1,1,1,PI)
 for(let j=0;j<55;j++){
  const u=2.4*j,x=sin(u),z=cos(u),r=8+rand()*1.7
  if(isle){
   bud(a,0xffffff,x*r*2.2,-4+rand()*3,z*r*2.2,5,2.25,4.27)
   if(z<.45)bud(a,j%2?0xffaba4:fern,x*r,0,z*r,.84,1.19,.84)
  }else{
   bud(a,0x453565,x*r,0,z*r,1.57,z>.54?1.08:6+rand()*4,1.66)
   if(j%3===0)crystals(a,x*7,z*7,1.49)
  }
  bud(a,isle?cream:0x87efeb,x*rand()*7,.02,z*rand()*7,.123,.128,.099)
 }
 const q=g.village.forest.sites[isle?7:6],o=specimen(isle?7:6,halo)
 o.position.set(q.x,0,q.z);world.add(o,a.done())
 const l=new T.PointLight(isle?gold:0x50fff4,22,8)
 l.position.set(q.x,2.4,q.z);world.add(l)
 return {world,update(dt,camera){
  const p=g.valley.pos,n=g.time
  o.position.y=.23+.18*sin(n*2);o.rotation.y=n*.71
  const k=Math.max(1,.81/camera.aspect)
  camera.position.set(p.x*.55,10*k,p.z*.6+10*k)
  camera.lookAt(p.x*.68,1.1,p.z*.7-1);camera.updateMatrixWorld();g.arm=14
 }}
}
