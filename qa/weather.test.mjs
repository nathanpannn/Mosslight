import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture,Matrix4,PerspectiveCamera,HalfFloatType,Vector3,Mesh,MeshStandardMaterial,ShaderLib} from 'three'
import {makeTerrain,bridges} from '../src/land.js'
import {makePlay} from '../src/play.js'
import {makeRain} from '../src/rain.js'
import {cycle,evolve,wetSurfaces} from '../src/weather.js'

const terrain=makeTerrain()
const start=()=>makePlay(terrain,[],[],null)
function advance(g,seconds,hz=60){
 for(let i=0;i<seconds*hz;i++)evolve(g,1/hz)
 for(const k of ['rain','cloud','wet'])assert.ok(g[k]>=0&&g[k]<=1,`${k} outside [0, 1]`)
}
function setup(){
 const g=start(),camera=new PerspectiveCamera(),rain=makeRain(new Scene(),terrain,new Texture())
 const drops=rain.root.children.find(m=>m.geometry?.attributes.lane)
 const pool=rain.root.children.find(m=>m.geometry?.attributes.catchment)
 function at(x,z){
  g.p.set(x,terrain.floor(x,z),z)
  camera.position.copy(g.p).add(new Vector3(0,2,8))
  rain.update(1/60,g,camera)
 }
 return {g,rain,drops,pool,at}
}

test('Runoff moves with built cottage plots and only appears near wet roofs',()=>{
 const {g,rain,at}=setup()
 g.rain=1;g.time=3
 const water=rain.root.getObjectByName('Roof runoff')
 at(73,31)
 assert.ok(water.visible&&water.geometry.drawRange.count>0)
 assert.ok(water.geometry.attributes.position.array.every(Number.isFinite))
 at(-20,118)
 assert.equal(water.visible,false)
 g.village={s:{plots:{16:{kind:'home'}}}}
 at(-20,118)
 assert.ok(water.visible)
 g.village.s.plots[16]=null
 at(-20,118)
 assert.equal(water.visible,false)
 g.options={season:2};at(73,31);assert.equal(rain.root.visible,false)
})
test('automatic showers build, soak the ground and dry out across frame rates',()=>{
 const records=[]
 for(const hz of [30,90,120]){
  const g=start()
  assert.deepEqual([g.weather,g.rain,g.wet,g.weatherTime],[0,0,0,0])
  advance(g,53,hz)
  assert.ok(g.cloud>0 && g.rain===0)
  advance(g,7,hz)
  assert.ok(g.rain>0 && g.rain<.8 && g.wet<g.rain)
  records.push([g.cloud,g.rain,g.wet])
  advance(g,23,hz)
  assert.ok(g.cloud>.6 && g.rain>.6 && g.wet>.5)
  records.at(-1).push(g.cloud,g.rain,g.wet)
  advance(g,32,hz)
  assert.ok(g.rain<.05 && g.wet>g.rain)
  records.at(-1).push(g.cloud,g.rain,g.wet)
  advance(g,40,hz)
  assert.ok(g.wet<.01 && g.rain<.01)
 }
 for(const record of records)record.forEach((v,i)=>assert.ok(Math.abs(v-records[0][i])<.02))
})

test('Y cycles through showers, clear and automatic, respecting pause',()=>{
 const g=start()
 const messages=[]
 g.message=text=>messages.push(text)
 g.press('KeyY')
 assert.equal(g.weather,1)
 advance(g,20)
 assert.ok(g.rain>.85 && g.wet>.5)
 g.press('KeyH')
 const before=[g.weather,g.weatherTime,g.rain,g.cloud,g.wet]
 g.press('KeyY');g.tick(1/60)
 assert.deepEqual([g.weather,g.weatherTime,g.rain,g.cloud,g.wet],before)
 g.press('Escape')
 cycle(g);assert.equal(g.weather,2)
 advance(g,60)
 assert.ok(g.rain<.01 && g.wet<.01)
 cycle(g);assert.equal(g.weather,0)
  assert.equal(g.weatherTime,0)
 assert.equal(new Set(messages).size,3)
})

test('wet surfaces preserve existing material hooks and update shared materials once',()=>{
 const scene=new Scene(),stone=new MeshStandardMaterial(),a=new Mesh(undefined,stone)
 scene.add(a,a.clone())
 let calls=0
 stone.onBeforeCompile=s=>{calls++;s.uniforms.previous={value:12}}
 stone.customProgramCacheKey=()=>'stone'
 const update=wetSurfaces(scene)
 const shader={uniforms:{},fragmentShader:ShaderLib.standard.fragmentShader}
 stone.onBeforeCompile(shader)
 assert.equal(calls,1)
 assert.equal(shader.uniforms.previous.value,12)
 assert.match(stone.customProgramCacheKey(),/^stone.+/)
 assert.equal(shader.fragmentShader.match(/uniform float rainFilm/g)?.length,1)
 update({wet:.83,rain:0});assert.equal(shader.uniforms.rainFilm.value,.83)
 update({wet:0,rain:1});assert.ok(shader.uniforms.rainFilm.value>0)
 update({wet:0,rain:0});assert.equal(shader.uniforms.rainFilm.value,0)
})

