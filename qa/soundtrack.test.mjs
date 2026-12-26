import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences} from '../src/preferences.js'
import {soundFiles} from '../src/soundFiles.js'

test('Mix follows the audio clock, switching seasons and respecting a fixed song',async()=>{
 globalThis.__SOUNDS__=soundFiles.map(s=>btoa(s))
 globalThis.window={AudioContext:true}
 const {audioSystem}=await import('../src/audio.js')
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const node=()=>({connect(q){return q},start(){},stop(){},gain:param(),frequency:param(),playbackRate:param()})
 const ctx={currentTime:0,createGain:node,createBufferSource:node,createBiquadFilter:node,
  decodeAudioData:data=>({duration:60,name:new TextDecoder().decode(data)})}
 const a=audioSystem(()=>ctx)
 await a.start()
 const g={options:preferences().options,mode:0,rain:0}
 const at=async t=>{ctx.currentTime=t;return (await a.weather(g))?.buffer.name}
 assert.equal(await at(0),'orchard')
 assert.equal(await at(58),undefined)
 assert.equal(await at(59),'autumn')
 assert.equal(await at(118),'lantern')
 assert.equal(await at(177),'orchard')
 g.options.season=3
 assert.equal(await at(181),'spring')
 g.options.soundtrack=2
 assert.equal(await at(182),'lantern')
 g.options.season=2
 assert.equal(await at(250),undefined)
 g.options.soundtrack=3
 assert.equal(await at(251),'winter')
})
