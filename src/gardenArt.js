import * as T from 'three'
import {models as plantModels} from './detail.js'
import {fruit} from './fruit.js'
import {assembly} from './magic.js'
import {crops,footprint,growTime} from './farm.js'
import {TAU,sites,lifts,falls,nest,rng,distance} from './land.js'

// A small number of shared meshes carry all foliage and fruit.
export function plant(crop,ripe,level){
 const a=assembly(),r=rng(784)
 const ball=(...args)=>a.add(new T.SphereGeometry(1,8,6),...args)
 a.cylinder(0x78402b,0,.36,0,.093,.79,.093)
 for(let j=0;j<7;j++){
  const u=j*2.4,x=.425*Math.sin(u),z=.425*Math.cos(u),y=.64+.26*r()
  a.add(new T.DodecahedronGeometry(1),0x286539,x,y,z,.49,.44,.49)
 }
 for(let j=0;j<80;j++){
  const u=j*2.399,h=.14+r()*1.98,s=Math.sin(h)
  const x=.87*Math.sin(u)*s,z=.87*Math.cos(u)*s,y=.83+.64*Math.cos(h)
  const green=[0x278753,0x459d37,0x80bc3a,0xb4d845][(r()*2.75+Math.cos(h)*.83)|0]
  const roll=.33*r(),tilt=-.12+Math.cos(h)*.62
  const w=level?.09+.019*(j%3):.115
  ball(green,x,y,z,w,.048,.205,tilt,u,roll)
  if(level&&j%3===0)ball(0x97be5a,x,y-.02,z,w*.94,.034,.184,tilt,u,roll)
  if(level>=2&&j%2===0){
   a.box(0xb1cc57,x,y+.047,z,.01,.009,.31,tilt,u,roll)
   if(level===3&&j%4===0)for(const side of [-1,1])
    a.box(0x89ae45,x+side*.04*Math.cos(u),y+.043,z-side*.04*Math.sin(u),.078,.006,.009,tilt,u+side*.4,roll)
  }
 }
 if(ripe)for(let q=0;q<13;q++){
  const u=q*2.4,h=.24+1.42*((q%5)/4),s=Math.sin(h)
  const count=crop===1?2:3
  for(let j=0;j<count;j++){
   const k=u+(j-(count-1)*.5)*.208,x=Math.sin(k)*s*.995,z=Math.cos(k)*s*.995,y=.92+.66*Math.cos(h)-(j===1?.125:0)
   fruit(a,crop,x,y,z,crop===1?.108:.119,level)
   if(level>=2)a.cylinder(0x627430,x*.96,y+.145,z*.96,.014,.137,.014,-.52*Math.cos(k),0,.52*Math.sin(k))
  }
 }
 else for(let j=0;j<14;j++){
  const a0=j*2.4,x=.65*Math.sin(a0),z=.65*Math.cos(a0)
  ball(0xffedcb,x,1.32,z,.115,.061,.115)
  ball(0xfdb743,x,1.38,z,.05,.034,.05)
 }
 if(level===3)for(let i=0;i<6;i++)ball(0x49332b,.32*Math.cos(i),-.046,.32*Math.sin(i),.24,.033,.23)
 const o=a.done();o.name=ripe?crops[crop].name+' bush':'Blossoms'
 return o
}
export function plantWildBerries(scene,t,items,solids){
 const random=rng(47811),species=crops.map((_,i)=>plantModels(1.94,level=>plant(i,true,level)))
 function bush(x,z,index){
  const p={x,z}
  if(t.slope(x,z)>.34||t.shore(x,z)<3||t.path(x,z)>.13||Math.hypot(x,z)>141)return
  if(Math.hypot(x,z-48)<6||distance(p,falls)<17||distance(p,nest)<39)return
  if(sites.some(s=>distance(p,s)<19)||lifts.some(s=>distance(p,s)<6))return
  if(items.some(a=>distance(p,a)<a.r+(a.kind==='berry'?9:1.45))||solids.some(a=>distance(p,a)<a.r+1.5))return
  const root=species[index].clone()
  root.position.set(x,t.height(x,z),z);root.rotation.y=x*.71;scene.add(root)
  items.push({x,z,root,r:.83,h:1.42,kind:'berry',crop:index,max:1,scale:1,respawn:root.position.clone()})
  return true
 }
 let count=0
 for(const [x,z] of [[4.7,40.1],[-8,33],[5.1,52],[-15,43],[14.8,29.4],[18,49],[-22,29],[63,42]]){
  if(bush(x,z,count%3))count++
 }
 for(let i=0;i<380&&count<42;i++){
  const x=random()*256-128,z=random()*250-115
  if(Math.hypot(x,z-48)>24&&bush(x,z,count%3))count++
 }
 return species
}

