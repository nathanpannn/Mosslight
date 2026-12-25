import * as T from 'three'
import {project} from './villageArt.js'
import {assembly} from './magic.js'
import {creature} from './wildArt.js'
import {regions} from './regionList.js'
import {beds,cabin} from './estate.js'
import {rng} from './land.js'

export function trailGate(scene,p){
 const a=assembly()
 for(const i of [-1,1])a.box(0x815030,i*1.56,1.6,0,.24,3.32,.24)
 a.box(0x4a8664,0,3.2,0,3.8,.66,.31)
 a.box(0xffde91,0,3.16,.2,.36,.31,.11)
 a.box(0xffde91,0,3.32,.2,.27,.27,.11,0,0,.785)
 const arch=a.done();arch.position.copy(p);scene.add(arch)
}
export function patchWorld(bg,night=false){
 const world=new T.Scene()
 world.background=new T.Color(bg);world.fog=new T.Fog(bg,19,50)
 const sun=new T.DirectionalLight(night?0x9caaff:0xffe2b2,night?1.26:2.31)
 sun.position.set(-7,13,7);world.add(sun,new T.HemisphereLight(night?0xacbbff:0xfff7df,0x927378,night?1.04:1.68))
 return world
}
export function follow(g,camera,height=0){
 const p=g.valley.pos,k=Math.max(1,.91/camera.aspect)
 camera.position.set(p.x*.88,height+11*k,p.z+8.5*k)
 camera.lookAt(p.x*.92,height+.6,p.z-1.55);camera.updateMatrixWorld();g.arm=14
}
export function estateArt(g){
 const t=g.village,s=t.s.estate,world=patchWorld(0xcde5d8)
 const a=assembly(),rand=rng(456),cache=new Map()
 a.box(0x9abc62,0,-.36,0,66,.69,66)
 for(let j=0;j<480;j++){
  const x=rand()*30-15,z=rand()*29-14.5
  a.ball(j%2?0x798f48:0xc7d66f,x,.014,z,.092,.042,.061)
 }
 for(let j=0;j<48;j++){
  const x=Math.cos(j*.131),z=Math.sin(j*.131),r=17/Math.max(Math.abs(x),Math.abs(z))
  a.cylinder(0x7d523b,x*r,1,z*r,.24,3,.24)
  a.ball(j%2?0x4f8149:0x77a751,x*r,2.7,z*r,1.92,1.76+rand(),1.94)
 }
 for(let j=-13;j<14;j++)a.ball(0xcfbd87,0,.004,j,.86,.04,.65)
 world.add(a.done())
 const photo=new T.MeshBasicMaterial({color:0xffe2aa})
 function model(n){
  if(cache.has(n))return cache.get(n).clone()
  const p=new T.Group(),a=assembly()
  a.ball(0x759344,0,.024,0,2.89,.044,2.66)
  const kind=[null,null,'garden','home','home','home','home','pond','bridge','path',null][n]
  if(kind){
   const mesh=project({kind,paint:[0,0,3,2,0,1,3,2,0,0][n],rank:1},undefined,1)
   mesh.scale.setScalar(n>=3&&n<=6?.7:1);mesh.position.y=.09;p.add(mesh)
  }
  if(n===1)for(const side of [-1,1]){
   a.cylinder(0x883f32,side,1,0,.21,2,.21)
   a.ball(0x568f42,side,2,0,1.24,1.56,1.33)
   for(let j=0;j<8;j++)a.ball(0xe54427,side+Math.cos(j*2.4)*1.18,2+Math.sin(j*3.2)*.85,Math.sin(j*2.4)*1.27,.143,.15,.15)
  }
  if(n===3||n===4)for(const j of [-1,1]){
   const m=creature(n===3?7:8);m.position.set(j,.071,1.74);p.add(m)
  }
  if(n===10){
   a.box(0x80533b,0,1.54,0,4.42,2.95,.25)
   const pic=new T.Mesh(new T.PlaneGeometry(3.99,2.45),photo);pic.position.set(0,1.55,.14);p.add(pic)
   for(const j of [-1,1])a.add(new T.OctahedronGeometry(),0xffca50,j*1.52,.56,.51,.29,.55,.29)
  }
  if(!n)a.box(0xefd595,0,.064,0,1.05,.09,1.05,0,.785)
  p.add(a.done());cache.set(n,p);return p.clone()
 }
 const lamp=new T.Mesh(new T.OctahedronGeometry(.42),new T.MeshBasicMaterial())
 lamp.position.set(-1.14,2.76,-9.86);world.add(lamp)
 const lots=[],homes=[]
 let last='',image=''
 return {world,update(dt,camera){
  const region=t.s.journeys.decor
  lamp.visible=region>=0
  if(lamp.visible){lamp.material.color.setHex(regions[region].color);lamp.rotation.y=g.time}
  const key=s.rank+':'+s.plots.join(',')
  if(key!==last){
   last=key
   for(const mesh of [...lots,...homes])if(mesh)world.remove(mesh)
   homes[s.rank]??=project({kind:'home',rank:s.rank,paint:s.rank},undefined,2)
   const h=homes[s.rank];h.position.copy({...cabin,y:0});h.scale.x=1+s.rank*.24;world.add(h)
   beds.forEach(({x,z},i)=>{const o=lots[i]=model(s.plots[i]);o.position.set(x,0,z);world.add(o)})
  }
  const url=Object.values(g.album?.photos||{})[s.photo]
  if(url&&url!==image&&s.plots.includes(10)){
   image=url;photo.map?.dispose();photo.map=new T.TextureLoader().load(image)
   photo.map.colorSpace=T.SRGBColorSpace;photo.color.setHex(0xffffff);photo.needsUpdate=true
  }
  follow(g,camera)
 }}
}
