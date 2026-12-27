import * as T from 'three'
import {detailTier} from './detail.js'
import {renderProfile} from './renderProfile.js'
import {bridges,sites,rng,noise,ease,TAU} from './land.js'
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
 if(kind==='roots'){
  for(let j=0;j<3;j++){
   const z=.074*Math.sin(j*2)
   a.add(new T.IcosahedronGeometry(),j===1?0x875035:0x71422d,(j-1)*.19,.018,z,.169,.04,.038,0,.22*j-.21,.05)
   for(const d of [-1,1]){
    stick(0x798849,.127*j-.17,.043,d*.097,.012,.113,d*.56)
    stick(0xb8aa53,.127*j-.17-d*.08,.109,d*.097,.009,.128,d*1.19)
   }
  }
 }
 if(kind==='shale'){
  for(let i=0;i<4;i++)a.add(new T.DodecahedronGeometry(),[0xa48772,0x787260,0xae9b89,0x8c7960][i],.22*Math.cos(i*2),-.02,.14*Math.sin(i*2),.175-i*.018,.115-i*.012,.122-i*.012,.22,i,.18)
 }
 if(kind==='litter'||kind==='curl'){
  for(let i=0;i<5;i++){
   const x=.14*Math.sin(i*2.7),z=.13*Math.cos(i*2.7),yaw=i*2.28
   if(kind==='litter')a.add(new T.IcosahedronGeometry(),i%2?0xa6692d:0x9a823a,x,.007,z,.112,.021,.051,0,yaw,.08)
   else{
    a.add(new T.IcosahedronGeometry(),0xc99043,x+.085*Math.cos(yaw),.028,z-.085*Math.sin(yaw),.045,.013,.028,0,yaw,.48)
    if(i===2)stick(0x71412d,x,.028,z,.011,.31,1.51)
   }
  }
 }
 if(kind==='moss'||kind==='cushion'){
  for(let i=0;i<6;i++)a.add(new T.DodecahedronGeometry(),i%2?0x647932:0x809538,
   .14*Math.cos(i*2),kind==='moss'?-.029:.035,.115*Math.sin(i*2),.158,kind==='moss'?.074:.052,.125)
 }
 if(kind==='sapling'){
  stick(0x755239,0,.39,0,.039,.9,.085)
  for(let i=0;i<5;i++)a.add(new T.IcosahedronGeometry(),i%2?0x688430:0x88af46,.185*Math.cos(i*2),.59+i*.086,.174*Math.sin(i*2),.269,.189,.24)
 }
 if(kind==='limb'||kind==='log'){
  const r=kind==='log'?.17:.094
  a.add(new T.CylinderGeometry(.74,1,1,9),0x65402d,0,.015,0,r,1.15,r,0,0,1.54)
  stick(0x553320,.23,r*.91,0,.043,.29,-.61)
  a.add(new T.CylinderGeometry(1,1,1,8),0xbc904e,.58,.035,0,r*.81,.017,r*.81,0,0,1.54)
 }
 if(kind==='fungi'||kind==='split'){
  const log=kind==='fungi'
  for(let j=0;j<4;j++){
   if(log)a.ball(j%2?0xf0cea2:0xc29253,-.35+j*.115,.104+.028*Math.sin(j),-.113,.092,.032,.088)
   else a.add(new T.ConeGeometry(.032,.15+j*.027,4),j%2?0xeabc76:0xa58153,.61,.039+j*.013,.023*(j-2),1,1,1,0,0,-1.47+j*.052)
  }
  a.box(0x76402b,.368,log?.158:.104,.052,.25,.029,.071,0,.16,.12)
 }
 if(kind==='lip'){
  a.add(new T.DodecahedronGeometry(),0x594a40,0,.036,0,.119,.047,.093,.37,.09,.13)
  stick(0x503824,.03,.067,.071,.011,.42,1.42)
 }
 return a.done().geometry
}
export function groundLife(scene,t,trees,obstacles=[]){
 let owner=null
 const rand=rng(4191),groups={bank:[],grove:[],cap:[],shale:[]}
 function place(kind,x,z,size){
  if(reserve(x,z,.52)||t.deck(x,z)>-99||Math.hypot(x,z)>151||t.slope(x,z)>.58)return
  const y=t.height(x,z),path=t.path(x,z)
  if(kind==='bank'?y<-.16||y>.4||path>.08:y<.21||path>(kind==='shale'?.55:.09))return
  const tone=rand()
  groups[kind].push({x,y,z,size,owner,turn:rand()*TAU,tint:new T.Color().setRGB(.71+tone*.46,.78+.26*rand(),.77+.33*(1-tone))})
 }
 for(const tree of trees){
  owner=tree
  const a=rand()*TAU
  for(let i=0;i<6;i++){
   const phase=a+rand()*3.7,r=tree.r+.65+1.29*rand()
   const x=tree.x+r*Math.cos(phase),z=tree.z+r*Math.sin(phase)
   place('grove',x,z,.69+rand()*.85)
   if(rand()<.27)for(let j=0;j<3;j++)place('cap',x+.57+rand()*.57,z+rand()*.58,.72+rand()*.74)
  }
 }
 owner=null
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
  owner=tree
  const phase=rand()*TAU
  if(noise(tree.x*.065,tree.z*.065)<.36)continue
  for(let k=0;k<6;k++){
   const a=phase+rand()*1.51,r=tree.r+1+2.31*rand()
   place('sorrel',tree.x+r*Math.cos(a),tree.z+r*Math.sin(a),.78+.72*rand())
  }
 }
 // Keep patch seeds separate from the original grove and item streams.
 // Detail pairs share a transform. A preset switch never shifts a log or leaf.
 const layers={roots:3,litter:1,curl:3,moss:1,cushion:3,sapling:1,limb:2,log:2,fungi:3,split:3,lip:3}
 for(const kind of Object.keys(layers))groups[kind]=[]
 function patch(kind,x,z,size,turn,tree,extra){
  if(t.deck(x,z)>-99||reserve(x,z,.9)||t.slope(x,z)>(tree?.21:.28))return
  if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<9))return
  if(obstacles.some(o=>o!==tree&&Math.abs(o.x-x)<o.r+.71&&Math.hypot(o.x-x,o.z-z)<o.r+.71))return
  const p={x,y:t.height(x,z)-.009,z,size,turn,owner:tree,tint:new T.Color(.89,.88,.84)}
  if(tree&&(t.path(x,z)>.085||p.y<.13))return
  groups[kind].push(p)
  if(extra)groups[extra].push(p)
 }
 for(const [i,tree] of trees.entries()){
  const roll=rng(39139+i*177),x=tree.x,z=tree.z,h=t.height(x,z)
  const damp=t.shore(x,z)<13||h<2.8,wind=h>9||t.slope(x,z)>.25
  const angle=roll()*1.7+2.6
  for(let j=0;j<(damp?4:2);j++){
   const dir=angle+roll()*1.67,r=tree.r+.21+roll()*.55
   patch(damp?'moss':'litter',x+r*Math.cos(dir),z+r*Math.sin(dir),.69+roll()*.53,dir,tree,damp?'cushion':'curl')
  }
  if(!damp&&i%3===0)patch(wind?'limb':'log',x+1.36,z+.54,.89+roll()*.33,angle,tree,wind?'split':'fungi')
  if(!wind&&i%5===1)for(let k=0;k<3;k++)patch('sapling',x-1.6-roll(),z+roll()*2,.46+roll()*.37,k,tree)
 }
 for(let i=0;i<7200;i++){
  const roll=rng(37869+i*4571),x=roll()*49-8,z=roll()*31+22
  if(t.path(x,z)<.06||t.path(x,z)>.44||noise(x*.36,z*.29)<.56||t.height(x,z)<.21)continue
  if(i%3===0)patch('roots',x,z,.82+.3*noise(x,z),noise(z,x)*TAU)
  patch('litter',x,z,.56+roll()*.47,roll()*TAU,null,'curl')
 }
 for(const {x,z} of bridges)for(const side of [-1,1])for(const end of [-1,1]){
  const roll=rng(5123+side*7+end*27+z)
  for(let i=0;i<86;i++){
   const u=x+side*(2.1+roll()*6.1),v=z+end*(2.39+roll()*3.92)
   if(Math.abs(t.height(u,v)+.15)<.62)patch('shale',u,v,.56+roll()*.72,roll()*TAU,null,'lip')
  }
 }
 // Sweep the inside shoulder around the first bend. Leave the middle
 // open for the footprints and aim the crushed stems along the tangent.
 const bend=rng(77193)
 for(let i=0;i<104;i++){
  const z=29+bend()*15,x=1-.47*Math.abs(z-36)+(i%2?-1:1)*(1.74+bend()*1.03)
  const path=t.path(x,z)
  if(path<.018||path>.46||t.height(x,z)<.22)continue
  const angle=(z>36?-.44:.44)+(bend()-.5)*.51
  if(i%2)patch('shale',x,z,.57+.65*bend(),angle,null,'lip')
  else patch('litter',x,z,.92+.54*bend(),angle,null,'curl')
 }
 // Low slate shelves sit off the boarding path. The separate seed keeps
 // every collectible and tree at its old coordinates in existing saves.
 const slopeRoll=rng(205818)
 for(const [x,z] of [[-45,66],[-43,74],[-32,67],[-47,81],[-33,83],[-44,88],[-34,90],[-29,75]]){
  for(let i=0;i<11;i++){
   const u=x+(slopeRoll()-.5)*4.2,v=z+(slopeRoll()-.5)*2.7
   if(t.path(u,v)>.19||t.height(u,v)<.21)continue
   const size=1.05+1.68*slopeRoll()
   patch('shale',u,v,size,slopeRoll()*TAU,null,'lip')
   if(i%3===1)patch('moss',u+.26,v-.18,.46*size,slopeRoll()*TAU,null,'cushion')
  }
 }
 const dummy=new T.Object3D()
 const sets=Object.entries(groups).map(([kind,items])=>{
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:['grove','bank','sorrel'].includes(kind)?T.DoubleSide:T.FrontSide})
  const mesh=new T.InstancedMesh(clump(kind,mat),mat,items.length)
  mesh.name='Understory / '+kind;mesh.count=0;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return {kind,items,mesh}
 })
 let oldX=Infinity,oldZ=Infinity,prior=''
 return g=>{
  const {x,z}=g.p,low=g.options.quality==='performance',winter=g.options.season===2
  const range=renderProfile(g).ground
  const tier=detailTier(g.options.quality)
  let hidden=''
  for(const tree of trees)if(tree.felled||tree.growth>0)hidden+=tree.id+','
  const drops=g.drops?.all
  const key=[range,tier,winter,g.farm.revision,g.farm.version,hidden,drops?.size?[...drops.keys()].join(','):''].join('/')
  if(key===prior&&(oldX-x)**2+(oldZ-z)**2<.64)return
  oldX=x;oldZ=z;prior=key
  const bundles=drops?.size?[...drops.values()]:null

  for(const {mesh,items,kind} of sets){
   mesh.count=0
   if((winter||low)&&(kind==='cap'||kind==='sorrel')||winter&&kind==='grove')continue
   if(layers[kind]>tier||winter&&layers[kind])continue
   const limit=layers[kind]===3?5.5:kind==='sorrel'?range*.62:range
   for(const item of items){
    const d=(item.x-x)**2+(item.z-z)**2
    if(d>=limit*limit||g.farm.beds.some(p=>Math.abs(item.x-p.x)<2.59&&Math.abs(item.z-p.z)<2.59))continue
    if(item.owner&&(item.owner.felled||item.owner.growth>0))continue
    if(g.farm.pieces?.some(p=>Math.abs(p.x-item.x)<1.33&&Math.abs(p.z-item.z)<1.33))continue
    if(bundles?.some(p=>Math.hypot(p.x-item.x,p.z-item.z)<.87))continue
    dummy.position.set(item.x,item.y,item.z);dummy.rotation.y=item.turn
    dummy.scale.setScalar(item.size*ease(limit,limit*.69,Math.sqrt(d)))
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,item.tint)
   }
   if(mesh.count){mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
}
