import * as T from 'three'
import {assembly} from './magic.js'
import {rng} from './land.js'
import {lift,crouch,laneWidth,pickupRadius,impactTime,recoilAt,hazardX,hazardY,hazardAngle,ahead,until,rollTravel} from './lanternRun.js'

const {sin,cos,PI}=Math
function paintTexture(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}

// Painted distance layers stay behind the true 3D course. The moon is
// circular at any aspect and stays clear of the score strip.
function skyline(aspect,horizon,anime,screenHeight){
 const width=Math.round(1024*Math.min(2.5,aspect))
 return paintTexture(width,1024,(c,w,h)=>{
  const rand=rng(4392),y=horizon*h
  const gradient=c.createLinearGradient(0,0,0,y+70)
  ;['#172049',anime?'#564694':'#384881','#bb7089','#ffb477','#ffe5b1'].forEach((col,i)=>gradient.addColorStop(i/4,col))
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){
   c.fillStyle='rgba(255,249,204,'+rand()+')'
   c.fillRect(w*rand(),y*.79*rand(),rand()*2+1,1.8)
  }
  const r=Math.min(53,y*.207),my=y*.57
  const mx=w*.51+(aspect>=1&&(my-r)*screenHeight/h<80?Math.min(w*.14,41*h/screenHeight):0)
  const aura=c.createRadialGradient(mx,my,0,mx,my,r*3.8)
  aura.addColorStop(0,'#ffe695de');aura.addColorStop(.38,'#ffe5984c');aura.addColorStop(1,'#ffb58400')
  c.fillStyle=aura;c.fillRect(0,0,w,h)
  c.fillStyle='#fff5c6';c.beginPath();c.arc(mx,my,r,0,2*PI);c.fill()
  for(let i=0;i<30;i++){
   c.fillStyle=i%2?'#ffe5c63b':'#ffd1bd38'
   c.beginPath();c.ellipse(rand()*w,y*(.34+rand()*.57),rand()*145+18,rand()*4+.4,-.02,0,PI*2);c.fill()
  }
  for(let j=0;j<3;j++){
   c.fillStyle=['#86638b','#514776','#323861'][j];c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+5;x+=5){
    const v=x-w*.5,t=v*.016+j*4
    c.lineTo(x,y-24+j*39+sin(t)*26+sin(t*2.43)*12+rand()*7-Math.min(85,Math.abs(v)*.14))
   }
   c.lineTo(w,h);c.fill()
  }
  const x=w*.5-91
  for(let k=0;k<4;k++){
   const z=y-7-16*k,a=30-4*k
   c.fillStyle='#433051';c.fillRect(x-a*.6,z,a*1.2,19)
   c.beginPath();c.moveTo(x-a,z-3);c.quadraticCurveTo(x-a*.54,z+1,x,z-11)
   c.quadraticCurveTo(x+a*.54,z+1,x+a,z-3);c.lineTo(x+a*.59,z+4);c.lineTo(x-a*.6,z+4);c.fill()
   c.fillStyle='#ffd788'
   for(let m=-1;m<=1;m++)c.fillRect(x+6*m-1,z+5,3,5)
  }
  c.fillStyle='#403052';c.fillRect(x-1,y-84,2,30)
 })
}

function paving(tier,anime){
 const side=tier===0?384:tier===1?512:768
 const map=paintTexture(side,side*2,(c,w,h)=>{
  const rand=rng(3945)
  c.scale(w/768,h/1536)
  c.fillStyle='#433649';c.fillRect(0,0,768,1536)
  for(let i=0;i<24;i++){
   let x=i%2?-70:0
   while(x<768){
    const n=85+Math.floor(rand()*79),y=i*64
    c.fillStyle=anime?['#95676a','#946566','#966970'][Math.floor(rand()*3)]:
     ['#946963','#956e68','#795362','#8f615e','#886069'][Math.floor(rand()*5)]
    c.beginPath();c.roundRect(x+1,y+1,n-2,62,4+rand()*9);c.fill()
    c.fillStyle='#ffcb9b55';c.fillRect(x+11,y+3,n*.71,2)
    if(tier>0)for(let k=0;k<11;k++){
     c.fillStyle=k%2?'#3f224819':'#ffe4bd1a';c.fillRect(x+rand()*n,y+rand()*61,rand()*27,1+rand()*4)
    }
    x+=n
   }
  }
  for(const x of [0,768]){
   const g=c.createRadialGradient(x,768,0,x,768,370)
   g.addColorStop(0,'#ffae43bd');g.addColorStop(1,'#ffa54a00')
   c.fillStyle=g;c.fillRect(0,0,768,1536)
  }
  const g=c.createLinearGradient(0,0,768,0)
  ;['#1a2139d9','#582f4911','#ffe4a32b','#582f4911','#1a2139d9'].forEach((col,i)=>g.addColorStop(i/4,col))
  c.fillStyle=g;c.fillRect(0,0,768,1536)
  for(const x of [257,511]){
   c.fillStyle='#ffdc9da4'
   for(let i=0;i<8;i++){
    const y=i*192
    c.fillRect(x-2,y+30,4,132)
    c.save();c.translate(x,y);c.rotate(.785);c.fillRect(-7,-7,14,14);c.restore()
   }
  }
  for(let i=0;i<156;i++){
   const x=rand()*768,y=rand()*1536
   c.save();c.translate(x,y);c.rotate(rand()*PI)
   c.fillStyle=i%4?'#fac37699':'#e46f4a'
   c.beginPath();c.ellipse(0,0,2,5,0,0,PI*2);c.fill();c.restore()
  }
 })
 map.wrapT=T.RepeatWrapping;map.repeat.y=6;map.anisotropy=tier>1?4:1
 return map
}

