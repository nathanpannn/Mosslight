import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {swatches} from './farm.js'
import {atFace} from './totoro.js'
import {fittings} from './costumes.js'

const point=(x,y,z)=>new T.Vector3(x,y,z)
const material=color=>new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide})
function piece(group,geo,mat,x=0,y=0,z=0){
 const part=new T.Mesh(geo,mat)
 part.position.set(x,y,z);part.castShadow=true;group.add(part)
 return part
}
function bead(group,mat,x,y,z,w,h,d,tilt=0){
 const m=piece(group,new T.SphereGeometry(1,16,10),mat,x,y,z)
 m.scale.set(w,h,d);m.rotation.z=tilt
 return m
}
function line(group,mat,path,r){
 return piece(group,new T.TubeGeometry(new T.CatmullRomCurve3(path),18,r,8),mat)
}
function haircut(style,fur){
 const group=new T.Group(),parts=[]
 function tuft(x,y,z,dx,dy,dz,w){
  const geo=new T.SphereGeometry(1,22,16),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const t=(p.getY(i)+1)*.5,r=w*(1.35-t)
   p.setXYZ(i,x+t*t*dx+r*p.getX(i),y+dy*t,z+dz*t+r*p.getZ(i))
  }
  geo.computeVertexNormals();parts.push(geo)
 }
 if(style===1)for(let j=-2;j<=2;j++)tuft(.082*j,2.29,.13,-.11+.03*j,.43-.074*Math.abs(j),-.08,.117)
 if(style===2)for(let j=0;j<4;j++)tuft(-.16+j*.067,2.33,.16,.32,.235-.05*j,.055*j,.133)
 if(style===3)for(const s of [-1,1])for(let j=0;j<2;j++)tuft(.115*s,2.325,.12,.078*s,.36-.11*j,.097*j,.108)
 if(parts.length)piece(group,mergeGeometries(parts),fur)
 return group
}
function clip(style){
 const group=new T.Group(),green=material(0x6fae32),lime=material(0xb7cb42)
 if(style===1){
  line(group,green,[point(0,2.37,.17),point(.04,2.62,.19),point(.01,2.76,.19)],.016)
  for(const s of [-1,1])bead(group,s===1?lime:green,.128*s,2.78,.19,.15,.05,.074,s*.38)
 }else if(style===2){
  const petals=material(0xfff4df)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   bead(group,petals,.333+.088*Math.cos(a),2.37+.088*Math.sin(a),.19,.074,.036,.035,a)
  }
  bead(group,material(0xffb429),.333,2.37,.223,.06,.06,.04)
 }else if(style===3){
  const red=material(0xc53347)
  for(let i=0;i<3;i++)bead(group,red,.28+(i%2)*.13+i*.026,2.37-(i===2?.1:0),.198,.082,.089,.079)
  bead(group,green,.397,2.46,.186,.14,.055,.037,.4)
 }else if(style===4){
  const leaf=bead(group,green,0,2.40,.222,.292,.042,.214,-.14)
  leaf.rotation.x=.28
  line(group,lime,[point(-.21,2.46,.15),point(.06,2.432,.247),point(.256,2.37,.31)],.008)
 }
 return group
}
// Each painted smile follows the curved muzzle, including its corners.
function smile(laugh){
 const group=new T.Group(),ink=material(0x291a21),enamel=material(0xfff9df)
 function patch(mat,from,to,upper,lower,depth){
  const geo=new T.PlaneGeometry(1,1,30,6),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const u=from+(p.getX(i)+.5)*(to-from)
   const h=upper(u),y=h+(.5-p.getY(i))*(lower(u)-h)
   const v=atFace(u*(laugh?.428:.395),y)
   p.setXYZ(i,v.x,v.y,v.z+depth)
  }
  geo.computeVertexNormals()
  piece(group,geo,mat).castShadow=false
 }
 const top=u=>1.876+.031*(1-u*u)
 const bottom=u=>1.876-(laugh?.244:.103)*Math.sqrt(Math.max(0,1-u*u))
 patch(ink,-1,1,top,bottom,.013)
 if(laugh)patch(material(0xf3718b),-.62,.62,u=>1.72-.107*u*u+.012*Math.abs(Math.sin(u*6)),u=>bottom(u)+.012,.019)
 for(let j=0;j<10;j++){
  const x=-.954+j*.191
  patch(enamel,x,x+.181,u=>top(u)-.008,u=>laugh?top(u)-.073+.024*u*u:bottom(u)+.009,.024)
 }
 return group
}
function umbrella(){
 const group=new T.Group(),steel=material(0x4b5468),rim=material(0x292e48),wood=material(0xa35b32)
 const fabric=[material(0x343c5c),material(0x505d83)]
 const center=point(-.67,3.56,.10)
 function at(t,a,edge=0){
  const r=1.41*t
  return point(center.x+Math.cos(a)*r,center.y-.45*t*t+.07*edge*t*t*t,center.z+Math.sin(a)*r)
 }
 for(let i=0;i<10;i++){
  const geo=new T.PlaneGeometry(1,1,12,10),p=geo.attributes.position
  for(let j=0;j<p.count;j++){
   const u=p.getX(j)+.5,v=at(p.getY(j)+.5,(i+u)*Math.PI/5,Math.sin(u*Math.PI))
   p.setXYZ(j,v.x,v.y,v.z)
  }
  geo.computeVertexNormals();piece(group,geo,fabric[i%2])
  line(group,rim,[0,.4,.7,1].map(t=>at(t,i*Math.PI/5)),.012)
  const v=at(1,i*Math.PI/5);bead(group,wood,v.x,v.y,v.z,.025,.046,.025)
 }
 line(group,steel,[point(-.96,.91,.166),point(-.833,2,.14),center,point(-.656,3.7,.095)],.019)
 line(group,wood,[point(-.958,.99,.16),point(-1.003,.66,.17),point(-1.115,.61,.17),point(-1.19,.739,.17)],.033)
 group.name='Rain umbrella'
 return group
}
function outfit(root,preview,presence){
 const body=root.getObjectByName('Fur and face'),mouth=root.getObjectByName('Mouth')
 const dye={value:new T.Vector3(1,1,1)},fur=material(swatches[0]),copies=new Map()
 const cuts=[0,1,2,3].map(n=>haircut(n,fur)),clips=[0,1,2,3,4].map(clip)
 const grin=smile(false),laugh=smile(true),shade=umbrella()
 body.add(...cuts,...clips,grin,laugh,shade)
 const hook=root.getObjectByName('Paw').material.onBeforeCompile
 root.traverse(o=>{
  if(!o.isMesh)return
  const src=o.material
  if(!src.map){
   if(preview){if(src!==fur)o.material=src.clone();return}
   if(!preview&&src.onBeforeCompile===T.Material.prototype.onBeforeCompile){
    src.onBeforeCompile=shader=>{shader.uniforms.presence=presence
     shader.fragmentShader='uniform float presence;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(presence<.45) discard;')}
   }
   return
  }
  if(!copies.has(src)){
   const m=src.clone()
   m.onBeforeCompile=shader=>{
    if(!preview)hook(shader)
    shader.uniforms.furDye=dye
    shader.fragmentShader='uniform vec3 furDye;\n'+shader.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\n diffuseColor.rgb*=mix(furDye,vec3(1.),smoothstep(.39,.70,sampledDiffuseColor.r));')
   }
   m.customProgramCacheKey=()=>preview?'barber':'field-coat'
   copies.set(src,m)
  }
  o.material=copies.get(src)
 })
 const original=new T.Color(swatches[0])
 let rainGear=false
 const dress=fittings(root,preview,presence)
 function apply([color,cut,accessory,face],gear={}){
  dress(gear)
  const c=fur.color.set(swatches[color])
  dye.value.set(c.r/original.r,c.g/original.g,c.b/original.b)
  cuts.forEach((group,i)=>group.visible=i===cut&&!gear.hat)
  clips.forEach((group,i)=>group.visible=i===accessory&&!gear.hat)
  mouth.visible=face===0;grin.visible=face===1||face===3;laugh.visible=face===2
  rainGear=face===1;shade.visible=rainGear
 }
 function update(g){
  shade.visible=rainGear&&!g.inside&&!g.valley?.zone&&!g.swim&&!g.rest&&!g.swing&&!g.slam&&!root.getObjectByName('Leaf sail').visible
  if(shade.visible)root.getObjectByName('Arm -1').rotation.set(-.045,0,-.078)
 }
 return {apply,update}
}
export function makeBarber(hero,presence,g){
 const model=hero.root.clone(true)
 const field=outfit(hero.root,false,presence)
 const canvas=document.createElement('canvas')
 canvas.setAttribute('aria-label','Live Totoro preview')
 let render
 function show(style,turn,gear={}){
  if(!render){
   const scene=new T.Scene(),lamp=new T.DirectionalLight(0xfff3d8,2.25)
   const camera=new T.OrthographicCamera(-2,2,2.2,-2.2,.1,16)
   const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
   renderer.setSize(640,704,false)
   const view=outfit(model,true)
   lamp.position.set(-3,5,4)
   scene.add(model,new T.HemisphereLight(0xfff7ef,0xedbf9e,1.77),lamp)
   render=(style,turn,gear)=>{
    const s=g?.valley?.state
    if(s){
     model.getObjectByName('Flight feathers').visible=false
     model.getObjectByName('Star lantern').visible=s.light&&g.valley.bag.lamp>0
     model.getObjectByName('Straw hat').visible=s.hat&&!gear.hat
     model.getObjectByName('Red sash').visible=s.sash&&!gear.coat
     const scarf=model.getObjectByName('Ribbon scarf')
     scarf.visible=!!s.outfit&&!gear.coat
     if(s.outfit)scarf.material.color.set([0,0xcf3b52,0x2779bc,0xfab53d][s.outfit])
    }
    view.apply(style,gear);model.rotation.y=turn
    const geared=style[3]===1,scale=geared?1.06:.84
    camera.zoom=1/scale;camera.position.set(geared?-.39*Math.cos(turn):0,geared?1.83:1.46,6)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
   }
  }
  render(style,turn,gear)
  return canvas
 }
 return {...field,show}
}
