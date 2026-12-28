import * as T from 'three'
import {assembly} from './magic.js'
import {rng} from './land.js'
import {furnishingArt} from './furnitureArt.js'
import {surfaces} from './dwelling.js'
import {joinery} from './finishes.js'
import {colours,rod,bud} from './villageArt.js'
const walnut=0x613226,oak=0xa95c34,cream=0xffe2a3,iron=0x433036,brass=0xeeab45
const tint=(c,n)=>new T.Color(c).multiplyScalar(n)
const {PI,sin,cos}=Math
function shell(material,paint,style){
 const a=assembly(material,'wood'),{box,ball,cylinder}=a
 const [wall,floor,rug]=style.map((n,i)=>surfaces[i][2][n])
 const rand=rng(742)
 box(0x46242a,0,-.245,0,13.86,.34,11.84)
 for(let i=0;i<20;i++){
  const z=i*.57-5.415
  for(let x=-6.7;x<6.68;){
   const end=Math.min(6.7,x+2.8+rand()*3.1),w=end-x
   box(tint(floor,.82+.26*rand()),x+w/2,-.054,z,w-.014,.104,.557)
   if(w>.36)for(const j of [-1,1])cylinder(walnut,x+.074,.001,z+j*.17,.017,.006,.017)
   x=end
  }
 }
 a.as('matte').box(wall,0,2.57,-5.77,13.55,5.18,.24)
 for(const s of [-1,1]){
  a.as('matte').box(wall,s*6.77,2.52,-2.17,.22,5.08,7.21)
  box(walnut,s*6.7,.51,3.65,.28,1.03,4.48)
  box(walnut,s*4.19,.32,5.73,5.49,.69,.25)
  box(oak,s*4.19,.674,5.73,5.54,.111,.34)
  box(oak,s*6.7,1.059,3.67,.35,.132,4.46)
  for(let j=-2;j<=2;j++)for(const side of [-1,1]){
   box(tint(oak,.89+rand()*.16),s*6.594,.51,j*2.2+side*.532,.086,.98,1.049)
   box(oak,s*(3.28+j*1.29+side*.31),.54,-5.582,.607,1.07,.12)
  }
  for(const y of [.14,1.075,4.97]){
   box(walnut,s*6.58,y,-2.15,.276,.18,7.44)
   if(s===1)box(walnut,0,y,-5.598,13.45,.18,.22)
  }
  for(let j=0;j<=2;j++)box(walnut,s*6.56,2.574,-5.52+j*3.5,.31,5.22,.268)
  box(walnut,s*1.526,.57,5.68,.22,1.18,.25)
  a.as('brass').ball(brass,s*1.526,1.21,5.68,.153,.155,.153)
  const x=s*3.99
  box(walnut,x,2.89,-5.54,3.68,2.95,.26)
  a.as('glass').box(new T.Color(1.93,1.35,.67),x,2.92,-5.386,3.4,2.58,.067)
  for(let j=-1;j<=1;j++){
   box(oak,x+j*.85,2.91,-5.305,.065,2.71,.077)
   box(oak,x,2.91+j*.661,-5.31,3.5,.063,.081)
  }
  box(oak,x,1.434,-5.346,3.97,.188,.659)
  rod(a,walnut,[x-2.1,4.5,-5.01],[x+2.1,4.5,-5.01],.066)
  for(const side of [-1,1]){
   a.as('brass').ball(brass,x+side*2.16,4.5,-5.01,.112,.112,.112)
   for(let k=0;k<5;k++){
    const hue=tint(paint,.75+.064*k),cx=x+side*(1.14+k*.197)
    a.as('cloth').ball(hue,cx,3.44,-5.05,.192,1.149,.154,0,0,.34*side)
    a.as('cloth').ball(hue,x+side*(1.64+.111*k),1.857,-5.078,.134,.653,.135,0,0,-.235*side)
   }
   a.as('brass').box(brass,x+side*1.888,2.396,-4.98,.67,.123,.223)
  }
  // A peg rail and two tiny landscapes hang above the chair rail.
  const z=-.27
  box(walnut,s*6.553,2.94,z,.145,1.872,2.273)
  box(cream,s*6.462,2.94,z,.078,1.65,2.049)
  box(0x92c7c2,s*6.406,2.94,z,.046,1.39,1.793)
  ball(0xffd36d,s*6.367,3.253,z+.39,.035,.234,.234)
  for(let j=0;j<3;j++)ball([0x749a63,0x598360,0x336751][j],s*(6.37-j*.039),2.49,z+.44*(j-1),.047,.288+rand()*.33,.437)
 }
 // Stone fireplace, layered arch and brass mantel clock.
 a.surface('stone')
  box(0x89614d,0,2.48,-5.06,2.48,5.17,.96)
 for(let j=0;j<12;j++)for(let i=-1;i<=1;i++)
  box(tint(0xb36e50,.7+.37*rand()),i*.824,.192+.424*j,-4.562,.807,.401,.128)
 box(iron,0,1.12,-4.436,2.535,2.12,.23)
 for(const s of [-1,1])for(let j=0;j<5;j++)
  box(tint(0x98735c,.76+.48*rand()),s*1.245,.285+j*.42,-4.529,.526,.403,.876)
 box(0x684d43,0,.107,-4.45,3.37,.222,1.16)
 for(let j=0;j<11;j++){
  const a=j*PI/10
  box(tint(0xc49568,.74+.39*rand()),1.19*cos(a),1.51+.91*sin(a),-4.235,.473,.326,.435,0,0,a)
 }
 a.surface('wood')
  box(walnut,0,2.66,-4.61,3.414,.239,1.371)
 box(oak,0,2.8,-4.552,3.514,.097,1.46)
 cylinder(walnut,0,3.727,-4.342,.682,.33,.682,PI/2)
 cylinder(cream,0,3.727,-4.161,.553,.052,.553,PI/2)
 for(let j=0;j<12;j++)bud(a,oak,.462*sin(j*PI/6),3.727+.462*cos(j*PI/6),-4.111,.037)
 for(const d of [-.97,1.12])rod(a,iron,[0,3.727,-4.08],[.39*sin(d),3.727+.39*cos(d),-4.08],.025)
 for(const s of [-1,1]){
  rod(a,walnut,[-.924,.34+s*.09,-4.117],[.93,.34-s*.09,-4.107],.172)
  for(let j=0;j<5;j++)box([0x476963,0xb15332,0xd9ac64][j%3],s*(.72+j*.144),3.102,-4.295,.128,.47+rand()*.19,.425)
 }
 a.surface('cloth')
  if(rug){
  for(const [y,r,c]of [[.016,2.75,rug],[.037,2.58,cream],[.052,2.5,rug],[.064,2.34,tint(rug,.84)]]){
   a.add(new T.CylinderGeometry(1,1,1,64),c,0,y,0,r,.022,r*.84)
  }
  for(let j=0;j<28;j++){
   const u=j*PI/14
   box(j%2?cream:brass,2.125*sin(u),.084,1.79*cos(u),.196,.013,.203,0,u+PI/4)
  }
  for(let j=0;j<8;j++)ball(tint(rug,1.38),.71*cos(j*PI/4),.081,.62*sin(j*PI/4),.66,.014,.285,0,-j*PI/4)
  cylinder(brass,0,.088,0,.357,.02,.357)
 }
 box(paint,0,.013,4.92,2.55,.046,1.42)
 for(const s of [-1,1]){
  box(cream,0,.044,4.92+s*.549,2.509,.009,.054)
  box(cream,.214*s,.05,4.94,.581,.012,.122,0,s*.68)
 }
 return a.done()
}

