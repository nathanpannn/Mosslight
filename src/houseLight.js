import * as T from 'three'
import {glassAndShade} from './windows.js'
import {haloTexture} from './sky.js'

// Shadow apertures let the farm windows project their wooden lattice inside.
// The landscape that fills each pane remains opaque in the normal color pass.
export function lightHouse(scene,house){
 const contacts=glassAndShade(scene,house)
 const solar=new T.Vector3(-.82,.49,.71).normalize()
 const sun=new T.DirectionalLight(0xffde9c,3.75),hemi=new T.HemisphereLight(0xfff5e9,0xeebaa3,1.52)
 const fill=new T.DirectionalLight(0xffddb2,.51)
 fill.position.set(2,5,-3)
 sun.target.position.set(0,4.7,0);sun.position.copy(sun.target.position).addScaledVector(solar,40)
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:16,bottom:-16,near:.1,far:83})
 sun.castShadow=true;sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,1536)
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00011
 scene.add(sun,sun.target,hemi,fill);scene.background=new T.Color(0xffedd3)
 scene.fog=new T.FogExp2(0xf1be8b,.012)
 const cut=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 cut.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 panel;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   float h=mod(panel.y,4.8);
   bool top=panel.y>4.79,side=abs(panel.x)>17.7;
   float a=side?panel.z:panel.x;
   float edge=side?(top?abs(a)-6.5:min(abs(a+.19),min(abs(a+8.62),abs(a-8.484)))):min(abs(a),abs(abs(a)-11.67));
   float w=side?(top?3.1225:2.1755):2.83;
   if((side||abs(panel.z)>12.69)&&abs(edge)<w&&h>1.064&&h<3.684){
    float across=abs(fract((edge+w)/(.2*w))-.5);
    float up=abs(fract((h-1.064)/.655)-.5);
    if(across<.446&&up<.451)discard;
   }`)
 }
 const views=[]
 scene.traverse(o=>{
  if(o.userData.kind==='walls'&&o.isMesh)o.customDepthMaterial=cut
  if(['glass','blossom'].includes(o.userData.finish))views.push(o.material)
 })
 const halo=haloTexture()
 const lamps=house.lights.map(l=>{
  const light=new T.PointLight(l.color,l.power,7.6,1.85)
  light.position.set(l.x,l.y-.22,l.z)
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,opacity:.21,color:0xffc66c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.set(l.x,l.y+.39,l.z);glow.scale.setScalar(2.3)
  scene.add(light,glow)
  return {light,power:l.power}
 })
 // Warm dust in suspension within the hall and side rooms.
 const points=new Float32Array(1650)
 for(let i=0;i<points.length;i++)points[i]=Math.random()*[34,9.2,24][i%3]-[17,0,12][i%3]
 const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(points,3))
 const air=new T.Points(dust,new T.PointsMaterial({map:halo,color:0xffedd0,size:.062,opacity:.57,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(air)
 const dim=new T.Color(0x90b2de),warm=new T.Color(),cool=new T.Color()
 function update(g){
  contacts(g)
  const w=g.cloud,{day,dusk,night}=g.lightPhase
  const tint=(dst,a,b,c)=>dst.setHex(a).multiplyScalar(day)
   .add(warm.setHex(b).multiplyScalar(dusk)).add(cool.setHex(c).multiplyScalar(night))
  tint(sun.color,0xffe2b5,0xffb367,0xb2c9ff)
  sun.intensity=(4.22*day+3.05*dusk+.74*night)*(1-.82*w)
  tint(hemi.color,0xfff9ec,0xffdac1,0x98beff)
  hemi.intensity=(1.38*day+1.23*dusk+.88*night)*(1-.16*w)
  fill.intensity=.45*day+.33*dusk+.22*night
  for(const win of views)tint(win.color,0xfff6dc,0xffb887,0x4e73a1).lerp(dim,w*(.77-.69*night))
  for(const {light,power}of lamps)light.intensity=power*(.75+.14*dusk+.28*night+.12*w)
  air.position.set(.41*Math.cos(g.time*.14),.17*Math.sin(g.time*.54),.29*Math.sin(g.time*.41))
 }
 return {solar,sun,update}
}
