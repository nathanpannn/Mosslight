import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {storyGuide} from '../src/storyGuide.js'
import {makeValley} from '../src/valley.js'
import {makeVillage} from '../src/village.js'
import {areas,stories,finale} from '../src/stories.js'
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}}
function start(data=store()){
 const g={p:new Vector3(),v:new Vector3(),keys:new Set(),time:0,mode:0,obstacles:[],options:{season:0},
  farm:{wood:8,fruit:[0,2,1],beds:[],change(){}},
  journal:{marks:new Set(),enabled:true},home:{game:{best:0,state:'ready'}},
  message(){},save(){},search(){},touching(){return false},terrain:{floor(){return 1}}}
 const v=makeValley(g,data)
 makeVillage(g)
 return {v,g}
}
test('The fifth spirit reveals a live route through the six stories and festival',()=>{
 const {v,g}=start()
 g.activated=new Set([0,1,2,3])
 assert.equal(storyGuide(g),undefined)
 g.activated.add(4)
 const first=storyGuide(g)
 assert.equal(first.title,'Meet Chihiro')
 assert.equal(first.chapter,'Chihiro  ·  1 / 8')
 assert.match(first.tip,/Lantern Village/)
 assert.equal(v.goal(),v.points.chihiro)
 assert.equal(v.state.active,-1)
 g.journal.override=true
 assert.equal(storyGuide(g),undefined)
 g.journal.override=false
 g.journal.enabled=false
 assert.equal(storyGuide(g),undefined)
 g.journal.enabled=true
 v.steps[2]=2
 assert.equal(storyGuide(g).target,v.points.dive)
 v.track(0);v.steps[0]=1;g.farm.wood=0
 assert.match(storyGuide(g).tip,/2 more wood/)
 v.steps[0]=5;v.bag.herb=1
 assert.equal(storyGuide(g).target,v.points.bathgate)
 v.enter('bath')
 assert.equal(storyGuide(g).target,v.points.basin)
 v.leave();v.track(-1)
 for(const [i,path] of stories.entries())v.steps[i]=path.length
 assert.equal(storyGuide(g).target,v.points.peak)
 v.state.festival=true
 assert.equal(storyGuide(g).title,'The Heart Tree')
})
test('Companions require a win and remember visible, hidden and roaming choices',()=>{
 const save=store()
 let {g,v}=start(save)
 v.setCompany('follow');assert.equal(v.company(),'roam')
 g.home.game.state='won'
 v.setCompany('follow');assert.equal(v.company(),'follow')
 const loaded=start(save);loaded.g.home.game.best=40
 assert.equal(loaded.v.company(),'follow')
 loaded.v.setCompany('hidden')
 const third=start(save);third.g.journal.marks.add('seek')
 assert.equal(third.v.company(),'hidden')
 third.v.setCompany('roam');assert.equal(third.v.company(),'roam')
})
test('Missing materials and repeated inputs cannot take payment twice',()=>{
 const {g,v}=start()
 v.track(0);const first=v.step()
 assert.equal(v.complete(first),false)
 v.go(v.points.chihiro);assert.equal(v.complete(first),true)
 v.go(v.points.bathgate);const a=v.step();g.farm.wood=1
 assert.equal(v.complete(a),false);assert.equal(g.farm.wood,1)
 g.farm.wood=2;assert.equal(v.complete(a),true)
 assert.equal(v.complete(a),false);assert.equal(g.farm.wood,0)
 assert.equal(v.pay({fruit:4}),false)
 assert.equal(v.pay({fruit:3}),true)
 assert.deepEqual(g.farm.fruit,[0,0,0])
})
test('Progress survives changing tracks and reloads without replacing garden or guide data',()=>{
 const save=store()
 save.setItem('mosslight.garden.v1','keep');save.setItem('mosslight.journal.v1','keep')
 const {v}=start(save)
 v.visit(0);assert.ok(v.complete(v.step()))
 v.visit(1);assert.ok(v.complete(v.step()))
 v.pay(null,{tea:1});assert.ok(v.gift(0));assert.equal(v.gift(0),false)
 const n=start(save).v
 assert.equal(n.step()[0],'bench');assert.equal(n.state.gifts[0],1)
 assert.equal(n.bag.tea,0);assert.equal(n.bag.coin,2);n.track(0);assert.equal(n.step()[0],'bathgate')
 for(const k of ['garden','journal'])assert.equal(save.getItem('mosslight.'+k+'.v1'),'keep')
})
test('All six quest lines can be completed in reverse order, followed by festival and ongoing income',()=>{
 const data=store(),{v,g}=start(data)
 v.track(6);assert.ok(!v.step());assert.equal(v.complete(finale),false)
 for(let i=5;i>=0;i--){
  v.track(i)
  for(const a of stories[i]){
   const q=v.points[a[0]]
   v.go(q);assert.equal(v.near()?.key,q.key)
   if(v.zone)assert.equal(v.blocked(v.pos.x,v.pos.z),false,'room arrival '+q.key)
   if(a[3]==='harvest'){assert.equal(v.complete(a),false);v.state.mint=0}
   assert.equal(v.complete(a),true,a[1])
  }
  assert.equal(v.friends(i),5)
 }
 assert.equal(v.step(),finale);v.go(v.points.peak);assert.ok(v.complete(finale))
 assert.equal(g.mode,2);assert.equal(v.complete(finale),false)
 const coins=v.bag.coin;v.tick(90)
 const n=start(data).v
 assert.equal(n.bag.coin,coins+2);assert.ok(n.state.festival&&n.ready())
})
test('Exiting a dragon flight restores walking and clears held controls',()=>{
 const {v,g}=start()
 v.fly('dragon');assert.equal(v.flight,'')
 v.steps[2]=stories[2].length;v.fly('dragon')
 assert.equal(v.flight,'dragon');g.keys.add('KeyW')
 for(let i=0;i<1000;i++)v.move(.016,1,0,()=>0)
 assert.ok(g.p.x<=151);assert.ok(v.land(g.p.x,g.p.z))
 assert.equal(g.p.y,1);assert.ok(g.grounded);assert.equal(g.keys.size,0)
})
test('The wardrobe, kitchen and loom have solid furniture',()=>{
 const {v}=start()
 for(const k of ['bed','kitchen','loom','basin']){
  const q=v.points[k];v.enter(q.area)
  assert.ok(v.blocked(q.x,q.z))
 }
})
for(const area of Object.keys(areas))test(areas[area]+' has a walkable route to each interaction',()=>{
 const {v}=start();v.state.decor=3;v.enter(area)
 const w=area==='village'?25.7:area==='castle'?11.4:7.2,h=area==='village'?18.8:area==='castle'?8.9:6.5
 const queue=[[v.pos.x,v.pos.z]],seen=new Set(),found=new Set()
 assert.ok(!v.blocked(...queue[0]),'entry')
 for(let k=0;k<queue.length;k++){
  const [x,z]=queue[k]
  if(Math.abs(x)>w||Math.abs(z)>h)continue
  const cell=Math.round(4*x)+','+Math.round(4*z)
  if(seen.has(cell))continue
  seen.add(cell);if(v.blocked(x,z))continue
  v.pos.set(x,0,z);found.add(v.near()?.key)
  queue.push([x+.25,z],[x-.25,z],[x,z+.25],[x,z-.25])
 }
 if(area==='village'){
  assert.ok(found.has('heart'))
  for(let i=0;i<35;i++)if(i%7!==3)assert.ok(found.has('plot:'+i),'plot '+i)
 }
 for(const q of Object.values(v.points).filter(q=>q.area===area))assert.ok(found.has(q.key),q.key+' is unreachable')
})
