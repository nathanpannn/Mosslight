import * as T from 'three'

// One contact drives a sound and at most one reused surface mark.
export function contacts(scene,g,sound){
 const dot=new T.CircleGeometry(1,10),ring=new T.RingGeometry(.85,1,22)
 const pool=Array.from({length:28},()=>{
  const m=new T.Mesh(dot,new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m
 })
 let n=0,last=-1,season=-1
 function add(kind,p){
  if(last===g.time)return
  last=g.time
  const inside=g.inside||g.valley?.zone&&g.valley.zone!=='village'
  const water=kind==='splash',wood=inside||g.terrain.deck?.(p.x,p.z)>-1
  const type=water?'water':wood?'wood':g.options.season===2?'snow':g.wet>.18?'mud':'grass'
  sound.trigger(kind,{surface:type})
  if(inside||wood||!g.options)return
  const m=pool[n++%pool.length],side=n%2?.23:-.23
  const x=p.x+Math.cos(g.heading)*side,z=p.z-Math.sin(g.heading)*side
  const ground=g.terrain.floor(x,z)
  if(!water&&ground<-.1)return
  m.geometry=water?ring:dot;m.position.set(x,water?Math.max(.05,p.y+.035):ground+.035,z)
  m.rotation.set(-Math.PI/2,0,g.heading)
  m.material.color.setHex({water:0xc5fbfc,snow:0x90abbd,mud:0x5c3825,grass:0x547744}[type])
  Object.assign(m.userData,{water,start:g.time,life:water?.82:type==='grass'?1.6:8})
  m.visible=true
 }
 function update(){
  for(const m of pool)if(m.visible){
   const {water,start,life}=m.userData,u=(g.time-start)/life
   if(u>1||season!==g.options.season){m.visible=false;continue}
   m.material.opacity=(1-u)*.56
   if(water)m.scale.setScalar(.22+u*1.22)
   else m.scale.set(.145,.26,1)
  }
  season=g.options.season
 }
 return {add,update}
}
