import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {plans} from '../src/village.js'
import {project} from '../src/villageArt.js'
import {joinery} from '../src/finishes.js'
import {assembly,propMap} from '../src/magic.js'
import {address,gravel} from '../src/relief.js'
import {leafPattern,leafSprayMap} from '../src/foliage.js'
import {surfaceTexture} from '../src/places.js'
import {models,modelLevel,detailPass,registerMaps,updateMaps,sideFor} from '../src/detail.js'

test('Check each merged range on 120 plot designs, including repaints and moves',()=>{
 const mat=joinery(null),tags=mat.userData.finishes
 assert.throws(()=>assembly(mat),/default finish/)
 const expected={rim:'stone',pond:'water',fountain:'water',pad:'matte',petal:'matte',
  flowers:'matte',stem:'matte',leaf:'matte',planter:'wood',soil:'soil',paver:'stone',
  cap:'brass',rail:'wood',awning:'cloth',collar:'brass',dish:'glaze',parasol:'cloth'}
 let count=0
 for(const kind of Object.keys(plans))for(let rank=1;rank<=3;rank++)for(let paint=0;paint<4;paint++){
  const mesh=project({kind,rank,paint,trim:['111','222','333'][rank-1],guest:0},mat)
  const {parts}=mesh.geometry.userData
  const required={workshop:['collar','cloth'],cafe:['collar','cloth'],stall:['collar','cloth'],pond:['rim','pond','pad','petal'],garden:['planter','soil','stem','leaf','petal'],
   bridge:['rail','cap'],lamp:['paver','collar','petal'],path:['paver','petal'],
   seat:rank===3?['dish','parasol']:[],home:rank===2?['awning']:rank===3?['flowers']:[]}
  for(const name of required[kind])assert.ok(parts.some(p=>p.name===name),kind+'/'+name)
  if(kind==='pond'&&rank===3)assert.ok(parts.some(p=>p.name==='fountain'))
  for(const obj of [mesh,mesh.clone().translateX(7)]){
   const {position,stock}=obj.geometry.attributes
   let cursor=0
   for(const {start,count,name,finish} of obj.geometry.userData.parts){
    assert.equal(start,cursor)
    const target=tags[expected[name]||finish]
    if(kind==='pond'||kind==='path')assert.notEqual(target,tags.wood)
    assert.notEqual(target,tags.unassigned)
    for(let i=start;i<start+count;i++)assert.equal(stock.getZ(i),target)
    cursor+=count
   }
   assert.equal(cursor,position.count)
  }
  count++
 }
 assert.equal(count,120)
})

test('All texels reachable and wrap in both directions, including non-powers of two',()=>{
 for(const n of [256,384,512,1024]){
  const visited=new Uint8Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)visited[address(x,y,n)]++
  assert.ok(visited.every(v=>v===1))
  assert.equal(address(-1,-1,n),n*n-1)
  assert.equal(address(n*2,-n,n),0)
 }
})
test('Leaf area, stone coverage, landmark grain and fissures survive scaling',()=>{
 let reference
 for(const n of [256,512]){
  const leaves=leafSprayMap(n),pattern=leafPattern(n).image.data,stones=gravel(n).image.data
  assert.equal(leafSprayMap(n),leaves)
  assert.equal(leaves.image.data[3],255)
  const coverage=[0,0,0,0],edges=[0,0,0,0],area=[0,0]
  const rock=propMap('rock',n).image.data
  let cracks=0
  for(let i=0;i<n*n;i++){
   const x=i%n,y=Math.floor(i/n)
   area[0]+=leaves.image.data[i*4+3]/255
   area[1]+=pattern[i]!==108?1:0
   if(rock[i*4]<90&&x>n/2)cracks++
   if(!stones[4*i+3])continue
   coverage[Number(x>=n/2)+2*Number(y>=n/2)]++
   if(!x)edges[0]++
   if(!y)edges[1]++
   if(x===n-1)edges[2]++
   if(y===n-1)edges[3]++
  }
  assert.ok(coverage.every(x=>x>n*n*.018)&&edges.every(x=>x>0)&&cracks>10)
  const fractions=[...area,...coverage].map(x=>x/n/n)
  if(reference)fractions.forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<.025))
  reference=fractions
  leaves.dispose()
 }
 const small=surfaceTexture('timber',256).image.data,big=surfaceTexture('timber',512).image.data
 for(let i=0;i<256*256;i+=109)assert.ok(Math.abs(small[4*i]-big[8*((i%256)+Math.floor(i/256)*512)])<=10)
})
test('Model hysteresis and focused detail slots survive zoom, pressure and preset changes',()=>{
 assert.equal(modelLevel('balanced',151),0)
 assert.equal(modelLevel('balanced',151,1),1)
 assert.equal(modelLevel('high',120,2),2)
 assert.equal(modelLevel('ultra',265,3),3)
 assert.equal(modelLevel('ultra',249,3),2)
 assert.equal(modelLevel('ultra',321),3)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,100),g={options:{quality:'ultra'}}
 const base=models(1,level=>{const o=new T.Mesh(new T.BoxGeometry(.4,.4,.4));o.geometry.name=String(level);return o})
 for(let i=0;i<14;i++){
  const mesh=base.clone();mesh.position.set(i===13?0:.62,.02*i,-4-.03*i);scene.add(mesh)
 }
 const pass=detailPass()
 pass(scene,camera,g,0)
 assert.equal(pass(scene,camera,g,150).fine,0)
 camera.zoom=2;camera.updateProjectionMatrix()
 assert.equal(pass(scene,camera,g,156).fine,0)
 assert.equal(pass(scene,camera,g,300).fine,12)
 g.renderInfo={pressure:false}
 assert.equal(pass(scene,camera,g,340).fine,4)
 g.renderInfo.pressure=true
 assert.equal(pass(scene,camera,g,350).fine,1)
 assert.equal(scene.children.at(-1).geometry.name,'3')
 g.options.quality='performance'
 assert.equal(pass(scene,camera,g,366).detailed,0)
})
test('Only one active map set after five preset switches, no double disposal of shared channels',()=>{
 let live=0
 const scene={},g={options:{quality:'performance'}}
 registerMaps(scene,'timber',n=>{
  const map=new T.Texture();live++;map.addEventListener('dispose',()=>live--)
  return {map,aoMap:map}
 },()=>{})
 for(const quality of ['performance','balanced','high','ultra','balanced','ultra']){
  g.options.quality=quality;updateMaps(scene,g);assert.equal(live,1)
 }
 assert.equal(sideFor('timber','ultra',true),512)
})