const stages=[0,60,120,180,300,420,600]
const colours=[0x92516e,0x477c72,0x5279a4,0xa75459,0x625a86,0x344679,0xb15679]
// A full seven-stop tour, then walk a seeded permutation without repeating a boundary.
export function settingAt(time,seed=0){
 if(time<720)return stages.findLastIndex(start=>time>=start)
 const stride=1+((seed>>>8)%6)
 return ((seed>>>0)%6+Math.floor((time-720)/120)*stride)%7
}
function grove(tier,anime,mat,stretch){
 const a=assembly(mat,undefined,true),rand=rng(947+stretch),scatter=rng(1428+stretch)
 const stone=(col,x,y,z,w,h,d)=>a.add(new T.DodecahedronGeometry(1,0),col,x,y,z,w,h,d,rand()*.25,rand(),rand()*.12)
 const ink=0x34253c,gold=0xffba52
 const leaf=(col,x,y,z,w,h,angle)=>a.add(new T.OctahedronGeometry(),col,x,y,z,w,h,w*.4,.18,0,angle)
 for(const side of [-1,1]){
  const X=x=>side*x
  const river=stretch===2&&side>0
  a.box(river?0x24628a:0x203545,X(10),-.27,0,13,.51,24)
  if(river){
   for(let k=0;k<6+tier*3;k++){
    const x=5.8+scatter()*8,z=scatter()*22-11
    for(let n=0;n<=tier;n++)a.box(n?0x4793ad:0xffaa66,x,.006,z+.17*n,.57+scatter(),.009,.056)
    if(k%2===0){
     a.box(ink,x,.065,z,.48,.12,.42)
     a.box(0xff9953,x,.32,z,.33,.42,.33)
     a.box(0xffdc8c,x,.32,z+.17,.27,.31,.02)
    }
   }
   for(let k=0;k<3;k++){
    const w=2.7-.48*k,h=1.33+k*1.87
    a.box(0x403252,13,h,-8,w*1.6,2.8,w*1.6)
    for(let i=-2;i<=2;i++)a.box(0xffac69,13+i*.45,h,-8+w*.81,.19,.51,.07)
    a.add(new T.CylinderGeometry(.19,1,1.2,4),0x302d53,13,h+1.04,-8,w*1.55,1,w*1.55,0,.64)
   }
  }
  if(!stretch){
   // A stall sits behind the near posts, clear of the playable width.
   const z=side*6,x=X(6.2)
   a.box(ink,x,.55,z,2.05,1.1,2.96)
   for(const d of [-1,1]){
    a.box(0x8f4236,x-side*.92,1.62,z+d*1.28,.1,2.29,.1)
    a.box(gold,x-side,1.08,z+d*.68,.12,.11,1.34)
   }
   for(let i=-3;i<=3;i++){
    a.box(i%2?0x9e3440:0xeabd83,x,2.6,z+i*.46,2.85,.17,.46,0,0,side*.23)
    a.box(i%2?0x9e3440:0xeabd83,x-side*1.36,2.15,z+i*.46,.09,.34,.44)
    if(tier)a.ball(i%2?0xeb762e:0xffc95e,x-side*.83,1.26,z+i*.39,.16,.16,.16)
   }
  }
  if(stretch===1){
   for(let k=0;k<12+tier*3;k++){
    const x=X(4.5+scatter()*3),z=24*scatter()-12
    a.cylinder(k%2?0x38674b:0x437f5e,x,3.2,z,.115,6.4,.115)
    for(let j=1;j<6;j++){
     a.cylinder(0x93ba61,x,j,z,.127,.065,.127)
     if(j>=3)leaf(0x78af58,x-side*.29,j+.18,z,.13,.49,side*.94)
    }
   }
   a.box(0x5b3635,X(3.57),.127,0,.46,.12,24)
   for(let j=0;j<12;j++){
    const z=-11+2*j
    a.box(0xc17948,X(3.59),.2,z,.51,.054,1.91)
    a.cylinder(0x24233d,X(6+scatter()),4.8,z,.39,11,.43)
   }

  }
  for(let j=0;j<24;j++){
   const z=j-11.5
   a.box(j%3?0x514257:0x645366,X(3.48),.049,z,.32,.22,.98)
   a.box(0xffc074,X(3.34),.164,z,.038,.018,.93)
   if(river){
    if(j%3===0)a.box(ink,X(3.68),.42,z,.16,.91,.16)
    continue
   }
   if(j%2===0)stone(0x293947,X(4.37),.13,z,.75,.48+rand()*.6,1.04)
   if(j%([1,3,6].includes(stretch)?12:3)===0){
    const x=X(5+rand()*1.5)
    a.add(new T.CylinderGeometry(.55,1,1,8),ink,x,3.8,z,.63,9,.64,0,0,side*(rand()-.5)*.32)
    if(tier){
     for(let j=0;j<3;j++)a.add(new T.CylinderGeometry(.018,.116,4.6,4),j%2?0x583046:0x754051,x-side*(.52-j*.03),1.9,z+.16*j,.87,1,.61,0,0,side*.037)
     for(let j=0;j<6+tier*3;j++){
      const u=scatter()*PI*2
      leaf(anime?[0x267366,0x338874,0x87bc68][j%3]:[0x224d4c,0x31695e,0x537852][j%3],
       x+sin(u)*2.22,5+scatter()*1.04,z+cos(u)*1.78,.11+scatter()*.19,.38,1.24+u)
     }
    }
    a.cylinder(ink,x-side*.73,4.8,z,.21,3.7,.23,0,0,.81*side)
    for(let k=0;k<3+tier;k++){
     const u=rand()*6.28,c=rand()
     const crown=stretch===4?[0x583957,0x994d46,0xd56a3c]:stretch===5?[0x101e3d,0x192c57,0x204172]:[0x162e41,0x185152,anime?0x387054:0x28615b]
     stone(crown[c<.32?0:c<.61?1:2],
      x+2.2*sin(u),6.6+rand()*2.2,z+cos(u)*2.5,2.43,1.76,2.6)
    }
    if(tier>0){
     const x=X(9+rand()*2)
     a.cylinder(0x29223e,x,4,z,.46,12,.54,0,0,-.13*side)
     stone(j%2?0x783849:0xab4941,x,5,z,4,2.5,4)
    }
   }
   // Cool ferns, copper tips and pools of warm light by each post.
   const light=1-Math.abs(Math.abs(z)-6)/6
   for(let j=0;j<=tier;j++){
    const u=X(4.05+scatter()*1.32),v=z+.79*scatter()
    const h=.32+scatter()*.521
    for(const dir of [-1,0,1]){
     leaf(light>.74?(dir?0x879343:0xc5b651):dir?0x206356:0x37836a,u+dir*.14,h*.45,v,.124,h*.71,dir*-.64)
    }
    if(tier>=2&&j%2===0)leaf(0xff8a57,u,.49,v,.094,.157,.6)
   }
   for(let k=0;k<=tier;k++){
    const x=X(3.82+rand()*.93),h=.33+rand()*.78
    a.add(new T.ConeGeometry(1,1,4),k%2?0x37765a:0x68a456,x,h/2,z+rand()-.5,.11,h,.11,.3,0,side*(rand()-.5)*1.1)
    if(k>=2)stone(k===2?0xffab94:0xffd270,x,.32,z,.105,.12,.105)
   }
  }
  // The crest and panels sit outside all three hazard lanes.
  if(stretch===3){
   for(const z of [-9,0,9]){
    const x=X(4.32)
    a.box(0x536275,x,.56,z,.36,1.12,.36)
    a.box(0xfdd185,x,1.26,z,.49,.45,.49)
    a.box(0x426854,x,1.59,z,.86,.22,.86)
    stone(0x93af58,x,1.73,z,.31,.18,.31)
   }
   for(let n=0;n<5;n++)a.box(0x635568,X(5+n),.16*n,-4,1,.34,3)
   for(const z of [-5.6,-2.4])a.box(0xb8442e,X(5.5),2.16,z,.33,4.32,.33)
   a.box(0xe36339,X(5.5),3.6,-4,.35,.3,4.8)
   a.box(ink,X(5.5),4.3,-4,.62,.39,5.5)
  }
  if(stretch===4||stretch===5){
   for(let j=0;j<6;j++){
    const z=-11+4*j
    stone(stretch===4?0x594d7a:0x233453,X(13),2,z,4,5+rand()*6,4)
    for(const d of [-1,1])a.box(0x58384a,X(4.7),.32,z+d*.51,1.9,.45,.44,0,d*.84,side*.36)
   }
  }
  if(stretch===6)for(let j=0;j<12;j++){
   const z=-11+j*2
   a.box(j%2?0xbf4751:0xd0884e,X(5.2),3+.9*cos(j),z,2.8,.25,1.96,0,0,side*.23)
   a.box(gold,X(4.35),2.57+.9*cos(j),z,.36,.49,.36)
  }
  if(stretch===0)for(const z of [-10,2]){
   const x=X(4.52)
   a.box(ink,x,1.825,z,.086,3.67,.084)
   a.box(gold,x,3.613,z,.17,.171,.17,0,0,.78)
   a.box(ink,x+.48*side,3.46,z,1.4,.062,.091)
   a.box(anime?0xbf3e62:0xb63439,x+.53*side,2.46,z,.86,1.97,.045)
   for(const y of [1.59,3.33])a.box(gold,x+.53*side,y,z+.03,.86,.041,.019)
   if((z===2)===(side===1)){
    a.cylinder(0xffd78f,x+.53*side,2.61,z+.04,.303,.02,.303,PI/2)
    a.cylinder(0xab2733,x+.53*side,2.61,z+.063,.253,.017,.253,PI/2)
    for(let j=0;j<5;j++){
     const u=PI*2*j/5
     leaf(0xffe6a2,x+.53*side+.098*sin(u),2.61+.098*cos(u),z+.091,.043,.081,-u)
    }
    for(let j=0;j<3;j++)a.box(gold,x+.53*side,1.87+j*.119,z+.046,.093+j*.11,.043,.022)
   }
  }
  if(stretch===3){
   const x=X(3.95)
   a.cylinder(0xb43422,x,3,0,.22,6,.22)
   a.cylinder(ink,x,.35,0,.25,.7,.25)
   if(side>0){
    a.box(0xc34029,0,4.85,0,9.7,.32,.36)
    a.box(0xc34029,0,5.84,0,10.3,.41,.52)
    a.box(ink,0,6.12,0,11,.21,.86)
    a.box(gold,0,5.37,.23,.61,.99,.13)
    a.box(ink,0,5.37,.33,.46,.88,.11)
   }
  }
  for(const z of [-6,6]){
   const x=X(4)
   a.box(ink,x,1.94,z,.19,4.3,.2)
   a.box(0xcf503a,x,1.8,z,.22,2.8,.22)
   a.box(ink,x,3.78,z,1.3,.14,.28)
   a.box(gold,x,3.92,z,1.48,.08,.27)
   for(const y of [.49,.7,3.1,3.65])a.box(gold,x,y,z,.251,.066,.251)
   a.box(ink,x,.26,z,.42,.52,.42)
   const u=X(3.57)
   a.cylinder(ink,u,3.52,z,.023,.46,.023)
   a.ball(0xff7036,u,2.95,z,.306,.446,.306)
   a.ball(0xed9546,u,2.95,z,.31,.33,.31)
   for(const y of [2.55,3.35])a.cylinder(ink,u,y,z,.2,.073,.2)
   if(tier>1)for(const d of [-1,1]){
    a.box(ink,x+side*.32,3.55,z,.07,.61,.077,0,0,d*.91)
    a.box(0xe69639,x+d*.079,1.88,z+.115,.017,2.17,.021)
   }
   a.cylinder(gold,u,2.37,z,.038,.31,.038)
   if(tier>0)for(let k=-2;k<=2;k++)a.cylinder(0xff8641,u,2.95+k*.102,z,.315-k*k*.011,.014,.315-k*k*.011)
  }
 }
 // High festoon, well above the silhouette of the low teal slide gates.
 if(!stretch)for(let i=-9;i<=9;i++){
  const x=i*.42,y=6.18+.044*x*x
  a.box(ink,x,y,-6,.46,.032,.044,0,0,.088*x)
  if(i%2===0){
   a.cylinder(ink,x,y-.12,-6,.014,.24,.014)
   a.ball(i%4?0xff6340:0xffde85,x,y-.34,-6,.145,.21,.145)
   a.box(ink,x,y-.54,-6,.13,.047,.13)
  }
 }
 return a.done()
}

