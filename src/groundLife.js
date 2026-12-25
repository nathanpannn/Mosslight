import * as T from 'three'
import {renderProfile} from './renderProfile.js'
import {rng,noise,ease,TAU} from './land.js'
import {reserve} from './villageMap.js'
import {assembly} from './magic.js'

// Silhouettes below knee height, batched by habitat. These use their own
// seed so changes to decoration can't reorder saved trees or collectibles.
function leaves(reeds){
 const pos=[],tint=[],rand=rng(reeds?74:992)
 for(let j=0;j<11;j++){
  const a=j*2.4,h=(reeds?.85:.58)*(.56+.62*rand()),len=(reeds?.26:.72)*(.51+.48*rand())
  const col=new T.Color(reeds?0x98a644:0x7cac36).multiplyScalar(.68+rand()*.49)
  function point(u,side){
   const width=side*(reeds?.037:.112)*Math.sin(u*Math.PI)
   const r=len*u*(1.41-.41*u)
   return [r*Math.cos(a)-width*Math.sin(a),h*(reeds?u:Math.sin(u*2.45))-.035+.22*Math.abs(width),r*Math.sin(a)+width*Math.cos(a),u]
  }
  for(let k=0;k<4;k++)for(let side of [-1,1]){
   const l=k/4,r=l+.25,A=point(l,0),B=point(l,side),C=point(r,side),D=point(r,0)
   for(const [x,y,z,u] of (side<0?[A,B,C,A,C,D]:[A,C,B,A,D,C])){
    pos.push(x,y,z)
    const tone=.26+.79*u
    tint.push(col.r*tone,col.g*tone,col.b*tone)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 geo.computeVertexNormals()
 return geo
}
// Folded, three-lobed wood sorrel at the edge of the canopy. The pale
// midrib and the two sides of a leaflet share a seam, not a flat card.
function sorrel(){
 const positions=[],colours=[]
 for(let j=0;j<5;j++){
  const u=j*2.4,h=.28+.11*Math.cos(j*2),x=.28*Math.cos(u),z=.22*Math.sin(u)
  for(let k=0;k<3;k++){
   const angle=u+k*TAU/3,c=Math.cos(angle),s=Math.sin(angle)
   const point=(r,w,y,f)=>{
    positions.push(x+c*r-s*w,h+y,z+s*r+c*w)
    colours.push(.31*f,.57*f,.077*f)
   }
   for(const side of [-1,1]){
    point(0,0,0,.39);point(.088,side*.072,.067,.82);point(.148,0,.034,1.1)
    point(.148,0,.034,1.1);point(.088,side*.072,.067,.82);point(.182,side*.036,.072,.9)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 g.computeVertexNormals()
 return g
}
function clump(kind,material){
 const a=assembly(material)
 const stick=(colour,x,y,z,r,h,angle)=>a.add(new T.CylinderGeometry(.91,1,1,6),colour,x,y,z,r,h,r,0,0,angle)
 if(kind==='bank'||kind==='grove')a.add(leaves(kind==='bank'),0xffffff,0,0,0,1,1,1)
 if(kind==='sorrel'){
  a.add(sorrel(),0xffffff,0,0,0,1,1,1)
  for(let j=0;j<5;j++){
   const h=.28+.11*Math.cos(j*2)
   stick(0x678138,.28*Math.cos(2.4*j),h*.5-.023,.22*Math.sin(2.4*j),.012,h+.05,0)
  }
 }
 if(kind==='bank'){
  for(const s of [-1,1]){
   const h=1.03+.12*s
   stick(0x889549,.12*s,h*.46,0,.016,h,-.14*s)
   stick(0x864022,.2*s,h,0,.048,.29,-.14*s)
   stick(0xd8ba85,.226*s,h+.17,0,.009,.075,-.14*s)
  }
 }
 if(kind==='cap'){
  stick(0xe4c78a,0,.11,0,.046,.31,-.11)
  a.add(new T.SphereGeometry(1,9,4,0,TAU,0,1.72),0xcc4024,.015,.22,0,.187,.154,.187)
  for(let i=0;i<5;i++)a.add(new T.IcosahedronGeometry(),0xffe7ba,.015+.11*Math.cos(i*1.26),.343,.11*Math.sin(i*1.26),.026,.016,.026)
 }
 if(kind==='shale'){
  for(let i=0;i<4;i++)a.add(new T.DodecahedronGeometry(),[0xa48772,0x787260,0xae9b89,0x8c7960][i],.22*Math.cos(i*2),-.02,.14*Math.sin(i*2),.175-i*.018,.115-i*.012,.122-i*.012,.22,i,.18)
 }
 return a.done().geometry
}
export function groundLife(scene,t,trees){
 const rand=rng(4191),groups={bank:[],grove:[],cap:[],shale:[]}
 function place(kind,x,z,size){
  if(reserve(x,z,.52)||t.deck(x,z)>-99||Math.hypot(x,z)>151||t.slope(x,z)>.58)return
  const y=t.height(x,z),path=t.path(x,z)
  if(kind==='bank'?y<-.16||y>.4||path>.08:y<.21||path>(kind==='shale'?.55:.09))return
  const tone=rand()
  groups[kind].push({x,y,z,size,turn:rand()*TAU,tint:new T.Color().setRGB(.71+tone*.46,.78+.26*rand(),.77+.33*(1-tone))})
 }
 for(const tree of trees){
  const a=rand()*TAU
  for(let i=0;i<6;i++){
   const phase=a+rand()*3.7,r=tree.r+.65+1.29*rand()
   const x=tree.x+r*Math.cos(phase),z=tree.z+r*Math.sin(phase)
   place('grove',x,z,.69+rand()*.85)
   if(rand()<.27)for(let j=0;j<3;j++)place('cap',x+.57+rand()*.57,z+rand()*.58,.72+rand()*.74)
  }
 }
 for(let i=0;i<17000;i++){
  const x=rand()*286-143,z=rand()*286-143
  const path=t.path(x,z)
  if(path>.042&&path<.52&&noise(x*.13,z*.13)>.39)place('shale',x,z,.46+.96*rand())
  if(Math.abs(t.shore(x,z))<1.46&&noise(x*.19,z*.19)>.45){
   for(let j=0;j<5;j++)place('bank',x+rand()*2-1,z+rand()*2-1,.62+rand()*.74)
  }
 }
 groups.sorrel=[]
 // Populate this layer last to keep the other plants at their saved locations.
 for(const tree of trees){
  const phase=rand()*TAU
  if(noise(tree.x*.065,tree.z*.065)<.36)continue
  for(let k=0;k<6;k++){
   const a=phase+rand()*1.51,r=tree.r+1+2.31*rand()
   place('sorrel',tree.x+r*Math.cos(a),tree.z+r*Math.sin(a),.78+.72*rand())
  }
 }
 const dummy=new T.Object3D()
 const sets=Object.entries(groups).map(([kind,items])=>{
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:['grove','bank','sorrel'].includes(kind)?T.DoubleSide:T.FrontSide})
  const mesh=new T.InstancedMesh(clump(kind,mat),mat,items.length)
  mesh.name='Understory / '+kind;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return {kind,items,mesh}
 })
 let oldX=Infinity,oldZ=Infinity,prior=''
 return g=>{
  const {x,z}=g.p,low=g.options.quality==='performance',winter=g.options.season===2
  const range=renderProfile(g).ground
  const key=[range,winter,g.farm.revision].join('/')
  if(key===prior&&(oldX-x)**2+(oldZ-z)**2<.64)return
  oldX=x;oldZ=z;prior=key

  for(const {mesh,items,kind} of sets){
   mesh.count=0
   if((winter||low)&&(kind==='cap'||kind==='sorrel')||winter&&kind==='grove')continue
   const limit=kind==='sorrel'?range*.62:range
   for(const item of items){
    const d=(item.x-x)**2+(item.z-z)**2
    if(d>=limit*limit||g.farm.beds.some(p=>Math.abs(item.x-p.x)<2.59&&Math.abs(item.z-p.z)<2.59))continue
    dummy.position.set(item.x,item.y,item.z);dummy.rotation.y=item.turn
    dummy.scale.setScalar(item.size*ease(limit,limit*.69,Math.sqrt(d)))
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,item.tint)
   }
   if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
}
