import * as T from 'three'
import {assembly} from './magic.js'
import {wood,grain,cream,fern,gold,bud,rod} from './villageArt.js'
import {distance} from './land.js'
const hats=['Bare ears','Poppy','Gold crown','Rain cap']
const fresh=()=>({hats:[0,0],carrying:false,hauled:-1})
const valid=p=>!!p&&Array.isArray(p.hats)&&p.hats.length===2&&p.hats.every(n=>Number.isInteger(n)&&n>=0&&n<hats.length)&&
 typeof p.carrying==='boolean'&&Number.isInteger(p.hauled)&&p.hauled>=-1&&p.hauled<=1e9
export const heart={key:'power',fresh,valid,create(t,p){
 const {g,v}=t
 t.layers.push(heartDecor)
 const day=()=>t.neighbours.day()
 const cargo=()=>p.carrying?{x:0,z:-5.8,r:2.6,name:'Deliver cedar',key:'power:drop'}:{x:0,z:16,r:3,name:'Lift cedar',key:'power:lift'}
 const targets=()=>t.age()>=3&&day()!==p.hauled?[cargo()]:[]
 function haul(pickup){
  if(v.zone!=='village'||p.carrying===pickup||!targets().length||distance(v.pos,cargo())>cargo().r)return false
  if(!pickup){p.hauled=day();v.pay({},{wood:6,coin:3})}
  p.carrying=pickup;t.save();return true
 }
 function hat(i){
  if(!v.unlocked()||t.age()<1||![0,1].includes(i))return false
  p.hats[i]=(p.hats[i]+1)%hats.length;t.save();return true
 }
 function climb(){
  if(t.age()<4||v.zone!=='village')return false
  if(!v.enter('loft'))return false
  t.guide.record('loft');t.save();return true
 }
 function panel({card,btn,primary,row}){
  const a=t.age()
  return card('Tree gifts',[
   '8 growth · Wind gliding and little hats',
   '24 growth · Call a shower or regrow the forest',
   '52 growth · Carry cedar from the south bank',
   '90 growth · Unlock the treetop hideaway'
  ].map((line,i)=>(a>i?'✓ ':'')+line).join('<br>'),
  row(primary('power:climb','Climb to treehouse',a<4),btn('power:rain',g.weather===1?'Clear skies':g.options.season===2?'Call snow':'Call rain',a<2),
   btn('power:restore','Grow valley trees',a<2)))+
  (a>=3?card('Cedar delivery',day()===p.hauled?'Delivered today. Another log arrives tomorrow.':p.carrying?'Carry the log to the Heart Tree and interact.':'Take the heavy log across the brook for 6 wood and 3 coins.',
   !p.carrying&&day()!==p.hauled?row(btn('power:south','Visit south bank')):''):'')+
  card('Little companions',!v.unlocked()?'First win hide-and-seek at Orchard House.':a<1?'Grow a sapling to unlock hats.':'Choose a hat for each friend. Wear them anywhere you travel together.',
  row(...['Blue','White'].map((name,i)=>btn('power:hat:'+i,name+' · '+hats[p.hats[i]],a<1||!v.unlocked())),
   btn('power:follow',v.company()==='follow'?'Roam freely':'Follow me',!v.unlocked())))+
  card('Emotes','Turn to the camera for a village portrait.',row(btn('power:wave','Wave'),btn('power:dance','Twirl'),btn('power:bow','Bow')))
 }
 function menu(ctx,op,a,b){
  if(op!=='power')return false
  if(a==='hat')hat(+b)
  if(a==='follow')v.setCompany(v.company()==='follow'?'roam':'follow')
  if(a==='rain'&&t.age()>=2){
   g.weather=g.weather===1?2:1;g.weatherTime=0;g.settings?.weather()
   t.guide.record('weather');t.save()
   t.notice=g.weather===1?'The valley sky is gathering clouds.':'The valley skies are clearing.'
  }
  if(a==='restore'&&t.age()>=2){
   const total=g.restore(true,true)
   t.notice=total?'Restored '+total+' trees across the valley.':'No trees ready. Collect any fallen wood first.'
  }
  if(a==='climb'&&climb()){ctx.close();return true}
  if(a==='south'){ctx.close();v.pos.set(0,0,13.65);return true}
  if(['wave','dance','bow'].includes(a)){
   ctx.close();g.heading=0;g.wave=a==='wave'?.001:0
   t.pose={a,at:g.time};return true
  }
  if(a==='drop'||a==='lift'){
   if(haul(a==='lift')){
    ctx.close();g.message(p.carrying?'Carry the cedar north to the Heart Tree':'Cedar delivered · +6 wood and 3 coins',3.6)
    return true
   }
  }
  ctx.run('heart');return true
 }
 return {heart:panel,menu,targets,hat,haul,climb,available:()=>!!targets().length}
}}
function heartDecor({g,t,add,oak}){
 const a=assembly(oak.material,'wood')
 a.cylinder(wood,0,4.11,0,2.65,.32,2.65)
 for(let j=0;j<18;j++){
  const x=Math.cos(j*Math.PI/9),z=Math.sin(j*Math.PI/9)
  if(z<.86)a.cylinder(grain,x*2.56,4.72,z*2.56,.09,1.15,.09)
  if(z<.86)bud(a,gold,x*2.56,5.3,z*2.56,.13)
 }
 for(const x of [-.51,.51])a.cylinder(wood,x,2.1,2.38,.069,4.2,.069)
 for(let y=.34;y<4.22;y+=.39)a.box(grain,0,y,2.38,1.12,.126,.129)
 const lodge=a.done();oak.add(lodge)
 const b=assembly()
 rod(b,wood,[-1.97,0,0],[1.97,0,0],.475,.41)
 for(const sign of [-1,1]){
  rod(b,cream,[1.96*sign,0,0],[1.986*sign,0,0],.38)
  rod(b,grain,[.94*sign,0,0],[1.09*sign,0,0],.48)
  bud(b,fern,sign*1.19,.39,.16,.286)
 }
 const log=add(b.done())
 return ()=>{
  lodge.visible=t.age()>=4
  log.visible=t.power.available()
  if(t.s.power.carrying)log.position.set(t.v.pos.x,4+.08*Math.sin(g.time*6),t.v.pos.z)
  else log.position.set(0,.52,16)
 }
}
export function treetop(g){
 const world=new T.Scene(),a=assembly()
 world.background=new T.Color(0x96dff0)
 world.fog=new T.Fog(0xffebc0,17,42)
 const sun=new T.DirectionalLight(0xffe295,2.7)
 sun.position.set(5,12,7)
 world.add(sun,new T.HemisphereLight(0xfff1da,0xcba18d,2.3))
 for(let j=-9;j<=9;j++){
  const w=Math.sqrt(8*8-(j*.8)**2)
  a.box(j%2?grain:0xc38344,0,-.22,j*.8,2*w,.39,.782)
 }
 for(let j=0;j<36;j++){
  const u=j*Math.PI/18,x=7.45*Math.sin(u),z=7.45*Math.cos(u)
  a.cylinder(wood,x,.62,z,.104,1.3,.104)
  a.box(wood,x,1.18,z,1.46,.16,.21,0,u)
  if(j%3===0)a.ball(gold,x,1.43,z,.197,.275,.197)
  bud(a,j%3?fern:0xa2c34d,x*1.46,-2.48,z*1.46,3.2,3+.96*Math.cos(j*2),3.3)
  bud(a,cream,x*3,-3,z*3,6,3,4)
 }
 a.cylinder(wood,0,3,-5.7,1.5,11,1.5)
 for(let k=-2;k<=2;k++){
  const x=k*1.77
  a.box(wood,x,1,-4.9,1.6,1.76,1.49)
  a.box(cream,x,1.94,-4.9,1.79,.15,1.62)
  for(let j=0;j<7;j++)a.box([0x932e31,fern,0x506b9d,gold][j%4],x-.62+j*.208,1.28,-4.12,.183,.66+.12*Math.sin(j),.28)
  bud(a,fern,x,2.46,-4.8,.479,.61,.47)
 }
 a.cylinder(0xcb5444,0,.021,0,2.84,.054,2.84)
 a.cylinder(cream,0,.057,0,2.57,.027,2.57)
 world.add(a.done())
 return {world,update(dt,camera){
  const p=g.valley.pos,k=Math.max(1,.8/camera.aspect)
  camera.position.set(p.x*.77,8*k,p.z*.8+9*k)
  camera.lookAt(p.x*.75,1,p.z*.81-1);camera.updateMatrixWorld();g.arm=12
 }}
}
export function littleHats(friend,i){
 const coat=friend.root.getObjectByName('Coat')
 if(!coat)return []
 return [1,2,3].map(j=>{
  const a=assembly()
  if(j===1){
   for(let k=0;k<6;k++)a.ball(0xff5466,.113*Math.sin(k*Math.PI/3),.113*Math.cos(k*Math.PI/3),.16,.095,.088,.053)
   bud(a,gold,0,0,.219,.105)
  }else if(j===2){
   a.cylinder(gold,0,.079,0,.236,.127,.236)
   for(let k=0;k<6;k++)bud(a,gold,.175*Math.sin(k*Math.PI/3),.151,.175*Math.cos(k*Math.PI/3),.083,.137,.081)
  }else{
   a.cylinder(0xd74544,0,.123,0,.365,.061,.365)
   a.ball(0xfe5a45,0,.155,0,.278,.152,.278)
   bud(a,cream,0,.33,0,.054)
  }
  const hat=a.done();hat.visible=false;hat.position.set(j===1?.145:0,i?.587:1.14,.052);hat.scale.setScalar(i?.72:1)
  coat.add(hat);return hat
 })
}
