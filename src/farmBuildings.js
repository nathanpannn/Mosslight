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
 if(n===1)for(const side of [-1,1]){
  const x=side*1.18,y=side>0?2.12:1.88
  a.cylinder(0x883f32,x,.91,0,.19,1.82,.19)
  if(level>=2)for(let j=0;j<4;j++){
   const u=j*1.571+.19*side
   a.as('wood','root').ball(0x894f32,x+.254*Math.sin(u),.139,.254*Math.cos(u),.131,.125,.388,.235,u)
   a.as('wood','fork').cylinder(0x70442d,x+.29*Math.sin(u),1.28,.29*Math.cos(u),.086,1.05,.08,.61,u)
   if(level===3){
    a.as('matte','litter').ball(j%2?0xc1a740:0x96a939,x+.791*Math.sin(u),.079,.629*Math.cos(u),.067,.017,.139,0,u+.38)
    a.as('matte','turning tips').ball(painted?0xcfe36a:0x92b847,x+1.12*Math.sin(u),y+.46,1.16*Math.cos(u),.121,.069,.241,.32,u)
   }
  }
  a.as('matte','crown').ball(painted?0x3d794e:0x477c39,x,y,0,1.16,1.29,1.21)
  // Offset the lobes to leave pockets of shade around the fruit.
  for(let j=0;j<5;j++){
   const u=j*2.4+side
   a.as('matte','leaves').ball(j%2?0x81a642:0x66993e,x+.61*Math.cos(u),y+.66+.18*Math.sin(j*4),.63*Math.sin(u),.76,.68,.73)
   if(level>=2)a.as('matte','sun edge').ball(painted?0xb9cf5b:0x98b746,x+.68*Math.cos(u)-.16,y+1.09+.17*Math.sin(j*4),.64*Math.sin(u),.49,.32,.41)
  }
  for(let j=0;j<8;j++){
   const u=j*Math.PI/4+.19*side,c=Math.cos(u),s=Math.sin(u),h=y+.11+.47*Math.sin(j*2.4+side)
   const fx=x+c*1.16,fz=s*1.22
   a.as('glaze','apple').ball(j%3?0xf4381f:0xff632f,fx,h,fz,.153,.15,.153)
   a.as('matte','dimple').ball(0x802414,fx,h+.14,fz,.054,.013,.054)
   if(level){
    a.as('wood','stem').cylinder(0x673322,fx+.012,h+.189,fz,.017,.105,.017,0,0,-.24)
    a.as('matte','leaf').ball(0x9abb46,fx+.069,h+.21,fz,.084,.016,.043,0,u*.2,.39)
   }
   if(level>=2)a.as('glaze','blush').ball(painted?0xffdb89:0xffac57,fx+.094*c,h+.093,fz+.094*s,.032,.027,.032)
   if(level===3)for(let k=-1;k<=1;k++){
    const ang=u+.31*k
    a.as('matte','freckle').ball(0xf89757,fx+.151*Math.cos(ang),h+.019*k,fz+.151*Math.sin(ang),.009,.01,.009)
   }
  }
 }
 if(n===3||n===4){
  for(let j=0;j<8;j++){
   const x=(j-3.5)*.76
   a.box(0x8c5934,x,.38,3.14,.092,.69,.093)
  }
  a.box(0xbe874a,0,.51,3.14,5.43,.096,.081)
  if(level>=2){
   for(let j=0;j<8;j++){
    const x=(j-3.5)*.76
    a.as('wood','end grain').box(0xe3b075,x,.74,3.14,.11,.048,.11)
    a.as('soil','foot').ball(0x73523a,x,.023,3.14,.181,.027,.135)
    if(level===3)a.as('wood','wear').box(0xffd38b,x+.094,.552,3.177,.124,.011,.018)
   }
   a.box(0x96613a,0,.29,3.14,.72,.069,.073)
   a.box(0x9d6431,0,.386,3.18,.71,.066,.043,0,0,.29)
   a.as('brass','hinge').box(0x43302a,-.32,.51,3.212,.19,.08,.032)
   a.as('brass','latch').box(0xf0b951,.32,.537,3.228,.229,.041,.04,0,0,.13)
   if(painted)a.as('matte','flower').box(0xffd584,0,.391,3.211,.131,.131,.018,0,0,.785)
   if(level===3)for(let j=0;j<21;j++)a.as('matte','straw').box(j%3?0xeec95a:0xce9239,1.69*Math.sin(j*3.1),.078,2.44+.306*Math.cos(j),.17,.012,.031,0,j*1.4)
  }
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
   if(level===3){
    for(let i=0;i<13;i++){
     const x=k*(1.99+.044),z=1.44-i*.236
     a.as('glass','dew').ball(0xbde9df,x,.6+.22*Math.cos(i*3.45),z,.013,.052,.021)
     a.as('soil','peat').ball(0x442d2b,k*(.94+.13*Math.cos(i)),.484,z,.113,.019,.108)
     if(painted&&i%4!==0)a.as('glass','sky line').box(0xdffce9,x,1.4-z*.14,z,.017,.042,.165,-.14)
    }
    for(let i=0;i<4;i++)a.as('matte','seed ink').box(0x473b31,k*.94+.049*i-.084,.327,1.574,.014,.059,.009,0,0,i%2?.39:-.34)
   }
   if(level===3)for(let j=-2;j<=2;j++){
    a.as('brass','hinge').box(0x9e7144,k*2.057,1.86,j*.79,.05,.205,.144)
    for(const y of [1.79,1.93])a.as('brass','screw').cylinder(0xf0bf72,k*2.091,y,j*.79,.024,.022,.024,0,0,Math.PI/2)
   }
  }
  a.box(0x226859,0,3.08,0,.15,.15,3.21)
 }
 if(n===6){
  const z=2.08,b=-1.27
  a.box(0x613720,b,.8,z,3.41,.18,.82)
  for(const k of [-1,1]){
   for(const d of [-1,1])a.box(0x91633d,b+k*1.42,.44,z+d*.26,.19,.86,.19)
   a.box(0xb98143,b+k*1.42,.34,z,.13,.13,.77)
   a.as('brass','vise').box(0x566463,b+k*1.51,.86,z+.35,.21,.31,.17)
  }
  a.box(0xb87a44,b,.91,z,3.27,.06,.73)
  a.box(0x533422,b,1.25,z-.26,2.5,.16,.12)
  a.as('cloth','apron').box(0x317990,b-.78,.957,z+.15,.54,.038,.55)
  a.as('cloth','apron').box(0x317990,b-.78,.66,z+.408,.54,.61,.043)
  a.as('cloth','hem').box(0xffdf96,b-.78,.43,z+.435,.54,.046,.012)
  for(let j=0;j<3;j++){
   const angle=[.23,-.079,.114][j],x=b+j*.61-1.07,w=x-.38*Math.sin(angle)
   if(level>=2){
    a.as('wood','burnish').ball(0xe0a262,x,.946,z,.21,.009,.169)
    a.as('brass','bevel').box(0xffda91,w+.113,1.81,z-.031,.13,.013,.012,0,0,angle)
    if(level===3){
     for(let i=-2;i<=2;i++)a.as('cloth','binding').box(painted?[0xfcc269,0x72babe,0xe07946][j]:0xba784a,x+(.238-i*.043)*Math.sin(angle),1.121+i*.043,z-.051,.102,.014,.014,0,0,angle+(j-1)*.18)
     a.as('brass','dent').ball(0x675852,w-.083,1.735,z-.036,.037,.021,.007)
    }
   }
   a.box(0xdcad70,x,1.36,z-.12,.084,.84,.11,0,0,angle)
   a.as('cloth','grip').box(0x6f4531,x+.24*Math.sin(angle),1.12,z-.12,.096,.27,.127,0,0,angle)
   a.as('brass','hammer').box(0x8f9688,w,1.735,z-.12,level>=2?.35+j*.04:.39,level>=2?.153+j*.029:.18,.16,0,0,angle)
   a.as('brass','strike').box(0xe5d7ae,w+.19,1.735+.19*Math.sin(angle),z-.12,.046,.193,.17,0,0,angle)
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
