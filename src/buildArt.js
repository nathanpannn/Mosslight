import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {models} from './detail.js'
import {fruit} from './fruit.js'
import {assembly,seedShape} from './magic.js'
import {end,reach,postKey} from './building.js'
import {crops} from './farm.js'
import {distance} from './land.js'

function shapes(level=0){
 const post=assembly(),rail=assembly(),logs=assembly()
 const timber=(a,tone,y,w,h,d)=>a.add(new RoundedBoxGeometry(w,h,d,1,.016),tone,0,y,0,1,1,1)
 timber(post,0x904827,.54,.171,1.22,.171)
 timber(post,0xe7b775,1.145,.203,.069,.203)
 post.add(new T.CylinderGeometry(.041,.128,.091,4),0xb57036,0,1.218,0,1,1,1,0,Math.PI/4)
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5
  post.add(new T.BoxGeometry(.012,.46,.006),0x6e3422,.085*Math.sin(a),.55,.085*Math.cos(a),1,1,1,0,a,.032)
 }
 post.box(0xf0c489,0,.984,0,.182,.055,.182)
 post.box(0x633c24,0,.16,0,.18,.19,.18,0,0,.073)
 if(level){
  post.cylinder(0xefbd79,0,1.265,0,.039,.008,.039,0,0,level===3?.09:0)
  for(const r of [.014,.026])post.add(new T.TorusGeometry(r,.002,4,12),0x823c2a,0,1.27,0,1,.9,1,Math.PI/2)
 }
 timber(rail,0xab5a2b,0,1,.161,.092)
 rail.box(0xe6a653,0,.079,0,1,.029,.103)
 for(const x of [-.46,.46])rail.add(new T.CylinderGeometry(1,1,1,8),0x443433,x,.01,0,.016,.117,.031,Math.PI/2)
 for(const z of [-.047,.047]){
  rail.box(0x7a381d,-.09,-.03,z,.57,.009,.004,0,0,.014)
  rail.box(0xd78042,.18,.01,z,.38,.011,.004,0,0,-.023)
 }
 if(level>=2)for(const side of [-1,1]){
  rail.box(0x72331d,.442*side,.023,.051,.035,.108,.008,0,0,side*.13)
  if(level===3)for(let i=0;i<3;i++)rail.box(0xdc8743,.417*side,i*.012-.019,.056,.046,.006,.007,0,0,.2*side)
 }
 if(level)return {post:post.done(),rail:rail.done()}
 for(const [z,y] of [[-.177,.184],[.177,.184],[0,.477]]){
  logs.cylinder(0x7c3e27,0,y,z,.18,.88,.18,0,0,Math.PI/2)
  logs.cylinder(0xedba6d,0,y,z,.149,.895,.149,0,0,Math.PI/2)
  logs.cylinder(0xb8723c,0,y,z,.092,.905,.092,0,0,Math.PI/2)
  logs.cylinder(0xf8d590,0,y+.008,z+.006,.069,.91,.069,0,0,Math.PI/2)
  for(let j=0;j<7;j++){
   const a=j*.898
   logs.box(j%2?0x582f20:0x9d5b32,0,y+.176*Math.sin(a),z+.176*Math.cos(a),.831,.028,.018,-a)
  }
 }
 const baskets=crops.map((c,index)=>models(.7,level=>{
  const a=assembly()
  a.cylinder(0xab6128,0,.19,0,.318,.35,.318)
  for(let j=0;j<16;j++){
   const a0=j*Math.PI/8
   a.box(j%2?0xc57637:0xdd9143,.312*Math.sin(a0),.19,.312*Math.cos(a0),.103,.324,.021,0,a0)
  }
  for(const y of [.08,.31])a.cylinder(0xefd197,0,y,0,.33,.049,.33)
  for(let i=0;i<8;i++){
   const ang=i*Math.PI/3,r=i<6?.185:.04
   fruit(a,index,r*Math.cos(ang),i<6?.399:.518,r*Math.sin(ang),.092,level)
  }
  a.ball(0x9ac34d,.094,.565,0,.145,.04,.073,0,0,.28)
  for(const side of [-1,1]){
   const z=side*.333
   a.box(0xffdea1,0,.192,z,.29,.204,.02)
   fruit(a,index,0,.193,z+side*.018,.082,level,side)
   if(level>=2)a.ball(0x8c4a24,side*.313,.351,0,.044,.058,.057)
  }
  if(level)for(let j=0;j<16;j++){
   const k=(j+.5)*Math.PI/16
   a.box(j%2&&level>1?0xb36634:0xffcc79,.31*Math.cos(k),.343+.407*Math.sin(k),0,.051,.087,.05,0,0,k)
  }
  if(level===3)for(let j=0;j<36;j++){
   const k=j*Math.PI/18
   a.box(j%2?0xa35d27:0xf7c581,.326*Math.sin(k),.321,.326*Math.cos(k),.036,.073,.018,0,k,.28)
  }
  return a.done()
 }))
 const pieces=new Map()
 const variant=(name,a)=>models(name==='post'?.21:2,level=>{
  if(!level)return a.done()
  if(!pieces.has(level))pieces.set(level,shapes(level))
  return pieces.get(level)[name]
 })
 return {post:variant('post',post),rail:variant('rail',rail),things:[seedShape(),logs.done(),null,null,null,null,...baskets]}
}
export function makeBuildArt(scene,g,halo){
 const f=g.farm,t=g.terrain,art=shapes(),placed=new Map(),ghost=new T.Group()
 const circle=new T.RingGeometry(1.4,1.57,40)
 const hint=new T.MeshBasicMaterial({color:0x53ffbe,side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false})
 const light=new T.SpriteMaterial({map:halo,transparent:true,opacity:.87,depthWrite:false,blending:T.AdditiveBlending,color:0xffad3c})
 scene.add(ghost);ghost.visible=false
 function create(slot,preview=false){
  const m=new T.Group()
  if(slot===2)m.add(art.post.clone(),art.post.clone(),art.rail.clone(),art.rail.clone())
  else if(slot>=3&&slot<=5){
   const ring=new T.Mesh(circle,hint)
   ring.rotation.x=-Math.PI/2;m.add(ring)
  }else{
   const item=art.things[slot].clone()
   m.add(item)
   if(slot===0){
    item.scale.setScalar(.74);item.position.y=.56
    if(!preview){const shine=new T.Sprite(light);shine.position.y=.55;shine.scale.setScalar(2.37);m.add(shine)}
   }
  }
  if(preview)for(const o of m.children){o.material=hint;o.castShadow=false;o.receiveShadow=false;o.renderOrder=9}
  return m
 }
 const occupied=new Set()
 const cap=new T.MeshBasicMaterial({color:0xffd159,toneMapped:false})
 const joins=[0,1].map(()=>{
  const ring=new T.Mesh(new T.TorusGeometry(.23,.043,8,28),cap)
  ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring)
  return ring
 })
 function fit(m,b,posts){
  const y=t.floor(b.x,b.z)
  m.position.set(b.x,y,b.z);m.rotation.y=-b.turn*Math.PI/4
  if(b.slot===2){
   const l=end(b,-1),r=end(b,1),low=t.floor(l.x,l.z)-y,high=t.floor(r.x,r.z)-y
   for(let i=0;i<2;i++){
    const post=m.children[i],rail=m.children[i+2]
    post.position.set(i?1:-1,i?high:low,0)
    post.rotation.y=-m.rotation.y
    const pt=i?r:l,key=postKey(pt)
    post.visible=!occupied.has(key)
    if(posts)occupied.add(key)
    else if(!post.visible&&!f.proposal.error){
     joins[i].visible=true
     joins[i].position.set(pt.x,t.floor(pt.x,pt.z)+1.18,pt.z)
    }
    rail.position.y=.419+.431*i+(low+high)/2
    rail.rotation.z=Math.atan2(high-low,2)
    // Bury the tips inside the timber, keeping rail faces apart at a join.
    rail.scale.x=Math.hypot(2,high-low)*.939
   }
  }
 }
 let version=-1,shown=-1
 function update(){
  if(version!==f.version){
   version=f.version
   occupied.clear()
   for(const [piece,group] of placed)if(!f.pieces.includes(piece)){scene.remove(group);placed.delete(piece)}
   for(const b of f.pieces){
    if(!placed.has(b)){
     const obj=create(b.slot)
     obj.userData.placement=b;scene.add(obj);placed.set(b,obj)
    }
    fit(placed.get(b),b,true)
    // The cursor can query a new post before the next render pass.
    placed.get(b).updateMatrixWorld(true)
   }
  }
  for(const ring of joins)ring.visible=false
  const q=f.proposal
  ghost.visible=!!q&&!!(q.bed||q.stump&&distance(g.p,q.stump)<reach+1||q.piece&&distance(g.p,q.piece)<reach+1)&&!g.panel&&!g.free&&!g.inside
  if(!ghost.visible)return
  if(shown!==f.slot){
   ghost.clear();shown=f.slot;ghost.add(create(shown,true))
  }
  hint.color.set(q.error?0xff5841:0x56ffb0)
  const obj=ghost.children[0]
  if(q.stump)obj.position.set(q.stump.x,q.stump.base+.87,q.stump.z)
  else if(q.bed)obj.position.set(q.bed.x,t.floor(q.bed.x,q.bed.z)+.215,q.bed.z)
  else fit(obj,q.piece)
 }
 return {placed,update,ghost,joins}
}