// Shared cutaway room. Keep only the active finishes in GPU memory.
export function dwellingArt(g,grains,halo){
 const world=new T.Scene(),h=g.village.dwelling,mat=joinery(grains,false,true)
 world.background=new T.Color(0x393235)
 const fill=new T.HemisphereLight(0xfff5dc,0xe5a48a,1.48)
 const sun=new T.DirectionalLight(0xffe8c3,2.2)
 sun.position.set(-4,9,4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:30})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024)
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.015;sun.shadow.radius=2
 const fire=new T.PointLight(0xff8a32,11,8,1.65)
 fire.position.set(0,1.11,-3.66)
 world.add(fill,sun,fire)
 const flame=new T.IcosahedronGeometry(1,1)
 const tongues=Array.from({length:9},(_,i)=>{
  const m=new T.Mesh(flame,new T.MeshBasicMaterial({color:i%2?0xff9926:0xffdc65}))
  m.position.set((i-4)*.185,.62,-4.14+(i%2)*.135);world.add(m);return m
 })
 const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xff9030,opacity:.58,blending:T.AdditiveBlending,depthWrite:false}))
 glow.position.set(0,1.17,-3.92);glow.scale.set(4.96,4.63,1);world.add(glow)
 // A small mounted landscape preserves the memory even after a print is deleted.
 const keepsake=assembly()
 keepsake.box(0x633525,0,0,0,1.86,1.22,.1)
 keepsake.box(0xffebbf,0,0,.064,1.7,1.08,.03)
 keepsake.box(0x89cad7,0,0,.09,1.49,.89,.025)
 keepsake.ball(0xffdf84,.35,.18,.117,.16,.16,.025)
 for(const side of [-1,1])keepsake.ball(side<0?0x427364:0x61956c,side*.31,-.22,.14,.46,.24,.024)
 keepsake.box(0x498eb1,0,-.34,.17,1.5,.19,.025)
 const picture=keepsake.done();picture.position.set(-2.42,1.44,-4.57);picture.rotation.y=.2;world.add(picture)
 const photo=new T.Mesh(new T.PlaneGeometry(1.54,.91),new T.MeshBasicMaterial())
 photo.position.z=.206;picture.add(photo);photo.visible=false
 let source
 const rack=assembly()
 rack.box(oak,0,0,0,2.24,.097,.59)
 const shelf=rack.done();shelf.position.set(2.52,1.24,-4.63);world.add(shelf)
 const medals=[0xffc665,0xf77f53,0xa1dfad,0x8fcbff,0xffe385].map((color,i)=>{
  const a=assembly()
  a.cylinder(brass,0,.109,0,.174,.099,.174)
  a.ball(color,0,.34,0,.168,.215,.168)
  a.cylinder(walnut,0,.547,0,.098,.057,.098)
  const lamp=a.done();lamp.position.x=(i-2)*.41;shelf.add(lamp);return lamp
 })
 // The shelf and wall hooks follow the resident, independent of editable furniture.
 const catchArt=assembly()
 catchArt.box(oak,0,0,0,1.61,.082,.5)
 catchArt.cylinder(0x7cbfb9,-.47,.17,0,.28,.26,.12)
 catchArt.cylinder(0xeddba5,-.47,.281,0,.288,.04,.288)
 catchArt.box(0x795132,.28,.4,0,.88,.72,.071)
 catchArt.box(0xffecd1,.28,.4,.052,.78,.62,.05)
 catchArt.ball(0x468aa8,.35,.4,.087,.22,.111,.025)
 catchArt.add(new T.ConeGeometry(.135,.21,3),0x468aa8,.115,.4,.087,1,1,.3,0,0,-Math.PI/2)
 catchArt.ball(0x26374a,.47,.43,.11,.026,.026,.012)
 const catchShelf=catchArt.done();catchShelf.position.set(-2.49,2.28,-4.59);world.add(catchShelf)
 const lock=assembly()
 lock.ball(brass,0,0,0,.22,.258,.062)
 lock.ball(0x388483,0,0,.045,.159,.184,.04)
 lock.add(new T.TorusGeometry(.069,.016,6,14,4.89),brass,0,0,.09,1,1,1)
 for(let j=0;j<19;j++)lock.ball(brass,.16*Math.sin(j*.33),.23+.34*(1-Math.cos(j*.33)),0,.034,.046,.032)
 const locket=lock.done();locket.position.set(2.54,2.45,-4.42);world.add(locket)
 const furnishings=furnishingArt(world,g,mat,halo)
 let current='',mesh
 function update(dt,camera){
  const p=g.valley.pos,style=h.room().style,paint=h.plot()?.paint??0,time=g.time
  const key=paint+'/'+style.join('')
  if(current!==key){
   if(mesh){world.remove(mesh);mesh.geometry.dispose()}
   mesh=shell(mat,colours[paint],style)
   world.add(mesh);current=key
  }
  mat.userData.update({options:{season:1,quality:g.options.quality},mode:g.mode,twilight:g.twilight,rain:0,wet:0})
  picture.visible=h.plot()?.guest>=0&&!!g.village.walks?.memory(h.plot().guest)
  const memories=g.village.s.walks.souvenirs[h.plot()?.guest]||0
  catchShelf.visible=!!(memories&1<<11)
  locket.visible=!!(memories&1<<13)
  const src=g.village.s.walks?.prints?.[h.plot()?.guest]
  if(src!==source){
   source=src;photo.visible=false
   photo.material.map?.dispose();photo.material.map=null
   if(src)new T.TextureLoader().load(src,map=>{
    if(src!==source){map.dispose();return}
    map.colorSpace=T.SRGBColorSpace;photo.material.map=map;photo.material.needsUpdate=true;photo.visible=true
   })
  }
  furnishings()
  const dusk=mat.userData.dusk.value
  sun.intensity=2.04-1.08*dusk
  fill.intensity=1.39-.38*dusk
  fill.color.setHex(0xfff5dc).lerp(moon,dusk)
  sun.color.setHex(0xffe8c3).lerp(moon,dusk*dusk)
  const lit=h.room().fire!==false,records=g.village.s.fair.run
  shelf.visible=!!h.room().shelf&&!!(records.lantern||records.badges)
  medals.forEach((m,i)=>m.visible=i===0?records.lantern:!!(records.badges&1<<(i-1)))
  glow.visible=fire.visible=lit
  fire.intensity=12+.8*sin(13*time)+.73*sin(7*time)
  for(const [i,m] of tongues.entries()){
   const y=.23+.35*sin(i*.39)+.139*sin(time*8+i*5)
   m.visible=lit;m.position.y=.44+y;m.scale.set(.194,y,.117);m.rotation.z=.175*cos(i+time*6)
  }
  const zoom=Math.max(1,1.01/camera.aspect)*Math.tan(27*PI/180)/Math.tan(camera.fov*PI/360)
  const x=p.x*.53,z=p.z*.5
  camera.position.set(x,1+8.45*zoom,z+10.37*zoom)
  camera.lookAt(x,1,z-.28);camera.updateMatrixWorld();g.arm=13
 }
 const moon=new T.Color(0x9fbcff)
 return {world,update}
}
