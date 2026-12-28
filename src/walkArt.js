import * as T from 'three'
import {assembly} from './magic.js'
import {figure} from './visitors.js'
import {closest} from './wildlife.js'
const has=(mask,k)=>!!(mask&1<<k)

export function walkArt(scene,t,{sites,target,seat,walks,patterns,paints,activity}){
 const {g,v}=t,s=t.s.walks
 // One small static batch follows the active walk. Create it on demand and
 // keep it across the two stops. The ring of light works without reflections.
 function walkClue(i){
  const a=assembly(),hue=walks[i][6],gold=0xffe29a,oak=0x875536
  const petal=(c,x,y,z,k=.12)=>a.add(new T.IcosahedronGeometry(),c,x,y,z,k,k*.78,k)
  if(i===0||i===10){
   for(let j=0;j<7;j++){
    const x=1.61+Math.sin(j*2.4)*.62,z=.4+Math.cos(j*2.4)*.49
    a.cylinder(0xffeac8,x,.17,z,.059,.34,.059)
    if(i===0)a.add(new T.ConeGeometry(.24,.26,7),j%2?0xd55b37:gold,x,.41,z,1,1,1)
    else for(let k=0;k<5;k++)petal(hue,x+Math.cos(k*1.26)*.14,.39,z+Math.sin(k*1.26)*.14)
   }
  }else if(i===1||i===6){
   for(let j=0;j<24;j++)petal(j%4?gold:hue,Math.cos(j*1.7)*1.49,.82+(j%7)*.22,Math.sin(j*1.7)*1.64,j%3?.048:.086)
  }else if(i===2||i===8){
   for(const side of [-1,1]){
    a.box(oak,side*2.42,.61,0,1.42,.12,1.06)
    for(const k of [-1,1])a.cylinder(oak,side*2.42+.61*k,1,0,.061,2,.061)
    for(let k=-3;k<=3;k++)a.box(k%2?hue:0xffdeb6,side*2.42+.23*k,2.04,0,.23,.13,1.41,.14)
    for(let j=0;j<7;j++)petal(j%2?gold:hue,side*2.42+Math.sin(j)*.43,.79,Math.cos(j)*.26)
   }
  }else if(i===3||i===4){
   for(let j=0;j<14;j++)a.add(new T.OctahedronGeometry(),0x624b44,Math.sin(.7*j)*.5+(j%2?.14:-.14),.076,1.64-.26*j,.097,.023,.174)
  }else if(i===5){
   for(let j=0;j<16;j++)a.add(new T.OctahedronGeometry(),j%2?hue:gold,Math.sin(j*2)*1.41,.18+.065*j,Math.cos(j*2),.23,.054,.1,j*.6)
  }else if(i===7){
   for(let j=0;j<16;j++)a.box(j%2===Math.floor(j/4)%2?0xe3664a:0xffdfc3,.71+j%4*.53,.046,-.79+Math.floor(j/4)*.53,.53,.056,.53)
   a.box(oak,1.03,.32,-.53,.63,.46,.58)
  }else if(i===11){
   a.cylinder(oak,1.15,1,0,.032,2,.052)
   for(let j=0;j<3;j++)a.add(new T.TorusGeometry(.18+.24*j,.023,5,22),hue,1.75,.1,.7,1,1,1,Math.PI*.5)
   a.ball(gold,1.75,.19,.7,.093,.168,.093)
  }else if(i===12){
   a.cylinder(oak,1.48,.18,0,.44,.36,.58)
   a.cylinder(0x454854,1.48,.6,0,.59,.53,.41)
   a.cylinder(gold,1.48,.87,0,.53,.04,.53)
   for(let j=0;j<6;j++)petal(j%2?hue:0x86b538,1.48+.35*Math.sin(j),.92,.27*Math.cos(j))
  }else if(i===13){
   for(let j=0;j<15;j++)petal(0x87d78b,.55+.119*j,.13,.26*Math.sin(j),.091)
   a.add(new T.TorusGeometry(.29,.069,8,20,5),gold,2.24,.44,.06,1,1,1)
  }else if(i===14){
   for(const [j,c] of paints.entries()){
    a.cylinder(c,.88+.45*j,.31,0,.21,.56,.17)
    a.cylinder(oak,.88+.45*j,.71,0,.024,.48,.034)
   }
  }else if(i===15||i===16){
   for(let j=0;j<3;j++){
    const x=1.53+.67*j
    a.cylinder(oak,x,.87,-j,.033,1.74,.044)
    if(i===15)a.box(hue,x+.32,1.52,-j,.64,.4,.047)
    else a.ball(j===1?gold:hue,x,1.5,-j,.25,.34,.25)
   }
  }else if(i===17){
   for(const x of [.59,2.3])a.box(oak,x,.36,0,.14,.72,.65)
   for(let j=0;j<3;j++)a.box(oak,1.45,.74,.26*(j-1),2.36,.1,.24)
   a.box(hue,1.03,.84,0,.64,.13,.61)
  }else for(let j=0;j<8;j++)a.box(oak,0,.048,j*.49-1.89,1.43,.075,.15)
  return a.done()
 }
 const a=assembly(),paper=0xffde85
 a.cylinder(0x664022,0,1.26,0,.05,2.52,.05)
 a.box(0x75452c,.32,2.5,0,.96,.09,.1)
 a.ball(paper,.62,2.05,0,.28,.42,.28)
 for(let i=0;i<4;i++)a.cylinder(0x9e4524,.62,1.8+i*.16,0,.257,.024,.257)
 const root=new T.Group(),lamp=a.done()
 lamp.position.set(.92,0,-.45);root.add(lamp);scene.add(root)
 const flecks=assembly()
 for(let j=0;j<22;j++){
  const a=j*2.4,x=Math.sin(a)*(1.42+(j%3)*.56),z=Math.cos(a)*1.13,y=.79+(j%6)*.46
  flecks.ball(j%3?0xffea74:0xf8ffde,x,y,z,.073,.088,.073)
 }
 const shimmer=flecks.done()
 shimmer.material=new T.MeshBasicMaterial({vertexColors:true})
 scene.add(shimmer)
 const trace=walkClue(10);trace.position.copy(sites[10][1]);scene.add(trace)
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let clue=-1,detail
 const arc=new T.Group();scene.add(arc)
 for(const [i,color] of [0xf8816c,0xffd865,0x97d89a,0x82bfee,0xb694ec].entries()){
  const band=new T.Mesh(new T.TorusGeometry(2.25-.12*i,.067,5,32,Math.PI),new T.MeshBasicMaterial({color,transparent:true,opacity:.68,depthWrite:false}))
  arc.add(band)
 }
 const brook=new T.PlaneGeometry(1,1,3,24)
 const water=new T.Mesh(brook,new T.MeshBasicMaterial({color:0x75cedd,transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide}))
 root.add(water)
 let bank
 function channel(p){
  if(bank===p)return
  bank=p
  const points=brook.attributes.position
  for(let j=0;j<points.count;j++){
   const n=Math.floor(j/4),z=2.4-n*.2
   const x=1.48+.3*Math.sin(n*.41)+(j%4-1.5)*(.23+.038*Math.sin(n*.73))
   points.setXYZ(j,x,Math.max(.08,g.terrain.floor(p.x+x,p.z+z)+.076)-p.y,z)
  }
  points.needsUpdate=true;brook.computeBoundingSphere()
 }
 const shine=new T.Mesh(new T.IcosahedronGeometry(.14),new T.MeshBasicMaterial({color:0xffec97}))
 root.add(shine)
 const picnic=walkClue(7),foxes=assembly()
 scene.add(picnic)
 for(const scale of [1,.6]){
  const x=scale===1?0:.87,c=0xc76c3d
  foxes.ball(c,x,.47*scale,0,.37*scale,.47*scale,.37*scale)
  foxes.ball(0xffefd0,x,.54*scale,.21*scale,.26*scale,.33*scale,.18*scale)
  foxes.ball(c,x,.97*scale,0,.46*scale,.36*scale,.36*scale)
  for(const d of [-1,1]){
   foxes.add(new T.ConeGeometry(.21,.48,5),c,x+d*.25*scale,1.33*scale,0,scale,scale,scale)
   foxes.ball(0x332630,x+d*.18*scale,scale,.32*scale,.05*scale,.06*scale,.05*scale)
  }
  foxes.ball(0xffdfae,x,.87*scale,.31*scale,.25*scale,.145*scale,.185*scale)
  foxes.ball(0x332630,x,.92*scale,.49*scale,.061*scale,.046*scale,.04*scale)
 }
 const family=foxes.done();scene.add(family)
 const skyMap=assembly()
 for(const x of [-.52,.52])skyMap.box(0x764b2b,x,-.84,-.073,.12,1.74,.12)
 skyMap.box(0x293664,0,0,0,1.5,1.05,.07)
 for(let i=0;i<3;i++){
  const x=(i-1)*.51,y=i===1?.28:-.23
  skyMap.ball(0xffdd85,x,y,.054,.085,.085,.04)
  if(i!==1)skyMap.box(0xffecb2,x*.5,.025,.05,.72,.034,.015,0,0,i===0?.78:-.78)
 }
 const constellation=skyMap.done()
 scene.add(constellation)
 const companions=[]
 return ()=>{
  const {quiet,poseUntil,signal}=activity
  const p=target(),k=s.offer
  constellation.visible=has(s.seen,6)&&k!==6&&!!closest(g,[sites[6][1]],22)
  if(constellation.visible){
   const q=sites[6][1]
   constellation.position.set(q.x,q.y+1.28,q.z)
   constellation.rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
  }
  trace.visible=has(s.seen,10)&&k!==10
  const posing=g.groupPhoto>0&&g.time<poseUntil
  shimmer.visible=posing||k===1&&!v.step()&&!!closest(g,[p],20)
  if(shimmer.visible){
   shimmer.position.copy(posing?g.p:p)
   shimmer.rotation.y=still?0:g.time*.28
   shimmer.scale.setScalar(posing?.91:1.15-.08*quiet)
  }
  family.visible=has(s.seen,4)||has(t.s.events.seen,2)
  if(family.visible){
   const q=sites[4][1]
   family.position.set(q.x,q.y,q.z)
   family.rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
  }
  picnic.visible=s.picnic>=0
  if(picnic.visible)picnic.position.copy(seat(s.picnicLot)||sites[7][1])
  root.visible=!!p&&!v.step()&&(s.stage>0||!!closest(g,[p],19));arc.visible=root.visible&&k===0
  for(const o of companions)if(o)o.visible=false
  if(!root.visible)return
  if(s.stage&&s.friend>=4){
   const friend=companions[s.friend]??=figure(s.friend)
   if(!friend.parent)scene.add(friend)
   friend.visible=true;friend.position.set(p.x-1.88,g.terrain.floor(p.x-1.88,p.z),p.z)
   friend.rotation.y=Math.atan2(g.p.x-p.x+1.88,g.p.z-p.z);friend.userData.pose(g.time,false,true)
  }
  if(clue!==k){
   if(detail){root.remove(detail);detail.geometry.dispose()}
   clue=k;detail=walkClue(k);root.add(detail)
  }
  root.position.copy(p);lamp.visible=k!==1;arc.position.set(p.x,p.y+1.06,p.z)
  arc.rotation.y=Math.atan2(g.p.x-p.x,g.p.z-p.z)
  water.visible=k===0||k===1||k===6
  if(water.visible)channel(p)
  shine.visible=k===1||k===2||k===4||k===5||k===6||k===9||k===10||g.groupPhoto>0&&has(s.seen,1)
  shine.position.set(k===10?1.64:1.54,k===10?.61:2.05,-.44)
  shine.scale.setScalar(k===4||k===9?signal>=0&&signal<patterns[k].length?1.8:0.5:1.4)
  if(k===1){
   detail.scale.setScalar(1.27-.19*quiet)
   shine.position.set(1.35,.22+quiet*.33,.57)
  }
  if(k===6)detail.rotation.y=.44*s.step
  if(k===5&&!still)detail.position.y=.14*Math.sin(g.time*2)+.14
 }
}
