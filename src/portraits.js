import {drawing} from './figureArt.js'
const {sin,cos,PI,sqrt,abs,exp,pow}=Math
const ink=0x39202a,blush=0xf38d78,light=0xfff7df
export const sides=[-1,1]
export const peach=0xffc28e

// Cross sections from the chin, along the jaw and cheeks to the crown.
// Linework uses the very same profile so lids and lips turn with the face.
function face(a,eyes,closed,id,old,blonde,skin){
 const kid=id===0,wizard=id===5,boy=id===2
 const width=kid?1.047:old?1.077:wizard?.91:.958
 const rows=[
  [0,.015,.035,.106],[.018,.069,.100,.102],[.058,kid?.154:old?.166:.137,.162,.067],
  [.113,kid?.21:old?.218:.195,.209,.028],[.184,.234,.247,-.003],[.24,.247,.257,-.009],
  [.32,.253,.263,-.015],[.41,.249,.265,-.024],[.49,.232,.248,-.028],
  [.54,.182,.188,-.028],[.59,.08,.09,-.028],[.606,.002,.002,-.028]]
 function section(y){
  let i=0
  while(i<rows.length-2&&rows[i+1][0]<y)i++
  const p=rows[i],q=rows[i+1],f=(y-p[0])/(q[0]-p[0])
  return [1,2,3].map(k=>p[k]*(1-f)+q[k]*f)
 }
 const nose=old?.074:kid?.032:.049
 const bridge=(x,y)=>nose*exp(-pow(x/.033,2)-pow((y-.163)/.032,2))+
  .017*exp(-pow(x/.024,2)-pow((y-.204)/.063,2))
 const chin=y=>old?.013*exp(-pow((y-.067)/.051,2)):0
 function project(x,y){
  const [w,d,z]=section(y)
  return z+d*sqrt(Math.max(0,1-(x/(width*w))**2))+bridge(x,y)+chin(y)
 }
 a.patch(64,49,skin,(u,v)=>{
  const y=.606*v,[w,d,z]=section(y),angle=u*PI*2,x=width*w*sin(angle)
  const k=cos(angle)
  return [x,y,z+d*k+(k>0?bridge(x,y)+chin(y):0),.81+.19*Math.min(1,y*12)]
 },true)
 function stroke(layer,c,points,d=.004){
  layer.sweep(c,points.map(([x,y,r])=>[x,y,project(x,y)+d,r]),.52,6,points.length*3)
 }
 function dot(layer,c,x,y,w,h,d){
  layer.patch(22,6,c,(u,v)=>{
   const X=x+v*w*cos(u*2*PI),Y=y+v*h*sin(u*2*PI)
   return [X,Y,project(X,Y)+d]
  },true)
 }
 const eyeY=kid?.231:old?.25:.237,spread=kid?.118:.107
 const W=kid?.06:old?.059:.063,H=kid?.053:old?.041:boy?.034:wizard?.036:.046
 for(const s of sides){
  a.oval(skin,s*.241,.194,-.012,.044,.069,.042,-s*.24)
  a.oval(0xdc7961,s*.258,.195,.011,.021,.045,.019,-s*.32)
  const line=(layer,c,p,d)=>stroke(layer,c,p.map(([x,y,r])=>[s*x,y,r]),d)
  if(kid||!old&&id===3)dot(a,blush,s*.149,.15,.034,.016,.003)
  const tilt=kid?.001:old?-.012:.013
  function lid(u,upper){
   const arc=pow(Math.max(0,1-u*u),.67)
   return eyeY+tilt*u+H*arc*(upper?1:-.82)
  }
  eyes.patch(20,6,0xfffbf2,(u,v)=>{
   const t=u*2-1,x=s*(spread+W*t),y=lid(t,false)*(1-v)+lid(t,true)*v
   return [x,y,project(x,y)+.004]
  })
  const cx=s*(spread-.004),cy=eyeY+.004,r=H*(kid?.568:.79)
  dot(eyes,0x2b2025,cx,cy,r,H*.91,.006)
  dot(eyes,wizard?0x488ea5:boy?0x3f6858:0x885135,cx,cy-H*.12,r*.86,H*.73,.007)
  dot(eyes,0x241c22,cx,cy+.004,r*.62,H*.69,.008)
  dot(eyes,0xffffff,cx-r*.43,cy+H*.34,r*.263,r*.275,.009)
  if(!old)dot(eyes,0xfdecc9,cx+r*.44,cy-H*.46,.004,.004,.01)
  line(eyes,ink,[-1,-.63,-.12,.33,.78,1,1.13].map((t,j)=>
   [spread+W*t,lid(Math.min(t,1),true)+(j===6?.008:0),[.001,.004,.006,.007,.007,.005,.0004][j]]),.009)
  line(eyes,0xa75c4e,[.99,.78,.5,.05,-.53].map((t,j)=>
   [spread+W*t,lid(t,false),[.001,.003,.002,.0015,.0001][j]]),.007)
  line(closed,ink,[[.046,eyeY,.001],[.11,eyeY-.016,.006],[.176,eyeY+.004,.001]],.006)
  const y=eyeY+H+(kid?.035:.044)
  line(a,blonde?0xa86839:old?0x827161:0x4c302b,
   [[.044,y+(kid||old?.004:-.021),.002],[.068,y+(kid||old?.007:-.003),kid?.006:.009],[.123,y+.012,.008],[.176,y-.003,.002]],.006)
  if(old){
   line(a,0xb9765d,[[.065,.208,.001],[.122,.186,.003],[.18,.198,.001]])
   line(a,0xc07a61,[[.084,.106,.001],[.102,.085,.002],[.129,.068,.0006]])
   for(let k=0;k<2;k++)line(a,0xc77e63,[[.161,.221-k*.008,.001],[.195,.212-k*.019,.003],[.213,.197-k*.02,.0006]])
   line(a,0xbd7458,[[.054,.146,.001],[.101,.114,.003],[.135,.08,.001]])
   line(a,0xd1906c,[[.021,.298,.001],[.034,.308,.003],[.034,.33,.0004]])
  }
 }
 stroke(a,0xb7644d,[[-.022,.157,.001],[-.012,.152,.004],[.002,.154,.001]],.004)
 const smile=wizard||id===3&&!old
 stroke(a,0x7d3433,[[-.062,.1+(smile?.011:-.006),.001],[-.029,.1,.004],[.005,.098,.0045],[.044,.101,.003],[.059,smile?.108:.096,.0006]],.005)
 stroke(a,0xe39471,[[-.015,.08,.001],[.008,.079,.0025],[.022,.08,.0006]])
}