test('rain disappears before the wet ground, then both disappear in dry weather',()=>{
 const {g,rain,drops,pool,at}=setup()
 at(0,48);assert.ok(!rain.root.visible)
 g.rain=.68;g.wet=.37;g.time=70
 at(0,48)
 assert.ok(rain.root.visible && drops.visible && pool.visible)
 assert.equal(drops.material.uniforms.storm.value,g.rain)
 assert.equal(pool.material.uniforms.wetness.value,g.wet)
 assert.equal(pool.material.uniforms.clockRain.value,g.time)
 g.rain=0;at(0,48)
 assert.ok(rain.root.visible && !drops.visible && pool.visible)
 g.wet=0;at(0,48);assert.ok(!rain.root.visible)
})

test('pool vertices and triangle interiors stay on the same ground after recentering',()=>{
 const {g,pool,at}=setup()
 const {index,attributes:{position:p,catchment:b}}=pool.geometry
 g.wet=1
 let steep=0,dryRoad=0,flooded=0
 for(const [x,z] of [[0,48],[-34,5],[71,39],[29,-7],[-28,-82]]){
  at(x,z)
  assert.ok(p.getX(0)<x && p.getX(p.count-1)>x && p.getZ(0)<z && p.getZ(p.count-1)>z)
  for(let k=0;k<p.count;k++){
   const u=p.getX(k),v=p.getZ(k),h=terrain.height(u,v)
   assert.ok(Math.abs(p.getY(k)-h)<1e-5)
   assert.ok(Number.isFinite(b.getX(k)) && b.getY(k)>=0 && b.getY(k)<=1)
   if(terrain.wet(u,v)||terrain.floor(u,v)>h+.03){
    flooded++;assert.equal(b.getY(k),0);assert.equal(b.getZ(k),0)
   }else if(terrain.slope(u,v)>.26){
    steep++;assert.equal(b.getY(k),0)
   }else if(terrain.path(u,v)>.95 && terrain.slope(u,v)<.05){
    dryRoad++;assert.ok(b.getY(k)>.9 && b.getX(k)>.1)
   }
  }
  // Testing a point inside each sampled face catches a flipped diagonal
  // that vertex-only comparisons would miss on uneven ground.
  for(let k=0;k<index.count;k+=3*37){
   const a=index.getX(k),c=index.getX(k+1),d=index.getX(k+2)
   const mean=axis=>(p[axis](a)+p[axis](c)+p[axis](d))/3
   assert.ok(Math.abs(mean('getY')-terrain.height(mean('getX'),mean('getZ')))<1e-5)
  }
 }
 assert.ok(steep>0 && flooded>0 && dryRoad>0)
})

test('impact elevation stores the brook bed separately from the two raised decks',()=>{
 const {g,rain,drops,at}=setup()
 const {elevation,bridgesXZ}=drops.material.uniforms
 const {data,width,height}=elevation.value.image
 const ox=(width-1)/2,oz=(height-1)/2
 g.rain=1
 for(const [i,b] of bridges.entries()){
  at(b.x,b.z)
  assert.deepEqual(bridgesXZ.value[i].toArray(),[b.x,b.z])
  assert.ok(Math.abs(rain.plane(g)-1.36)<.001)
  for(let z=b.z-4;z<=b.z+4;z++){
   const x=Math.round(b.x)
   assert.equal(data[(z+oz)*width+x+ox],terrain.height(x,z))
  }
 }
})

test('the pool mirror tracks viewport size and drops stale texture references on fallback',()=>{
 const {rain,pool,at,g}=setup()
 g.wet=.9;at(71,39)
 const u=pool.material.uniforms,texture=new Texture({width:819,height:473})
 texture.type=HalfFloatType
 const vp=new Matrix4().makeRotationY(.8)
 rain.mirror(texture,vp,true)
 assert.equal(u.mirrorOn.value,1);assert.ok(u.mirrorMap.value===texture)
 assert.deepEqual(u.texel.value.toArray(),[1/819,1/473])
 assert.ok(u.mirrorVP.value.equals(vp))
 assert.equal(u.planeY.value,rain.plane(g))
 rain.mirror(texture,vp,false)
 assert.equal(u.mirrorOn.value,0);assert.equal(u.mirrorMap.value,null)
 texture.image.width=600
 rain.mirror(texture,vp,true);assert.equal(u.texel.value.x,1/600)
 rain.mirror(null,null,true)
 assert.equal(u.mirrorOn.value,0);assert.equal(u.mirrorMap.value,null)
})
