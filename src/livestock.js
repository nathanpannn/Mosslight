import * as T from 'three'
import {assembly} from './magic.js'
import {models} from './detail.js'

const cream=0xffefd9,ink=0x30202a
// Separate planted feet from the body and the pecking head.
// All lots share their level geometries, including the painted close pass.
export function livestock(hen){
 const root=new T.Group(),w=hen?.28:.368,h=hen?.34:.49,d=hen?.375:.48
 const body=models(3.65,(level,paint)=>{
  const a=assembly()
  a.ball(cream,0,h,0,w,h*.83,d)
  for(const s of [-1,1]){
   if(hen){
    a.ball(0xffe3bf,.238*s,h,0,.098,.193,.287,-.18)
    if(level>=2)for(let j=0;j<3;j++){
     a.ball(paint?[0xe89b67,0xffc57c,0xffebbb][j]:[0xe8b88c,0xfcd4a2,cream][j],
      (.298-.01*j)*s,h-.083+j*.069,-.054-.022*j,.052,.056,.207,.26)
     a.add(new T.ConeGeometry(.09,.39,8),j===0?0xbd754c:0xffd09b,s*j*.054,h+.124,-.352,.95,1,.49,-.97,.1*j,s*.27)
    }
    if(level===3)for(const j of [0,1])a.ball(0xfffcce,s*.346,h+.031,-.146+j*.139,.012,.013,.052,.26)
   }else if(level>=2){
    for(let j=0;j<8;j++){
     const x=s*(.24+.05*Math.cos(j*3.7)),z=-.32+j*.09,y=h+.10*Math.sin(j*2.2)
     a.ball(paint?0xcdbbd3:0xe9dac4,x,y,z,.124,.146,.129)
     a.ball(paint?0xffe6aa:cream,x*.86,y+.152,z,.154,.151,.148)
     if(level===3&&j%2===0)a.add(new T.TorusGeometry(.062,.016,5,11,4.8),paint?0xd89a6e:0xf0cc95,x+s*.119,y+.13,z,1,1,1,j*.81,1.57)
    }
   }
  }
  if(!hen)for(let j=-1;j<=1;j++)a.ball(cream,.11*j,h+.29,-.31+.21*(j+1),.21,.16,.204)
  return a.done()
 },true)
 const head=models(3.65,(level,paint)=>{
  const a=assembly(),wool=paint?0xffe9bf:cream
  a.ball(hen?cream:0x72564d,0,.129,.124,.261,.246,.245)
  a.ball(hen?cream:0xcc9975,0,.047,.275,.182,.124,.142)
  if(hen){
   if(level<2)a.ball(0xd32e2e,0,.365,.114,.062,.088,.124)
   else for(let j=-1;j<=1;j++)a.ball(j===0?0xe53128:0xcc2326,0,.378-.018*j*j,.11+j*.087,.057,.094,.076)
   a.ball(0xffb02d,0,.09,.397,.117,.052,.113)
   if(level>=2){
    a.ball(0x87321c,0,.067,.416,.107,.012,.092)
    a.ball(0xff7d22,0,.04,.398,.105,.024,.08)
    a.ball(0xdb4433,0,-.041,.339,.054,.069,.047)
   }
  }else{
   a.ball(ink,0,.077,.412,.057,.035,.038)
   for(const s of [-1,1])a.ball(0x674944,s*.229,.288,.057,.071,.146,.088,-.25,0,-1.18*s)
  }
  for(const s of [-1,1]){
   a.ball(ink,s*.139,.174,.324,.042,.048,.04)
   if(level>=2){
    a.ball(0x5f3431,s*.143,.219,.319,.062,.013,.023,0,s*.52,.07)
    if(paint)a.ball(0xff9772,s*.188,.104,.292,.057,.03,.029,0,s*.66)
   }
   if(level===3)a.ball(0xfffcee,s*.14-.009,.192,.361,.012,.012,.009)
  }
  return a.done()
 },true)
 head.name='Nod';head.position.set(0,h+.127,d*.57)
 root.add(body,head)
 for(const side of [-1,1]){
  const leg=assembly(),y=hen?.102:.15
  for(const z of hen?[0]:[-.257,.257]){
   leg.cylinder(hen?0xf39431:0xceb49a,0,y,z,.065,y*2,.069)
   leg.ball(hen?0xffae39:0x604538,0,.052,z+.04,.076,.054,.099)
  }
  const foot=leg.done();foot.name='Feet '+side;foot.position.x=w*.63*side
  root.add(foot)
 }
 if(!hen){
  const a=assembly()
  for(let j=-1;j<=1;j++)a.ball(cream,.127*j,.347-.031*j*j,.19,.116,.108,.128)
  const tuft=a.done();tuft.name='Tuft';head.add(tuft)
 }
 return root
}

