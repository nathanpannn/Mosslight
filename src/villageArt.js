import * as T from 'three'
import {assembly} from './magic.js'
import {figure} from './visitors.js'
import {rng,distance} from './land.js'
import {lots} from './lots.js'
const {sin,cos,PI}=Math
export const wood=0x884126,grain=0xdf9b50,cream=0xffe4a0,ink=0x402e31,fern=0x4b893e,gold=0xffc545
export const colours=[0xc84932,0x27888a,0xe29b30,0x83527f]
export function rod(a,c,from,to,r=.1,end=r){
 const p=new T.Vector3(...from),q=new T.Vector3(...to),dir=q.clone().sub(p)
 const geo=new T.CylinderGeometry(end,r,dir.length(),8)
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
 a.add(geo,c,...p.lerp(q,.5).toArray(),1,1,1)
}
export const bud=(a,c,x,y,z,w,h=w,d=w)=>a.add(new T.IcosahedronGeometry(),c,x,y,z,w,h,d)
function petals(a,x,z,y,c,size=.22){
 for(let i=0;i<5;i++)bud(a,c,x+cos(i*1.257)*size*.66,y,z+sin(i*1.257)*size*.66,size*.52,size*.4,size*.52)
 bud(a,gold,x,y+.055,z,size*.44)
}
function project(p){
 const a=assembly(),{box,ball,cylinder}=a,r=p.rank,c=colours[p.paint]
 if(p.kind==='home'){
  box(wood,0,.24,0,4.44,.47,3.66)
  box(cream,0,1.5,0,4.14,2.64,3.32)
  for(const side of [-1,1]){
   box(wood,side*1.94,1.52,1.67,.18,2.72,.19)
   box(wood,side*1.28,1.56,1.69,1.05,1.3,.096)
   box(0xffbc55,side*1.28,1.56,1.76,.85,1.1,.073)
   box(ink,side*1.28,1.56,1.81,.065,1.09,.066);box(ink,side*1.28,1.57,1.81,.93,.074,.066)
   if(r>=2){
    box(wood,side*1.28,.99,1.88,1.17,.33,.38)
    for(let j=-2;j<=2;j++)bud(a,j%2?c:0xffeb9d,side*1.28+j*.209,1.26,1.92,.14)
   }
  }
  for(let j=0;j<12;j++)box(wood,0,2.77+j*.149,0,4.22-j*.337,.164,3.39)
  for(const side of [-1,1]){
   box(c,side*1.26,3.464,0,3.26,.291,4.154,0,0,-side*.642)
   for(let i=-5;i<=5;i++)box(r===3?gold:ink,side*1.29,3.56,.384*i,3.31,.122,.056,0,0,-side*.642)
   box(wood,side*2.56,2.494,0,.168,.284,4.25)
  }
  box(ink,0,4.495,0,.349,.24,4.41)
  box(c,0,1.262,1.722,1.035,1.875,.135)
  for(let j=-2;j<=2;j++)box(wood,j*.191,1.282,1.793,.02,1.86,.02)
  bud(a,gold,.34,1.19,1.86,.083)
  box(grain,0,.189,1.99,1.345,.31,.659)
  if(r>=2){box(0x964a39,1.16,3.89,-.8,.61,1.86,.64);box(ink,1.16,4.8,-.8,.77,.23,.77)}
  if(r===3){
   cylinder(ink,0,3.274,1.71,.45,.13,.45,PI/2)
   cylinder(gold,0,3.274,1.8,.325,.115,.325,PI/2)
   for(const k of [-1,1])box(ink,0,3.28,1.899,.06,.704,.055,0,0,k*.78)
  }
  if(p.guest>=0)for(const side of [-1,1])ball(gold,side*.687,2.13,1.91,.136,.222,.136)
 }else if(p.kind==='bridge'){
  for(let j=-6;j<=6;j++)box(j%2?grain:wood,0,.084+.132*cos(j*.26),j*.346,3,.18,.33)
  for(let k of [-1,1]){
   for(let j=-2;j<=2;j++){
    cylinder(c,1.41*k,.386,j,.092,1.08,.092)
    bud(a,r>1?gold:grain,1.41*k,.991,j,.129)
   }
   box(c,1.41*k,.8,0,.17,.117,4.456)
   if(r>1)box(c,1.41*k,.509,0,.104,.098,4.44)
   if(r===3)for(const z of [-2,2])ball(cream,1.41*k,1.21,z,.219,.288,.219)
  }
 }else if(p.kind==='pond'){
  for(let i=0;i<22;i++)bud(a,i%4?0x6e8067:c,2.1*cos(i*PI/11),.06,1.87*sin(i*PI/11),.47,.24,.41)
  cylinder(0x3ea8bb,0,.027,0,2.11,.09,1.896)
  for(let j=0;j<r*3;j++){
   const x=1.38*cos(j*2.4),z=1.24*sin(j*2.4)
   cylinder(fern,x,.114,z,.328,.034,.333);petals(a,x,z,.211,c)
  }
  if(r===3)for(let j=0;j<4;j++)cylinder(0x92eaea,0,.12+j*.235,0,.55-j*.147,.25,.62-j*.141)
 }else if(p.kind==='garden'){
  for(let j of [-1,1]){
   box(wood,0,.114,j*.813,4,.32,1.4)
   box(0x59342b,0,.29,j*.813,3.8,.115,1.21)
   for(let i=-4;i<=4;i++){
    const x=i*.409,y=.69+.17*sin(i*4)+.13*r
    cylinder(fern,x,y/2,j*.813,.049,y,.049)
    bud(a,fern,x+.11,y*.72,j*.813,.229,.087,.15)
    petals(a,x,j*.813,y,i%3?c:cream,.217+r*.03)
   }
   if(r>=2)box(grain,0,.323,j*1.51,4.16,.18,.173)
  }
  if(r===3)for(let j=-3;j<=3;j++)box(wood,j*.59,.65,-1.71,.11,1.4,.09)
 }else if(p.kind==='seat'){
  for(let k of [-1,1]){
   box(c,0,.455,k*.93,3,.14,.472)
   for(let x of [-1,1]){
    box(wood,x,.242,k*.93,.189,.482,.26)
    box(wood,x,.475,k*.36,.189,.95,.189)
   }
  }
  box(grain,0,1,0,3.25,.15,1.29)
  if(r>1)for(let j=-1;j<=1;j++){cylinder(cream,j,1.107,0,.257,.086,.257);bud(a,c,j,1.25,0,.166)}
  if(r===3){cylinder(wood,0,1.77,0,.066,2.79,.066);a.add(new T.ConeGeometry(2.18,.775,14),c,0,3.21,0,1,1,1)}
 }else{
  for(let j=-2;j<=2;j++)for(let k of [-1,1])box(j%2?0xd6bc80:0xe6cb96,k*.65,.031,j*1.31,1.25,.076,1.249,0,.028*j)
  if(p.kind==='lamp')for(let k of [-1,1]){
   cylinder(wood,k*1.94,1.25,0,.095,2.59,.095)
   box(wood,k*1.94,2.465,0,1.456,.111,.128)
   for(let j=0;j<r;j++)ball(j===1?c:cream,k*1.94-.48+j*.48,2.107,.094,.229,.34,.229)
  }
  for(let j=0;j<r*5;j++)petals(a,(j%2?1:-1)*1.68,j*.43-3,.135,c)
 }
 return a.done()
}

