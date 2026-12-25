// The same coordinates drive terrain, map pins, plot collisions and rendering.
export const villageOrigin={x:-13,y:10,z:118}
export const gate={x:-13,z:101.5,name:'Woodland Village'}
export const villageLane=z=>-8-5*Math.min(1,Math.max(0,(z-60)/36))
export const inClearing=(x,z,margin=0)=>Math.abs(x-villageOrigin.x)<=26+margin&&Math.abs(z-villageOrigin.z)<=19+margin
export const onLane=(x,z,pad=0)=>z>57&&z<101&&Math.abs(x-villageLane(z))<1.68+pad
export const reserve=(x,z,pad=0)=>inClearing(x,z,pad)||onLane(x,z,pad)
export function landscape(x,z,ground,path){
 const u=x-villageOrigin.x,w=z-villageOrigin.z
 const d=Math.max(Math.abs(u)-27,Math.abs(w)-20,0)
 const k=Math.min(1,d/14)
 const blend=k*k*(3-2*k)
 // A shallow cut in the plateau exposes the water between the two banks.
 const channel=Math.max(0,Math.min(1,2-Math.abs(w-7),27-Math.abs(u)))
 const y=(villageOrigin.y-.48*channel)*(1-blend)+ground*blend
 const lane=z>=59&&z<=136?Math.max(0,Math.min(1,2.1-Math.abs(x-villageLane(z)))):0
 return [y,Math.max(lane,d>0?path:0)]
}
export function villageFloor(x,z,normal,bridge){
 if(!inClearing(x,z))return normal
 const u=x-villageOrigin.x,d=Math.abs(z-villageOrigin.z-7)
 if(d>2.24)return normal
 if(Math.abs(u)<1.5)return villageOrigin.y+.04
 if(Math.abs(u-7*Math.round(u/7))<1.55&&bridge?.(24+Math.round(u/7)))return villageOrigin.y+.17+.13*Math.cos(d*.75)
 return normal
}
// Preserve the order of the original breakables. Saved harvests refer to their
// indices. Move only objects displaced by the new street or village footprint.
export function makeSpace(terrain,items,solids){
 for(const o of items){
  if(o.z<52)continue
  const pad=o.tree?3.15:1.2
  if(reserve(o.x,o.z,pad)){
   for(let j=1;j<=6000;j++){
    const r=1.11*Math.sqrt(j),x=o.x+r*Math.sin(j*2.4),z=o.z+r*Math.cos(j*2.4)
    if(reserve(x,z,pad)||terrain.room(x,z)<1||terrain.slope(x,z)>.5||terrain.path(x,z)>.05||Math.hypot(x,z)>150)continue
    if(solids.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+o.r+1))continue
    if(items.some(a=>a!==o&&Math.hypot(x-a.x,z-a.z)<(a.tree&&o.tree?5.4:a.r+o.r+1)))continue
    o.x=x;o.z=z;break
   }
  }
  const y=terrain.height(o.x,o.z)
  o.root.position.set(o.x,y,o.z);o.respawn.copy(o.root.position)
 }
}
export function connectVillage(t){
 const {v,g}=t,{x:cx,y:cy,z:cz}=villageOrigin
 let back,px,pz
 const mapped=!!g.terrain.woodland
 if(mapped)g.terrain.bridge=i=>t.s.plots[i]?.kind==='bridge'
 function remember(){
  if(v.zone!=='loft')back=g.p.clone()
 }
 function goLocal(){
  if(!mapped||v.zone!=='village'||px===v.pos.x&&pz===v.pos.z)return
  px=v.pos.x;pz=v.pos.z;g.aim=0
  g.p.set(cx+px,g.terrain.floor(cx+px,cz+pz),cz+pz)
  g.v.set(0,0,0);g.speed=0;g.arm=null;g.grounded=true;g.warpCount++
 }
 function arrived(){
  px=pz=undefined;goLocal()
  if(t.tracking){t.tracking=false;g.journal.override=false}
 }
 function exit(){
  const dest=back||{x:gate.x,z:gate.z-6}
  back=null
  return v.land(dest.x,dest.z)
 }
 function solid(x,z){
  return mapped&&inClearing(x,z,-.31)&&t.blocked(x-cx,z-cz)
 }
 function collide(x,z){
  if(!mapped||!inClearing(g.p.x,g.p.z))return
  const p=g.p
  if(solid(p.x,z)){p.x=x;g.v.x=0}
  if(solid(p.x,p.z)){p.z=z;g.v.z=0}
 }
 function walk(){
  if(!mapped||g.inside||v.flight||g.free||g.farm.placing||v.zone&&v.zone!=='village')return
  const here=inClearing(g.p.x,g.p.z,-.3)
  if(here){
   const first=v.zone!=='village'
   if(first){
    back=null;v.zone='village';v.arrived=null
    if(solid(g.p.x,g.p.z)){g.p.set(gate.x,cy,gate.z);g.v.set(0,0,0)}
    t.claim()
    if(t.tracking){t.tracking=false;g.journal.override=false}
    g.message('Woodland Village · '+(g.stick?'Tap Village':'Press U')+(t.guide.tip()?' → Tutorial':' to build'),3.6)
   }
   px=g.p.x-cx;pz=g.p.z-cz;v.pos.set(px,0,pz)
   g.title=gate.name
   if(g.grounded&&g.v.z<-.1){
    const door=t.dwelling.doorway(px,pz)
    if(door>=0)t.dwelling.enter(door)
   }
  }else if(v.zone==='village'){
   v.zone='';back=null;v.arrived=null;g.message('Hilltop Glades',1.6)
  }
 }
 return {mapped,remember,arrived,exit,walk,goLocal,collide,solid}
}
