import {wake} from './wake.js'
import * as T from 'three'
import {farmDetails,frontGarden,blankFrame} from './farmBuildings.js'
import {joinery} from './finishes.js'
import {sunlight} from './clock.js'
import {project} from './villageArt.js'
import {models} from './detail.js'
import {assembly} from './magic.js'
import {livestock,graze} from './livestock.js'
import {regions} from './regionList.js'
import {growth,beds,cabin} from './estate.js'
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
 const sky=new T.HemisphereLight(0xfff7df,0x927378,1.68)
 sun.position.set(-7,13,7);world.add(sun,sky)
 const blue=new T.Color(0x243956),rose=new T.Color(0xe59972),warm=new T.Color(0xffa455),cool=new T.Color(0xadcaff)
 world.userData.light=g=>{
  const light=sunlight(g.clock.hour),d=light.dusk,n=night?.61+.39*light.night:light.night
  world.background.setHex(bg).lerp(rose,d*.52).lerp(blue,n*.91)
  world.fog.color.copy(world.background)
  sun.color.setHex(0xffe9c7).lerp(warm,d).lerp(cool,n)
  sun.position.set(light.x*10,6+light.y*10,7);sun.intensity=2.27-.78*d-1.19*n
  sky.color.setHex(0xfff7df).lerp(cool,n);sky.intensity=1.52-.24*d-.58*n
 }
 return world
}
export function follow(g,camera,height=0){
 const p=g.valley.pos,k=Math.max(1,.91/camera.aspect)
 camera.position.set(p.x*.88,height+11*k,p.z+8.5*k)
 camera.lookAt(p.x*.92,height+.6,p.z-1.55);camera.updateMatrixWorld();g.arm=14
}
export function estateGround(mat,indexed=true){
 const a=assembly(mat,'soil',indexed),rand=rng(456)
 for(let j=0;j<480;j++){
  const x=rand()*30-15,z=rand()*29-14.5
  a.ball(j%2?0x798f48:0xc7d66f,x,.014,z,.092,.042,.061)
 }
 for(let j=0;j<48;j++){
  const x=Math.cos(j*.131),z=Math.sin(j*.131),r=17/Math.max(Math.abs(x),Math.abs(z))
  a.as('wood').cylinder(0x7d523b,x*r,1,z*r,.24,3,.24)
  a.as('matte','tree crown').ball(j%2?0x4f8149:0x77a751,x*r,2.7,z*r,1.92,1.76+rand(),1.94)
 }
 for(let j=-13;j<14;j++)a.ball(0xcfbd87,0,.004,j,.86,.04,.65)
 return a.done()
}

