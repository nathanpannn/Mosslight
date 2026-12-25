import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3,PerspectiveCamera,Matrix4} from 'three'
import {makeSky} from '../src/sky.js'
import {groundLife} from '../src/groundLife.js'
import {reserve} from '../src/villageMap.js'
import {daylight} from '../src/daylight.js'
import {horizon} from '../src/distance.js'

test('Distant shadows follow the settled sun without re-rendering a static atlas',()=>{
 const sky=makeSky(new Scene(),null),shadow=horizon(new Scene())
 let renders=0
 const renderer={getRenderTarget:()=>null,setRenderTarget(){},render(){renders++}}
 const g={mode:0,time:1,options:{quality:'high',season:1}}
 const draw=()=>shadow(renderer,sky.sun,g,[])
 sky.sun.position.set(0,1,0)
 draw();draw()
 assert.equal(renders,1)
 g.mode=2;draw()
 sky.sun.position.set(1,1,0);g.time=1.1;draw()
 assert.equal(renders,2)
 g.time=2;draw();g.time=3;draw()
 assert.equal(renders,3)
})

test('Light weights stay continuous through interruption and converge across frame rates',()=>{
 const g={options:{season:2},mode:2}
 const phase=daylight(g,0)
 assert.equal(g.twilight,1)
 g.mode=0;g.options.season=3
 daylight(g,.1)
 const q=g.twilight
 g.mode=1;daylight(g,0)
 assert.equal(g.twilight,q)
 for(let j=0;j<120;j++)daylight(g,1/60)
 assert.ok(Math.abs(g.twilight-.66)<.001&&phase.spring>.999)
 assert.ok(Math.abs(phase.day+phase.night+phase.dusk-1)<1e-6)
})

test('Sky changes start at the current radiance and converge after switching twice',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(),p=new Vector3()
 const {sun,solar,update}=makeSky(scene,null)
 update(0,p,camera,0)
 const day=sun.intensity,initial=solar.clone()
 update(.016,p,camera,2)
 assert.ok(sun.intensity<day&&sun.intensity>.92*day)
 assert.ok(initial.distanceTo(solar)<.09)
 update(.1,p,camera,2)
 const previous=sun.intensity
 update(.1,p,camera,1)
 assert.equal(sun.intensity,previous)
 for(let i=1;i<155;i++)update(.1+i/60,p,camera,1)
 assert.ok(Math.abs(sun.intensity-3.16*1.03)<.001)
 assert.ok(Math.abs(solar.length()-1)<1e-6)
 update(3,p,camera,1,1)
 assert.ok(sun.intensity<1&&scene.fog.density>.01)
})
test('Ground detail avoids village lots and adapts to farms, snow, distance and low settings',()=>{
 const scene=new Scene(),t={deck:()=>-100,path:()=>0,slope:()=>0,height:()=>2,shore:()=>10}
 const g={p:new Vector3(),options:{quality:'high',season:0},farm:{revision:0,beds:[]}}
 const tick=groundLife(scene,t,[{x:0,z:0,r:.5},{x:-13,z:114,r:.5},{x:25,z:1,r:.5}])
 const plants=scene.getObjectByName('Understory / grove')
 const sorrel=scene.getObjectByName('Understory / sorrel')
 tick(g)
 assert.ok(sorrel.count>0&&sorrel.geometry.attributes.normal.array.every(Number.isFinite))
 assert.equal(plants.count,12)
 g.options.quality='performance';tick(g)
 assert.equal(sorrel.count,0)
 assert.equal(plants.count,6)
 g.farm.beds.push({x:0,z:0});g.farm.revision++;tick(g)
 assert.equal(plants.count,0)
 g.options.quality='high';g.p.set(-13,10,114);tick(g)
 assert.ok(reserve(g.p.x,g.p.z))
 assert.equal(plants.count,0)
 g.p.set(25,0,0);tick(g)
 assert.ok(plants.count>0)
 const m=new Matrix4();plants.getMatrixAt(0,m)
 assert.ok(m.elements.every(Number.isFinite))
 g.options.season=2;tick(g)
 assert.equal(sorrel.count,0)
 assert.equal(plants.count,0)
})
