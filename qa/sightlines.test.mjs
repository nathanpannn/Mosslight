import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Raycaster,Vector3,DoubleSide} from 'three'
import {makeHouse} from '../src/interior.js'
import {connectHouse} from '../src/home.js'
import {makePlay,follow} from '../src/play.js'

test('the stair camera sees the player past the entry transom and both landings',()=>{
  const scene=new Scene(),house=makeHouse(scene),{z0,z1}=house.stairs
  const g=makePlay({floor:()=>0,height:()=>0,shore:()=>100},[],[],null)
  connectHouse(g,house,null)
  g.press('KeyI')
  const camera=new PerspectiveCamera(67,16/9,.067,708),ray=new Raycaster()
  const solids=[],blocked=[],toEye=new Vector3(),dt=1/90
  scene.traverseVisible(o=>{
    if(!o.isMesh||o.material.transparent)return
    // Check both faces in case the boom has entered a wall or beam.
    o.material=o.material.clone()
    o.material.side=DoubleSide
    o.geometry.computeBoundingBox()
    solids.push(o)
  })
  scene.updateMatrixWorld(true)
  follow(g,camera,dt,true)
  g.keys.add('KeyW')
  for(const up of [true,false]){
    const sign=up?-1:1
    if(!up)g.aim=Math.PI
    let samples=0
    // Include the approaches, with a probe near z = -0.2 under the transom.
    for(let i=0;i<=34;i++){
      const z=(up?z0:z1)+sign*((z0-z1)*i/32-.2)
      for(let frame=0;frame<270&&sign*(g.p.z-z)<0;frame++){
        g.tick(dt)
        follow(g,camera,dt)
      }
      assert.ok(Math.abs(g.p.z-z)<.06,'Failed to walk to stair sample '+z)
      toEye.copy(g.p).sub(camera.position);toEye.y+=1.61
      ray.near=camera.near
      ray.far=toEye.length()-.001
      if(ray.far<=ray.near)continue
      ray.set(camera.position,toEye.normalize())
      const hit=ray.intersectObjects(solids,false)[0]
      samples++
      if(hit)blocked.push('z '+g.p.z.toFixed(3)+' yaw '+(up?'0':'180')+'° — '+hit.object.name+
        ' at y '+hit.point.y.toFixed(2)+', z '+hit.point.z.toFixed(2))
    }
    assert.ok(samples>=25,'Too few nonzero camera sightlines')
    assert.equal(g.home.level,up?1:0)
  }
  assert.deepEqual(blocked,[])
})
