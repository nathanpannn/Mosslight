import test from 'node:test'
import assert from 'node:assert/strict'
import {makePacer,renderSize,pickDefault,detail,qualityLabel} from './quality.js'

test('Anime begins at High resolution and accepts adaptive render scales',()=>{
 const size=(mode,scale)=>renderSize(844,390,3,mode,scale)
 assert.deepEqual(size('anime'),size('high'))
 assert.deepEqual(size('anime',.56),size('high').map(n=>Math.round(n*.56)))
 assert.deepEqual(size('high',.56),size('high'))
 assert.match(qualityLabel({options:{quality:'anime'}},false),/without HDR/)
})

function trace(initial=1){
 const p=makePacer(initial)
 let t=0
 p.sample(0)
 function run(seconds,ms,active=true){
  const end=t+seconds*1000
  while(t<end)p.sample(t+=ms,active)
  return p.scale
 }
 return {p,run}
}

test('Ultra fits tall, wide and tablet displays and only scales the world',()=>{
 const wide=renderSize(844,390,3,'ultra')
 assert.deepEqual(wide,[2310,1067])
 assert.deepEqual(renderSize(390,844,3,'ultra'),wide.toReversed())
 const tablet=renderSize(1366,1024,2,'ultra')
 assert.ok(Math.abs(tablet[0]*tablet[1]-2500000)<1800)
 assert.deepEqual(renderSize(844,390,3,'ultra',.56),[1294,598])
 for(const [mode,f] of [['performance',.67],['balanced',.84],['high',1]]){
  assert.deepEqual(renderSize(844,390,3,mode,.6),[Math.round(1632*f),Math.round(390*1632/844*f)])
 }
})

test('isolated stutters, background time, and stable 30 Hz do not blur the scene',()=>{
 const {p,run}=trace()
 run(3,16);run(.1,330);run(3,16)
 run(15,1000/30);run(40,100,false);run(2,16);run(1,2500)
 assert.equal(p.scale,1)
 assert.equal(p.pressure,false)
})

test('persistent overload first changes resolution and later reduces distant detail',()=>{
 const {run,p}=trace()
 assert.equal(run(2,50),.85)
 assert.equal(p.pressure,false)
 assert.equal(run(6,50),.56)
 assert.equal(p.pressure,true)
 assert.equal(run(2,16),.56)
 assert.equal(run(45,16),1)
 assert.equal(p.pressure,false)
})

test('a struggling GPU recovers even when it takes hundreds of ms per frame',()=>{
 const {run,p}=trace(.88)
 assert.equal(run(18,850),.56)
 assert.equal(p.pressure,true)
 assert.equal(run(45,1000/60),1)
 assert.equal(p.pressure,false)
})

test('moderate frame times settle without oscillation or runaway reductions',()=>{
 const {run}=trace()
 assert.equal(run(15,26),.8)
 assert.equal(run(10,26),.8)
 assert.equal(run(18,18),1)
})

test('device defaults gate HDR and the graphics readout respects renderer limitations',()=>{
 assert.equal(pickDefault(true,4096,4),'ultra')
 assert.equal(pickDefault(true,8192,undefined),'ultra')
 for(const args of [[true,4096,2],[false,8192,8],[true,2048,8]])assert.equal(pickDefault(...args),'performance')
 const g={options:{quality:'ultra'},renderInfo:{quality:'ultra',width:1720,height:810}}
 assert.match(qualityLabel(g,false),/without HDR · Adaptive resolution · 1720 × 810/)
 assert.match(qualityLabel(g,true),/PC detail/)
})

test('pacing changes update uniforms without rebuilding the world',()=>{
 let changes=0
 detail.onSwitch(()=>changes++)
 detail.set(true,false,1)
 assert.deepEqual([detail.grass.value,detail.shadeSteps.value,detail.rainRange.value],[53,32,28])
 detail.set(true,true,.65)
 assert.deepEqual([changes,detail.grass.value,detail.shadeSteps.value,detail.aa.value],[1,39,20,.65])
 detail.set(false,false,1)
 assert.deepEqual([changes,detail.grass.value,detail.shadeSteps.value,detail.aa.value],[2,31,12,0])
})
