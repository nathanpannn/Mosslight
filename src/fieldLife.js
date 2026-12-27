import * as T from 'three'
import {assembly} from './magic.js'
import {distance,ease} from './land.js'

const {sin,cos,PI}=Math
const ink=0x292634,cream=0xffefcb
// Fold the wings together at rest. Each wing is one mesh, including its
// feather tips. Reuse them on the two small birds and the meadow finch.
function finch(gold){
 const root=new T.Group(),a=assembly(),wings=[]
 const back=gold?0xe89129:0x4c6d7e
 a.ball(back,0,.22,0,.166,.154,.257,.28)
 a.ball(gold?0xffd64e:cream,0,.192,.083,.153,.139,.206,.27)
 a.ball(ink,0,.351,.146,.145,.137,.147)
 a.add(new T.ConeGeometry(.052,.13,7),0xf4a740,0,.334,.328,1,1,1,PI*.5)
 for(const s of [-1,1]){
  a.ball(cream,.103*s,.312,.18,.057,.065,.085)
  a.ball(ink,.112*s,.369,.234,.026,.024,.025)
  a.ball(0xffffff,.122*s,.377,.25,.009,.01,.008)
  a.ball(ink,.046*s,.252,-.273,.052,.03,.174,.35,-.11*s)
  a.cylinder(0xbc6421,s*.064,.064,0,.014,.12,.014,-.23)
  a.ball(0xbc6421,s*.064,.021,.04,.031,.014,.063)
  const wing=assembly()
  for(let j=0;j<5;j++){
   wing.ball(j===2?cream:ink,.207*s,0,.056-j*.048,.232-.022*j,.023,.049,0,s*(.19+.055*j))
  }
  wing.ball(back,s*.121,.012,0,.154,.049,.105)
  const m=wing.done();m.position.set(.104*s,.261,.033);root.add(m);wings.push(m)
 }
 root.add(a.done());root.name=gold?'Sunbell goldfinch':'Blue tit'
 return {root,wings}
}

export function makeFieldLife(scene,terrain,items,halo){
 const birds=[[-2.28,42.25],[4.3,39.2],[69.2,31.4],[-32,10],[-82,-53]].map(([x,z],i)=>{
  const bird=finch(i===0)
  if(i===0)bird.root.scale.setScalar(1.38)
  scene.add(bird.root)
  return {...bird,x,z,flight:0,heading:0}
 })
 // One instanced pass for soft contact under props. Tilt each patch to its
 // slope once. Never leave a patch behind when the prop has been removed.
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
  new T.MeshBasicMaterial({color:0x261526,map:halo,opacity:.67,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),items.length)
 shadows.name='Ground contact';shadows.frustumCulled=false;shadows.renderOrder=-2
 shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(shadows)
 const up=new T.Vector3(0,1,0),dummy=new T.Object3D()
 const patches=items.map(e=>{
  const {x,z}=e,y=terrain.height(x,z)
  const normal=new T.Vector3(terrain.height(x-.5,z)-terrain.height(x+.5,z),1,terrain.height(x,z-.5)-terrain.height(x,z+.5)).normalize()
  const w=e.tree?4.9*e.scale:Math.max(1.46,e.r*4)
  dummy.position.set(x,y+.035,z);dummy.quaternion.setFromUnitVectors(up,normal)
  dummy.rotateY(e.root.rotation.y)
  dummy.scale.set(w,1,e.kind==='fence'?w*.33:w)
  dummy.updateMatrix()
  return {e,matrix:dummy.matrix.clone()}
 })
 return {birds,shadows,update(dt,g){
  let count=0
  for(const {e,matrix} of patches)if(!e.felled&&distance(e,g.p)<31)shadows.setMatrixAt(count++,matrix)
  shadows.count=count;shadows.instanceMatrix.needsUpdate=true
  for(const [i,b] of birds.entries()){
   const {root,wings,x,z}=b,d=distance(b,g.p)
   root.visible=d<44&&g.mode!==2
   if(!root.visible){b.flight=0;continue}
   const time=g.time+i*3.51
   // Only defer distant decisions. Visible wings and hops animate every frame.
   if(d<=15||g.free||b.next==null||g.time>=b.next){
    b.approach=d<2.4||g.rain>.68||g.farm?.pieces?.some(p=>distance(p,b)<1.3)
    b.next=g.time+(d>40?.09:1/30)+i*.0007
   }
   const approach=b.approach
   b.flight=Math.min(1,Math.max(0,b.flight+dt*(approach?1.05:-.48)))
   const k=ease(0,1,b.flight),hop=Math.pow(Math.max(0,sin(3.1*time)),14)*(1-k)
   const u=x+sin(time*1.33)*k*2.6,v=z+cos(time*1.33)*k*2.6
   root.position.set(u,terrain.floor(u,v)+.027+.155*hop+k*(3.86+.57*sin(time*3.98)),v)
   const target=k>.08?time*1.33+PI/2:.73*sin(time*.81),turn=target-b.heading
   b.heading+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*8)
   root.rotation.set((1-k)*.62*Math.pow(Math.max(0,cos(time*3.6)),5)-k*.1,b.heading,k*.24,'YXZ')
   for(let j=0;j<2;j++){
    const s=j?1:-1
    wings[j].rotation.set(0,s*(1-k)*1.19,s*((k-1)*.69+k*sin(time*29)*1.08),'ZYX')
   }
  }
 }}
}
