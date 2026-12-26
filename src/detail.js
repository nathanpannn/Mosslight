import {Vector3,Matrix4,Frustum,Sphere} from 'three'

const tiers=['performance','balanced','high','ultra']
export const detailTier=quality=>tiers.indexOf(quality==='anime'?'high':quality)
const sizes={
 timber:[256,512,512,1024], plaster:[256,512,512,512], copper:[128,256,512,512],
 ground:[384,384,512,512], gravel:[256,256,512,512], foliage:[256,256,512,512],
 crate:[256,512,512,512], stone:[256,512,512,512], trim:[256,512,512,1024]
}
export function sideFor(family,quality,phone=false){
 const side=sizes[family][detailTier(quality)]||512
 return phone?Math.min(side,512):side
}

// One owner per family per scene. Replace the maps on live materials and
// uniforms, including depth materials, before freeing the previous mip chains.
const catalogs=new WeakMap()
export function registerMaps(scene,family,make,bind){
 if(!catalogs.has(scene))catalogs.set(scene,[])
 catalogs.get(scene).push({family,make,bind})
}
export function updateMaps(scene,g){
 for(const group of catalogs.get(scene)||[]){
  const n=sideFor(group.family,g.options.quality,!!g.renderInfo)
  if(group.size===n)continue
  const maps=group.make(n)
  group.bind(maps)
  if(group.maps)for(const tex of new Set(Object.values(group.maps)))tex.dispose()
  group.maps=maps;group.size=n
 }
}
export function mapStats(scene){
 const sizes={},seen=new Set()
 let bytes=0
 for(const {family,size,maps} of catalogs.get(scene)||[]){
  sizes[family]=size
  for(const tex of Object.values(maps||{}))if(!seen.has(tex)){
   seen.add(tex)
   bytes+=tex.image.data.byteLength*(tex.generateMipmaps?4/3:1)
  }
 }
 return {sizes,bytes:Math.ceil(bytes)}
}

// Each design owns a shared set of geometries. Clones need only remember
// which one they drew last. Fractured and restored props have separate sets.
const designs=new WeakMap()
export function models(width,build,illustrated=false){
 const base=build(0),variants=[base.geometry]
 const design={width,illustrated,at(level,anime=false){
  // Keep the distant model shared. Only opted-in designs own two extra
  // drawings for medium and close views, built the first time they appear.
  const paint=illustrated&&anime&&level>0
  if(paint)level=Math.min(2,level)
  const slot=paint?level+3:level
  if(!variants[slot]){
   variants[slot]=build(level,paint).geometry
   designs.set(variants[slot],design)
  }
  return variants[slot]
 }}
 designs.set(base.geometry,design)
 base.geometry.addEventListener('dispose',()=>{for(const geo of variants.slice(1))geo?.dispose()})
 return base
}
export function modelLevel(quality,px,previous=0,illustrated=false){
 if(illustrated&&quality==='anime'){
  if(px>=(previous>=2?197:223))return 2
  return px>=(previous?91:108)?1:0
 }
 if(quality==='performance')return 0
 if(quality==='balanced')return px>=(previous?140:180)?1:0
 if(quality==='ultra'&&px>=(previous===3?250:320))return 3
 return px>=(previous>=2?115:150)?2:0
}
export function detailPass(){
 const states=new WeakMap(),view=new Matrix4(),frustum=new Frustum(),sphere=new Sphere(),centre=new Vector3()
 return (scene,camera,g,now=performance.now())=>{
  const phone=!!g.renderInfo,pressure=g.renderInfo?.pressure,quality=g.options.quality
  const limit=pressure?1:phone?4:12,choices=[]
  // Use the short edge of a reference viewport, independent of dynamic DPI.
  camera.updateMatrixWorld()
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(view)
  const scale=540*camera.projectionMatrix.elements[5]/Math.min(1,camera.aspect)
  scene.traverseVisible(mesh=>{
   const geo=mesh.geometry,design=designs.get(geo)
   if(!design)return
   let state=states.get(mesh)
   if(state?.design!==design){
    state={design,quality,level:0,pending:0,since:now}
    states.set(mesh,state)
   }
   mesh.updateWorldMatrix(true,false)
   if(!geo.boundingSphere)geo.computeBoundingSphere()
   sphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld)
   centre.copy(sphere.center).applyMatrix4(camera.matrixWorldInverse)
   const z=Math.max(.1,-centre.z),px=design.width*mesh.matrixWorld.getMaxScaleOnAxis()*scale/z
   // Retain hysteresis during travel, never inherit thresholds or the
   // pending time from an unrelated quality selection.
   const switched=state.quality!==quality
   state.quality=quality
   const target=frustum.intersectsSphere(sphere)?modelLevel(quality,px,switched?0:state.level,design.illustrated):0
   if(state.pending!==target){state.pending=target;state.since=now}
   if(switched||g.free||quality==='performance'||now-state.since>=110)state.level=target
   if(!state.level){mesh.geometry=design.at(0);return}
   const offset=Math.hypot(centre.x,centre.y)
   choices.push({mesh,state,z,focus:offset<sphere.radius,score:z*(state.active?.94:1)})
  })
  choices.sort((a,b)=>a.score-b.score)
  const focus=choices.find(o=>o.focus)
  if(focus)choices.unshift(...choices.splice(choices.indexOf(focus),1))
  let fine=0
  for(const {mesh,state} of choices){
   const level=state.level
   state.active=level===3&&fine<limit
   if(state.active)fine++
   mesh.geometry=state.design.at(level===3&&!state.active?2:level,quality==='anime')
  }
  return {detailed:choices.length,fine}
 }
}
