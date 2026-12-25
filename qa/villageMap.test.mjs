import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTerrain,distance} from '../src/land.js'
import {makePlay} from '../src/play.js'
import {makeFarm} from '../src/farm.js'
import {makeJournal} from '../src/quest.js'
import {makeValley} from '../src/valley.js'
import {makeVillage} from '../src/village.js'
import {makeRouter} from '../src/routes.js'
import {gate,reserve,villageOrigin} from '../src/villageMap.js'

function start(old){
 const store={getItem:k=>k==='mosslight.garden.v1'?JSON.stringify(old):null,setItem(){}}
 const g=makePlay(makeTerrain(),[],[],store)
 g.home={game:{state:'ready'},press:()=>false};g.options={season:1}
 makeFarm(g,store);makeJournal(g,store,{friends:[]});makeValley(g,store);makeVillage(g)
 return g
}
test('The village trail crosses the gate on foot from spawn without switching scenes or losing the camera',()=>{
 const g=start(),v=g.valley
 g.press('KeyM');g.press('Digit7')
 assert.equal(g.journal.destination(),gate)
 const route=makeRouter(g).find(g.p,gate)
 assert.ok(route.length>45&&distance(route.at(-1),gate)<2&&route.at(-1).z>99.3)
 const n=g.warpCount
 const go=(x,z)=>{
  g.keys.add('KeyW')
  for(let i=0;i<1080&&Math.hypot(g.p.x-x,g.p.z-z)>.28;i++){
   g.aim=Math.atan2(x-g.p.x,g.p.z-z)
   const p=g.p.clone()
   g.tick(1/90)
   assert.ok(distance(g.p,p)<.16)
  }
  assert.ok(Math.hypot(g.p.x-x,g.p.z-z)<.29)
 }
 go(-8,60);go(-13,101)
 assert.equal(v.zone,'village');assert.equal(g.farm.wood,12)
 assert.equal(g.panel,'');assert.equal(g.village.tracking,false)
 assert.ok(Math.abs(g.p.x-v.pos.x-villageOrigin.x)<.01)
 go(-13,94);assert.equal(v.zone,'')
 go(-13,101);assert.equal(g.farm.wood,12)
 assert.equal(g.warpCount,n)
 assert.ok(g.village.build(23,'bridge'))
 assert.ok(g.terrain.floor(-20,125)>10&&g.village.route.solid(-27,125))
})
test('Legacy farm placement is moved or refunded once when the new lane overlaps it',()=>{
 const g=start({layout:2,beds:[{x:-10,z:110,age:13,crop:1,fenced:true,water:true}],pieces:[{slot:2,x:-13,z:105,turn:0}]})
 const b=g.farm.beds[0]
 assert.ok(b&&!reserve(b.x,b.z,2.55)&&b.fenced&&b.water&&b.crop===1&&b.age===13)
 assert.equal(g.farm.fences,1)
 const re=start(g.farm.progress())
 assert.deepEqual(re.farm.beds[0],b);assert.equal(re.farm.fences,1)
})