function heart(){
 const a=assembly(),rand=rng(678)
 for(let j=0;j<13;j++){
  const u=j*2.4,x=cos(u),z=sin(u)
  rod(a,j%2?wood:0x653924,[0,2.73,0],[2.542*x,-.115,2.542*z],.873,.203)
  rod(a,wood,[0,3.55,0],[3.1*x,6+j*.24,3.1*z],.626,.201)
  for(let k=0;k<4;k++){
   const h=6.17+j*.255+rand()*.86,r=2.1+rand()*1.81
   a.add(new T.DodecahedronGeometry(1,1),[0x276954,0x3d9959,0x87be45,0xb8d65a][Math.min(3,Math.floor((h-6)*.98))],
    r*x+rand()-.5,h,r*z+rand()-.5,1.5+rand(),1.18+rand(),1.4+rand())
  }
  if(j%2===0){
   const y=4.4+rand()*.9
   rod(a,grain,[3.18*x,6.56,3.18*z],[3.18*x,y,3.18*z],.021)
   a.ball(gold,3.18*x,y,3.18*z,.164,.31,.164)
  }
 }
 a.add(new T.CylinderGeometry(.93,1.512,6.2,17),wood,0,3.13,0,1,1,1)
 a.ball(0x94c755,0,9,0,3.34,2.371,3.34)
 return a.done()
}