function hair(a,tail,id,old,flying){
 const kid=id===0,haku=id===2,hat=id===3,howl=id===5
 const c=kid?0x633727:haku?0x183638:hat?old?0xb2aea1:0x633f32:flying?0x19243e:0xf3c469
 const shade=kid?0x38202a:haku?0x0b262b:hat?old?0x837976:0x43282c:flying?0x111b32:0xc57a41
 const gleam=kid?0x754833:haku?0x30605b:hat?old?0xd6cfbf:0x875843:flying?0x374961:0xffe498
 // Sculpt the hairline around the brow and the ears. The longer cuts
 // flare out at the nape, with separate swept tips in the silhouette.
 a.patch(58,22,c,(u,v)=>{
  const angle=u*2*PI,front=cos(angle)
  const lip=(haku?-.037:howl?.048:.121)+(haku?.448:howl?.368:.296)*Math.min(1,Math.max(0,(front-.3)*1.93))
  const end=lip+.014*sin(14*angle+.17)
  const phi=v*PI*.5,rad=pow(Math.max(0,cos(phi)),.63)*(1+.066*sin(v*PI))
  const wave=.008*cos(angle*11+.4)*rad
  const w=(.302+wave+(haku?.057:howl?.034:.001)*(1-v))*rad
  const d=(.325+wave)*rad
  return [w*sin(angle),end+(.656-end)*sin(phi),-.057+d*front,.72+.28*Math.min(1,v*3.5)]
 },true)
 const lock=(col,p)=>a.sweep(col,p,hat?.31:.39,10,12)
 if(kid||haku){
  for(let j=-5;j<=5;j++){
   const t=j/5,bend=kid?.043:.009,x=.237*t
   const l=kid?[.278,.331,.38,.367,.39,.308,.378,.355,.374,.35,.25][j+5]:.355+.005*sin(j*2)
   const d=.279-.115*t*t
   lock(j===-4?shade:c,[[x*.7-bend,.601,.101-.052*t*t,.015],[x-bend*.55,.493,d-.03,kid?.061:.042],
    [x-.008,.411,d+.011,kid?.041:.032],[x+.007,l,d-.004,kid?.0006:.026]])
   if(kid&&j%2!==0)lock(c,[[x*.84-.03,.555,d-.076,.02],[x-.03,.444,d+.02,.045],[x+.012,l-.008,d+.009,.001]])
   if(kid&&j===2)lock(c,[[.09,.561,.11,.024],[.11,.424,.274,.035],[.147,.302,.224,.001]])
  }
 }else{
  for(const s of sides)for(let j=0;j<4;j++){
   const f=j/3,x=s*(.045+.182*f)
   lock(j===2?shade:c,[[x*.5,.6,.117,.027],[x,.505,.246-.098*f,.074],
    [x+.058*s,.42-.063*f,.292-.107*f,.052],[x+s*.048,.365-.148*f,.283-.137*f,.002]])
  }
 }
 for(const s of sides){
  const bob=haku||howl
  for(let j=0;j<(bob?6:2);j++){
   const z=.14-.078*j
   const x=s*(.228+.036*sin(j*.71))
   lock(j%3===2?shade:c,[[x*.61,.551,z*.66,.021],[x,.387,z+.024,.057],[x+s*.042,.23,z,.051],
    [x+s*(bob?.084:.011),bob?(haku?-.051:.003)+.018*cos(j):.119,z-(bob?.074:.02),.002]])
  }
  if(!hat)for(let j=0;j<3;j++){
   const k=.047*j
   lock(gleam,[[s*(.088+k),.525,.217-k*.45,.0004],[s*(.099+k),.507,.245-k*.45,.006],[s*(.12+k),.496,.22-k*.48,.001]])
  }
 }
 if(kid){
  a.oval(0xba313c,0,.438,-.361,.103,.081,.083)
  for(let i=-2;i<=2;i++){
   const f=i/2
   tail.sweep(i===-2?shade:c,[[0,0,0,.041],[f*.081,.035,-.096,.093],
    [f*.108,-.06,-.199,.104],[f*.131,-.278,-.246,.086],[f*.141,-.453+.065*sin(i*4),-.298,.003]],.7,9)
  }
 }
 if(hat){
  const straw=0xf5bd6b,band=0xb52844
  a.loft(straw,[[.495,.503,.482,-.024,.0,.68],[.507,.512,.486,-.024],[.519,.508,.48,-.024],
   [.548,.318,.327,-.037],[.679,.296,.305,-.035],[.704,.248,.244,-.035],[.713,.001,.001,-.035]],42)
  a.loft(band,[[.537,.351,.369,-.036],[.56,.335,.354,-.036],[.592,.328,.337,-.036]],38)
  for(let j=0;j<3;j++)a.oval(j===1?0xff7794:0xe33f63,.298+j*.019,.569+.04*(j%2),.133-.042*j,.048,.048,.048)
  for(let j=0;j<7;j++)tail.oval(j%2?c:shade,.025*(j%2),-.068*j,-.024*j,.085-j*.005,.105,.075,-.48+.9*(j%2))
  for(const s of sides)tail.oval(0x98324d,.072*s,-.443,-.14,.102,.048,.041,s*.42)
  tail.sweep(c,[[0,-.44,-.14,.034],[0,-.53,-.157,.061],[.035,-.609,-.157,.002]])
 }
 if(howl)for(const s of sides){
  lock(c,[[s*.06,.584,.14,.039],[s*.166,.533,.199,.058],[s*.28,.398,.166,.043],
   [s*.382,.339,.119,.001]])
  lock(gleam,[[s*.146,.511,.242,.004],[s*.25,.441,.217,.012],[s*.337,.354,.139,.001]])
  lock(c,[[s*.241,.37,-.074,.057],[s*.304,.181,-.132,.069],[s*.404,.068,-.204,.002]])
  if(s<0)lock(c,[[.088,.577,.168,.039],[.071,.486,.289,.069],[-.002,.357,.302,.051],[-.049,.238,.266,.003]])
  a.sweep(0xffcd53,[[s*.255,.169,.072,.01],[s*.272,.058,.085,.006]])
  a.oval(0xffc24c,s*.262,.15,.077,.026,.025,.024)
  a.loft(0x11857a,[[-.032,.003,.002,.092,s*.276],[.043,.033,.024,.092,s*.276],[.078,.005,.004,.092,s*.274]],8)
 }
}

export function portrait(id,old,flying,skin){
 const a=drawing(),tail=drawing(),eyes=drawing(),closed=drawing()
 face(a,eyes,closed,id,old,id===5&&!flying,skin)
 hair(a,tail,id,old,flying)
 const head=a.mesh('Head'),look=eyes.mesh('Eyes'),blink=closed.mesh('Lids')
 blink.visible=false;head.add(look,blink)
 if(id===0||id===3){
  const braid=tail.mesh('Tied hair')
  braid.position.set(0,id===0?.433:.172,id===0?-.38:-.334)
  if(id===0)braid.rotation.y=-.38
  head.add(braid)
 }
 return head
}
