import test from 'node:test'
import assert from 'node:assert/strict'
import {readClock,selectTime,advanceTime,clockLabel,sunlight} from '../src/clock.js'

test('Auto time wraps midnight and respects manual selection, story cues, pause and old saves',()=>{
 const g={mode:0,clock:readClock(null,0),options:{},save(){}}
 assert.equal(clockLabel(g),'08:00')
 advanceTime(g,600);assert.equal(g.mode,1)
 advanceTime(g,360);assert.equal(clockLabel(g),'00:00')
 g.panel='settings';advanceTime(g,600);assert.equal(g.mode,2)
 g.panel='';selectTime(g,0);advanceTime(g,600);assert.equal(clockLabel(g),'08:00')
 selectTime(g,3);g.mode=2;advanceTime(g,60);assert.equal(clockLabel(g),'23:00')
 assert.equal(readClock({mode:2},2).auto,false)
 for(let i=0;i<1440;i++){
  const q=sunlight(i/60)
  assert.ok(q.y>0&&Math.abs(q.night+q.day+q.dusk-1)<1e-6)
 }
})
