import {models} from './detail.js'
import * as T from 'three'
import {assembly} from './magic.js'
import {rng} from './land.js'
// Small features use one batched mesh per room. Airborne motes and ripples
// animate separately so the floors and walls stay still.
export function roomDetails(world,zone){
 const rand=rng(72+zone.length),deep=zone==='deep',sky=zone==='sky',bath=zone==='bath'
 const outside=['deep','sky','rose','sun','ice'].includes(zone)
 const a=assembly(),{box,ball,cylinder}=a
 const colors={deep:0xb1fafe,rose:0xfd85b1,sky:0xffdf92,sun:0xff9961,ice:0xebffff}
 const tint=colors[zone]||0xffcc71,wood=0x824734,gold=0xe9b051,white=0xffebbd,red=0xac3d2c
 const floor=floorDetail(zone,rand)
 world.add(floor)
 if(outside){
  for(let j=0;j<79;j++){
   const x=rand()*15.45-7.7,z=rand()*13.5-6.75
   const h=.045+rand()*.117
   ball(deep?0x38767b:sky||zone==='rose'?0x759b5c:zone==='sun'?0x994435:0xe6ffff,x,.019,z,h*1.6,h*.5,h)
   if(Math.abs(x)<4.6&&Math.abs(z)<4.68)continue
   if(deep){
    for(let i=-2;i<=2;i++)box(i%2?0x289e98:0x4dc5a7,x+.087*i,.284,z,.054,.52+rand()*.46,.045,rand()*.49,0,-.182*i)
   }else if(zone==='rose'||sky){
    const c=[white,0xff9769,0xf25383,0x9874d6][j%4]
    for(let k=-1;k<=1;k++)box(0x49864a,x+k*.058,.178,z,.051,.44,.04,0,0,-k*.478)
    ball(c,x,.443,z,.1,.088,.1)
   }
  }
  if(deep){
   for(const s of [-1,1]){
    for(let j=0;j<7;j++){
     const x=s*(3.14+.47*j),z=4.46-.223*j
     box(j%2?0x579ba5:0x6994a3,x,.167,z,.38,.31,1.3,0,.24)
    }
    for(let j=0;j<4;j++)cylinder(0x5998a8,s*5.86,.38+j*.28,3.6-j*2.06,.441,.757+j*.519,.44)
   }
  }else if(zone==='rose'){
   for(const s of [-1,1]){
    const x=s*6.73
    cylinder(wood,x,2.18,-3,.314,4.76,.29,0,0,s*.081)
    for(let j=0;j<14;j++){
     const t=j*2.39,r=1.7*rand()
     ball([0xf88ba5,0xffb6c9,0xef6c91][j%3],x+Math.sin(t)*r,3.92+rand()*1.19,-3+Math.cos(t)*r,1.14,.92,1.07)
    }
   }
  }else if(zone==='sun'){
   for(let i=0;i<6;i++){
    const x=-6.6+i*2.7
    cylinder(0x412c41,x,.483,-4.88,.34,.936,.364)
    a.add(new T.ConeGeometry(.41,1.42,7),0xffb324,x,1.59,-4.88,1,1,1)
   }
  }else if(zone==='ice'){
   for(let i=0;i<13;i++)a.add(new T.ConeGeometry(.333,1,6),0xe4fffd,i-6,4.56,-6.26,1,1.71*rand()+.44,1,0,0,Math.PI)
  }else if(sky){
   for(let j=0;j<18;j++){
    const x=1+1.842*Math.cos(j*2.4),y=3.29+rand()*1.33
    ball(0xff9d49,x,y,-4.42+Math.sin(j*2.4),.21,.22,.21)
   }
  }
 }else{
  for(let j=0;j<6;j++){
   const x=(j%3-1)*.69-3.94,z=-1.97+Math.floor(j/3)*.4
   if(bath)ball(0x8bdccc,x,.989,z,.17,.077,.155)
  }
  for(const side of [-1,1]){
   const x=side*(zone==='castle'?10.97:6.9)
   for(let i=-2;i<3;i++){
    const z=i*2.72
    if(i%2){
     cylinder(0x408a7b,x,.37,z,.376,.795,.346)
     for(let j=0;j<9;j++)ball(j%2?0x53863e:0x7fa64a,x+.23*Math.sin(j),.976+rand()*.658,z+.212*Math.cos(j),.15,.421,.151,.76*Math.cos(j),0,.72*Math.sin(j))
    }else{
     box(wood,x,.4,z,.941,.796,1.55)
     const pulls=models(2.45,(level,painted)=>{
      const b=assembly()
      for(const h of [.24,.57]){
       b.box(0x713828,0,h,0,.04,.3,1.325)
       b.box(0xa45b36,-side*.023,h,0,.043,.26,1.278)
       if(level>=2)b.ball(gold,-side*.079,h,0,.061,.049,.092)
       if(level===3)b.box(painted?0xffef98:0xffcb7a,-side*.123,h+.024,0,.039,.014,.096)
      }
      return b.done()
     },true)
     pulls.position.set(x-side*.481,0,z);world.add(pulls)
     for(let j=0;j<5;j++)box([0x426c59,red,0x453656,0xdf9453][j%4],x,.93+rand()*.107,z-.44+.218*j,.592,.45+rand()*.45,.177)
    }
   }
  }
  if(zone==='cottage'){
   for(let j=0;j<5;j++){
    box(j%2?0xa94645:0xc8ad67,3.55,.101*j+.18,-4.82,2.75,.105,1.12)
    cylinder([red,gold,0x527e77,white,0x6682a7][j],-4.69+j*.48,.553,-4.96,.239,1.106,.24)
   }
  }
  if(zone==='castle'){
   // Repeat the exterior brass fittings indoors. Flues start at the
   // mantle and clear the fireplace opening and the player's walkway.
   for(const side of [-1,1]){
    const x=-8+side*1.39
    cylinder(0x68443c,x,4.1,-6.144,.155,2.82,.155)
    for(const y of [2.86,3.475,4.933,5.399])cylinder(gold,x,y,-6.144,.193,.079,.193)
    const X=side*8
    box(0x974442,X,1.122,7.159,1.525,.049,.488)
    for(const j of [-1,1])box(0xf3c779,X+j*.68,1.152,7.159,.041,.022,.456)
    for(let k=-2;k<=2;k++)box(0xe1bb81,X+k*.301,1.159,6.914,.039,.027,.112,0,k*.13)
   }
   const hearth=models(4.2,(level,painted)=>{
    const a=assembly()
    for(let j=-3;j<=3;j++){
     const x=j*.543
     a.box(0x594139,x,.22,0,.515,.041,.062)
     if(level>=2)a.ball(0x352731,x,.179,-.269,.235,.018,.212)
     if(level===3){
      a.box(painted?0xffbc58:0xdb9352,x,.247,.002,.26,.013,.044)
      a.box(0x41272c,x,.258,0,.077,.088,.078,0,0,.785)
     }
    }
    return a.done()
   },true)
   hearth.position.set(-8,0,-4.31);world.add(hearth)
   // Keep the hot coals inside the grate and below Calcifer's expression.
   box(0x3a353e,-8,.089,-5.123,4.013,.105,1.919)
   for(let j=-3;j<=3;j++){
    const x=-8+j*.547
    box(j%2?0x605253:0x6b5954,x,.151,-5.115,.539,.053,1.808)
    box(0x423137,x,.189,-4.298,.544,.037,.091)
   }
   for(let j=-2;j<=2;j++){
    const x=-8+j*.38
    cylinder(0x492b27,x,.264,-5.235,.103,1.139,.091,Math.PI/2,.143*j)
    ball(0x99502a,x+.079*j,.264,-4.679,.073,.072,.023)
    ball(0x492822,x+.079*j,.265,-4.657,.041,.046,.014)
   }
   for(const s of [-1,1]){
    box(0x362530,-8+s*.975,.351,-4.537,.086,.435,.112)
    ball(gold,-8+s*.975,.579,-4.537,.081,.08,.081)
    const x=-8+s*1.31
    cylinder(0x53313b,x,2.784,-5.527,.161,.105,.156)
    cylinder(white,x,2.981,-5.527,.081,.354,.082)
    ball(0xffb452,x,3.224,-5.527,.051,.115,.049,0,0,.12*s)
   }
   box(0x3c2e31,-8,.367,-4.539,1.996,.071,.071)
   for(let i=-4;i<=4;i++)box(0x3c2e31,-8+i*.197,.306,-4.539,.034,.228,.042)
   box(0x482924,-8,2.454,-5.112,3.978,.072,.071)
   for(let i=-3;i<=3;i++)ball(gold,-8+i*.549,2.574,-5.068,.041,.041,.021)
   box(0x42716b,-8.112,2.782,-5.535,1.11,.098,.502,0,.118)
   box(white,-8.094,2.851,-5.546,1.084,.054,.454,0,.118)
   box(0x9f4835,-8.131,2.934,-5.529,.981,.117,.474,0,-.072)
   for(let i=0;i<9;i++)box(i%2?gold:red,5.39+i*.672,3.44+.12*Math.sin(i),-9.141,.29,.19,.068,0,0,i*.81)
   for(let i=0;i<14;i++)ball(i%2?0xb6451e:0xff6012,-8+.85*Math.sin(i*2),.346,-5+.3*Math.cos(i),.125,.064,.106)
   for(let k=0;k<6;k++){
    const x=-9.17+.456*k
    cylinder(k%2?0xa33a29:0x4b685a,x,1.106,3.182,.14,.28,.134)
    cylinder(white,x,1.287,3.182,.075,.094,.075)
   }
  }
 }
 world.add(a.done())
 const group=new T.Group(),count=outside?160:53
 const dots=new T.BufferGeometry(),xyz=new Float32Array(count*3)
 for(let j=0;j<count;j++)xyz.set([rand()*15-7.5,rand()*7,rand()*13-6.5],j*3)
 dots.setAttribute('position',new T.BufferAttribute(xyz,3))
 const motes=new T.Points(dots,new T.PointsMaterial({color:tint,size:outside?.083:.038,transparent:true,opacity:.78,depthWrite:false}))
 world.add(motes)
 if(deep){
  const fish=assembly()
  fish.ball(0xffa53e,0,0,0,.32,.156,.11);fish.ball(white,0,-.046,.063,.275,.078,.066)
  fish.ball(0x253748,.169,.054,.106,.031,.031,.031)
  fish.add(new T.ConeGeometry(.181,.237,5),0xfe8050,-.344,0,0,1,1,.448,0,0,-1.57)
  const model=fish.done()
  for(let j=0;j<10;j++)group.add(model.clone())
  world.add(group)
 }
 if(bath){
  const mist=new T.Mesh(new T.SphereGeometry(.333,8,6),new T.MeshBasicMaterial({color:0xfffbee,transparent:true,opacity:.18,depthWrite:false}))
  for(let j=0;j<21;j++)group.add(mist.clone())
  world.add(group)
 }
 world.userData.animation=t=>{
  motes.position.x=Math.sin(t*.573)*.438
  const pos=dots.attributes.position
  for(let j=0;j<count;j++)pos.setY(j,(7+(j*.554+((zone==='rose'||zone==='ice')?-.54:.3)*t)%7)%7)
  pos.needsUpdate=true
  if(deep)for(const [j,f]of group.children.entries()){
   const ang=t*.31+j*2.345
   f.position.set(5.653*Math.sin(ang),1.684+Math.sin(ang*2.43+j)*.974,4.91*Math.cos(ang));f.rotation.y=ang+.12*Math.sin(t*6+j)
  }
  if(bath)for(const [j,n]of group.children.entries()){
   const age=(t*.345+.74*j)%1
   n.position.set(-4.88+2.44*(j%5)+Math.sin(j*2+age)*.563,1+2.125*age,5.963+.33*Math.cos(j))
   n.scale.setScalar(.894*Math.sin(age*3.14))
  }
 }
}
function floorDetail(zone,rand){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const p=canvas.getContext('2d')
 const outside=['rose','sky','deep','ice','sun'].includes(zone)
 for(let j=0;j<3800;j++){
  const x=rand()*512,y=rand()*512
  p.fillStyle=j%2?'#f9ebc924':'#48341d20'
  p.beginPath();p.ellipse(x,y,rand()*(outside?7:25),rand()*(outside?3.67:1.4),outside?rand()*6:0,0,6.29);p.fill()
 }
 if(outside){
  p.strokeStyle='#ffecca4d';p.lineWidth=3
  for(let j=0;j<3;j++){
   p.beginPath();p.arc(256,256,101+j*8,0,6.29);p.stroke()
  }
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6
   p.beginPath();p.ellipse(256+Math.cos(a)*80,256+Math.sin(a)*80,21,5,a,0,6.29);p.stroke()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const wide=zone==='castle'
 const ground=new T.Mesh(new T.PlaneGeometry(wide?24:16,wide?19.2:14.4),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
 ground.position.y=.047;ground.rotation.x=-Math.PI/2
 return ground
}
