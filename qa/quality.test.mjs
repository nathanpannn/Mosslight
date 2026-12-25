import test from 'node:test'
import assert from 'node:assert/strict'
import {renderProfile,mirrorScale} from '../src/renderProfile.js'
import {presets} from '../src/preferences.js'
const tier=(quality,renderInfo)=>renderProfile({options:{quality},renderInfo})
test('Ultra preserves High lighting and extends ground cover on desktop and phone',()=>{
 assert.equal(presets.ultra,1)
 for(const info of [undefined,{pressure:false}]){
  const high=tier('high',info),ultra=tier('ultra',info)
  assert.ok(ultra.ground>high.ground&&ultra.glow<=high.glow&&ultra.bounce===1)
  for(const pool of [true,false]){
   for(const [w,h] of [[900,500],[2300,1320]]){
    const scale=mirrorScale(ultra,pool,w,h)
    assert.equal(scale,mirrorScale(ultra,pool,h,w))
    assert.ok(scale>=mirrorScale(high,pool,w,h))
   }
  }
 }
})
test('Sustained pressure limits mirror targets without losing bounce or near detail',()=>{
 const normal=tier('ultra',{}),limited=tier('ultra',{pressure:true})
 assert.equal(limited.bounce,1)
 assert.equal(limited.ground,tier('high').ground)
 assert.ok(mirrorScale(limited,false,1920,1080)<mirrorScale(normal,false,1920,1080))
 assert.equal(mirrorScale(tier('performance'),true,1920,1080),0)
})