const poses=new WeakMap()
const {sin,cos,atan2,PI}=Math
const ease=t=>t*t*(3-2*t)
const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
function plant(foot,x,z,yaw){
 foot.x=x+foot.width*cos(yaw);foot.z=z-foot.width*sin(yaw);foot.yaw=yaw
}
// Track each planted pair in pen coordinates. Only the swinging foot
// follows the next pose, even while the animal is turning in place.
function stepFeet(p,x,z,yaw,dt,moving){
 const duration=.15
 if(moving||p.settle>0){
  if(moving)p.settle=2
  p.age+=dt
  const foot=p.feet[p.swing],t=Math.min(1,p.age/duration)
  if(!foot.start)foot.start={x:foot.x,z:foot.z,yaw:foot.yaw}
  const a=foot.start,f=ease(t)
  plant(foot,x,z,yaw)
  foot.x=a.x+(foot.x-a.x)*f;foot.z=a.z+(foot.z-a.z)*f
  foot.yaw=a.yaw+turn(a.yaw,foot.yaw)*f
  foot.mesh.position.y=.062*sin(PI*t)
  if(t>=1-1e-8){
   foot.start=null;p.age=Math.max(0,p.age-duration);p.swing=1-p.swing
   if(!moving)p.settle--
  }
 }
 for(const foot of p.feet){
  const dx=foot.x-x,dz=foot.z-z
  foot.mesh.position.x=dx*cos(yaw)-dz*sin(yaw)
  foot.mesh.position.z=dx*sin(yaw)+dz*cos(yaw)
  foot.mesh.rotation.y=foot.yaw-yaw
 }
}
export function graze(animal,time,index,side,feeding){
 const pos=animal.position,rot=animal.rotation
 const tangent=u=>atan2(-side*.61*sin(u),.27*cos(u))
 let p=poses.get(animal)
 if(!p){
  const u=time*1.6+index+side
  pos.x=side*(1.56+.61*cos(u));pos.z=2.31+.27*sin(u);rot.y=tangent(u)
  const feet=[-1,1].map(d=>{
   const mesh=animal.getObjectByName('Feet '+d),foot={mesh,width:mesh.position.x}
   plant(foot,pos.x,pos.z,rot.y)
   return foot
  })
  p={u,time,feet,age:0,swing:0,settle:0,feed:false,idle:true,blend:0,head:animal.getObjectByName('Nod')}
  poses.set(animal,p)
 }
 const dt=Math.min(.05,Math.max(0,time-p.time))
 p.time=time
 const face=target=>{
  const diff=turn(rot.y,target),limit=dt*4.2
  rot.y+=Math.max(-limit,Math.min(limit,diff))
  return Math.abs(diff)<=limit+1e-8
 }
 if(p.feed!==feeding){
  p.feed=feeding;p.idle=false;p.travel=0
  if(!feeding)p.u=atan2((pos.z-2.31)/.27,(side*pos.x-1.56)/.61)
  p.dx=side*(feeding?1.06:1.56+.61*cos(p.u))-pos.x
  p.dz=2.31+(feeding?0:.27*sin(p.u))-pos.z
  p.x=pos.x;p.z=pos.z
  p.duration=Math.max(.24,1.34*Math.hypot(p.dx,p.dz))
 }
 let moving=true
 if(p.idle){
  p.u+=dt*1.6
  pos.x=side*(1.56+.61*cos(p.u));pos.z=2.31+.27*sin(p.u)
  face(tangent(p.u))
 }else if(p.travel<1){
  if(p.duration===.24||face(atan2(p.dx,p.dz))){
   p.travel=Math.min(1,p.travel+dt/p.duration)
   pos.x=p.x+p.dx*ease(p.travel);pos.z=p.z+p.dz*ease(p.travel)
  }
 }else if(face(feeding?-side*.5:tangent(p.u))){
  moving=false;p.idle=!feeding
 }
 stepFeet(p,pos.x,pos.z,rot.y,dt,moving)
 const peck=feeding&&!moving&&!p.settle
 p.blend=Math.max(0,Math.min(1,p.blend+dt*(peck?5:-5)))
 const {head,blend}=p,u=time*1.6+index+side
 const nod=offset=>blend*(.5+.5*sin(u*4.2+offset))**2+
  (1-blend)*(p.idle?1:.08)*(.5+.5*sin(u*1.49+offset))**6
 head.position.x=.038*cos(u)*nod(.49)
 head.rotation.x=.035+.145*blend+(.78+.27*blend)*nod(0)
 head.rotation.z=.093*sin(u*1.2)+.167*nod(.17)
 head.rotation.y=.234*cos(u*.83)
 const tuft=head.getObjectByName('Tuft')
 if(tuft)tuft.rotation.x=.23*(nod(-.38)-nod(0))
}