function bedMesh(t,b){
 const a=assembly(),r=rng(8123),ground=t.floor(b.x,b.z)
 // Three concentric bands articulate the dark earth, lighter edge and stake line.
 for(let i=0;i<3;i++){
  const disc=a.add(new T.CylinderGeometry(1,1,1,36,1,false,0,TAU),[0x70412c,0x995437,0x69361f][i],0,.008+i*.025,0,1.63-i*.125,.123,1.63-i*.125)
  const v=disc.attributes.position
  for(let j=0;j<v.count;j++)v.setY(j,v.getY(j)+t.floor(b.x+v.getX(j),b.z+v.getZ(j))-ground)
  disc.computeVertexNormals()
 }
 for(let i=0;i<102;i++){
  const angle=i*2.4,radius=i<36?1.55:1.46*Math.sqrt(r()),x=Math.sin(angle)*radius,z=Math.cos(angle)*radius
  const y=t.floor(b.x+x,b.z+z)-ground+(i<36?.076:.123),size=i<36?.138:.026+r()*.054
  const tint=i<36?[0xbe8653,0x94522a,0xc28d52][i%3]:[0x492916,0x97532a,0x754025][i%3]
  a.add(new T.DodecahedronGeometry(),tint,x,y,z,size*1.34,size*.68,size,.07,angle)
 }
 const soil=a.done()
 soil.name='Tilled soil'
 return soil
}

function fenceMesh(t,b){
 const a=assembly(),posts=footprint(t,b)
 for(const [i,o] of posts.entries()){
  const x=o.x-b.x,z=o.z-b.z,y=o.base-t.floor(b.x,b.z),angle=(i+1)*TAU/12
  a.box(0x783b21,x,y+.45,z,.174,1.16,.174,0,angle)
  a.box(0xe2ae6d,x,y+1.045,z,.207,.062,.207,0,angle)
  a.box(0xf1c37d,x,y+.86,z,.19,.054,.19,0,angle)
  if(!i)continue
  const q=posts[i-1],dx=q.x-o.x,dz=q.z-o.z,dy=q.base-o.base
  for(const h of [.32,.72]){
   const u=Math.atan2(dx,dz),pitch=-Math.atan2(dy,Math.hypot(dx,dz))
   a.box(0xb66531,x+dx/2,y+h+dy/2,z+dz/2,.092,.149,Math.hypot(dx,dy,dz)+.02,pitch,u)
   a.box(0xe89f52,x+dx/2,y+h+.076+dy/2,z+dz/2,.103,.021,Math.hypot(dx,dy,dz)+.02,pitch,u)
  }
 }
 const mesh=a.done();mesh.name='Cedar split rails'
 return mesh
}

export function makeGardenArt(scene,g,foliage,species){
 const farm=g.farm,t=g.terrain,models=new Map(),young=plantModels(1.94,level=>plant(0,false,level))
 const guide=new T.Mesh(new T.RingGeometry(.02,1.72,52,7),new T.MeshBasicMaterial({color:0x80ff9c,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide}))
 guide.name='Plot preview';guide.frustumCulled=false;guide.renderOrder=6
 const coords=guide.geometry.attributes.position.array.slice()
 const circle=new T.Mesh(new T.RingGeometry(1.62,1.74,52),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffef9d,depthWrite:false}))
 circle.frustumCulled=false;circle.renderOrder=7
 const outer=circle.geometry.attributes.position.array.slice()
 scene.add(guide,circle)
 function drape(b,mesh,base){
  const p=mesh.geometry.attributes.position
  for(let k=0;k<p.count;k++){
   const x=b.x+base[3*k],z=b.z+base[3*k+1]
   p.setXYZ(k,x,t.floor(x,z)+.12,z)
  }
  p.needsUpdate=true
 }
 function add(b){
  const group=new T.Group(),bed=bedMesh(t,b),rails=fenceMesh(t,b)
  group.position.set(b.x,t.floor(b.x,b.z),b.z);group.add(bed,rails);scene.add(group)
  const plants=[]
  for(let j=0;j<4;j++){
   const u=j*TAU/4+Math.PI*.25,x=.866*Math.sin(u),z=.866*Math.cos(u)
   const sprout=young.clone()
   sprout.position.set(x,t.floor(b.x+x,b.z+z)-group.position.y+.07,z)
   sprout.rotation.y=u;plants.push(sprout);group.add(sprout)
  }
  models.set(b,{group,plants,rails,bed})
 }
 function update(){
  for(const [b,m] of models)if(!farm.beds.includes(b)){
   scene.remove(m.group);m.bed.geometry.dispose();m.rails.geometry.dispose();models.delete(b)
  }
  const positions=foliage.beds
  const nearby=g.village?.wildlife?.sites.find(q=>Math.hypot(q.x-g.p.x,q.z-g.p.z)<18)
  positions[13]?.set(nearby?.x??500,nearby?.z??500)
  for(let i=0;i<13;i++){
   const b=farm.beds[i]||(i===12&&farm.placing?farm.preview:null)
   positions[i].set(b?.x??500,b?.z??500)
  }
  for(const b of farm.beds){
   if(!models.has(b))add(b)
   const m=models.get(b)
   m.rails.visible=b.fenced
   for(const plant of m.plants){
    plant.visible=b.crop>=0
    if(!plant.visible)continue
    const progress=b.age/growTime
    plant.geometry=progress>=1?species[b.crop].geometry:young.geometry
    plant.scale.setScalar(.145+.52*Math.sqrt(progress))
   }
  }
  guide.visible=circle.visible=farm.placing
  if(guide.visible){
   guide.material.color.set(farm.error?0xff4332:0x34ee8a)
   circle.material.color.set(farm.error?0xff9a78:0xfff0a2)
   drape(farm.preview,guide,coords);drape(farm.preview,circle,outer)
  }
 }
 return {update,models}
}
