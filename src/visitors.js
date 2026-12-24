import * as T from 'three'
import {assembly} from './magic.js'
const black=0x221e30,ivory=0xfff3d1,skin=0xffd09f,gold=0xf3b547,wood=0x854839
export function figure(i,young=false){
 const a=assembly(),{box,ball,cylinder}=a
 if(i===1){
  a.add(new T.CylinderGeometry(.35,.64,1.64,16),0x20202b,0,.84,0,1,1,.81)
  ball(0x20202b,0,1.55,0,.406,.61,.38)
  ball(ivory,0,1.66,.32,.293,.449,.119)
  for(const j of [-1,1]){
   ball(black,j*.139,1.73,.43,.069,.029,.015)
   for(const k of [-1,1])ball(0x9675ad,.138*j,1.73+k*.15,.424,.028,.081,.014)
  }
  ball(black,0,1.46,.429,.114,.021,.016)
 }else if(i===4){
  for(let j=0;j<7;j++)cylinder(wood,Math.sin(j)*.42,.25,Math.cos(j)*.44,.12,1.14,.12,1.58,j)
  for(let j=0;j<11;j++){
   const x=Math.sin(j*16)*.42
   a.add(new T.ConeGeometry(1,1,10),j%2?0xff6723:0xffad26,x,.97+Math.sin(j)*.16,Math.cos(j)*.21,.3,1.1,.23,0,0,.26*Math.cos(j))
  }
  ball(0xff9127,0,.81,.08,.59,.56,.5);ball(0xffd035,0,.61,.26,.5,.29,.34)
  ball(0x992428,0,.68,.61,.175,.101,.04)
  for(const j of [-1,1]){
   ball(ivory,.216*j,.965,.543,.12,.124,.049)
   ball(black,.19*j,.963,.593,.041,.046,.018)
  }
 }else{
  const pink=0xe55259,robe=[pink,0,0xe8f3e5,young?0x598e6a:0x416591,0,ivory][i]
  const hair=[0x5a3521,0,0x183733,young?0x553529:0xc8beb2,0,0xf8cf79][i]
  const skirt=i===3,k=i===0?.92:1
  for(const j of [-1,1]){
   cylinder(skin,j*.15,.32,0,.092,.44,.093)
   ball(i===2?skin:black,j*.15,.091,.05,.124,.093,.204)
   if(!skirt)ball(i===0?pink:i===2?0x797cca:0x3f3749,j*.16,.56,0,.173,i===5?.47:.255,.205)
   cylinder(robe,j*.352,1.015,0,.141,.472,.142,0,0,j*.38)
   ball(skin,j*.463,.752,.047,.089,.139,.098)
   if(i===5){
    box(0x453466,j*.36,1,-.29,.48,1.2,.14,.18,0,j*.18)
    for(let l=0;l<3;l++)box(pink,j*(.358+.068*l),1.45-l*.36,-.19,.22,.22,.1,0,0,.78)
   }
  }
  if(skirt)a.add(new T.CylinderGeometry(.26,.49,.79,18),robe,0,.578,0,1,1,.74)
  ball(robe,0,1.023,0,.355,.444,.256)
  cylinder(i===2?0x7960ab:i===0?0xfff8d7:0x764459,0,.878,0,.36,.128,.26)
  if(i===0)for(const j of [-1,1])box(ivory,j*.2,1.168,.18,.06,.48,.077,0,0,-j*.29)
  if(i===5)ball(0x1e969f,0,1.253,.229,.052,.095,.047)
  ball(hair,0,1.735,-.1,.48,.534,.447)
  ball(skin,0,1.664,.036,.429,.444,.431)
  ball(hair,0,2.007,-.035,.465,.289,.443)
  for(let j=-3;j<=3;j++){
   const n=j/3
   ball(hair,n*.35,2-.071*Math.abs(n),.335-.16*n*n,.119,.152+.053*Math.cos(j*3),.123,0,0,i===2?0:-.49)
  }
  for(const j of [-1,1]){
   ball(hair,j*.395,1.75,-.06,.115,i===2?.45:.32,.286)
   ball(ivory,j*.174,1.698,.419,.092,.094,.035)
   ball(black,j*.171,1.695,.45,.052,.075,.022)
   ball(ivory,j*.157,1.72,.473,.017,.019,.009)
   ball(0xf8977b,j*.239,1.569,.383,.074,.035,.023)
   ball(hair,j*.172,1.826,.409,.093,.018,.016,0,0,j*.09)
   if(i===5)ball(0x218478,j*.414,1.485,.086,.029,.089,.037)
  }
  ball(0x9e503f,0,1.498,.439,.071,.017,.012)
  if(i===0)ball(hair,0,1.752,-.587,.255,.282,.269)
  if(skirt){
   cylinder(0xffd078,0,2.117,0,.678,.061,.653)
   cylinder(0xedb760,0,2.237,0,.422,.26,.431)
   cylinder(0xab3449,0,2.17,0,.432,.074,.443)
   ball(0xef6684,.399,2.18,.185,.081,.078,.07)
  }
  const mesh=a.done();mesh.scale.setScalar(k);return mesh
 }
 return a.done()
}
export function wings(){
 const a=assembly()
 for(let s of [-1,1])for(let i=0;i<12;i++){
  const f=i/11,x=.44+f*2.27,y=.15+Math.sin(2.2*f)*.83
  a.ball(i%2?0x27345a:0x192345,x*s,y,.09*f,.23,.84-.2*f,.123,.17,0,-s*(.38+f*.82))
  a.ball(0x3a4a6a,x*s,y+.25,.14,.217,.55-.14*f,.126,.17,0,-s*(.38+f*.82))
 }
 return a.done()
}
export function dragon(){
 const root=new T.Group(),parts=[]
 const a=assembly(),{ball,cylinder}=a
 ball(ivory,0,.47,.22,.81,.72,1.18)
 ball(ivory,0,.246,1.24,.54,.425,.88)
 ball(0x858591,0,.41,1.901,.418,.214,.24)
 for(const j of [-1,1]){
  cylinder(0xd29852,j*.634,1.391,-.64,.065,1.947,.066,-.76,0,-.26*j)
  ball(0x34bca2,j*.45,.83,-.48,.36,.519,.793)
  ball(ivory,j*.713,.95,-.128,.248,.604,.214,-.39,0,-j*.551)
  ball(0x124956,j*.632,.577,.89,.138,.19,.17)
  ball(0x50b699,j*.682,.617,.932,.077,.09,.13)
  const path=new T.CatmullRomCurve3([[.393,.28,1.79],[1.19,.34,1.6],[2.21,.54,.2],[2.28,.27,-1.22],[1.68,.21,-1.9]].map(([x,y,z])=>new T.Vector3(j*x,y,z)))
  a.add(new T.TubeGeometry(path,27,.039,6),ivory,0,0,0,1,1,1)
 }
 const head=a.done();head.position.set(0,-.48,3.6);root.add(head)
 const body=assembly()
 body.ball(0xe6f6ee,0,0,0,.752,.732,.94)
 body.ball(0x25ae97,0,.589,-.05,.227,.34,.72,.274)
 const mesh=body.done()
 for(let j=0;j<21;j++){const n=mesh.clone();root.add(n);parts.push(n)}
 return {root,swim(t){
  for(const [i,n]of parts.entries()){
   const z=2.98-.64*i,f=Math.abs(z)*.089
   n.position.set(Math.sin(t*2.7-i*.39)*f*1.31,-.74+Math.sin(t*3-i*.336)*f,z)
   n.scale.setScalar(i<7?1:1-(i-7)/15)
  }
 }}
}
