import * as T from 'three'
import {emblem} from './fruit.js'
import {models} from './detail.js'
import {assembly,seedShape} from './magic.js'
import {crops} from './farm.js'

function logBundle(){
 const a=assembly()
 for(const [x,y] of [[-.166,-.108],[.166,-.108],[0,.153]]){
  a.cylinder(0x884724,x,y,0,.165,.87,.165,Math.PI/2)
  a.cylinder(0xffcd85,x,y,0,.132,.891,.132,Math.PI/2)
  a.cylinder(0xad6334,x,y,0,.077,.894,.077,Math.PI/2)
  a.cylinder(0xf9a052,x,y,0,.047,.896,.047,Math.PI/2)
 }
 for(const z of [-.21,.21])a.add(new T.TorusGeometry(.316,.037,7,24),0xffd583,0,-.01,z,1,.98,1)
 return a.done()
}
export function pouch(index,level){
 const a=assembly()
 a.ball(0xe1994b,0,-.076,0,.318,level===3?.289:.323,.246)
 a.cylinder(0xf2bb6c,0,.176,0,.197,.038,.151)
 if(level){
  a.add(new T.TorusGeometry(.166,.031,6,16),0xf9d485,0,.249,0,1,.82,1,Math.PI/2)
  for(const s of [-1,1])a.cylinder(0x623620,.199,.101,.031*s,.014,.163,.013,.19*s,0,.73)
 }
 if(level>=2)a.ball(0xa45b27,.198,.132,0,.043,.039,.037)
 a.ball(0xffce80,0,.205,0,.209,.106,.133)
 a.cylinder(0x754129,0,.127,0,.205,.057,.151)
 for(const side of [-1,1]){
  emblem(a,index,.246,side,level)
  a.ball(0x72bc49,.045,.067,.224*side,.106,.049,.036,0,0,.38)
 }
 for(const s of [-1,1])a.ball(s<0?0x88c948:0xb7d948,.125*s,.371,0,.186,.065,.085,0,0,.45*s)
 return a.done()
}
export function makeLootArt(scene,g,halo){
 const log=logBundle(),bags=crops.map((_,i)=>models(.68,level=>pouch(i,level))),seed=seedShape()
 const active=new Map(),glow=new T.SpriteMaterial({map:halo,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending,color:0xffc23a})
 const ring=new T.Mesh(new T.RingGeometry(.38,.422,32),new T.MeshBasicMaterial({color:0xffeb96,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 function update(){
  for(const [q,m] of active)if(!g.drops.all.has(q.source.id)){
   scene.remove(m.root,m.circle);active.delete(q)
  }
  for(const q of g.drops.all.values()){
   const s=q.source
   if(!active.has(q)){
    const root=new T.Group(),aura=new T.Sprite(glow)
    const item=(s.tree?log:s.kind==='berry'?bags[s.crop]:seed).clone()
    item.scale.setScalar(s.tree?1.06:s.kind==='berry'?1.13:.79)
    aura.scale.setScalar(2.25);root.add(item,aura)
    const circle=ring.clone()
    circle.position.set(q.x,q.base+.081,q.z)
    scene.add(root,circle);active.set(q,{root,circle,item});q.root=root
   }
   const {root,circle,item}=active.get(q)
   root.position.copy(q.point);root.scale.setScalar(1-.85*q.fly*q.fly)
   item.rotation.set(.14*Math.cos(q.age*3.6),q.age*2.4+.21,Math.max(0,1-q.age/.74)*Math.PI*2)
   circle.visible=q.age>.43&&!q.fly
   circle.scale.setScalar(1+.092*Math.cos(q.age*4))
  }
 }
 return {update,active}
}
