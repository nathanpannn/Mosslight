import * as T from 'three'
import {assembly} from './magic.js'
import {wood,cream,gold,ink,grain,fern,rod,bud} from './villageArt.js'
const {sin,cos,PI}=Math
const pink=0xff7b9a,red=0xcd2b24,snow=0xfff8ef
export function fairground({add,t,g,halo}){
 const f=t.s.fair,a=assembly()
 for(const d of [-1,1]){
  const x=2.72*d
  a.cylinder(wood,x,1.81,10,.084,3.64,.084)
  bud(a,gold,x,3.79,10,.18)
 }
 let prev
 for(let j=-8;j<=8;j++){
  const x=j*.34,y=3.11+.46*(x/2.72)**2
  if(prev)rod(a,wood,prev,[x,y,10],.015)
  prev=[x,y,10]
  if(j%2===0){
   a.ball(j%4?red:cream,x,y-.25,10,.174,.233,.17)
   a.box(wood,x,y-.47,10,.142,.073,.132)
  }
 }
 add(a.done())
 const prize=assembly()
 prize.ball(0xffbe43,0,0,0,.294,.39,.294)
 for(const d of [-1,1])prize.cylinder(ink,0,d*.36,0,.166,.084,.166)
 prize.box(red,0,-.54,0,.05,.26,.05)
 prize.box(cream,0,0,.286,.18,.18,.04,0,0,.785)
 const lantern=add(prize.done(),-2.38,2.38,10)
 const pennant=assembly(),charm=assembly()
 for(let j=0;j<6;j++)pennant.box(j%2?gold:red,0,-j*.12,0,.74-.108*j,.12,.06)
 const banner=add(pennant.done(),2.38,2.64,10)
 for(let j=0;j<5;j++){
  const z=j*2*PI/5
  charm.add(new T.ConeGeometry(.12,.27,4),gold,.17*sin(z),.17*cos(z),0,1,1,1,0,0,-z)
 }
 charm.ball(cream,0,0,0,.134,.134,.134)
 const star=add(charm.done(),0,2.3,10)
 const gilded=add(lantern.clone(),2.36,1.38,10)
 const seasons=[[],[],[],[]]
 function model(k,b,x=2.39,y=0,z=11.4){
  const o=add(b.done(),x,y,z);seasons[k].push(o);return o
 }
 const pumpkin=assembly()
 for(let j=0;j<9;j++)pumpkin.ball(0xff7920,.42*sin(j*2*PI/9),.68,.42*cos(j*2*PI/9),.41,.68,.41)
 pumpkin.cylinder(fern,0,1.43,0,.113,.33,.125,.24)
 model(0,pumpkin)
 const faces=[0,1,2].map(i=>{
  const b=assembly()
  for(let d of [-1,1])b.ball(ink,d*.283,.81,.753,.106,i===1?.034:.117,.065)
  for(let n=-4;n<=4;n++)bud(b,ink,n*.061,.483+(i===2?.11*cos(n*.68):.006*n*n),.769,.056)
  return model(0,b)
 })
 const shoal=assembly()
 for(let j=0;j<3;j++){
  const y=.55+j*.67
  shoal.ball([gold,pink,0x609be4][j],0,y,0,.66,.29,.205)
  bud(shoal,red,-.68,y,0,.26,.365,.092);bud(shoal,ink,.41,y+.075,.159,.067)
 }
 shoal.cylinder(wood,0,1.17,0,.05,2.31,.05)
 model(1,shoal)
 const tree=assembly()
 tree.cylinder(wood,0,.5,0,.165,1,.165)
 for(let j=0;j<4;j++){
  const y=1.22+j*.62,r=1.19-j*.21
  tree.add(new T.ConeGeometry(r,1.74,12),0x167455,0,y,0,1,1,1)
  for(let m=0;m<9;m++)bud(tree,m%2?red:gold,r*.87*sin(m*2.4),y-.61,.87*r*cos(m*2.4),.103)
 }
 bud(tree,gold,0,4.07,0,.218,.345,.218)
 model(2,tree,-2.44,0,11.34)
 const balls=[0,1,2].map(j=>{
  const a=assembly(),y=[.602,1.493,2.22][j],r=[.72,.55,.424][j]
  a.ball(snow,0,y,0,r,r,r)
  if(j===2){
   a.cylinder(ink,0,2.56,0,.541,.094,.541)
   a.cylinder(ink,0,2.77,0,.315,.47,.315)
   for(let d of [-1,1])bud(a,ink,.132*d,2.31,.38,.06)
   rod(a,0xe47619,[0,2.18,.373],[0,2.14,.75],.083,.014)
  }else if(j===1){
   a.cylinder(red,0,1.89,0,.445,.161,.445)
   for(let d of [-1,1])rod(a,wood,[.37*d,1.43,0],[.91*d,1.75,0],.058)
  }
  return model(2,a)
 })
 const flowers=assembly()
 flowers.box(grain,0,.32,0,1.56,.67,1.23)
 for(let j=0;j<11;j++){
  const x=.57*sin(j*2.4),y=1.27+.33*cos(j*.7),z=.46*cos(j*2.4)
  rod(flowers,fern,[x,.44,z],[x,y,z],.032)
  for(let m=0;m<5;m++)bud(flowers,[pink,0x9657af,gold][j%3],x+.14*sin(m*1.257),y+.14*cos(m*1.257),z,.122)
  bud(flowers,cream,x,y,z+.061,.102)
 }
 model(3,flowers)
 const treasures=[0,1,2].map(()=>{
  const b=assembly()
  b.box(wood,0,.351,0,1.21,.677,.785)
  b.box(gold,0,.698,0,1.29,.17,.88);b.box(gold,0,.46,.429,.21,.32,.056)
  const orb=add(new T.Mesh(new T.SphereGeometry(.56,18,14),new T.MeshStandardMaterial({color:snow})))
  const glow=add(new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffdc60,transparent:true,blending:T.AdditiveBlending,depthWrite:false})))
  return [add(b.done()),orb,glow]
 })
 const geom=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(3*260),3)
 geom.setAttribute('position',pos)
 const flare=add(new T.Points(geom,new T.PointsMaterial({size:.29,color:0xffcc45,transparent:true,depthWrite:false})))
 flare.frustumCulled=false
 return ()=>{
  lantern.visible=!!f.run?.lantern
  const mask=f.run?.badges||0
  gilded.visible=!!(mask&1);banner.visible=!!(mask&2);star.visible=!!(mask&8)
  const k=g.options.season
  seasons.forEach((objects,j)=>objects.forEach(o=>{o.visible=k===j}))
  faces.forEach((o,i)=>{o.visible=k===0&&f.carved===i})
  balls.forEach((o,i)=>{o.visible=k===2&&(f.snow>i||!f.snow&&f.rounds[2]>0)})
  const active=t.fair.locations()
  treasures.forEach(([box,orb,glow],i)=>{
   const q=active.find(p=>p.i===i)
   box.visible=k===0&&!!q;orb.visible=k===2&&!!q;glow.visible=!!q
   if(q){
    box.position.set(q.x,0,q.z);orb.position.set(q.x,.52,q.z)
    glow.position.set(q.x,1.052+.23*sin(g.time*3),q.z);glow.scale.setScalar(3.41)
   }
  })
  const dt=g.time-(t.fireworks??-15)
  flare.visible=dt<9
  if(flare.visible){
   flare.material.color.setHex([gold,0xff719c,0x8df4fa,pink][k])
   for(let i=0;i<260;i++){
    const u=(dt+Math.floor(i/52)*.3)%1.5,j=Math.floor(i/52),r=(1-Math.exp(-u*2.9))*3.7
    pos.setXYZ(i,(j-2)*2.91+sin(i*2.4)*r,5+cos(i*2.4)*r-2*u*u,7.2+sin(i*6.13)*r)
   }
   pos.needsUpdate=true
  }
 }
}
