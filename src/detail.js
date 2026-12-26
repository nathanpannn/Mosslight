import {Vector3,Matrix4,Frustum,Sphere,Raycaster} from 'three'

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
const catalogs=new WeakMap(),pending=new WeakMap()
export function registerMaps(scene,family,make,bind,rows){
 if(!catalogs.has(scene))catalogs.set(scene,[])
 catalogs.get(scene).push({family,make,bind,rows})
}
function retire(maps){
 if(maps)for(const tex of new Set(Object.values(maps)))tex.dispose()
}
function install(group,maps,size){
 group.bind(maps)
 retire(group.maps)
 group.maps=maps;group.size=size
}
export function cancelMaps(scene){
 const job=pending.get(scene)
 if(!job)return
 job.trace.cancelled=performance.now()
 clearTimeout(job.timer)
 job.rows?.return()
 for(const item of job.items)retire(item.maps)
 pending.delete(scene)
}
// Only yield on live preset changes. The first frame, synchronous tools and
// photo checks always receive a complete set. Keep the previous maps bound
// until the whole replacement can be installed at the start of a draw.
function prepare(scene,job,ready){
 function slice(){
  if(pending.get(scene)!==job)return
  const start=performance.now(),end=start+4
  job.trace.slices++
  const measured=()=>{job.trace.longestSlice=Math.max(job.trace.longestSlice,performance.now()-start)}
  do{
   const item=job.items[job.index]
   item.timing.start??=performance.now()
   job.rows??=item.group.rows(item.size)
   const step=job.rows.next()
   if(step.done){
    item.maps=step.value;job.rows=null
    item.timing.end=performance.now()
    if(++job.index===job.items.length){measured();ready();return}
   }
  }while(performance.now()<end)
  measured();job.timer=setTimeout(slice,1)
 }
 job.timer=setTimeout(slice,1)
}
export function updateMaps(scene,g,ready){
 const quality=g.options.quality,phone=!!g.renderInfo
 let job=pending.get(scene)
 if(job&&(!ready||job.quality!==quality||job.phone!==phone)){
  cancelMaps(scene);job=null
 }
 if(job){
  if(job.index<job.items.length)return true
  job.trace.bind=performance.now()
  for(const item of job.items)install(item.group,item.maps,item.size)
  job.trace.bound=performance.now()
  pending.delete(scene)
 }
 for(const group of catalogs.get(scene)||[]){
  const size=sideFor(group.family,quality,phone)
  if(group.size===size)continue
  if(ready&&group.maps&&group.rows){
   if(!job){
    const trace={id:(g.mapTrace?.id||0)+1,quality,start:performance.now(),families:{},longestSlice:0,slices:0}
    g.mapTrace=trace;job={items:[],quality,phone,index:0,trace}
   }
   const timing=job.trace.families[group.family]={size}
   job.items.push({group,size,timing})
  }else install(group,group.make(size),size)
 }
 if(job&&job.index===0){
  pending.set(scene,job);prepare(scene,job,ready);return true
 }
 return false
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
 let staging=0
 for(const item of pending.get(scene)?.items||[])for(const tex of new Set(Object.values(item.maps||{}))){
  if(!seen.has(tex))staging+=tex.image.data.byteLength*(tex.generateMipmaps?4/3:1)
 }
 return {sizes,bytes:Math.ceil(bytes),staging:Math.ceil(staging)}
}