function obstacle(kind,mat,tier,anime){
 const a=assembly(mat,undefined,true),ink=0x351f34,gold=0xffc655
 if(kind==='gem'){
  a.add(new T.OctahedronGeometry(),0xf57a17,0,0,0,.36,.48,.27)
  a.add(new T.OctahedronGeometry(),0xffed7e,0,.025,.09,.31,.42,.27)
  a.box(0xfffeed,0,.043,.35,.12,.12,.03,0,0,PI/4)
 }else if(kind==='branch'){
  a.cylinder(0x562f34,0,1.46,0,.39,4.28,.39,0,0,PI/2)
  for(let i=-4;i<=4;i++){
   a.ball(i%2?0x287466:0x5a9953,i*.46,1.96,.03,.57,.47,.47)
   if(i%2)for(const d of [-1,1])a.box(0xffefbb,i*.46+.13*d,1.52,.41,.42,.102,.08,0,0,d*.7)
  }
 }else if(kind==='bamboo'){
  a.cylinder(0x709e49,0,.27,0,.26,6.44,.26,0,0,PI/2)
  for(let i=-4;i<=4;i++)a.cylinder(0xf6d159,.77*i,.27,0,.283,.104,.28,0,0,PI/2)
 }else if(kind==='pad'){
  for(let j=-2;j<=2;j++)a.box(j%2?0x9a503b:0xc16c45,0,.055,.34*j,2,.10,.32)
  for(const d of [-1,1])a.box(0xffcd56,d*.88,.12,0,.1,.06,1.71)
 }else if(kind==='panel'){
  for(let i=-2;i<=2;i++)a.box(i%2?0x852e32:0xc44431,i*.38,1,0,.36,2,.5)
  for(const d of [-1,1])a.box(0xffda79,0,1,.32,.16,2,.13,0,0,d*.74)
 }else if(kind==='gold'){
  a.ball(0xa74816,0,0,0,.33,.33,.14)
  for(let i=0;i<5;i++){
   const r=2*PI*i/5
   a.add(new T.ConeGeometry(.198,.39,4),0xffea59,.247*sin(r),.247*cos(r),.12,1,1,1,0,0,-r)
  }
  a.ball(0xfffdbe,0,0,.17,.178,.178,.081)
 }else if(kind==='guard'){
  a.add(new T.OctahedronGeometry(),0x49f0a2,0,0,0,.31,.51,.19,0,0,-.47)
  a.box(0xfffed6,0,0,.2,.043,.77,.038,0,0,-.47)
  for(const d of [-1,1])a.box(0xfffed6,d*.09,.03,.2,.035,.25,.032,0,0,-.47-d*.94)
 }else if(kind==='magnet'){
  a.box(0xe66188,0,-.23,0,.51,.22,.22)
  for(const d of [-1,1]){
   a.box(0xe66188,d*.24,0,0,.194,.56,.22)
   a.box(0xe4fffe,d*.24,.286,0,.21,.18,.23)
  }
 }else if(kind==='trackL'||kind==='trackR'){
  const d=kind==='trackR'?1:-1
  for(let i=0;i<6;i++)a.box(gold,-d*laneWidth*i/6,.055,-i*.64,.20,.03,.46,0,d*.52)
  for(const side of [-1,1])a.box(0xffeda0,side*.21,.06,0,.57,.04,.10,0,-side*.56)
 }else if(kind==='gate'){
  for(const side of [-1,1]){
   a.box(0x6affce,side*.60,.042,0,.084,.03,1.25)
   a.box(gold,side*.19,.054,-.08,.51,.04,.12,0,-side*.66)
  }
 }else if(kind==='target'){
  for(let j=-3;j<=3;j++)a.box(j%2?0xffc347:ink,j*.243,.034,0,.23,.02,1.34,0,.21)
 }else if(kind.startsWith('pit')){
  // A depth-writing mask replaces the paving, lane stripes and reflected
  // light. Its four model metres are stretched to the exact lip positions.
  const span=Number(kind.at(-1)),w=span*laneWidth
  a.box(0x100f24,0,.036,0,w,.04,4)
  for(const d of [-1,1]){
   a.box(0x47314b,d*(w/2-.055),.063,0,.11,.02,4)
   a.box(0x241c36,d*(w/2-.14),.066,0,.073,.02,3.84)
   a.box(0x1e162b,0,.068,d*1.91,w,.04,.18)
   for(let j=0;j<span*8;j++){
    const x=(j+.5)*w/(span*8)-w/2
    const chip=.11+.066*sin(35*j+4*d)
    a.box(j%2?0x352135:d<0?0xffda71:0xff9743,x,.098,d*1.91,.274,.037,.17)
    a.box(j%3?0x895949:0x654345,x,.035,d*(2+chip*.5),.27,.066,chip,0,.08*sin(j))
   }
  }
  for(let k=0;k<4;k++)a.box([0x654050,0x432a42,0x2d2137,0x1d172e][k],0,.068,-1.74+.158*k,w-.2,.018,.165)
  a.box(0xffeb94,0,.109,-1.997,w,.042,.046)
  for(let j=0;j<span;j++)for(const d of [-1,1]){
   const x=(j-(span-1)/2)*laneWidth
   a.box(0xffce67,x+d*.172,.09,1.51,.43,.02,.076,0,-d*.57)
  }
 }else if(kind==='roof'){
  for(const d of [-1,1]){
   a.box(ink,d*3.28,1.34,0,.13,2.68,.26)
   a.box(gold,d*3.28,1.12,0,.17,.14,.29)
  }
  a.box(ink,0,2.47,0,6.83,.22,.57)
  a.box(0x115566,0,1.75,0,6.53,1.36,.18)
  a.box(0x49c3b0,0,1.16,.09,6.55,.16,.21)
  for(const x of [-laneWidth,0,laneWidth])for(const d of [-1,1])
   a.box(0xffefb4,x+d*.26,1.78,.153,.68,.13,.06,0,0,d*.7)
 }else if(kind==='arrowL'||kind==='arrowR'){
  const side=kind==='arrowR'?1:-1
  a.box(ink,0,.036,0,6.54,.025,.27)
  a.box(0xffda75,0,.059,0,6.4,.022,.103)
  a.box(0xff803c,-side*3.09,.066,0,.19,.024,1.02)
  for(const x of [-2.65,-.66,1.5,2.94])for(const d of [-1,1])
   a.box(0xffeb99,side*x,.077,d*.18,.58,.033,.105,0,d*side*.66)
 }else if(kind==='rail'){
  a.box(ink,0,2.65,0,9.7,.14,.19)
  a.box(gold,0,2.68,.09,9.65,.041,.042)
  for(const d of [-1,1])a.box(ink,4.74*d,1.36,0,.12,2.72,.16)
 }else if(kind==='j'||kind==='s'||kind==='t'){
  const high=kind==='s',tall=kind==='t'
  const trim=high?0x86fff0:tall?0xff9983:0xffde74
  a.box(ink,0,.026,0,1.77,.024,.87)
  if(high)for(const d of [-1,1])a.box(ink,d*.47,2.25,0,.065,.8,.09)
  for(let k=0;k<(tall?3:1);k++){
   const y=high?1.48:tall?.44+.85*k:.32,b=high||tall?.8:.57
   a.box(ink,0,y,0,1.66,b,.66)
   a.box(high?0x13616d:0xbd4926,0,y,.035,1.51,b-.09,.65)
   for(const d of [-1,1]){
    a.box(trim,0,y+d*(b/2-.068),.379,1.53,.073,.075)
    a.box(trim,d*.734,y,.383,.075,b-.062,.079)
    a.box(trim,0,y,.395,1.46,.073,.08,0,0,d*(b-.16)*.67)
   }
  }
 }else if(kind==='P'||kind==='H'){
  for(let i=-2;i<=2;i++){
   const y=kind==='P'?1.2+sin(i*12)*.27:1.56
   a.box(i%2?0x663635:0x874836,i*.38,y/2,0,.35,y,.44,0,0,kind==='P'?i*.05:0)
  }
  for(const d of [-1,1])a.box(gold,0,.69,.28,.136,1.39,.11,0,0,d*.92)
 }else if(kind==='cart'){
  a.box(ink,0,.8,0,1.75,.96,1.18)
  for(let j=0;j<4;j++)a.box(j%2?0xba3f2e:0xd95131,0,.48+.22*j,0,1.81,.19,1.22)
  for(const d of [-1,1]){
   a.box(gold,d*.794,.89,0,.09,1.25,1.26)
   for(const z of [-.39,.39]){
    a.cylinder(ink,d*.86,.316,z,.32,.2,.32,0,0,PI/2)
    a.cylinder(gold,d*.972,.316,z,.13,.029,.13,0,0,PI/2)
   }
   a.box(0xffedb0,0,.87,.65,.131,1.03,.095,0,0,d*.88)
  }
  a.box(ink,0,1.33,0,1.98,.11,1.37)
  for(let i=-2;i<=2;i++)a.ball(i%2?0xde592b:0xef8f26,i*.33,1.38,.24,.204,.23,.24)
  if(tier>=2)for(let j=-2;j<=2;j++)a.box(0xffbb72,.36*j,1.38,.691,.23,.019,.017)
 }else if(kind==='log'||kind.startsWith('roll')){
  const extra=kind==='roll3'?2.2:kind==='roll2'?1.1:0
  a.cylinder(0x6b372c,0,.25,0,.25,1.94+extra*2,.25,0,0,PI/2)
  for(const d of [-1,1]){
   a.cylinder(0xe69348,d*(.976+extra),.25,0,.221,.04,.221,0,0,PI/2)
   a.cylinder(0xe0974b,d*(.704+extra),.25,0,.259,.092,.259,0,0,PI/2)
   if(tier>=3)for(const r of [.17,.11,.05])a.add(new T.TorusGeometry(r,.011,3,12),anime?0x743538:0xb1522f,d*(1+extra),.25,0,1,.9,1,0,PI/2)
   if(kind!=='log')a.box(ink,d*(1.003+extra),.25,0,.021,.37,.075)
   else a.box(0xffef93,d*.14,.29,.254,.366,.09,.048,0,0,-d*.66)
   a.ball(0x77a84a,d*(.616+extra),.468,0,.372,.082,.18)
  }
  if(kind!=='log')a.box(0xc8743c,0,.25,.244,1.27+2*extra,.125,.027)
  if(tier>=2)for(let j=0;j<6;j++)a.box(0x502530,0,.25+.247*sin(j),.247*cos(j),1.31+extra*2,.017,.017)
 }else if(kind==='arch'||kind==='banner'||kind==='S'){
  for(const d of [-1,1]){
   a.box(0x123441,d*.966,1.31,0,.111,2.62,.21)
   a.box(gold,d*.966,1.06,0,.134,.13,.23)
  }
  a.box(ink,0,2.49,0,2.17,.197,.56)
  a.box(0x159494,0,1.739,0,1.92,1.32,.168)
  a.box(0x0f485b,0,1.75,.09,1.52,1.26,.025)
  a.box(gold,0,1.096,0,1.98,.061,.196)
  if(kind==='S')a.box(0xb16642,0,2,.18,2.1,.21,.1,0,0,.29)
  if(kind==='banner')for(let j=-4;j<=4;j++)a.box(ink,.2*j,1.097,.109,.076,.114,.029,0,0,.4)
  for(const d of [-1,1])for(let i=0;i<2;i++)a.box(0xffed9c,d*.184,1.52+i*.41,.136,.507,.107,.057,0,0,d*.69)
 }else{
  a.ball(0xff9819,0,0,0,.262,.338,.262)
  a.ball(0xffc33c,0,0,0,.268,.267,.268)
  for(const d of [-1,1]){
   a.cylinder(0xb03b19,0,d*.31,0,.164,.073,.164)
   a.cylinder(0xffad27,0,d*.14,0,.244,.021,.244)
  }
  if(tier===3)for(let k=-3;k<=3;k++)a.cylinder(anime?0xff7637:0xf69522,0,k*.08,0,.274-.006*k*k,.012,.274-.006*k*k)
  a.box(0xff6634,0,-.43,0,.056,.175,.056)
  a.box(ink,0,.008,.268,.285,.285,.025,0,0,.785)
  a.box(0xffffde,0,.008,.29,.21,.21,.025,0,0,.785)
 }
 return a.done()
}

