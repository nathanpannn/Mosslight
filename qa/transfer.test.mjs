import test from 'node:test'
import assert from 'node:assert/strict'
import {makePlay} from '../src/play.js'
import {makeFarm} from '../src/farm.js'
import {makeValley} from '../src/valley.js'
import {makeJournal} from '../src/quest.js'
import {connectHouse} from '../src/home.js'
import {preferences} from '../src/preferences.js'
import {exportSave,installSave,parseSave,recovery,maxBytes} from '../src/saveFile.js'

function storage(map=new Map(),prefix=''){
 return {map,getItem:k=>map.get(prefix+k)??null,setItem:(k,v)=>map.set(prefix+k,String(v)),removeItem:k=>map.delete(prefix+k)}
}
function boot(store){
 const surface={floor:()=>1,height:()=>1,shore:()=>20,slope:()=>0,path:()=>0,deck:()=>0}
 const g=makePlay(surface,[],[],store)
 connectHouse(g,{blocks:[],rooms:[],stairs:{},hides:[]},store)
 makeFarm(g,store)
 makeJournal(g,store,{friends:[]})
 makeValley(g,store)
 g.options=preferences(store).options;g.weather=g.options.weather
 return g
}
function sample(){
 const g=boot(storage())
 g.activated.add(1);g.seeds=37;g.trail.add(2)
 g.wardrobe={owned:['raincoat'],redeemed:1,equipped:{coat:'raincoat'}}
 g.farm.beds.push({x:5,z:-25,r:1.6,crop:1,fenced:false,water:true,age:15.5})
 g.farm.pieces.push({x:15,z:13,turn:2,slot:2})
 g.farm.wood=11;g.farm.fruit[0]=7;g.farm.fences=2
 g.home.game.best=24.3;g.journal.marks.add('seek')
 const v=g.valley.state
 v.steps[0]=1;v.bag.coin=18;v.company='follow';v.income=4.25
 g.options.season=3;g.options.music=19;g.weather=1
 return exportSave(g)
}
test('Live inventory, placement, quests, best time and options travel both ways',()=>{
 const data=new Map([['unrelated','private']])
 const desktop=storage(data),phone=storage(data,'phone.')
 const empty=exportSave(boot(phone)),initial=sample()
 assert.ok(!initial.includes('private'))
 installSave(phone,initial,empty)
 assert.equal(desktop.getItem('mosslight.save.v1'),null)
 const m=boot(phone)
 assert.equal(m.seeds,37);assert.equal(m.wardrobe.equipped.coat,'raincoat')
 assert.equal(m.farm.beds[0].age,15.5);assert.equal(m.farm.pieces[0].slot,2)
 assert.equal(m.home.game.best,24.3);assert.ok(m.journal.marks.has('seek'))
 assert.equal(m.valley.company(),'follow');assert.equal(m.valley.state.income,4.25)
 assert.equal(m.valley.bag.coin,18);assert.equal(m.valley.steps[0],1)
 assert.equal(m.options.season,3);assert.equal(m.options.music,19);assert.equal(m.weather,1)
 m.seeds=56;m.options.quality='ultra'
 installSave(desktop,exportSave(m),empty)
 const d=boot(desktop)
 assert.equal(d.seeds,56);assert.equal(d.options.quality,'high')
 assert.equal(d.farm.wood,11);assert.equal(d.farm.fruit[0],7);assert.ok(d.activated.has(1))
 assert.equal(boot(phone).seeds,37);assert.equal(data.get('unrelated'),'private')
})
test('Recovery swaps back to the save that was replaced, even after a restart',()=>{
 const store=storage(),initial=sample(),empty=exportSave(boot(store))
 installSave(store,initial,empty)
 const back=recovery(store)
 assert.equal(back,empty)
 installSave(store,back,exportSave(boot(store)))
 assert.equal(boot(store).seeds,0)
 assert.equal(parseSave(recovery(store)).progress.seeds,37)
})
test('Reject unrelated, corrupt, oversized, future and malformed saves before writing',()=>{
 const backup=sample(),store=storage()
 for(const bad of ['','null','{}','[1]','{"__proto__":{}}','x'.repeat(maxBytes+1),backup.slice(0,-3)]){
  assert.throws(()=>installSave(store,bad,backup))
 }
 for(const mutate of [v=>v.version++,v=>delete v.best,v=>v.journal.marks=[{}],v=>v.garden.beds=[null],
   v=>v.garden.pieces[0].slot=51,v=>v.progress.seeds=-99,v=>v.valley.steps=[200],v=>v.options.music=104,
   v=>v.progress.wardrobe.equipped.coat='frog',v=>v.progress.pending=[{id:3,x:1,z:1}]]){
  const file=JSON.parse(backup);mutate(file)
  assert.throws(()=>installSave(store,JSON.stringify(file),backup))
 }
 assert.equal(store.map.size,0)
})
test('A failed write at any stage restores all original records and the recovery copy',()=>{
 const full=sample(),empty=exportSave(boot(storage()))
 for(let fail=1;fail<=7;fail++){
  const store=storage()
  installSave(store,empty,full)
  store.removeItem('mosslight.garden.v1')
  const original=new Map(store.map),write=store.setItem
  let index=0
  store.setItem=(k,v)=>{if(++index===fail)throw Error('over quota');write(k,v)}
  assert.throws(()=>installSave(store,full,empty),/storage/)
  assert.deepEqual(store.map,original)
 }
 assert.throws(()=>installSave(null,full,empty),/storage/)
})
