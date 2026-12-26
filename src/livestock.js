import * as T from 'three'
import {assembly} from './magic.js'
import {models} from './detail.js'

const cream=0xffefd9,ink=0x30202a
// Make the feet part of the stationary base. Only the head pivots to peck.
// All lots share their level geometries, including the painted close pass.
export function livestock(hen){
 const root=new T.Group(),w=hen?.28:.368,h=hen?.34:.49,d=hen?.375:.48
 const body=models(3.65,(level,paint)=>{
  const a=assembly()
  a.ball(cream,0,h,0,w,h*.83,d)
  for(const s of [-1,1]){
   for(const z of [-1,1]){
    if(hen&&z===1)continue
    const y=hen?.102:.15,x=w*.63*s,u=hen?0:z*.257
    a.cylinder(hen?0xf39431:0xceb49a,x,y,u,.065,y*2,.069)
    a.ball(hen?0xffae39:0x604538,x,.052,u+.04,.076,.054,.099)
   }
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
 if(!hen){
  const a=assembly()
  for(let j=-1;j<=1;j++)a.ball(cream,.127*j,.347-.031*j*j,.19,.116,.108,.128)
  const tuft=a.done();tuft.name='Tuft';head.add(tuft)
 }
 return root
}

export function graze(animal,time,index,side,feeding){
 const u=time*1.6+index+side,head=animal.getObjectByName('Nod')
 const beat=(u+side*.57)*(feeding?4.2:1.49)
 const nod=phase=>Math.pow(.5+.5*Math.sin(phase),feeding?2:6)
 const weight=nod(beat+.49)
 animal.position.x=side*(1.56+(feeding?-.5:.61*Math.cos(u)))
 animal.position.z=2.31+.27*Math.sin(u)
 animal.rotation.y=feeding?-side*.5:Math.sin(u)*1.56
 head.position.x=.038*Math.cos(u)*weight
 head.rotation.x=(feeding?.18:.035)+(feeding?1.05:.78)*nod(beat)
 head.rotation.z=.093*Math.sin(u*1.2)+.167*nod(beat+.17)
 head.rotation.y=.234*Math.cos(u*.83)
 const tuft=head.getObjectByName('Tuft')
 if(tuft)tuft.rotation.x=.23*(nod(beat-.38)-nod(beat))
}
