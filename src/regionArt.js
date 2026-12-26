import {models} from './detail.js'
import * as T from 'three'
import {assembly} from './magic.js'
import {project} from './villageArt.js'
import {creature} from './wildArt.js'
import {rng} from './land.js'
import {patchWorld,follow} from './estateArt.js'
import {wake,shallows} from './wake.js'
import {regions} from './regionList.js'

export function crossing(g,i,hero,indexed=true){
 const s=g.village.s.journeys,{color}=regions[i],r=g.village.journeys,route=r.route(i),rand=rng(159+i)
 const world=patchWorld([0xc3e3ad,0xbce6f1,0xcddfec,0x173751,0xffdaa1,0xb3d9ff][i],i===3)
 const water=i===1||i===3,sky=i===5
 const dry=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),a=assembly(water?dry:undefined,undefined,indexed)
 const ground=[0x799e4b,0x2ba6b8,0xdfeefa,0x218183,0xc19461][i]
 const flow=water?shallows(world,ground,i===3):null
 if(!sky&&!water)a.box(ground,0,-.52,0,82,1,82)
 for(let j=0;j<64;j++){
  const u=j*.09817,x=Math.sin(u)*21,z=Math.cos(u)*21
  if(z>12&&!sky)continue
  if(i===0){
   for(let k=0;k<4;k++)a.cylinder(k%2?0x627e36:0x446a34,x,k*1.65+.81,z,.18,1.62,.18)
   a.ball(0x4f9243,x,6.64,z,1.54,1.12,1.65)
  }else if(i===2||i===4){
   const h=i===2?7+rand()*6:1.5+rand()*4
   a.add(new T.DodecahedronGeometry(),i===2?0x86b7ce:0x996849,x,h*.21,z,2.7,h*.6,2.8)
   if(i===2)a.add(new T.ConeGeometry(1,1,7),0xfffbf9,x,h*.71,z,2.24,h*.53,2.41)
  }else if(i===3){
   a.cylinder(0x452e45,x,1.65,z,.44,4.7,.44)
   a.ball(0x426376,x,4.1,z,2,2,2)
  }else if(sky)a.ball(0xf8ffff,x*1.6,rand()*6-9,z*1.6,5,2.5,5)
 }
 for(let j=0;j<154;j++){
  const x=rand()*31-15.5,z=rand()*32-16
  if(water&&j%3===0)a.ball(j%2?0xb6f5eb:0x62cbd4,x,.012,z,rand()*.61+.23,.012,.034)
  if(i===3&&j%3===0){
   a.cylinder(0x66ae63,x,.013,z,.44,.03,.46)
   a.ball(0xffb4dc,x,.095,z,.12,.087,.12)
  }
  if(i===0&&Math.abs(x)>10&&z<9){
   for(let n=0;n<5;n++){
    const dx=.42*Math.sin(j+n),dz=.42*Math.cos(j+n)
    a.ball(n%2?0x699638:0x7db943,x+dx,2+.4*n,z+dz,.32,.084,.72,.31,j+n,.3)
   }
   a.cylinder(0x5b974d,x,2.23,z,.13,4.5,.13)
   a.ball(0x87ad57,x,4.72,z,.82,.45,.77)
  }else if(!water&&!sky)a.add(new T.IcosahedronGeometry(),i===2?0xc9e2ef:i===4?0xa58456:0xb2cb6a,x,.054,z,.15,.06,.15)
 }
 if(i===1){
  a.box(0xf9df9d,0,-.17,-22,60,.69,14)
  for(const side of [-1,1]){
   for(let j=0;j<12;j++){
    const x=side*12,z=j*.76-16
    a.box(0xb67743,x,.16,z,3.25,.32,.72)
    if(j%3===0)for(const k of [-1,1])a.cylinder(0x875430,x+k*1.4,.33,z,.12,1.2,.12)
   }
  }
  for(let j=-3;j<=3;j++){
   const hut=project({kind:'home',rank:1,paint:(j+3)%4})
   hut.position.set(j*5.23,.18,-18+Math.sin(j));world.add(hut)
  }
 }
 const sign=Math.sign(route[2].x)
 if(i===1){
  for(let j=0;j<11;j++)a.box(0xd5a56a,sign*(11-j*.58),.15,-11.5,.55,.3,1.84)
  a.cylinder(0x854526,sign*5.4,1,-12,.08,2,.08);a.box(0xeb6648,sign*5,1.73,-12,.79,.49,.08)
 }
 if(i===2)for(let l=0;l<5;l++)for(let j=0;j<9;j++){
  const x=sign*3+5.45*Math.cos(j*.3927),y=.42+5.34*Math.sin(j*.3927)-l*.25
  a.add(new T.DodecahedronGeometry(),l?0x427493:0x60aed6,x,y,-13.8-l*1.9,1.67,1.56,1.32)
  a.add(new T.ConeGeometry(1,1,5),0xd1efff,x,y-.97,-13-l*1.9,.31,1.54,.33,Math.PI)
 }
 if(i===3)for(let j=0;j<90;j++){
  const h=j%3,from=route[h-1]||{x:0,z:12},to=route[h],u=(j%30)/30
  const side=j%2?1:-1
  for(let m=0;m<3;m++){
   const x=from.x+(to.x-from.x)*u+side*(3.2+rand()),z=from.z+(to.z-from.z)*u+side*(1.7+rand())
   const height=.7+rand()*.9
   a.cylinder(0x35645c,x,height*.5,z,.044,height,.06)
   a.ball(0x7fe4bf,x,height,z,.072,.18,.072)
  }
 }
 if(i===3)for(let j=0;j<30;j++){
  const x=Math.sin(j*.97)*12,z=Math.cos(j*2.1)*11
  a.cylinder(0x4b8173,x,.36,z,.037,.75,.037)
  a.ball(0x9ffee9,x,.78,z,.095,.21,.095)
 }
 if(!sky&&!water)for(let j=0;j<57;j++){
  const x=rand()*32-16,z=rand()*31-16
  a.ball(i===2?0xdbeaf0:i===4?0xd4a876:0x95b757,x,-.055,z,1.8,.091,.74)
  if(Math.abs(x)<9)continue
  for(let k=-1;k<2;k++)a.add(new T.DodecahedronGeometry(),i===2?0xc8deee:i===4?0x9c775b:0x567935,x+k*.63,.15,z,.51,.51+rand()*.46,.59)
 }
 const shade=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x202437,transparent:true,opacity:.23,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;shade.scale.set(water?1.22:1,water?1.97:.72,1)
 if(!sky)world.add(shade)
 const ripple=water?wake(world,i===3?0x65ffde:0xe8fbff):null
 const sparks=[]
 if(i===2||sky)for(let j=0;j<24;j++){
  const dot=new T.Mesh(new T.SphereGeometry(.085,5,4),new T.MeshBasicMaterial({color:sky?0xe5ffff:0xaff2ff}))
  world.add(dot);sparks.push(dot)
 }
 if(sky){
  a.cylinder(0x819a58,0,-.45,-12,3.45,.91,3.46)
  a.cylinder(0xffecaf,0,.05,-12,2.88,.09,2.88)
  for(const k of [-1,1])a.box(0xd09152,k*.59,.104,-12,.29,.03,2.4)
  a.box(0xd09152,0,.105,-12,1.24,.03,.29)
 }
 const glow=new T.MeshBasicMaterial({color:0xffdb52})
 const markers=route.map(({x,z},j)=>{
  const node=new T.Group();node.position.set(x,0,z);world.add(node)
  const ring=new T.Mesh(new T.TorusGeometry(sky?2.49:1.24,.09,7,40),glow.clone())
  if(sky&&j>0){
   const high=new T.Mesh(new T.TorusGeometry(1.72,.11,8,42),new T.MeshBasicMaterial({color:0xa350d7}))
   high.position.y=5.55;node.add(high)
  }
  const edge=new T.Mesh(new T.TorusGeometry(sky?2.49:1.24,.143,7,40),new T.MeshBasicMaterial({color:0x453957,side:T.BackSide}))
  ring.add(edge)
  ring.position.y=sky?1.4:.13;ring.rotation.x=sky?0:Math.PI/2;node.add(ring)
  const b=assembly(dry)
  if(sky){
   a.ball(0x9abe67,x,-2,z,3.32,1,3.2)
   a.add(new T.ConeGeometry(1,1,10),0x7e7581,x,-4.9,z,3.27,6.3,3.12,Math.PI)
  }else if(i===4||i===2){
   for(const side of [-1,1])a.box(i===4?0x93613e:0x9edfff,x+side*2,1.65,z,.64,3.32,.81)
   a.box(i===4?0xe9b878:0xefffff,x,3.42,z,5,.7,1)
  }
  if(i===0){
   b.ball(0x1d4136,0,0,0,.15,.18,.34)
   for(const side of [-1,1])b.ball(0x79eb85,side*.21,.1,0,.22,.052,.31,0,0,side*.24)
  }else if(i===4){
   const glyph=r.rune(j),gold=0xffe89c
   b.box(0x463849,0,0,0,2.11,1.88,.23)
   if(glyph===0){
    b.ball(gold,0,0,.16,.37,.37,.065)
    for(let l=0;l<8;l++)b.box(gold,.57*Math.sin(l*.785),.57*Math.cos(l*.785),.2,.09,.25,.05,0,0,-l*.785)
   }else if(glyph===1){
    b.ball(gold,0,0,.16,.62,.65,.08);b.ball(0x463849,.23,.14,.25,.51,.58,.046)
   }else{
    b.ball(0xb4ea84,0,0,.19,.37,.79,.06,0,0,-.64);b.box(0x486943,0,-.12,.27,.053,1.39,.04,0,0,-.64)
   }
  }else if(i===3){
   for(let k=0;k<10;k++)b.ball(k%2?0xffadbd:0xffcdec,Math.sin(k*.628)*.54,.08,Math.cos(k*.628)*.54,.24,.155,.51,0,k*.628,0)
   b.ball(0xffcd59,0,.24,0,.32,.19,.32)
  }else b.add(new T.OctahedronGeometry(),color,0,0,0,.41,.64,.41)
  const gem=b.done();if(!sky)node.add(gem)
  const pillar=new T.Mesh(new T.CylinderGeometry(.046,.046,5,6),glow);pillar.position.y=3.3;node.add(pillar)
  return {node,gem,ring}
 })
 const current=new T.Group()
 const stripe=assembly(new T.MeshBasicMaterial({vertexColors:true}))
 for(const k of [-1,0,1])for(const side of [-1,1]){
  const tilt=side*.86
  stripe.box(0x134a50,side*.4,0,.73*k,1.28,.13,.35,0,tilt,0)
  stripe.box(k?0x5ffbc8:0xe7fff2,side*.4,.08,.73*k,1.17,.08,.21,0,tilt,0)
 }
 current.add(stripe.done());world.add(current)
 const boat=new T.Group()
 if(water||i===2||sky){
  const b=assembly(dry)
  for(const k of [-1,1]){
   if(sky)b.ball(0xf6dab8,k*1.4,1.3,0,1.44,.104,.88,.12,0,k*.24)
   else b.ball(i===2?0xba4045:0x994a28,k*.87,.28,0,.24,.32,1.89)
  }
  if(!sky)b.ball(i===2?0xcb634f:0xc58146,0,.16,0,1.1,.22,2.05)
  if(i===1){b.cylinder(0x6f381d,.94,1.96,0,.064,3.94,.064);b.box(0xfff0cd,1.61,2.81,0,1.3,1.81,.046)}
  boat.add(b.done());world.add(boat)
 }
 const animals=[]
 for(let j=0;j<3;j++){
  const m=creature([2,3,1,4,0,5][i],i===2)
  world.add(m);animals.push(m)
 }
 // A route-specific silhouette outside the playable lane. Use the same
 // seed on revisits and keep clear of the active waypoint.
 const outcrop=models(5.4,(level,painted)=>{
  const b=assembly(dry),rock=[0x707956,0xc58357,0x82a9c1,0x53466a,0x965c45,0xefdcd7][i]
  for(let k=0;k<3;k++){
   const h=1.12+.5*Math.sin(i+k)
   b.add(new T.DodecahedronGeometry(),rock,k*.77,h*.53,0,.848,h,.836,0,k,.19)
   if(level>=2){
    b.ball(water?0x355765:0x61423c,k*.77,.281,0,.83,.115,.826)
    b.ball(i===2||sky?0xfff5de:0x87a34a,k*.77,h*1.36,.091,.611,.253,.624)
   }
   if(level===3)for(let n=0;n<=k+1;n++)b.ball(painted?0xffc888:color,k*.77+.113*n,h*1.51,.349,.089,.33,.116,.305,0,n*.36)
  }
  return b.done()
 },true)
 outcrop.position.set(-14,i===2?.8:sky?1:0,5);world.add(outcrop)
 const groundMesh=a.done();groundMesh.name='Region landscape';if(i===2)groundMesh.rotation.x=-.1293;world.add(groundMesh)
 const guide=new T.Mesh(new T.ConeGeometry(.29,.79,7),glow);world.add(guide)
 guide.add(new T.Mesh(new T.ConeGeometry(.37,.97,7),new T.MeshBasicMaterial({color:0x3c3142,side:T.BackSide})))
 return {world,update(dt,camera){
  world.userData.light(g);flow?.(g.time)
  const p=g.valley.pos,time=g.time,k=s.steps[i],q=route[k]
  const slope=i===2?p.z*.13:0
  const y=slope+(sky?.92+r.alt+.13*Math.sin(time*2):water?.34+.06*Math.sin(time*2):i===2?.33:.05)
  hero.root.position.y=y;shade.position.set(p.x,.07+slope,p.z)
  if(i===2){shade.rotation.x=-Math.PI/2-.129;boat.rotation.x=-.129}
  const jet=r.current()
  current.visible=!!jet
  if(jet){
   current.position.set(jet.x,(i===2?jet.z*.13:sky?.92:0)+.23+.05*Math.sin(time*6),jet.z)
   current.rotation.set(i===2?-.129:0,Math.atan2(q.x-jet.x,q.z-jet.z),0)
  }
  ripple?.(dt,p,g.speed>.3)
  sparks.forEach((dot,j)=>{
   const u=(j/24+time*(sky?.41:1.58))%1,ang=j*2.4+time*2
   dot.visible=sky||g.speed>1
   if(sky)dot.position.set(Math.sin(ang)*1.57,u*5,3+Math.cos(ang)*1.57)
   else dot.position.set(p.x+(j%2?1:-1)*(.91+u),slope+.22+Math.sin(u*Math.PI)*.78,p.z+u*2.13)
  })
  boat.position.set(p.x,sky?y:y-(i===2?.33:.34),p.z);boat.rotation.y=g.heading
  markers.forEach(({node,gem,ring},j)=>{
   node.visible=j===k
   if(!node.visible)return
   const d=Math.hypot(p.x-q.x,p.z-q.z)
   if(i===2)node.position.y=q.z*.13
   if(i===0){
    const u=r.settled()?0:Math.min(1,.25+d*.55)
    gem.position.set(1.14+Math.sin(time*3)*u*1.6,1.43+Math.cos(time*5)*.36*u,Math.sin(time*2)*u)
    gem.rotation.y=u*time*2
   }else if(i===1){
    const bite=d<2.55&&r.bite()
    ring.material.color.setHex(bite?0x5dfb72:0xffdb52);ring.scale.setScalar(bite?2.31:1)
    gem.position.y=bite?2.52:.67+Math.sin(time*5)*.16
   }else if(i===3){gem.scale.setScalar(.24+.86*Math.max(0,1-d/7));gem.position.set(1.14,.22,-.72)}
   else if(i===4){gem.position.set(0,4.13,.63);gem.rotation.x=-.64}
   else{gem.position.y=1.14+.21*Math.sin(time*2);gem.rotation.y=time}
  })
  animals.forEach((m,j)=>{
   const u=time*.44+j*2
   m.position.set((j-1)*6+Math.sin(u)*2,sky?3:water?.07:.04,Math.cos(u)*2-j*5+5);m.rotation.y=u+1.57
  })
  guide.visible=!!q&&Math.hypot(q.x-p.x,q.z-p.z)>3
  if(q){
   const u=Math.atan2(q.x-p.x,q.z-p.z)
   guide.position.set(p.x+Math.sin(u)*2.38,y+.9,p.z+Math.cos(u)*2.38)
   guide.rotation.order='YXZ';guide.rotation.set(Math.PI/2,u,0)
  }
  follow(g,camera,slope+r.alt)
 }}
}