// The saved URL is the photo revision. Acquire all visible prints before
// releasing old ones, including when two lots exchange pictures in one tick.
export function gallery(blank,loader=new T.TextureLoader()){
 const prints=new Map()
 function bind(material,url){
  if(!url){material.map=blank;return}
  let p=prints.get(url)
  if(!p){
   p={map:blank,used:true}
   prints.set(url,p)
   loader.load(url,tex=>{
    if(prints.get(url)!==p){tex.dispose();return}
    tex.colorSpace=T.SRGBColorSpace;p.map=tex
   })
  }
  p.used=true
  material.map=p.map
 }
 function release(){
  for(const [url,p] of prints){
   if(!p.used){
    prints.delete(url)
    if(p.map!==blank)p.map.dispose()
   }
   p.used=false
  }
 }
 return {bind,release}
}
export function estateBridge(mat){
 return models(4.45,level=>project({kind:'bridge',paint:0,rank:1},mat,Math.max(1,level)),true)
}
export function estateArt(g,grains){
 const t=g.village,s=t.s.estate,world=patchWorld(0xcde5d8)
 const mat=joinery(grains),cache=new Map()
 frontGarden(world,mat,trailGate)
 const soil=assembly(mat,'soil')
 soil.box(0x9abc62,0,-.36,0,66,.69,66)
 const floor=soil.done(),tone=floor.geometry.attributes.color;world.add(floor)
 let season=-1
 world.add(estateGround(mat))
 const blank=blankFrame(),photos=beds.map(()=>new T.MeshBasicMaterial({map:blank}))
 const frames=gallery(blank),yields=beds.map(()=>{
  const m=new T.Mesh(new T.OctahedronGeometry(.26),new T.MeshBasicMaterial({color:0xffc844}))
  world.add(m);return m
 })
 world.userData.harvestMarkers=yields
 const ripple=wake(world,0xffedb6,.23,.184)
 const shadow=document.createElement('canvas');shadow.width=shadow.height=64
 const ctx=shadow.getContext('2d'),falloff=ctx.createRadialGradient(32,32,4,32,32,32)
 falloff.addColorStop(0,'#1c2119aa');falloff.addColorStop(1,'#17291800');ctx.fillStyle=falloff;ctx.fillRect(0,0,64,64)
 const contact=new T.Mesh(new T.PlaneGeometry(6.4,5.16),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}))
 contact.rotation.x=-Math.PI/2
 function model(n){
  if(cache.has(n))return cache.get(n).clone()
  const p=new T.Group(),a=assembly(mat,'wood')
  if(n){const m=contact.clone();m.position.set(.14,.081,.13);p.add(m)}
  if([1,3,4,5,6].includes(n)){
   const planting=models(4.21,(level,painted)=>{
    const batch=assembly(mat,'wood',true)
    farmDetails(p,n,batch,level,painted)
    batch.as('soil').ball(0x759344,0,.024,0,2.89,.044,2.66)
    return batch.done()
   },true)
   p.add(planting)
   if(n===5||n===1){cache.set(n,p);return p.clone()}
  }
  const separate=[3,4,6].includes(n)
  if(!separate){
   farmDetails(p,n,a)
   a.as('soil').ball(0x759344,0,.024,0,2.89,.044,2.66)
  }
  const kind=[null,null,'garden','home','home',null,'home','pond','bridge','path',null][n]
  if(kind){
   const design={kind,paint:[0,0,3,2,0,1,3,2,0,0][n],rank:1}
   const mesh=n===8?estateBridge(mat):models(4.8,(level,paint)=>project(design,mat,Math.max(1,level),paint),true)
   mesh.scale.setScalar(n>=3&&n<=6?.7:1);mesh.position.y=.09;p.add(mesh)
  }
  if(n===3||n===4){
   const stock=livestock(n===3)
   for(const j of [-1,1]){
    const m=j===1?stock:stock.clone();m.name='pen'+j;m.position.set(j,.071,2.52);p.add(m)
   }
  }
  if(n===10){
   a.box(0x80533b,0,1.54,0,4.42,2.95,.25)
   const pic=new T.Mesh(new T.PlaneGeometry(3.99,2.45),photos[0]);pic.name='print';pic.position.set(0,1.55,.14);p.add(pic)
   for(const j of [-1,1])a.add(new T.OctahedronGeometry(),0xffca50,j*1.52,.56,.51,.29,.55,.29)
  }
  if(!n){
   const post=assembly(new T.MeshStandardMaterial({vertexColors:true,roughness:.74}))
   post.box(0x77482d,0,.1,0,1.12,.136,1.12,0,.785)
   for(const angle of [0,1.57])post.box(0xffeca3,0,.181,0,.147,.034,.77,0,angle)
   p.add(post.done())
  }
  if(!separate)p.add(a.done())
  cache.set(n,p);return p.clone()
 }
 const lamp=new T.Mesh(new T.OctahedronGeometry(.42),new T.MeshBasicMaterial())
 lamp.position.set(-1.14,2.76,-9.86);world.add(lamp)
 const lots=[],homes=[]
 const harvest=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial(),12*14)
 harvest.frustumCulled=false;world.add(harvest)
 const dummy=new T.Object3D(),colour=new T.Color()
 function dot(x,y,z,size,tint){
  dummy.position.set(x,y,z);dummy.scale.setScalar(size);dummy.updateMatrix()
  harvest.setMatrixAt(harvest.count,dummy.matrix)
  harvest.setColorAt(harvest.count++,colour.setHex(tint))
 }
 const trees=assembly(mat,'wood')
 for(let j=0;j<4;j++){
  const x=5+j*1.4
  trees.cylinder(0x805539,x,1,-13,.13,2,.16)
  trees.as('matte').ball(j%2?0x509368:0x90a349,x,2.4,-13,.92,1.4,.88)
 }
 const grove=trees.done();world.add(grove)
 world.userData.lots=lots;world.userData.homes=homes
 let last=''
 return {world,update(dt,camera){
  mat.userData.update(g);world.userData.light(g)
  if(season!==g.options.season){
   season=g.options.season
   const color=new T.Color([0xbda35d,0x9abc62,0xd3e3ed,0xafd477][season])
   for(let j=0;j<tone.count;j++)tone.setXYZ(j,color.r,color.g,color.b)
   tone.needsUpdate=true
  }
  const region=t.s.journeys.decor
  lamp.visible=region>=0
  if(lamp.visible){lamp.material.color.setHex(regions[region].color);lamp.rotation.y=g.time}
  const key=s.rank+':'+s.plots.join(',')
  if(key!==last){
   last=key
   for(const mesh of [...lots,...homes])if(mesh)world.remove(mesh)
   homes[s.rank]??=project({kind:'home',rank:s.rank,paint:s.rank},mat,2)
   const h=homes[s.rank];h.position.copy({...cabin,y:0});h.scale.x=1+s.rank*.24;world.add(h)
   beds.forEach(({x,z},i)=>{const o=lots[i]=model(s.plots[i]);o.position.set(x,0,z);world.add(o)})
  }
  const p=g.valley.pos
  const inPond=beds.some(({x,z},i)=>s.plots[i]===7&&Math.hypot((p.x-x)/1.9,(p.z-z)/1.66)<1)
  ripple(dt,p,g.speed>.12,inPond)
  const album=Object.values(g.album?.photos||{})
  grove.visible=s.grove===true
  harvest.count=0
  lots.forEach((lot,i)=>{
   const n=s.plots[i],badge=yields[i]
   const x=lot.position.x,z=lot.position.z,stage=growth(s.next[i]-t.s.wildlife.time)
   if(n===1||n===2&&s.colours?.[i]){
    for(let k=0;k<12;k++){
     const a=k*2.4,r=n===1?1.32:1.78
     const tint=n===1?[0x87aa56,0xffd6cf,0x9fbf45,0xf78a45][stage]:[0,0xea739c,0x8c99e1,0xffce39][s.colours[i]]
     dot(x+r*Math.cos(a),n===1?1.94+.24*(k%4):.52,z+r*Math.sin(a),n===1?.063+.036*stage:.157,tint)
    }
   }
   if(n===2&&s.hive===i+1)for(const d of [-1,1])dot(x+d*Math.sin(g.time*2)*1.1,1.08+.31*Math.sin(g.time*3+d),z+d*Math.cos(g.time*1.6),.091,0xffb52e)
   if(n===7&&t.skills.level('care')>=15)dot(x+Math.cos(g.time)*.76,.16,z+.77*Math.sin(g.time),.23,0xe87f3f)
   badge.visible=n>0&&n<=7&&s.next[i]<=t.s.wildlife.time
   if(badge.visible){
    badge.position.set(lot.position.x,1.38+.19*Math.sin(g.time*3+i),lot.position.z+2.52)
    badge.rotation.y=g.time*2
   }
   if(n===3||n===4)for(const side of [-1,1]){
    graze(lot.getObjectByName('pen'+side),g.time,i,side,g.time-t.estate.fed[i]<4)
   }
   const url=n===10&&album.length?album[s.frames[i]%album.length]:null,photo=photos[i]
   if(n===10)lot.getObjectByName('print').material=photo
   frames.bind(photo,url)
  })
  if(harvest.count){harvest.instanceMatrix.needsUpdate=true;harvest.instanceColor.needsUpdate=true}
  frames.release()
  follow(g,camera)
 }}
}
