import * as T from 'three'
import {wake} from './wake.js'
import {assembly} from './magic.js'
import {distance,river} from './land.js'

const cream=0xffecd2,black=0x241d22
export function creature(i,pale=false){
 const a=assembly(),c=pale?0xffefd1:[0xb97642,0xec6927,0xad927c,0x796651,0x79b447,0xa57955,0xffdb63,0xffecdd,0xf2ece3][i]
 const deer=i===0,fox=i===1,bunny=i===2,duck=i===3,frog=i===4,owl=i===5,hen=i===7,sheep=i===8
 const h=deer?.76:owl?.43:sheep?.5:.34,w=deer||sheep?.36:.285,d=deer?.63:fox?.51:owl?.26:.375
 a.ball(c,0,h,0,w,owl?.39:w,d)
 const y=h+(deer?.52:owl?.24:frog?.08:.24),z=owl?.05:d*.81
 if(deer)a.ball(c,0,h+.23,.42,.22,.44,.23,.4)
 a.ball(duck&&!pale?0x226758:sheep?0x6b5143:c,0,y,z,.27,.25,.25)
 if(!frog&&!owl)a.ball(cream,0,y-.07,z+.15,.19,.12,.15)
 if(hen)a.ball(0xca392e,0,y+.25,z,.07,.1,.14)
 if(hen||duck||owl)a.ball(0xffac35,0,y-.035,z+.26,.12,.043,.14)
 else if(!frog)a.ball(black,0,y-.044,z+.28,.062,.048,.055)
 for(const side of [-1,1]){
  if(owl||frog)a.ball(owl?cream:c,.122*side,y+(frog?.17:.04),z+.18,.132,.13,.082)
  const r=owl?.074:.04
  a.ball(black,.13*side,y+(frog?.18:.047),z+(owl||frog?.25:.213),r,r,r)
  if(deer||fox||bunny||sheep)a.ball(c,side*.165,y+.22,z-.04,.087,bunny?.275:.145,.091,-.31,0,-side*(sheep?1.22:.32))
  if(deer)for(let j=0;j<2;j++)a.cylinder(0x60412b,side*(.148+j*.076),y+.354,z-.06,.029,.34-j*.146,.029,-.23,0,-side*(.13+j*.9))
  if(duck||hen||owl)a.ball(owl?0x654734:cream,.238*side,h,0,.093,.195,.32)
  if(!owl&&!duck)for(const dz of [-1,1])a.ball(hen?0xffaa33:c,side*w*.69,h*.54,dz*d*.56,.076,h*.55,.09)
  if(deer)for(let j=0;j<4;j++)a.ball(cream,side*.309,h+.13,-.26+j*.14,.036,.03,.035)
 }
 if(fox||bunny)a.ball(cream,0,h+.1,-d,.14,.152,fox?.34:.15,.33)
 if(fox)a.ball(c,0,h+.03,-d*.79,.161,.17,.31,.33)
 return a.done()
}
export function feeder(){
 const a=assembly()
 a.cylinder(0x745035,0,.52,0,.065,1.12,.065)
 a.box(0xa56638,0,1.07,0,.86,.13,.63)
 for(const i of [-1,1]){
  a.box(0x9a6336,i*.33,1.34,0,.05,.57,.05)
  a.box(0x45836a,i*.23,1.59,0,.56,.08,.81,0,0,-i*.41)
  a.ball(0xeb6749,i*.12,1.18,.06,.095,.094,.097)
 }
 return a.done()
}
export function wildArt(scene,t,s,sites,active,rare){
 const {g}=t,cache=new Map()
 const copy=(id,make)=>{
  if(!cache.has(id))cache.set(id,make())
  return cache.get(id).clone()
 }
 const groups=sites.map((p,i)=>{
  const root=new T.Group();scene.add(root)
  const sign=copy('sign',()=>{const a=assembly();a.cylinder(0x79512e,0,.44,0,.06,.9,.06);a.box(0xa46a39,0,.9,0,.66,.41,.09)
   for(const d of [-1,1]){a.ball(cream,0,.875,d*.046,.092,.081,.012);for(let j=-1;j<=1;j++)a.ball(cream,j*.093,1-Math.abs(j)*.026,d*.046,.035,.04,.015)}
   return a.done()})
  sign.position.copy(p);sign.scale.set(1.38,1.25,1.38);root.add(sign)
  // The double-sided silhouettes use the same little woodland models as the sightings.
  const sketch=i===6?new T.Mesh(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial({color:0xffda6e})):creature(i,true)
  if(i!==6)sketch.scale.setScalar(i===0?.28:.42)
  sketch.position.set(p.x,p.y+1.84,p.z);root.add(sketch)
  if(i===2){
   const a=assembly()
   for(let j=0;j<3;j++){
    const x=p.x+1.49*Math.sin(j*2.1),z=p.z+1.49*Math.cos(j*2.1),y=g.terrain.floor(x,z)
    a.ball(0x936347,x,y+.029,z,.61,.24,.51);a.ball(0x37221a,x,y+.163,z+.078,.34,.15,.31)
   }
   root.add(a.done())
  }
  const dish=copy('feed',feeder);dish.position.copy(p);root.add(dish)
  const bodies=Array.from({length:[2,1,3,4,3,1,18][i]},(_,j)=>{
   const mesh=i===6?copy('spark',()=>new T.Mesh(new T.SphereGeometry(.045,6,5),new T.MeshBasicMaterial({color:0xffed85}))):copy(i,()=>creature(i))
   root.add(mesh);return mesh
  })
  if(i===5){
   const a=assembly()
   a.cylinder(0x6f4832,0,.95,0,.09,2,.09)
   a.cylinder(0x825236,0,1.96,0,.07,1.54,.07,0,0,1.57)
   const post=a.done();post.position.set(p.x+1,t.g.terrain.floor(p.x+1,p.z),p.z);root.add(post)
  }
  const wakes=i===3?bodies.map((_,j)=>wake(root,0xa3e6e0,j?.23:.36,.075)):[]
  return {root,bodies,sign,dish,sketch,wakes,escape:0,rest:0}
 })
 return dt=>groups.forEach((o,i)=>{
  const p=sites[i],n=s.nests[i],dist=distance(g.p,p)
  o.root.visible=dist<64
  if(!o.root.visible)return
  o.sign.visible=!n.station;o.dish.visible=n.station;o.sketch.visible=n.trust===3;o.sketch.rotation.y=s.time*.74
  const spook=i===0&&dist<5&&g.speed>3&&n.trust<2
  if(spook)o.rest=4.8
  else o.rest=Math.max(0,o.rest-dt)
  o.escape=Math.max(0,Math.min(1,o.escape+(spook?2:o.rest>0?0:-.19)*dt))
  o.bodies.forEach((m,j)=>{
   m.visible=active(i)
   if(!m.visible){o.wakes[j]?.(dt,m.position,false,false);return}
   const time=s.time+j*1.2,phase=time%9
   const stalk=i===1&&phase<6.3
   const u=i===1?Math.floor(time/9)*Math.PI*2+(stalk?phase*.21:1.323+(phase-6.3)*(Math.PI*2-1.323)/2.7):time*.46+j*2.3
   const shiny=rare(i)&&!j
   if(i!==6)m.geometry=copyGeo(i,shiny)
   const size=([1,.97,.75,1,.58,1.12,1][i])*(j?(i===3?.52:.8):1)
   m.scale.setScalar(size)
   const r=i===0?1.7+o.escape*3.5:i===6?2.8:1.38
   let x=p.x+Math.sin(u)*r,z=p.z+Math.cos(u)*r
   if(i===3){z=36+Math.cos(time*.37)*3;x=river(z)+Math.sin(time*.37)*1.35}
   if(i===2){
    const f=Math.max(0,Math.min(1,(Math.sin(time*.92)+.5)*1.3))
    x=p.x+(1.49-f)*Math.sin(j*2.1+f);z=p.z+(1.49-f)*Math.cos(j*2.1+f)
    m.scale.y*=.4+.6*f
   }
   if(i===1)m.scale.y*=stalk?.62:1
   if(i===5){x=p.x+1;z=p.z}
   let y=i===3?.012:g.terrain.floor(x,z)
   if(i===1&&!stalk)y+=Math.max(0,Math.sin((phase-6.3)*4))*.49
   if(i===2||i===4)y+=Math.max(0,Math.sin(5*time))*.28
   if(i===5)y+=1.99+.017*Math.sin(time*2)
   if(i===6){y+=1.2+.64*Math.sin(time*1.4);m.scale.setScalar((shiny?3:1.2)+.72*Math.sin(time*3))}
   m.position.set(x,y,z);o.wakes[j]?.(dt,m.position)
   m.rotation.set(i===0?o.rest>0?-.09:.19+.2*Math.sin(2*time):0,i===5?Math.atan2(g.p.x-x,g.p.z-z):(i===3?time*.37:u)+Math.PI/2,Math.sin(time*5)*.046)
  })
 })
 function copyGeo(i,pale){
  if(!pale)return cache.get(i).geometry
  const key='rare'+i
  if(!cache.has(key))cache.set(key,creature(i,true))
  return cache.get(key).geometry
 }
}
