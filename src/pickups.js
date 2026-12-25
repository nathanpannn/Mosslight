import {clamp,distance,mix,V} from './land.js'

// Store one pending bundle per broken object. Its contents are derived from
// the source so a reload can't duplicate credit or invent a different reward.
export function makePickups(g,saved,emit){
 const all=new Map()
 let shopHint=!g.seeds&&!g.wardrobe?.owned?.length
 function create(source,landing){
  const dx=g.p.x-source.x,dz=g.p.z-source.z
  const d=Math.max(.001,Math.hypot(dx,dz))
  // Land just off the sight line so the player can see the bounce in
  // front of Totoro's paws. Try both sides and avoid adjacent objects.
  const cast=clamp(d-1.42,0,2.15)
  let x=source.x+cast*dx/d,z=source.z+cast*dz/d
  if(landing&&Number.isFinite(landing.x)&&Number.isFinite(landing.z)&&distance(source,landing)<=3.9){
   x=landing.x;z=landing.z
  }else{
   const cx=Math.cos(g.aim),cz=Math.sin(g.aim)
   const side=(x-g.p.x)*cx+(z-g.p.z)*cz
   const sign=side>.75?1:-1
   for(const offset of [1.56*sign-side,1.56*-sign-side,1.10*sign-side,1.10*-sign-side]){
    const a=x+offset*cx,b=z+offset*cz
    if(Math.abs(offset)>1.95||Math.hypot(a-source.x,b-source.z)>3.9||Math.hypot(a-g.p.x,b-g.p.z)>2.54)continue
    const y=g.terrain.floor(a,b)
    if(Math.abs(y-g.p.y)>1.8||g.terrain.shore(a,b)<.35||g.touching({x:a,z:b,y},.38,source))continue
    x=a;z=b;break
   }
  }
  const base=Math.max(-.1,g.terrain.floor(x,z))
  const drop={x,z,base,source,age:landing?1.2:0,fly:0,point:new V(x,base+.55,z),
   label:source.tree?'wood':source.kind==='berry'?'fruit seeds':'spirit seeds'}
  all.set(source.id,drop)
  return drop
 }
 if(Array.isArray(saved))for(const o of saved){
  const source=g.items[o?.id]
  if(Number.isInteger(o?.id)&&source?.felled)create(source,o)
 }
 function spawn(source){
  if(g.farm?.pin===source)g.farm.pin=null
  if(source.kind==='berry')source.delay=60
  create(source)
 }
 function nearest(limit=10,match=()=>true){
  let best=null
  for(const q of all.values()){
   const d=distance(g.p,q)
   if(d<limit&&match(q.source)){limit=d;best=q}
  }
  return best
 }
 function collect(q){
  const o=q.source
  if(!all.delete(o.id))return
  const reward=o.kind==='berry'?0:o.tree?4:o.kind==='crystal'?5:o.kind==='rock'?3:2
  g.seeds+=reward
  const message=g.farm?.loot(o)
  if(!message)g.farm?.highlight(0)
  const tip=reward>0&&shopHint&&g.journal?.enabled
  if(tip)shopHint=false
  const summary=message||'+'+reward+' spirit seeds'
  g.message(summary+(tip?'   ·   Buy accessories in the Acorn Shop':''),tip?4:1.55)
  g.save()
  emit('find',q.point.clone())
 }
 function tick(dt){
  if(g.inside)return
  for(const q of all.values()){
   const {source:s,point:p,base}=q
   q.age+=dt
   const t=clamp(q.age/.51,0,1)
   const bounce=clamp((q.age-.51)/.29,0,1)
   p.x=mix(s.x,q.x,t);p.z=mix(s.z,q.z,t)
   p.y=mix(s.base+(s.tree?1.72:1.03),base+.41,t)+4.35*t*(1-t)+.39*Math.sin(Math.PI*bounce)
   if(q.age>.8)p.y+=.24*(1-Math.exp(-9*(q.age-.8)))+.065*Math.sin((q.age-.8)*3.5)
   if(q.age<1.04)continue
   if(distance(q,g.p)>2.65||Math.abs(g.p.y-base)>2.4){q.fly=0;continue}
   q.fly=clamp(q.fly+dt/.275,0,1)
   const k=q.fly*q.fly
   p.x=mix(p.x,g.p.x,k);p.z=mix(p.z,g.p.z,k)
   p.y=mix(p.y,g.p.y+.96,k)+.54*Math.sin(Math.PI*q.fly)
   if(q.fly===1)collect(q)
  }
 }
 return {all,spawn,tick,nearest,serialize:()=>Array.from(all,([id,{x,z}])=>({id,x,z}))}
}
