import * as T from 'three'
import {assembly} from './magic.js'
import {project} from './villageArt.js'
import {creature} from './wildArt.js'
import {rng} from './land.js'
import {patchWorld,follow} from './estateArt.js'
import {regions} from './regionList.js'

export function crossing(g,i,hero){
 const s=g.village.s.journeys,{route,color}=regions[i],rand=rng(159+i)
 const world=patchWorld([0xc3e3ad,0xbce6f1,0xcddfec,0x173751,0xffdaa1,0xb3d9ff][i],i===3)
 const a=assembly(),water=i===1||i===3,sky=i===5
 const ground=[0x799e4b,0x2ba6b8,0xdfeefa,0x218183,0xc19461][i]
 if(!sky)a.box(ground,0,-.52,0,82,1,82)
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
  if(water)a.ball(j%2?0xb6f5eb:0x62cbd4,x,.012,z,rand()*.71+.23,.019,.054)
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
 if(i===2)for(let j=0;j<9;j++){
  const x=-3+5.45*Math.sin(j*.39),y=1.42+4.85*Math.cos(j*.39)
  a.add(new T.DodecahedronGeometry(),0x60aed6,x,y,-13.8,1.67,1.56,1.32)
  a.add(new T.ConeGeometry(1,1,5),0xd1efff,x,y-.97,-13,.31,1.54,.33,Math.PI)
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
 const glow=new T.MeshBasicMaterial({color:0xffdb52})
 const markers=route.map(({x,z},j)=>{
  const node=new T.Group();node.position.set(x,0,z);world.add(node)
  const ring=new T.Mesh(new T.TorusGeometry(sky?2.49:1.24,.09,7,40),glow)
  ring.position.y=sky?1.4:.13;ring.rotation.x=sky?0:Math.PI/2;node.add(ring)
  const b=assembly()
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
  }else b.add(new T.OctahedronGeometry(),color,0,0,0,.41,.64,.41)
  const gem=b.done();if(!sky)node.add(gem)
  const pillar=new T.Mesh(new T.CylinderGeometry(.046,.046,5,6),glow);pillar.position.y=3.3;node.add(pillar)
  return {node,gem}
 })
 const boat=new T.Group()
 if(water||i===2||sky){
  const b=assembly()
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
 world.add(a.done())
 const guide=new T.Mesh(new T.ConeGeometry(.29,.79,7),glow);world.add(guide)
 return {world,update(dt,camera){
  const p=g.valley.pos,time=g.time,k=s.steps[i],q=route[k]
  const y=sky?.92+.13*Math.sin(time*2):water?.34+.06*Math.sin(time*2):i===2?.33:.05
  hero.root.position.y=y;shade.position.set(p.x,.07,p.z)
  boat.position.set(p.x,sky?y:y-(i===2?.33:.34),p.z);boat.rotation.y=g.heading
  markers.forEach(({node,gem},j)=>{node.visible=j===k;gem.position.y=1.14+.21*Math.sin(time*2);gem.rotation.y=time})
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
  follow(g,camera)
 }}
}
