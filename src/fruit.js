import * as T from 'three'
import {crops} from './farm.js'

// The same silhouette works in the bush, a basket and the flat pouch patch.
// Keep each segment small enough to batch a whole harvest into one mesh.
export function fruit(a,index,x,y,z,r,level,patch=0){
 const tint=crops[index].tint
 function part(col,u,v,w,sx,sy,sz,turn=0,tilt=0,sharp=false){
  const form=sharp?new T.ConeGeometry(1,1,5):new T.IcosahedronGeometry(1,level>=2&&!patch?1:0)
  a.add(form,col,x+r*u,y+r*v,z+(patch?patch*r*w*.18:r*w),sx*r,sy*r,sz*r*(patch?.2:1),tilt,0,turn)
 }
 if(index===0){
  part(0x9e1635,0,.1,0,.86,1,.85)
  for(let i=0;i<5;i++){
   const k=i*Math.PI*.4
   part(tint,.62*Math.cos(k),.31,.61*Math.sin(k),.56,.54,.56)
   if(level>=2)part(0xee3054,.39*Math.cos(k+.5),-.34,.38*Math.sin(k+.5),.44,.45,.44)
  }
  part(tint,0,-.71,0,.48,.56,.47)
  if(level===3)part(0x76142e,0,.74,0,.35,.11,.34)
 }else if(index===1){
  part(tint,0,0,0,.98,.92,.98)
  // Tilt the five-point calyx towards a viewer at ground level.
  for(let j=0;j<5;j++){
   const u=j*Math.PI*.4
   part(0x232658,.18*Math.sin(u),.57+.14*Math.cos(u),.69-.12*Math.cos(u),.13,.37,.104,-u,.05,true)
  }
  if(level===3)part(0xa6ccef,-.49,.47,.59,.16,.069,.083,.4)
 }else{
  part(tint,0,.11,0,.97,1.05,.94)
  for(const s of [-1,1]){
   part(0xf6cb61,.73*s,-.18,.19,.53,2.14,.65,-s*.44,0,true)
   if(level===3){
    part(0xffeb9e,1.16*s,.69,.19,.138,.65,.16,-s*1.04,0,true)
    for(let i=0;i<3;i++)part(0xb87529,s*(.63+i*.13),-.56+i*.29,.54,.048,.29,.04,-s*.72)
   }
  }
  part(0xd99b38,0,-.62,.46,.54,1.54,.52,0,.11,true)
 }
}
export function emblem(a,index,z,side,level){
 fruit(a,index,0,-.071,z*side,.128,level,side)
 if(level===3)for(let i=0;i<13;i++){
  const u=i*Math.PI*2/13
  a.box(0xffe2a8,.186*Math.cos(u),-.071+.169*Math.sin(u),side*(z-.024),.011,.036,.012,0,0,u)
 }
}
