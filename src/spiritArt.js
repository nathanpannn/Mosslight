import {drawing,firePaint} from './figureArt.js'
import {sides} from './portraits.js'
const {sin,cos,PI,sqrt}=Math
const purple=0x776080

export function visitor(){
 const robe=drawing(),face=drawing()
 const rings=[[0,.516,.375,.08],[.08,.494,.363,.06],[.44,.405,.329,.01],
  [1.02,.356,.318,0],[1.43,.325,.294,0],[1.84,.292,.261,.025],
  [2.109,.233,.205,.053],[2.206,.184,.143,.064],[2.258,.134,.112,.075],[2.295,.002,.002,.078]]
 robe.patch(44,rings.length-1,0x1c1a27,(u,v,i,j)=>{
  const [y,w,d,z]=rings[j],t=PI*2*u,k=(1-v)**3
  const fold=.029*sin(6*t+v)*k
  return [(w+fold)*sin(t),y+.04*k*(1+sin(t*5)),z+(d+fold)*cos(t),.83+.41*cos(t*6)*k]
 },true)
 const body=robe.mesh('Shadow robe')
 const surface=(x,y)=>.175*sqrt(Math.max(.003,1-(x/(.265+.064*y))**2-(y/.425)**2))
 face.patch(40,28,0xffedcf,(u,v)=>{
  const t=PI*2*u,f=(v-.5)*PI,y=sin(f)*.425
  return [( .265+.064*y)*sin(t)*cos(f),y,.175*cos(f)*cos(t),.85+.15*cos(t)]
 },true)
 function mark(c,x,y,w,h,tilt=0){
  face.patch(24,6,c,(u,v)=>{
   const t=u*PI*2,X=x+w*sin(t)*v,Y=y+h*cos(t)*v+tilt*sin(t)*v
   return [X,Y,surface(X,Y)+.005]
  },true)
 }
 for(const s of sides){
  mark(0x1e1824,.139*s,.089,.057,.021,.002*s)
  mark(0x665063,.139*s,.044,.039,.009,-s*.004)
  for(const k of sides)face.patch(8,12,purple,(u,v)=>{
   const x=s*(.14+.012*v+(u-.5)*.062*(1-v**1.8))
   const y=k===1?.153+.137*v+.008*sin(u*PI):-.194*v+.009*sin(u*PI)
   return [x,y,surface(x,y)+.004]
  })
 }
 mark(0x271d26,0,-.262,.109,.022);mark(purple,0,-.319,.048,.008)
 const mask=face.mesh('Porcelain mask')
 mask.position.set(0,1.864,.227);body.add(mask)
 return body
}

export function hearth(){
 const fire=drawing(),core=drawing(),logs=drawing(),eyes=drawing(),lids=drawing()
 for(const s of sides){
  for(let j=0;j<2;j++){
   const x=s*(.18+j*.21)
   logs.sweep(j?0x573027:0x392329,[[x,.139,-.457,.086],[x,.12,.435,.094],[x,.12,.447,.081]],1,11,4,[0,1,0])
   logs.oval(0x994423,x,.12,.454,.079,.079,.021)
   logs.oval(0xe6631f,x,.12,.474,.052,.051,.014)
  }
 }
 const root=logs.mesh('Embers')
 const hot=(u,v)=>v<.31?0xffb322:v<.61?0xff690c:v<.82?0xf43916:0xd72c27
 const shape=[[.121,.041,.036],[.192,.373,.305],[.396,.555,.431],[.576,.571,.475],[.816,.533,.423],
  [.96,.44,.334,.01,.044],[1.099,.362,.29,.0,.12],[1.223,.262,.21,.0,.171],[1.378,.201,.184,.01,.129],
  [1.581,.102,.107,.024,-.013],[1.753,.001,.002,.0,.093]]
 fire.loft(hot,shape,48)
 // Paint the face onto the curved flame. Keep its ink and the fire in the
 // same moving frame so blinking and flickering cannot lift the eyes off it.
 function mark(layer,c,x,y,w,h,lift){
  layer.patch(26,7,c,(u,v)=>{
   const X=x+w*v*sin(u*2*PI),Y=y+h*v*cos(u*2*PI)
   const j=shape.findIndex(row=>row[0]>Y),a=shape[j-1],b=shape[j]
   const f=(Y-a[0])/(b[0]-a[0])
   const mix=k=>(a[k]||0)*(1-f)+(b[k]||0)*f
   return [X,Y,mix(3)+mix(2)*sqrt(1-((X-mix(4))/mix(1))**2)+lift]
  },true)
 }
 for(const s of sides){
  for(let j=0;j<3;j++){
   const x=s*(.221+j*.058)
   fire.sweep(hot,[[x,.32,0,.106],[x*1.31,.596,.016-j*.095,.183],[x*1.3,.907,.096-j*.093,.131],
    [x*1.38,1.101+s*.1-j*.079,.05,.091],[x*1.58,1.334+s*.122-j*.128,0,.001]],1.22,13,18)
  }
  core.sweep(0xffd127,[[s*.127,.203,.038,.113],[s*.334,.299,.21,.153],[s*.571,.48,.168,.083],[s*.524,.688,.208,.001]],1.3,12,16)
  mark(eyes,0x732724,s*.224,.781,.121,.121,.005)
  mark(eyes,0xffffbd,s*.224,.781,.114,.114,.007)
  mark(eyes,0x22151c,s*.199,.78,.03,.033,.01)
  mark(lids,0x732724,s*.224,.77,.114,.011,.006)
  for(let j=0;j<4;j++)fire.oval(0xff993c,s*(.31+.08*sin(j*4)),1.3+j*.095+.07*s,.11*cos(j),.012,.022,.012)
 }
 core.oval(0xffd32a,0,.298,.326,.443,.111,.169)
 mark(core,0xa72724,0,.541,.207,.099,.006)
 mark(core,0xff7162,0,.496,.116,.042,.009)
 const flame=fire.mesh('Dancing flame',firePaint)
 const blink=lids.mesh('Lids',firePaint)
 blink.visible=false
 flame.add(core.mesh('Firelight',firePaint),eyes.mesh('Eyes',firePaint),blink)
 root.add(flame)
 return root
}