export function villageWorld(g,halo){
 const t=g.village,{s,v}=t,world=new T.Scene(),rand=rng(551)
 const light=new T.DirectionalLight(0xffebbb,2.62)
 light.position.set(-14,28,11);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-36,right:36,top:34,bottom:-34,near:.3,far:98})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.036
 const sky=new T.HemisphereLight(0xfffbdf,0x8fa5ac,1.62)
 world.add(light,sky);world.background=new T.Color(0xffdfac)
 world.fog=new T.Fog(0xffe6bb,25,68)
 const add=(o,x=0,y=0,z=0)=>{world.add(o);o.position.set(x,y,z);return o}
 const banks=assembly(),leaves=assembly(),flowers=assembly()
 for(let j=0;j<148;j++){
  const a=j*2.4,x=cos(a)*(31+rand()*11),z=sin(a)*(23+rand()*12)
  if(Math.abs(x)<27&&Math.abs(z)<20||Math.abs(z-7)<2)continue
  const h=3.51+rand()*5
  rod(banks,wood,[x,0,z],[x,h,z],.52,.23)
  for(let k=0;k<3;k++)bud(leaves,k%2?0xf7c650:0xa5c758,x+rand()*2-1,h-k*.61,z+rand()*2-1,2.451,2.22,2.45)
 }
 for(let j=0;j<1070;j++){
  const x=rand()*54-27,z=rand()*40-20
  if(Math.abs(x)<1.54||Math.abs(z-7)<1.95)continue
  bud(flowers,j%3?0x9ccd3d:0x558435,x,.07,z,.243,.15+rand()*.22,.19)
  if(j%3===0)bud(flowers,j%2?cream:0xff9f74,x,.32,z,.128)
 }
 for(let j=0;j<136;j++){
  const x=rand()*62-31
  for(const k of [-1,1])bud(banks,j%3?0x778671:0xaeb48a,x,-.213,7+k*1.63,.694,.38,.448)
 }
 const ground=assembly()
 ground.box(0xffffff,0,-.534,-18.37,120,1,47.45);ground.box(0xffffff,0,-.534,27.3,120,1,37.45)
 for(let j=-17;j<=18;j++)banks.box(0xe4bf7b,0,.002,j,2.54,.075,.985,0,.032*sin(j))
 for(const l of lots)if(!l.green&&!l.stream){
  for(const sign of [-1,1]){
   banks.cylinder(wood,l.x+sign*2.48,.206,l.z+2.32,.074,.51,.074)
   bud(banks,cream,l.x+sign*2.48,.495,l.z+2.32,.115)
  }
 }
 const lawn=add(ground.done()),canopy=add(leaves.done())
 lawn.castShadow=false;lawn.material=lawn.material.clone();canopy.material=canopy.material.clone()
 add(banks.done());const field=add(flowers.done());field.castShadow=false
 const water=new T.Mesh(new T.PlaneGeometry(110,3.45),new T.MeshStandardMaterial({color:0x3cabba,roughness:.21}))
 water.rotation.x=-PI*.5;add(water,0,-.124,7)
 const riffle=assembly()
 for(let i=0;i<156;i++)riffle.box(i%3?0xa6e4de:0x6dd6d9,rand()*65-32.5,0,rand()*2.86-1.43,.12+rand()*.64,.027,.037)
 const ripples=add(riffle.done(),0,-.099,7)
 const oak=add(heart(),0,0,-9)
 const glow=add(new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffab3a,blending:T.AdditiveBlending,depthWrite:false})))
 const cache=new Map(),plots=[],guests=new Map()
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:360*3},(_,i)=>i%3===1?rand()*11:rand()*52-26),3))
 const lights=add(new T.Points(particles,new T.PointsMaterial({map:halo,color:0xffff96,transparent:true,size:.26,blending:T.AdditiveBlending,depthWrite:false})))
 const layers=t.layers.map(factory=>factory({world,add,halo,t,g,oak}))
 // The roof, tree and upper balcony share one wood material with the scenery.
 // Substitute a see-through material on just the obstructing meshes.
 const solid=oak.material,veil=solid.clone()
 veil.transparent=true;veil.opacity=.032;veil.depthWrite=false
 const veilTree=blocked=>oak.traverse(o=>{if(o.isMesh)o.material=blocked?veil:solid})
 const drizzle=new T.BufferGeometry(),flakes=new T.BufferGeometry()
 const lines=[],dots=[]
 for(let i=0;i<620;i++){
  const x=rand()*43-21.5,y=rand()*16,z=rand()*43-21.5
  lines.push(x,y,z,x+.05,y-.43,z)
  dots.push(x,y,z)
 }
 drizzle.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 flakes.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 const shower=add(new T.LineSegments(drizzle,new T.LineBasicMaterial({color:0xb9e7ff,transparent:true,depthWrite:false})))
 const flurry=add(new T.Points(flakes,new T.PointsMaterial({color:0xffffff,transparent:true,depthWrite:false,size:.124})))
 function precipitation(season,n){
  const wet=g.rain>.035,snow=season===2
  shower.visible=wet&&!snow
  flurry.visible=wet&&snow||season===3||season===0
  for(const o of [shower,flurry]){
   if(!o.visible)continue
   const pos=o.geometry.attributes.position,rain=o===shower
   const amount=rain?.59*g.rain:snow?.87*g.rain:.67
   o.material.opacity=amount
   if(!rain)o.material.color.setHex(snow?0xffffff:season===3?0xffafcc:0xe28123)
   o.geometry.setDrawRange(0,rain||snow?pos.count:130)
   const dy=(n*(rain?13:snow?1.66:1.24))%16
   for(let i=0;i<pos.count;i+=rain?2:1){
    const y=(dots[rain?i/2*3+1:i*3+1]-dy+16)%16
    pos.setY(i,y)
    if(rain)pos.setY(i+1,y-.43)
    else pos.setX(i,dots[i*3]+Math.sin(n+i)*.95)
   }
   pos.needsUpdate=true
   o.position.set(v.pos.x,0,v.pos.z)
  }
 }
 function refresh(){
  for(const [i,p]of s.plots.entries()){
   const key=p?[p.kind,p.paint,p.rank,p.guest>=0].join('/'):''
   if(key===(plots[i]?.name||''))continue
   if(plots[i])world.remove(plots[i])
   plots[i]=null
   if(!p)continue
   if(!cache.has(key))cache.set(key,project(p))
   const o=plots[i]=add(cache.get(key).clone(),lots[i].x,0,lots[i].z);o.name=key
  }
  for(const o of guests.values())o.visible=false
  t.residents=[]
  for(const [i,p]of s.plots.entries())if(p&&p.guest>=0){
   const id=p.guest
   if(!guests.has(id))guests.set(id,add(figure(id)))
   const o=guests.get(id);o.visible=true
   t.residents.push({i,id,root:o,position:o.position})
  }
 }
 let version=-1
 function update(dt,camera){
  if(version!==t.revision){refresh();version=t.revision}
  const season=g.options.season,n=g.time,scale=.31+t.age()*.207
  lawn.material.color.setHex([0xa5b649,0x80bb50,0xcde5ed,0x9bcf63][season])
  canopy.material.color.setHex([0xff925c,0x83edaa,0xb8d5ec,0xffb0cf][season])
  sky.intensity=[1.73,1.19,.68][g.mode];light.intensity=[2.56,1.99,.61][g.mode]
  light.color.setHex([0xffecbc,0xffab76,0xb1c9ff][g.mode])
  world.background.setHex([0xafe8ed,0xffd28f,0x1b3444][g.mode]);world.fog.color.copy(world.background)
  oak.scale.setScalar(scale)
  glow.position.set(0,3.1*scale,-9+1.36*scale)
  glow.scale.setScalar((2.31+.17*sin(n*2))*scale)
  lights.position.y=.68*sin(n*.63);lights.rotation.y=n*.022
  ripples.position.x=.79*sin(n*.77)
  const zoom=Math.max(1,.94/camera.aspect)
  camera.position.set(v.pos.x,12.4*zoom,v.pos.z+12.3*zoom)
  camera.lookAt(v.pos.x,1.24,v.pos.z-2.95);camera.updateMatrixWorld();g.arm=16
  precipitation(season,n)
  const north=-9-v.pos.z
  veilTree(north>-.65*scale&&north<14*scale&&Math.abs(v.pos.x)<5.78*scale)
  for(const [i,o]of plots.entries())if(o){
   const l=lots[i]
   const tall=s.plots[i].kind==='home'||s.plots[i].kind==='seat'&&s.plots[i].rank===3
   o.material=tall&&Math.abs(l.x-v.pos.x)<2.8&&l.z-v.pos.z>1.3&&l.z-v.pos.z<6.05?veil:solid
  }
  for(const r of t.residents){
   const h=lots[r.i],routine=(g.mode+t.neighbours.day()+r.id)%3,k=r.id+n*[.62,.32,.9][routine]
   r.position.set(h.x+sin(k)*[1.99,.38,1.5][routine],.037+.057*Math.abs(sin(n*6+r.id)),h.z+2.68)
   r.root.rotation.y=distance(r.position,v.pos)<3?Math.atan2(v.pos.x-r.position.x,v.pos.z-r.position.z):cos(k)*1.38
  }
  for(const layer of layers)layer(dt,camera)
 }
 return {world,update}
}