// A missed beat is closed for scoring but still travels past the camera.
// Pull both visuals of a shared beat without changing its lane or timing.
// Only animate beats inside the boost window, so none spring back on expiry.
function magnetPull(s,q,depth,reduced){
 if(s.effect!=='magnet'||q.power||q.taken)return 0
 const eta=Math.max(0,(-depth-pickupRadius)/s.speed)
 const duration=reduced?.2:.4
 if(eta>=duration||eta>=s.expires-s.time)return 0
 const age=Math.max(0,s.time-(s.effectStart??s.time-duration))
 const t=1-eta/Math.min(duration,age+eta||duration)
 return t*t*(3-2*t)
}
export function drawTrail(row,s,back,reduced,place){
 if(row.bypass)return
 const z=s.local-row.at
 for(const q of row.pickups){
  const depth=z-q.offset
  if(depth>back||depth< -49||q.magnetized||q.state==='cancelled'||row.hit&&!q.taken)continue
  const pull=magnetPull(s,q,depth,reduced)
  for(let copy=0;copy<(q.other===undefined?1:2);copy++){
   const lane=copy?q.other:q.lane
   if(q.taken&&lane===q.pickedLane)continue
   const height=row.lanes[lane+1]
   const u=q.time??(q.offset/s.speed)
   const arc=height==='pit'||height==='log'?Math.max(0,1-(u/.35)**2):0
   let y=(height==='arch'?.55:.82+arc*1.2)+(reduced?0:.041*sin(s.time*3+q.offset))
   let x=lane*laneWidth
   if(pull){
    const dx=s.p.x-x
    x+=dx*pull
    y+=(.85+lift(s.p)-.33*crouch(s.p)-y)*pull
    if(!reduced)y+=sin(PI*pull)*(.32+.3*Math.abs(dx))
   }
   const z=depth+pickupRadius*pull
   place(q.power||'light',x,y,z,1-.52*pull)
   place('glow',x,y,z+.24,q.power?1.42:1.03+.35*pull)
  }
 }
}

