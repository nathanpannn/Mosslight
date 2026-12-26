import * as T from 'three'
import {assembly} from './magic.js'

export function frontGarden(world,mat,gate){
 const a=assembly(mat,'wood')
 for(const k of [-1,1]){
  for(let i=0;i<13;i++){
   const x=(i+2.63)*k
   a.as('matte').ball(i%2?0x597f38:0x638c48,x,.58,13.92,.86,.8+.09*Math.cos(i),.78)
   a.as('matte').ball(i%3?0xffdb96:0xfeaca2,x+.05,.96,13.31,.089,.095,.095)
  }
  a.box(0x855024,k*1.32,.47,-9.71,.105,.95,.105)
  a.box(0xbf7541,k*1.32,.96,-9.95,.13,.12,.81)
 }
 for(let j=-3;j<=3;j++)a.box(0xb67846,0,.067,-10.05+j*.146,2.93,.16,.137)
 world.add(a.done());gate(world,new T.Vector3(0,0,13.82))
}
export function farmDetails(p,n,a,level=0,painted=false){
 if(n===3||n===4){
  for(let j=0;j<8;j++){
   const x=(j-3.5)*.76
   a.box(0x8c5934,x,.38,3.14,.092,.69,.093)
  }
  a.box(0xbe874a,0,.51,3.14,5.43,.096,.081)
  if(n===3){
   a.box(0xb57847,0,.31,1.88,.74,.098,1.12,.44)
   for(let j=0;j<5;j++)a.box(0xe8bd69,0,.58-j*.09,1.5+j*.19,.77,.078,.076,.44)
  }else{
   a.box(0x472728,0,.84,1.36,1.47,1.48,.066)
   for(const k of [-1,1])a.box(0xb65331,k*1.03,.88,1.54,.74,1.54,.1,0,-k*.63)
   for(let j=0;j<4;j++)a.box(j%2?0xffbb49:0xe29434,-.27,.23+j*.135,1.53,.74,.14,.45)
  }
 }
 if(n===5){
  const glass=!level&&new T.MeshStandardMaterial({color:0x9ce8dd,transparent:true,opacity:.34,roughness:.13,depthWrite:false,side:T.DoubleSide})
  for(const k of [-1,1]){
   if(glass){
   const panel=new T.Mesh(new T.BoxGeometry(2.31,.048,3.18),glass)
   panel.position.set(k,2.54,0);panel.rotation.z=-k*.5;p.add(panel)
   const wall=new T.Mesh(new T.BoxGeometry(.038,2,3.18),glass)
   wall.position.set(2*k,1.04,0);p.add(wall)
   }
   for(let j=-2;j<=2;j++){
    a.box(0x32665d,k*2,1,j*.79,.09,2,.09)
    a.box(0xfaf0cc,k,2.54,j*.79,2.34,.082,.081,0,0,-k*.5)
   }
   a.box(0x965b30,k*.94,.24,0,.98,.42,3.05)
   a.as('soil','bed').box(0x563728,k*.94,.459,0,.877,.042,2.96)
   for(let j=-3;j<=3;j++){
    const high=.907+.117*Math.cos(j*4.3+k),row=j*.397+.023*Math.sin(j*4.2)
    for(let b=-1;b<=1;b++){
     const x=k*.96+.147*b+.028*Math.sin(3.1*j+k)
     const h=.37*high*(b?.84:1.13),u=-.51*b+.118*Math.sin(k+j*3+b)
     const tone=painted?(b?0x478655:0xb2d666):[0x487e4e,0x97c85c,0x599447][b+1]
     a.as('matte','leaf').ball(tone,x,.411+h,row,.086,h,.15,.134*Math.cos(j+b),.26*Math.sin(j+k),u)
     if(level>=2&&b===0)a.as('matte','vein').box(0xcde290,x,.443+h,row+.144,.018,h*1.09,.018,.134*Math.cos(j),0,u)
    }
    if(level>=2&&j%2===0){
     a.as('matte','bud').ball(j===0?0xffb349:0xe67547,k*1.06,.726,row+.122,.081,.079,.076)
    }
   }
   if(level){
    a.as('brass','gutter').box(0x716e52,k*2,2.028,0,.16,.094,3.35)
    a.as('wood','label').box(0xe3bb76,k*.94,.325,1.545,.41,.165,.049)
    for(const s of [-1,1])a.as('brass','tack').cylinder(0x805020,k*.94+s*.166,.326,1.58,.02,.021,.02,Math.PI/2)
   }
   if(level===3)for(let j=-2;j<=2;j++){
    a.as('brass','hinge').box(0x9e7144,k*2.057,1.86,j*.79,.05,.205,.144)
    for(const y of [1.79,1.93])a.as('brass','screw').cylinder(0xf0bf72,k*2.091,y,j*.79,.024,.022,.024,0,0,Math.PI/2)
   }
  }
  a.box(0x226859,0,3.08,0,.15,.15,3.21)
 }
 if(n===6){
  a.box(0x4d3427,0,.81,1.89,3.34,.18,.74)
  for(const k of [-1,1])a.box(0x91633d,k*1.42,.44,1.84,.23,.86,.31)
  for(let j=0;j<3;j++){
   const angle=[.23,-.079,.114][j],x=j*.7-.74
   a.box(0xdcad70,x,1.28,1.7,.084,.84,.11,0,0,angle)
   a.as('cloth','grip').box(0x6f4531,x+.24*Math.sin(angle),1.04,1.7,.096,.27,.127,0,0,angle)
   a.as('brass','hammer').box(0x8f9688,x-.38*Math.sin(angle),1.655,1.71,.39,.18,.16,0,0,angle)
   a.as('brass','strike').box(0xb7b9a6,x-.38*Math.sin(angle)+.19,1.655+.19*Math.sin(angle),1.71,.046,.193,.17,0,0,angle)
  }
 }
 if(n===8){
  a.as('water').ball(0x429fa4,0,.082,0,3.34,.033,1.84)
  for(const k of [-1,1])for(let j=0;j<6;j++){
   a.as('water').ball(0x92e5de,k*(1.88+j*.16),.119,Math.sin(j*2.8),.32,.01,.046)
   a.as('stone').ball(0x607c74,k*(1.91+j*.19),.12,(j%2?1:-1)*(1.51-j*.08),.31,.2,.24)
  }
 }
}
export function blankFrame(){
 const label=document.createElement('canvas');label.width=384;label.height=225
 const c=label.getContext('2d');c.fillStyle='#f6dfaf';c.fillRect(0,0,384,225)
 c.fillStyle='#38583a';c.font='bold 34px Georgia';c.textAlign='center';c.fillText('Empty frame',192,106)
 c.font='24px Georgia';c.fillText('Open the camera',192,151)
 const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;return texture
}