// Each design owns a shared set of geometries. Clones need only remember
// which one they drew last. Fractured and restored props have separate sets.
const designs=new WeakMap()
export function models(width,build,illustrated=false,paintFar=false){
 const base=build(0),variants=[base.geometry]
 const design={width,illustrated,at(level,anime=false){
  // Only illustrated parcels need a third, distant drawing.
  const paint=illustrated&&anime&&(level>0||paintFar)
  const slot=paint?level+4:level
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
  if(px>=(previous===3?250:320))return 3
  if(px>=(previous>=2?197:223))return 2
  return px>=(previous?91:108)?1:0
 }
 if(quality==='performance')return 0
 if(quality==='balanced')return px>=(previous?140:180)?1:0
 if(quality==='ultra'&&px>=(previous===3?250:320))return 3
 return px>=(previous>=2?115:150)?2:0
}
export function detailPass(){
 const ray=new Raycaster(),axis={x:0,y:0},hits=[]
 const blockers=[]
 function opaque(m){
  return m?.visible&&m.depthWrite&&m.colorWrite&&!m.transparent&&m.opacity>=1&&!m.alphaTest&&!m.transmission&&!m.wireframe
 }
 function obstructed(mesh){
  if(!mesh.layers.test(ray.layers))return false
  const mat=mesh.material
  if(!(Array.isArray(mat)?mat.some(opaque):opaque(mat)))return false
  const geo=mesh.geometry
  mesh.updateWorldMatrix(true,false)
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  sphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld)
  if(!ray.ray.intersectsSphere(sphere)||sphere.distanceToPoint(cameraOrigin)>ray.far)return false
  hits.length=0
  ray.intersectObject(mesh,false,hits)
  return hits.some(h=>!Array.isArray(mat)||opaque(mat[h.face?.materialIndex]))
 }
 const cameraOrigin=ray.ray.origin
 const states=new WeakMap(),view=new Matrix4(),frustum=new Frustum(),sphere=new Sphere(),centre=new Vector3()
 return (scene,camera,g,now=performance.now())=>{
  const phone=!!g.renderInfo,pressure=g.renderInfo?.pressure,quality=g.options.quality
  const limit=pressure?1:phone?4:12,choices=[]
  // Use the short edge of a reference viewport, independent of dynamic DPI.
  camera.updateMatrixWorld()
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(view)
  const photographing=g.free||g.postcards?.active
  const throughLens=(quality==='ultra'||quality==='anime')&&(photographing||camera.view?.enabled)
  blockers.length=0
  let subject=null,best=Infinity
  if(throughLens){
   ray.setFromCamera(axis,camera)
   ray.near=camera.near;ray.far=camera.far
   ray.layers.mask=camera.layers.mask
  }
  const scale=540*camera.projectionMatrix.elements[5]/Math.min(1,camera.aspect)
  scene.traverseVisible(mesh=>{
   const geo=mesh.geometry,design=designs.get(geo)
   if(!design){
    if(throughLens&&mesh.isMesh&&!mesh.isInstancedMesh&&!mesh.userData.ignoreFocus)blockers.push(mesh)
    return
   }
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
   if(switched||photographing||quality==='performance'||now-state.since>=110)state.level=target
   if(!state.level){mesh.geometry=design.at(0,quality==='anime'&&px>36&&frustum.intersectsSphere(sphere));return}
   const offset=Math.hypot(centre.x,centre.y)
   const choice={mesh,state,z,focus:offset<sphere.radius,score:z*(state.active?.94:1)}
   choices.push(choice)
   // A shifted crop moves the optical centre. Narrow candidates with the
   // sphere first, then pick the closest actual surface in the viewfinder.
   if(throughLens&&ray.ray.intersectsSphere(sphere)){
    hits.length=0
    ray.intersectObject(mesh,false,hits)
    if(hits.length&&hits[0].distance<best){subject=choice;best=hits[0].distance}
   }
  })
  choices.sort((a,b)=>a.score-b.score)
  hits.length=0
  // Stop the ray just before the subject. Opaque scenery should not
  // consume a fine slot, nor let the covered subject regain it by distance.
  if(subject){
   ray.far=best-.001
   if(blockers.some(obstructed)){subject.covered=true;subject=null}
  }
  hits.length=blockers.length=0
  const focus=throughLens?subject:choices.find(o=>o.focus)
  if(focus)choices.unshift(...choices.splice(choices.indexOf(focus),1))
  let fine=0
  for(const {mesh,state,covered} of choices){
   const level=state.level
   state.active=!covered&&level===3&&fine<limit
   if(state.active)fine++
   mesh.geometry=state.design.at(level===3&&!state.active?2:level,quality==='anime')
  }
  return {detailed:choices.length,fine}
 }
}
