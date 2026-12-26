import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {makeTerrain,beacons} from '../src/land.js'
import {makeHouse} from '../src/interior.js'
import {connectHouse} from '../src/home.js'
import {makeJournal} from '../src/quest.js'
import {makePlay} from '../src/play.js'
import {makeWalker} from './walk.js'

const terrain=makeTerrain(),house=makeHouse(new Scene())
const profile=()=>{
 const files=new Map()
 return {getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}
}
function run(store=profile()){
 const box={x:0,z:39,kind:'wood',max:1,r:.7,h:1.2}
 const g=makePlay(terrain,[box],[],store)
 connectHouse(g,house,store)
 const journal=makeJournal(g,store,{friends:[{root:{position:beacons[1]}}]})
 function step(n=1){for(let i=0;i<n;i++)g.tick(1/90)}
 function press(k,n=1){g.press(k.length===1?'Key'+k:k);step(n)}
 return {g,journal,press,step,store}
}

test('A pinned Living world trail takes priority without skipping the beginner lesson',()=>{
 const {g,journal,step}=run()
 step(3)
 assert.ok(journal.firstSteps())
 const target={x:15,z:90}
 g.village={guardian:{guide:()=>({title:'Homestead trail',tracked:true,target})}}
 assert.equal(journal.firstSteps(),undefined)
 assert.equal(journal.destination(),target)
 assert.equal(journal.guidance().title,'Homestead trail')
 g.village.guardian.guide=()=>undefined
 assert.ok(journal.firstSteps())
 assert.equal(journal.current[0],'move')
})

test('the first three guided steps use actual movement, a smash, then a regrow',()=>{
 const {g,step,press,journal,store}=run()
 assert.equal(journal.current[0],'move')
 g.keys.add('KeyW');step(80);g.keys.clear();step(23)
 assert.equal(journal.current[0],'smash')
 assert.equal(journal.guidance().target,g.items[0])
 press('E',50);assert.ok(!g.items[0].felled&&!g.swing)
 if(g.panel)press('Escape')
 press('Mouse0',156)
 assert.equal(journal.current[0],'restore')
 assert.equal(journal.guidance().target,g.items[0])
 press('E')
 assert.equal(journal.current[0],'orchard')
 assert.equal(journal.guidance().target,beacons[1])
 assert.equal(run(store).journal.current[0],'orchard')
})
test('An E selection on the map can be returned to chapter guidance with K and E',()=>{
 const {g,press,journal}=run()
 press('M');press('E')
 assert.equal(journal.override,true)
 assert.equal(journal.destination().name,beacons[1].name)
 assert.equal(journal.guidance().title,beacons[1].name)
 press('K');press('E')
 assert.equal(journal.override,false)
 assert.equal(journal.destination(),g.items[0])
 assert.equal(g.panel,'')
})


test('K freezes both gameplay and weather and remembers the hint preference',()=>{
 const {g,press,step,store}=run()
 press('Y',45);press('K')
 const t=g.time,wet=g.wet
 assert.equal(g.panel,'journal')
 step(450)
 assert.equal(g.time,t);assert.equal(g.wet,wet)
 press('Enter')
 assert.equal(g.panel,'');assert.equal(g.journal.enabled,false)
 assert.equal(run(store).journal.enabled,false)
 press('K');press('Enter')
 assert.equal(run(store).journal.enabled,true)
 press('I');press('K')
 assert.equal(g.panel,'journal')
 press('Escape');assert.equal(g.panel,'')
})

test('an early invitation and house win count out of order, survive reload and retain unfinished goals',()=>{
 const {g,journal,press,store}=run()
 press('J',288)
 assert.ok(journal.marks.has('enter')&&journal.marks.has('meet'))
 assert.equal(journal.current[0],'move')
 const walk=makeWalker(g)
 for(const h of g.home.game.targets){
  assert.ok(walk.to(h.x,h.z,h.level),walk.error)
  press('E')
 }
 assert.ok(journal.marks.has('seek'));assert.equal(g.seeds,12)
 const fresh=run(store)
 assert.equal(fresh.journal.current[0],'smash')
 assert.ok(fresh.journal.marks.has('seek'))
 assert.equal(fresh.g.seeds,12)
})

test('the completion bonus survives repeated loads and cannot be claimed twice',()=>{
 const {journal,step,g,store}=run()
 for(const [key] of journal.chapters)journal.record(key)
 step(30)
 assert.equal(g.seeds,30);assert.equal(journal.current,undefined)
 for(let i=0;i<3;i++)assert.equal(run(store).g.seeds,30)
 const disabled={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}
 const safe=run(disabled)
 safe.journal.record('move');safe.step()
 assert.equal(safe.journal.current[0],'smash')
})