export function lanternScene(renderer,hero,quality,halo,season=0){
 const anime=quality==='anime',tier=anime?3:['performance','balanced','high','ultra'].indexOf(quality)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.08,64)
 scene.fog=new T.Fog(anime?0xa26383:0x74577d,8,53)
 const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const road=paving(tier,anime)
 const lane=new T.Mesh(new T.PlaneGeometry(6.65,79.2),new T.MeshBasicMaterial({map:road,toneMapped:false}))
 lane.rotation.x=-PI/2;lane.position.set(0,0,-28);scene.add(lane)
 const groves=[grove(tier,anime,mat,0)],tints=colours.map(c=>new T.Color(c))
 const prepare=id=>groves[id]??=grove(tier,anime,mat,id)
 // The veil sits behind the course and changes over eight seconds.
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({fog:false,transparent:true,depthWrite:false,toneMapped:false}))
 veil.position.z=-58;veil.renderOrder=-4
 scene.add(camera);camera.add(veil)
 const atmosphere=[0,.24,.23,.18,.28,.64,.2]
 const moonlight=paintTexture(128,64,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [p,a] of [[0,0],[.27,.13],[.5,.4],[.59,.32],[1,0]])g.addColorStop(p,'rgba(161,199,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 const strip=new T.PlaneGeometry(6.6,5).rotateX(-PI/2)
 const uv=strip.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*1.36-.36*uv.getX(i))
 const light=new T.Mesh(strip,new T.MeshBasicMaterial({map:moonlight,transparent:true,depthWrite:false,toneMapped:false}))
 light.position.set(0,.006,3.6);groves[0].add(light)
 const woods=Array.from({length:4},()=>groves[0].clone())
 scene.add(...woods)
 // Verge props use independent geometry and never consume a course draw.
 const verge=assembly(mat,undefined,true),scatter=rng(4087+season)
 const bloom=[0xff9345,0x85dbac,0xd7efff,0xffb7cd][season]
 for(const side of [-1,1])for(let i=0;i<4+tier*3;i++){
  const x=side*(4.7+scatter()*3),z=scatter()*24-12
  verge.add(new T.OctahedronGeometry(),bloom,x,.21,z,.49,.32,.38,0,scatter(),.26)
  if(tier>=2)for(let k=0;k<3;k++)verge.add(new T.OctahedronGeometry(),bloom,x+.21*k,.48+k*.13,z+.17*k,.16,.16,.089,k,0,k)
 }
 const accents=verge.done()
 const festival=new T.MeshStandardMaterial({roughness:.7})
 const commemorative=assembly(mat,undefined,true)
 for(const sign of [-1,1])for(let i=0;i<4;i++){
  const x=sign*5.14,z=i*6-9
  commemorative.box(0x602d25,x,1.05,z,.09,2.1,.09)
  commemorative.add(new T.OctahedronGeometry(),[0xffabc9,0xffd668,0xf88934,0xb0e4fc][i],x,2.19,z,.31,.56,.31)
 }
 const finials=commemorative.done()
 for(const grove of woods)grove.add(accents.clone(),finials.clone())
 const batches={},dummy=new T.Object3D()
 function batch(name,model,count){
  const m=batches[name]=new T.InstancedMesh(model.geometry,model.material,count)
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
 }
 for(const key of ['branch','panel','gem','bamboo','pad','cart','log','arch','light','roll1','roll2','roll3','roof','pit1','pit2','pit3','arrowL','arrowR','rail','j','s','t','P','H','S','banner','target','trackL','trackR','gate','gold','guard','magnet'])batch(key,obstacle(key,mat,tier,anime),key==='light'?96:key==='target'?80:32)
 const haloMat=new T.MeshBasicMaterial({map:halo,color:0xff922e,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 batch('glow',new T.Mesh(new T.PlaneGeometry(1,1),haloMat),160)
 function place(key,x,y,z,size=1,tilt=0,length=size,spin=0){
  const b=batches[key]
  if(b.count===b.instanceMatrix.count)throw Error('Lantern Run pool overflow '+key)
  dummy.rotation.set(tilt,0,spin)
  dummy.position.set(x,y,z);dummy.scale.set(size,size,length);dummy.updateMatrix()
  b.setMatrixAt(b.count++,dummy.matrix)
 }
 const echo=new T.MeshBasicMaterial({color:0xb4fff8,transparent:true,opacity:.27,depthWrite:false})
 batch('echo',new T.Mesh(new T.SphereGeometry(1,12,8),echo),4)
 const stars=new T.BufferGeometry(),rand=rng(393)
 const pts=[]
 for(let i=0;i<[34,96,190,325][tier];i++)pts.push((rand()<.5?-1:1)*(2.9+rand()*5),rand()*5,rand()*-24)
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const dust=new T.Points(stars,new T.PointsMaterial({color:0xffdf72,size:.068,toneMapped:false}))
 const motes=[dust,dust.clone(),dust.clone()];scene.add(...motes)
 const shade=paintTexture(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,31)
  g.addColorStop(0,'#140e26d9');g.addColorStop(1,'#160c2b00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(2.26,1.61),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 batch('contact',new T.Mesh(new T.PlaneGeometry(3.08,2.2).rotateX(-PI/2),shadow.material.clone()),64)
 batch('dust',new T.Mesh(new T.RingGeometry(.36,.45,12,1,0,PI).rotateX(PI/2),
  new T.MeshBasicMaterial({color:0xffd4a4,transparent:true,side:T.DoubleSide,depthWrite:false})),1)
 batch('spark',new T.Mesh(new T.OctahedronGeometry(.042),new T.MeshBasicMaterial({color:0xffe491,toneMapped:false})),12)

 // One slot per physical ID in the eight-row queue. A farther warning
 // cannot steal a live sign from a nearer object of the same kind.
 const icons=['roll','banner','left','right','jL','jR','sL','sR','tL','tR','wide2','wide3'].map(kind=>{
  const map=paintTexture(96,96,c=>{
   c.translate(48,48)
   c.fillStyle='#172039';c.strokeStyle='#fff6ce';c.lineWidth=6
   c.beginPath();c.arc(0,0,43,0,PI*2);c.fill();c.stroke()
   c.strokeStyle=kind==='banner'?'#80ffef':'#ffcf69'
   c.lineCap='round';c.lineJoin='round';c.lineWidth=9
   if(kind.length===2){
    // Top mark shows clearance, bottom arrow shows travel. The sign
    // stays over the predicted lane while the crate crosses beneath it.
    c.scale(kind[1]==='L'?-1:1,1)
    c.lineWidth=7
    c.beginPath();c.moveTo(-22,14);c.lineTo(19,14);c.moveTo(9,5);c.lineTo(19,14);c.lineTo(9,24);c.stroke()
    c.translate(0,-14)
    if(kind[0]==='t'){
     c.strokeStyle='#ff9684'
     c.beginPath();c.moveTo(-9,-9);c.lineTo(9,9);c.moveTo(-9,9);c.lineTo(9,-9);c.stroke()
    }else{
     if(kind[0]==='s'){c.rotate(PI);c.strokeStyle='#80ffef'}
     c.beginPath();c.moveTo(-16,6);c.lineTo(0,-7);c.lineTo(16,6);c.stroke()
    }
   }else if(kind==='left'||kind==='right'){
    c.scale(kind==='left'?-1:1,1)
    c.beginPath();c.moveTo(-24,0);c.lineTo(22,0);c.moveTo(3,-19);c.lineTo(22,0);c.lineTo(3,19);c.stroke()
   }else{
    if(kind.startsWith('wide')){
     c.fillStyle='#ffe8a1'
     const count=Number(kind.at(-1))
     for(let j=0;j<count;j++)c.fillRect((j-(count-1)/2)*18-7,21,14,10)
     c.translate(0,-8)
    }
    if(kind==='banner')c.rotate(PI)
    for(const y of [-2,18]){
     c.beginPath();c.moveTo(-21,y);c.lineTo(0,y-17);c.lineTo(21,y);c.stroke()
    }
   }
  })
  return map
 })
 const signs=Array.from({length:66},()=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:icons[0],fog:false,depthWrite:false,depthTest:false,toneMapped:false}))
  o.renderOrder=8;scene.add(o)
  return o
 })
 const all=Object.values(batches)
 const rim=new T.DirectionalLight(0xffbc71,3.45),sky=new T.HemisphereLight(0xc5d5ff,0xa6aad9,1.98)
 rim.position.set(-3,5,-5);scene.add(rim,sky)
 // Share the supplied character's buffers and materials, never its live
 // transforms. The world simulation and camera remain untouched.
 const body=hero.root.clone(),get=name=>body.getObjectByName(name)
 body.visible=true;get('Leaf sail').visible=false
 const limbs=[-1,1].map(d=>({d,foot:get('Step '+d),ear:get('Ear '+d),arm:get('Arm '+d)}))
 const balance=get('Balance'),tail=get('Tail')
 body.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
 scene.add(body)
 let height,back,tilt
 function resize(aspect){
  const screenHeight=renderer.domElement.clientHeight||renderer.domElement.height
  if(camera.aspect===aspect&&scene.background&&scene.userData.height===screenHeight)return
  scene.userData.height=screenHeight
  const phone=Math.max(0,Math.min(1,(1.11-aspect)/.65))
  height=3.58+phone*1.12;back=5.65+phone*3.85
  const f=Math.max(.52+.20*phone,3.75/(aspect*Math.hypot(height,back)))
  tilt=Math.atan2(height,back)-Math.atan(.53*f)
  camera.aspect=aspect;camera.fov=Math.atan(f)*360/PI;camera.updateProjectionMatrix()
  veil.scale.set(58*f*aspect,58*f,1)
  scene.background?.dispose()
  scene.background=skyline(aspect,.5-.5*Math.tan(tilt)/f,anime,screenHeight)
 }
 function draw(s,reduced,hints,theme,earned){
  if(theme)festival.color.setHex(theme)
  const canvas=renderer.domElement
  resize(canvas.width/canvas.height)
  const {p,time:t,metres:m}=s,h=lift(p),duck=crouch(p),phase=m*1.46,step=sin(phase)
  const bank=reduced?0:(p.lane*laneWidth-p.x)*.033
  camera.position.set(reduced?0:p.x*.13,height+(reduced?0:h*.105),back)
  camera.rotation.set(-tilt,0,bank*.19)
  const elapsed=impactTime-s.recoil,hit=s.impact
  const scale=(hit?.guarded?.36:1)*(p.changing||p.action&&p.age<elapsed?.52:1)
  const rock=reduced?0:recoilAt(elapsed)*scale
  const flinch=s.recoil?(reduced?.42*sin(PI*elapsed/impactTime):rock/.22):0
  const lag=reduced?0:recoilAt((elapsed-.033)*impactTime/(impactTime-.033))*scale/.22
  const catchFoot=h||reduced?0:Math.max(s.stepBack/.14,flinch*Math.min(1,elapsed/.2))
  const compression=s.recoil?Math.max(0,1-Math.abs(elapsed-.055)/.055)*scale:0
  const twist=hit?.kind==='cart'?(hit.direction||1)*flinch*.29:hit&&'jst'.includes(hit.shape)?hit.direction*flinch*.21:0
  const overPit=hit?.pitEnd-t-(s.finished?elapsed:0)
  const pitFall=overPit>0&&s.recoil&&!reduced?.24*sin(PI*Math.min(1,overPit/.32)):0
  body.position.set(p.x,h-pitFall,.02+rock)
  body.rotation.set(0,PI-bank,bank*2.3)
  const lead=reduced?0:(p.lane*laneWidth-p.x)*.047
  const airAge=t-s.lastJump,landing=Math.max(0,1-(t-s.landed)*6)
  const stretch=reduced?0:.041*Math.sin(Math.min(1,airAge*3)*PI)-.057*Math.max(0,1-airAge*23)-.051*landing
  body.scale.set(.57-stretch*.4,.57-.162*duck+stretch,.57+.04*duck)
  balance.position.set(-lead,1.13-.34*duck-.087*compression-(hit?.kind==='arch'?.14*flinch:0)+.09*Math.abs(step)*(1-duck),.14*duck)
  balance.rotation.set(.12+.77*duck+(hit?.kind==='log'?.33:.09)*compression-.157*flinch,.068*step+twist,.05*step)
  tail.rotation.x=.1+.22*step+.44*duck
  for(const {d,foot,ear,arm} of limbs){
   foot.position.set(.369*d,.2*Math.max(0,d*step)*(1-duck)+.15*h,.1-.26*d*catchFoot-.42*d*cos(phase)*(1-duck)+.92*duck)
   foot.scale.y=1-Math.max(0,d*lead)*1.25
   foot.rotation.x=.33*Math.max(0,d*step)-.28*h-duck
   ear.rotation.z=d*(.059+.053*step+.14*h)
   ear.rotation.x=-.19-1.24*duck+.27*lag+.11*cos(phase)
   arm.rotation.set(-.3-.38*lag+.55*d*cos(phase),0,d*(.12+.42*h+.9*duck))
  }
  const land=Math.max(0,1-(t-s.landed)*5)
  const unsupported=s.rows.some(q=>q.pit&&!q.bypass&&s.local>=q.at+q.pit.near&&s.local<=q.at+q.pit.far&&Math.abs(p.x-q.pit.lane*laneWidth)<=q.pit.width)
  shadow.visible=!unsupported
  shadow.scale.setScalar(1+(reduced?0:land*.18))
  shadow.position.set(p.x,.022,.11);shadow.material.opacity=1-h*.44
  road.offset.y=m/13.2
  const offset=m%24,journey=s.mode==='infinite'&&s.scenery!==false
  const stage=s.setting=journey?settingAt(t,s.seed):0
  const start=t>=720?720+Math.floor((t-720)/120)*120:stages[stage]
  const previous=journey&&start?settingAt(start-1,s.seed):stage
  const fade=Math.min(1,(t-start)/8)
  scene.fog.color.copy(tints[previous]).lerp(tints[stage],fade)
  veil.material.color.copy(scene.fog.color)
  veil.material.opacity=atmosphere[previous]+(atmosphere[stage]-atmosphere[previous])*fade
  veil.visible=veil.material.opacity>0
  rim.color.copy(scene.fog.color).lerp(tints[0],.22).lerp(sky.color,.28)
  rim.intensity=3.3+Math.max(0,1-(t-s.near)*4)*3+Math.min(1,s.chain/60)*.7
  dust.material.color.set(stage===5?0xbbffbc:0xffdf72)
  if(journey)prepare(settingAt(t+12,s.seed))
  for(let i=0;i<4;i++){
   const tile=Math.floor(m/24)+i,wood=woods[tile%4]
   if(wood.userData.tile!==tile||wood.userData.seed!==s.seed||wood.userData.mode!==s.mode){
    const id=journey?settingAt(Math.max(0,t+(tile*24-m)/s.speed),s.seed):s.rows.find(q=>q.at+s.origin>=tile*24-12)?.stretch||0
    wood.geometry=prepare(id).geometry
    wood.children[0].visible=id===1||id===5
    Object.assign(wood.userData,{tile,seed:s.seed,mode:s.mode})
   }
   wood.children[1].material=theme?festival:mat
   wood.children[2].visible=!!earned
   wood.position.z=offset-i*24
  }
  for(let i=0;i<3;i++)motes[i].position.set(.18*sin(t),.22*cos(t*.96),offset-24*i)
  for(const b of all)b.count=0
  if(s.ghost){
   const other=s.ghost.p,y=lift(other)+.85-.33*crouch(other)
   echo.opacity=s.rows.some(q=>until(q,s)<.75&&until(q,s)>-.16)?.065:.25
   if(Math.abs(other.x-p.x)>.16||Math.abs(lift(other)-h)>.15||other.action!==p.action){
    place('echo',other.x,y,-.12,.77,0,.6)
    for(const d of [-1,1])place('echo',other.x+d*.33,y+.71,-.1,.17,0,.13)
   }
  }
  if(stage===6)for(let j=0;j<10+tier*4;j++){
   const u=(j*5.17+(reduced?0:t*.54))%8
   const x=(j%2?1:-1)*(4.35+sin(j)*.74),y=4.1+u,z=offset-25-j*1.26
   place('light',x,y,z,.92)
   place('glow',x,y,z+.19,1.46)
  }
  batches.dust.material.color.set(season===2?0xe3f6ff:season===3?0xfecadd:stage===2?0xbffaff:stage===1||stage===4?0xd3eba0:0xffd4a4)
  if(!reduced&&!unsupported){
   if(s.multiplier>=5)for(let i=1;i<=(s.multiplier===8?9:4);i++)
    place('glow',p.x+.15*sin(i+t*11),.18,i*.34,.75-i*.06)
   if(duck||s.multiplier>=6)for(let i=0;i<4;i++){
    const v=(t*2+i*.25)%1
    place(s.multiplier>=6?'guard':'contact',p.x+(i%2?-1:1)*(.34+v*.36),.06+.21*sin(v*PI),.34+v*1.72,.34*(1-v),v*4)
   }
  }
  if(land&&!reduced&&!unsupported){
   place('contact',p.x,.029,.25,land*.73)
   place('dust',p.x,.041,.39,1.24-.75*land)
   batches.dust.material.opacity=.44*land
  }
  if(s.recoil&&hit?.guarded&&!reduced){
   const life=s.recoil/impactTime
   place('guard',hit.x+.65*sin(5*elapsed),.24+1.45*life,.6,.78*life,life*3)
  }
  // Only the floating sprites are hints. Keep hazard meshes and road markings intact.
  for(const sign of signs)sign.visible=false
  let nearest=-1
  const turn=hints&&s.rows.find(q=>q.exit&&!q.hit&&!q.bypass&&until(q,s)<=2.1&&until(q,s)>=-.32)
  if(turn){
   const left=until(turn,s)
   // Hold the exit over its open lane. Keep later signs quiet through
   // both gates, even once the runner has crossed the centre beat.
   const depth=Math.min(32,turn.at-s.local+turn.hazards.at(-1).offset)
   const size=(back+depth)*2*Math.tan(camera.fov*PI/360)*Math.max(.044,23/scene.userData.height)
   const arrow=signs[64],action=signs[65]
   arrow.visible=left>-.24&&!(left<.2&&p.lane===turn.destination)
   arrow.material.map=icons[turn.exit<0?2:3]
   arrow.position.set(turn.destination*Math.max(laneWidth,1.1*size),2.97,-depth)
   arrow.scale.setScalar(size)
   action.visible=left>.19
   action.material.map=icons[turn.pit?0:1]
   action.position.set(turn.lane*Math.max(laneWidth,1.1*size),3.32,-depth)
   action.scale.setScalar(size)
  }
  if(tier)for(let j=-4;j<3;j++)for(const d of [-1,1])place('glow',d*3.57,2.96,offset+j*12-18.2,tier===1?1.34:1.82)
  if(s.lastTrail)drawTrail(s.lastTrail,s,back,reduced,place)
  for(const row of s.rows){
   if(row.bypass)continue
   const z=s.local-row.at,eta=until(row,s)
   if((row.slalom||row.motion==='gates'||row.motion==='charge'||row.motion==='bridge')&&z<2)place('gate',row.lane*laneWidth,.02,z)
   for(let i=0;i<(row.hazards?.length??3);i++){
    const o=row.hazards?.[i],key=o?.key||row.lanes[i]
    if(!key||row.hazards&&!o||z-(o?.offset||0)>=(row.exit||row.pit?8:3)||z< -50)continue
    const moving=key==='pit'?'pit':o?.motion||o?.path||(row.motion==='tunnel'&&key!=='cart'?'tunnel':'')
    let depth=-ahead(row,i,-z,-eta),size=1,tilt=0
    const x=hazardX(row,i,-eta),y=hazardY(row,i,-eta)
    const remaining=eta+(o?.delay||0)
    if(hints&&moving&&(!turn||row.index<turn.index)&&!row.hit&&remaining<=2.4&&remaining>.18){
     if(nearest<0)nearest=row.index
     const near=row.index===nearest
     const sign=signs[o.id%64],side=o.direction<0?0:1
     const target=row.motion==='bridge'||moving==='charge'||moving==='gates'
     const symbol=target?(row.lane<o.lane?2:3):key==='arch'&&moving!=='box'?1:moving==='box'?4+'jst'.indexOf(o.shape)*2+side:moving==='stop'?2+side:moving==='banner'?1:o.span>1?8+o.span:0
     sign.material.map=icons[symbol];sign.visible=true
     sign.renderOrder=near?9:8
     // At maximum speed the log is 46.4 m away with 1.6 s left.
     // Keep the width marker in front of the far plane, clear of fog.
     const signZ=Math.max(-32,depth)
     sign.position.set(o.lane*laneWidth,(moving==='banner'||row.split&&o.delay||row.pit&&moving==='box'?4.35:2.88)+(near?0:1.32),signZ)
     sign.scale.setScalar((back-signZ)*2*Math.tan(camera.fov*PI/360)*Math.max(.041,22/scene.userData.height)*(near?1:.81))
     sign.material.opacity=Math.min(near?1:.7,(remaining-.18)*6)
    }
    if(key==='pit'){
     if(o.path==='bridge'){
      for(let j=0;j<o.span;j++){
       const u=x+(j-(o.span-1)/2)*laneWidth
       const drop=Math.min(1,Math.max(0,(1.4-eta)*1.42))
       if(drop<1){
        place('pad',u,-drop*.39,depth,1,drop*.66,2.2)
        place('target',u,.17,depth)
       }
      }
     }else if(o.path==='pad'){
      const u=laneWidth*(row.destination-row.exit*Math.max(0,Math.min(1,eta)))
      place('pad',u,.022,depth-o.far-.88)
     }
     place('pit'+o.span,x,0,depth,1,0,(o.far-o.near)/4)
     continue
    }
    if(moving==='stop')place('target',0,.03,z)
    if(moving==='box'){
     place(o.direction>0?'arrowR':'arrowL',0,row.pit?.12:.02,depth)
     if(o.shape==='s')place('rail',0,0,depth)
    }
    // The struck object clears away without disturbing adjacent lanes.
    if(row.index===hit?.row&&i===hit.lane){
     const u=1-s.recoil/impactTime
     if(u>=1)continue
     depth=hit.z-(reduced?0:.92*u*(2-u))
     tilt=reduced?0:-.55*u
     size=1-u*u
    }
    // Lift a cleared beam out of the camera line behind the player.
    if(key==='arch'&&depth>.65&&row.index!==hit?.row){
     size*=Math.max(0,1-(depth-.65)*2)
     if(!size)continue
    }
    if(['branch','bamboo','gates','charge','rotor','bounce','cargo'].includes(moving)){
     const angle=hazardAngle(o,-eta),stem=moving==='bamboo',wide=o.span===3
     const shape=stem?'bamboo':moving==='gates'?'panel':moving==='branch'?'branch':moving==='cargo'?'j':wide?(key==='arch'?'roof':'roll3'):'cart'
     // Keep the base of the bamboo planted while its tip falls.
     const u=stem?o.direction*3.12*(1-cos(angle)):0
     const rise=stem?Math.abs(sin(angle))*3.12:moving==='rotor'?Math.abs(sin(angle))*3.25:0
     place(shape,x+u,y+rise+(key==='arch'?4*(1-size):0),depth,size,tilt,size,angle)
     if(eta>.16&&eta<2.2){
      if(moving==='branch'&&!reduced)for(let n=0;n<4;n++)place('guard',x-o.direction*1.87,2+n*.24+.12*sin(t*14+n),depth,.4,n*.4)
      if(moving==='charge')for(let n=1;n<=3;n++)place('target',x,.05,depth+n*Math.min(1.58,eta*1.9),.56)
      else if(moving!=='branch'&&moving!=='gates')for(let n=0;n<o.span;n++)
       place('target',x+(n-(o.span-1)/2)*laneWidth,.02,depth,moving==='bounce'?Math.min(1.15,.4+eta):.8)
     }
     for(let n=0;n<o.span;n++)place('contact',x+(n-(o.span-1)/2)*laneWidth,.014,depth,size*.83)
    }else if(moving==='roll'){
     const angle=tilt+rollTravel(o,-eta)/.25
     if(o.path||row.split){
      const end=o.lane*laneWidth
      if(o.path==='diagonal')place(o.direction>0?'trackR':'trackL',end,0,z)
      else place('target',end,.01,z-(o.offset||0),.92)
      if(o.path==='bank'&&eta>.5&&eta<2.5)for(let j=0;j<5;j++){
       const sway=reduced?0:.14*sin(14*t+j)
       place('guard',end-o.direction*(1.3+j*.15+sway),.35+j*.24+sway,z-1-j*.24,.34,j+sway)
      }
     }
     place('roll'+o.span,x,.25*(1-cos(angle)),depth-.25*sin(angle),size,angle)
     for(let k=0;k<o.span;k++)place('contact',x+(k-(o.span-1)/2)*laneWidth,.011,depth,size*.76)
    }else{
     const model=o?.shape==='roof'?'roof':moving==='box'||o&&'PHS'.includes(o.shape)?o.shape:moving==='banner'?'banner':key
     place(model,x,y+(key==='arch'&&depth>.65?4*(1-size):0),depth,size,tilt)
     place('contact',x,.011,depth,size*(key==='log'?.76:1))
    }
   }
   const gem=row.bonus
   if(gem&&!gem.taken&&!row.hit&&(!gem.rain||s.effect==='rain'&&s.precision<6)&&z-gem.offset<back&&z>-45){
    for(let i=0;i<gem.quantity;i++)place('gem',gem.lane*laneWidth+(i-(gem.quantity-1)/2)*.46,1.48+.14*sin(i+1),z-gem.offset,.74)
   }
   drawTrail(row,s,back,reduced,place)
  }
  if(!reduced&&s.pickupTime!==undefined){
   const u=(t-s.pickupTime)*2.6
   if(u<1)for(let i=0;i<6+tier*2;i++){
    const a=i*2.4
    place('spark',s.pickupX+cos(a)*(.3+u),s.pickupY+u*1.91+sin(a)*.49,u*.7,(1-u)*1.64)
   }
  }
  for(const b of all){b.visible=b.count>0;b.instanceMatrix.needsUpdate=true}
  renderer.info.reset();renderer.render(scene,camera)
 }
 function dispose(){
  scene.remove(body,...signs)
  for(const sign of signs)sign.material.dispose()
  const owned=new Set([festival,road,shade,...icons,moonlight,scene.background,...groves.map(o=>o?.geometry)])
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)owned.add(o.geometry);if(o.material)owned.add(o.material)})
  for(const object of owned)object?.dispose()
 }
 return {draw,dispose}
}
