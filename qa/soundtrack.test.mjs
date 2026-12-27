import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences} from '../src/preferences.js'
import {soundFiles} from '../src/soundFiles.js'
import {tempo,runBeat,valleyBeat} from '../src/music.js'

async function harness(broken=[]){
 globalThis.__SOUNDS__=soundFiles.map(s=>btoa(s))
 globalThis.window={AudioContext:true}
 const {audioSystem}=await import('../src/audio.js')
 const events=[],levels=[]
 const param=()=>({setTargetAtTime(v,t){this.value=v;levels.push([v,t])}})
 const node=()=>({connect(q){return q},start(when=0,offset=0){events.push([this.buffer.name,when,offset])},stop(){},
  gain:param(),frequency:param(),playbackRate:param()})
 const ctx={currentTime:0,createGain:node,createBufferSource:node,createBiquadFilter:node,
  createBuffer(channels,n){return {name:'note',getChannelData:()=>new Float32Array(n)}},
  decodeAudioData(data){
   const name=new TextDecoder().decode(data)
   if(broken.includes(name))throw Error('decode failed')
   return {duration:name==='orchard'?84:60,name}
  }}
 const a=audioSystem(()=>ctx)
 await a.start()
 const g={options:preferences().options,mode:0,rain:0}
 const at=async t=>{ctx.currentTime=t;return (await a.weather(g))?.buffer.name}
 return {g,a,ctx,events,levels,at}
}
test('Mix follows the extended piano clock, current season and waltz, then fixed selections',async()=>{
 const {at,g}=await harness()
 assert.equal(await at(0),'orchard')
 assert.equal(await at(419),undefined)
 assert.equal(await at(420),'autumn')
 assert.equal(await at(479),'lantern')
 assert.equal(await at(538),'orchard')
 g.options.season=3
 assert.equal(await at(540),'spring')
 g.options.soundtrack=2
 assert.equal(await at(542),'lantern')
 g.options.season=2
 assert.equal(await at(650),undefined)
 g.options.soundtrack=3
 assert.equal(await at(651),'winter')
})
test('Piano varies its middle, lasts seven minutes, and resumes after three trips',async()=>{
 const {at,g,a,ctx,events}=await harness()
 g.options.soundtrack=1
 await at(0)
 let away=0
 for(let tick=1;tick<=16800;tick++){
  const t=tick/20
  await at(t+away)
  if([17,202,631].includes(t)){
   a.run('menu',g);a.run('start',g);a.run('ready',g)
   a.run('tick',g,7,0)
   ctx.currentTime+=10;away+=10;a.run('exit',g)
   if(t===17)assert.equal(events.at(-1)[2],17)
  }
 }
 assert.ok(events.filter(([k])=>k==='note').length>900)
 assert.equal(events.filter(([k,,offset])=>k==='orchard'&&!offset).length,3)
 const bars=(pass,mix)=>Array.from({length:126*8},(_,i)=>{
  const notes=[]
  valleyBeat(i,pass,mix,(...args)=>notes.push(args))
  return notes
 })
 assert.notDeepEqual(bars(0,false),bars(1,false))
 assert.notDeepEqual(bars(0,false),bars(0,true))
})
test('Run tempo, changing instrumentation, warning duck, pause and retry',async()=>{
 assert.deepEqual([5.5,7,9,11.5,13.5,15.5,17,19].map(tempo),[84,84,96,111,123,135,144,144])
 const types=new Set()
 for(let i=0;i<104*8;i++)runBeat(i,17,name=>types.add(name))
 assert.equal(types.size,7)
 const {g,a,ctx,levels,events}=await harness()
 a.run('menu',g)
 for(let i=0;i<2;i++){
  a.run('start',g);a.run('ready',g)
  for(let n=0;n<300;n++){
   ctx.currentTime+=1/30
   a.run('tick',g,17,Math.max(0,3-n/30))
  }
  assert.ok(events.at(-1)[1]<=ctx.currentTime+.1)
  a.trigger('warning')
  assert.equal(levels.at(-1)[0],.63)
  assert.equal(events.at(-1)[0],'foley')
  ctx.currentTime+=.26;a.run('tick',g,17)
  assert.equal(levels.at(-1)[0],1)
  a.run('pause',g)
  const size=events.length
  ctx.currentTime+=300
  a.run('ready',g);a.run('tick',g,17)
  assert.ok(events.length-size<8)
  a.run('finish',g)
 }
})
test('Unusable music or ambience leaves independent warning sounds available',async()=>{
 const {g,a,events,at}=await harness(['orchard','vale','autumn'])
 assert.equal(await at(0),undefined)
 g.options.music=0
 a.run('menu',g);a.run('start',g);a.run('tick',g,17)
 a.trigger('warning')
 assert.equal(events.at(-1)[0],'foley')
})