// Intersect the visible ground using the same height samples as movement.
export function placementPointer(g,camera,layer){
 const raycaster=new T.Raycaster(),cursor=new T.Vector2(),pos=new T.Vector3()
 let pointing=false
 function aim(x,y){
  cursor.set(2*x-1,1-2*y);pointing=true
 }
 function center(){pointing=false}
 function ground(){
  if(!pointing)return {x:g.p.x+Math.sin(g.aim)*3.15,z:g.p.z-Math.cos(g.aim)*3.15}
  raycaster.setFromCamera(cursor,camera)
  const ray=raycaster.ray,t=g.terrain
  if(g.farm.slot===0){
   const stems=[]
   for(const id of g.harvested){
    const tree=g.items[id]
    if(tree?.stump?.visible&&distance(tree,g.p)<reach+1)stems.push(tree.stump)
   }
   const hit=raycaster.intersectObjects(stems,false)[0]
   if(hit)return hit.object.position
  }
  // Aim at any height on the post, including the cap, even at a shallow view.
  if(g.farm.slot===2&&layer.placed.size){
   const targets=[]
   for(const [piece,model] of layer.placed)if(piece.slot===2&&distance(piece,g.p)<=reach+2){
    for(const part of model.children)if(part.visible)targets.push(part)
   }
   const hit=raycaster.intersectObjects(targets,false)[0]
   if(hit){
    const m=hit.object.parent,i=m.children.indexOf(hit.object)
    if(i<2)return end(m.userData.placement,i?1:-1)
   }
  }
  let lo=.07
  for(let hi=.2;hi<=27;hi+=.21){
   ray.at(hi,pos)
   if(pos.y>t.floor(pos.x,pos.z)){lo=hi;continue}
   let upper=hi
   for(let i=0;i<9;i++){
    const mid=(lo+upper)/2
    ray.at(mid,pos)
    if(pos.y>t.floor(pos.x,pos.z))lo=mid
    else upper=mid
   }
   return {x:pos.x,z:pos.z}
  }
  return null
 }
 function hitPiece(){
  if(!layer.placed.size||g.inside||g.farm.placing)return
  raycaster.setFromCamera(pointing?cursor:new T.Vector2(),camera)
  const near=[]
  for(const [b,m] of layer.placed)if(distance(b,g.p)<=reach)near.push(m)
  const hit=raycaster.intersectObjects(near,true).find(h=>h.object.visible&&h.object.isMesh)
  return hit?.object.parent?.userData.placement
 }
 function update(){
  const f=g.farm
  f.previewItem(f.equipped&&f.quantity()>0&&!f.placing?ground():null)
  layer.update()
 }
 function place(){return g.farm.useSlot(ground())}
 return {aim,center,update,ground,hitPiece,place}
}
