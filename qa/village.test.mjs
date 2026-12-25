import test from 'node:test'
import assert from 'node:assert/strict'
import {makeValley} from '../src/valley.js'
import {makeVillage,validVillage,lots} from '../src/village.js'
import {stories} from '../src/stories.js'
import {Vector3} from 'three'
function start(){
 const records=new Map()
 const store={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)}
 const g={p:new Vector3(),v:new Vector3(),keys:new Set(),time:0,mode:0,obstacles:[],options:{season:1},
  farm:{wood:0,fruit:[0,2,1],beds:[],change(){}},journal:{marks:new Set()},home:{game:{}},
  message(){},save(){},search(){},touching(){return false},terrain:{floor(){return 1}}}
 function load(){makeValley(g,store);return makeVillage(g)}
 const t=load();assert.ok(t.enter())
 return {...t,load}
}
test('Starter logs, refunds, survival of the ford and older village saves',()=>{
 const {g,v,load,change,build,s,blocked,score}=start()
 assert.equal(g.farm.wood,12)
 assert.ok(!build(3,'home')&&!build(24,'bridge')&&!build(1,'bridge'))
 assert.ok(build(23,'bridge')&&change(23,'upgrade'))
 assert.equal(g.farm.wood,5)
 assert.ok(!change(23,'upgrade'))
 v.pos.set(-7,0,7);assert.ok(!blocked(-7,7)&&change(23,'clear')&&blocked(-7,7))
 assert.ok(!blocked(v.pos.x,v.pos.z)&&!blocked(0,7))
 assert.equal(g.farm.wood,12)
 const town=load();town.enter();assert.equal(g.farm.wood,12)
 assert.equal(town.score(),score())
 const bad=structuredClone(s);bad.plots[24]={kind:'bridge',rank:1,guest:-1,paint:1}
 assert.ok(!validVillage(bad))
})
test('Rating, guest uniqueness, home moves and eviction protection',()=>{
 const {g,v,build,change,stars,blocked,s,load}=start()
 g.farm.wood=500
 const land=lots.filter(l=>!l.green&&!l.stream)
 for(const [i,l]of land.entries())assert.ok(build(l.i,['home','garden','lamp','path'][i%4]))
 assert.equal(stars(),3)
 assert.ok(!change(0,'invite',0))
 for(let i=0;i<3;i++){
  v.steps[i]=stories[i].length
  assert.ok(change(land[i*4].i,'invite',i))
 }
 assert.ok(!change(0,'clear')&&!change(land[12].i,'invite',0))
 assert.ok(change(0,'upgrade')&&change(0,'upgrade')&&!change(0,'upgrade'))
 assert.equal(stars(),5)
 assert.ok(change(1,'clear')&&change(0,'move',1)&&!blocked(v.pos.x,v.pos.z))
 assert.ok(validVillage(s));assert.equal(load().s.plots[1].guest,0)
})