test('The closest visible design under a shifted crop wins a single fine slot',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,80)
 const g={free:true,options:{quality:'ultra'},renderInfo:{pressure:true}}
 const base=models(3,level=>{const m=new T.Mesh(new T.BoxGeometry(.27,.27,.27));m.geometry.name=String(level);return m})
 const axis=base.clone(),subject=base.clone(),front=base.clone(),pass=detailPass()
 axis.position.z=-2;scene.add(axis,subject,front)
 for(const aspect of [.46,1.78])for(const zoom of [1,2,4]){
  const dx=zoom===1?0:.2
  cam.aspect=aspect;cam.setViewOffset(1000*aspect,1000,1000*aspect*(.5+dx-.5/zoom),500-500/zoom,1000*aspect/zoom,1000/zoom)
  for(const [o,z] of [[subject,4],[front,3]])o.position.set(2*dx*z/cam.projectionMatrix.elements[0]*zoom,0,-z)
  front.visible=false;pass(scene,cam,g)
  assert.equal((dx?subject:axis).geometry.name,'3')
  axis.visible=false;front.visible=true;pass(scene,cam,g)
  assert.equal(front.geometry.name,'3')
  axis.visible=true
 }
})

test('Opaque scenery redirects scarce fine detail, glass and effects do not',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.1,80),pass=detailPass()
 const g={free:true,options:{quality:'ultra'},renderInfo:{pressure:true}}
 const base=models(4,level=>{const m=new T.Mesh(new T.BoxGeometry(.16,.16,.16));m.geometry.name=String(level);return m})
 const hidden=base.clone(),visible=base.clone(),wall=new T.Mesh(new T.BoxGeometry(.18,1,.04))
 scene.add(hidden,visible,wall)
 for(const zoom of [1,2,4]){
  const shift=zoom===1?0:.14
  cam.setViewOffset(1000,1000,1000*(.5+shift-.5/zoom),500-500/zoom,1000/zoom,1000/zoom)
  const slope=2*shift*zoom/cam.projectionMatrix.elements[0]
  hidden.position.set(3*slope,0,-3);visible.position.set(4*slope+.41,0,-4)
  wall.position.set(1.8*slope,0,-1.8)
  for(const kind of ['wall','glass','effect','masked','behind','invisible']){
   wall.visible=kind!=='invisible';wall.material.transparent=kind==='glass'
   wall.material.depthWrite=kind!=='effect';wall.material.alphaTest=kind==='masked'?.3:0
   wall.position.z=kind==='behind'?-6:-1.8
   assert.equal(pass(scene,cam,g).fine,1)
   assert.equal(visible.geometry.name,kind==='wall'?'3':'2')
  }
  wall.visible=true;wall.position.z=-1.8;visible.visible=false
  assert.equal(pass(scene,cam,g).fine,0);visible.visible=true
 }
})
