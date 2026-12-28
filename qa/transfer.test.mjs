import test from 'node:test'
import {arrange} from '../src/cottageFurniture.js'
import {protect} from '../src/autosave.js'
import assert from 'node:assert/strict'
import {makePlay} from '../src/play.js'
import {makeFarm} from '../src/farm.js'
import {makeVillage} from '../src/village.js'
import {makeValley} from '../src/valley.js'
import {makeJournal} from '../src/quest.js'
import {connectHouse} from '../src/home.js'
import {preferences} from '../src/preferences.js'
import {makeAlbum,albumKey,chapters,validAlbum} from '../src/album.js'
import {purchase} from '../src/tailor.js'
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
 makeVillage(g)
 g.options=preferences(store).options;g.weather=g.options.weather
 makeAlbum(g,store)
 return g
}
test('Graphics, export and recovery accept Anime and the four original identifiers',()=>{
 const src=storage(),dest=storage(new Map(),'phone.')
 assert.equal(preferences(src).options.quality,'high')
 for(const quality of ['anime','ultra','performance','balanced','high']){
  const {options,save}=preferences(src)
  options.quality=quality
  assert.equal(save(),true)
  const text=exportSave(boot(src))
  assert.equal(parseSave(text).options.quality,quality)
  const backup=exportSave(boot(dest))
  installSave(dest,text,backup)
  assert.equal(parseSave(recovery(dest)).options.quality,parseSave(backup).options.quality)
  assert.equal(boot(dest).options.quality,quality)
 }
})
test('Release upgrades reopen the same v1 saves and keep desktop and touch independent',()=>{
 const map=new Map()
 for(const prefix of ['', 'phone.']){
  const raw=storage(map,prefix)
  const legacy=JSON.parse(sample())
  legacy.progress.seeds=prefix?88:37
  legacy.options.quality='ultra'
  const names={save:'progress',garden:'garden',journal:'journal',valley:'valley',options:'options',album:'photos'}
  for(const [name,field] of Object.entries(names))raw.setItem('mosslight.'+name+'.v1',JSON.stringify(legacy[field]))
  raw.setItem('mosslight.seek.seconds',legacy.best)
 }
 for(const prefix of ['', 'phone.']){
  const raw=storage(map,prefix),store=protect(raw),g=boot(store)
  store.attach(g)
  assert.equal(g.seeds,prefix?88:37)
  assert.equal(g.options.quality,'ultra')
  assert.equal(g.farm.wood,11)
  assert.equal(g.farm.beds[0].crop,1)
  assert.equal(g.wardrobe.equipped.coat,'raincoat')
  assert.equal(g.valley.state.steps[0],1)
  assert.equal(g.home.game.best,24.3)
  g.seeds++;g.save();assert.ok(store.flush())
  assert.equal(boot(protect(raw)).seeds,prefix?89:38)
 }
})
test('A stopped cottage purchase reloads with both the payment and plot or neither',()=>{
 for(let stop=1;stop<=5;stop++){
  const raw=storage(),first=protect(raw),g=boot(first)
  first.attach(g);g.village.enter();assert.ok(first.flush())
  const initial=g.farm.wood,write=raw.setItem
  let calls=0
  raw.setItem=(k,v)=>{if(++calls>=stop)throw Error('power lost');write(k,v)}
  assert.ok(g.village.build(16,'home'))
  const paid=g.farm.wood
  assert.ok(paid<initial);first.flush()
  raw.setItem=write
  const again=boot(protect(raw))
  assert.equal(again.farm.wood,again.village.s.plots[16]?paid:initial)
  assert.equal(!!again.village.s.plots[16],stop>1)
 }
})
test('Cottage furniture and its currency survive interruptions together',()=>{
 for(const action of ['buy','craft'])for(let stop=1;stop<=6;stop++){
  const raw=storage(),first=protect(raw),g=boot(first),t=g.village
  first.attach(g);g.seeds=12;g.save();t.enter();t.build(16,'home');t.dwelling.enter(16)
  assert.ok(first.flush())
  const wood=g.farm.wood,write=raw.setItem
  let calls=0
  raw.setItem=(k,v)=>{if(++calls>=stop)throw Error('power lost');write(k,v)}
  assert.ok(arrange(t,action,3,'chair'))
  first.flush();raw.setItem=write
  const again=boot(protect(raw)),chair=again.village.s.plots[16].room?.layout[3]
  assert.equal(!!chair,stop>1)
  assert.equal(again.seeds,chair&&action==='buy'?8:12)
  assert.equal(again.farm.wood,chair&&action==='craft'?wood-2:wood)
 }
})
test('Automatic backups rotate, validate, survive imports and respect tab revisions',async()=>{
 let at=500000
 const raw=storage(),a=protect(raw,()=>at),g=boot(a)
 a.attach(g)
 const old=protect(raw)
 for(let i=1;i<=3;i++){
  g.seeds=i;g.save();await Promise.resolve()
  assert.ok(!a.warning);at+=190000
 }
 assert.deepEqual(a.backups().map(x=>parseSave(x.text).progress.seeds),[3,2])
 old.setItem('mosslight.save.v1','{}');assert.equal(old.flush(),false)
 assert.match(old.warning,/Another window/)
 installSave(a,a.backups()[1].text,exportSave(g))
 const next=protect(raw)
 assert.equal(boot(next).seeds,2)
 assert.equal(parseSave(recovery(next)).progress.seeds,3)
})
test('Blocked or corrupt storage surfaces a warning, supports live export and recovery',()=>{
 const raw=storage(),write=raw.setItem
 const a=protect(raw),g=boot(a);a.attach(g)
 g.seeds=42;raw.setItem=()=>{throw Error('quota')};g.save()
 assert.ok(!a.flush()&&a.warning&&a.pending)
 const data=exportSave(g)
 assert.equal(parseSave(data).progress.seeds,42)
 raw.setItem=write;assert.ok(a.flush()&&!a.warning)
 raw.setItem('mosslight.save.v1','{')
 const bad=protect(raw);assert.match(bad.warning,/Damaged/)
 bad.setItem('mosslight.save.v1','{}');assert.ok(!bad.flush())
 assert.equal(raw.getItem('mosslight.save.v1'),'{')
 installSave(bad,data,sample());assert.equal(boot(protect(raw)).seeds,42)
 assert.ok(protect(null).warning)
})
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
test('A pre-village save can start a village, transfer it and reject malformed plots',()=>{
 const original=JSON.parse(sample()),phone=storage(),desktop=storage()
 delete original.valley.village
 installSave(phone,JSON.stringify(original),sample())
 const g=boot(phone),t=g.village
 assert.ok(t.enter()&&t.build(1,'garden')&&t.build(16,'home')&&t.farmstead.plant(0))
 assert.ok(t.change(16,'finish','3231'))
 t.tick(15)
 const data=exportSave(g)
 installSave(desktop,data,sample())
 const again=boot(desktop)
 assert.deepEqual(again.village.s,t.s)
 assert.equal(again.farm.wood,16)
 assert.ok(again.village.enter())
 assert.equal(again.farm.wood,16)
 const damaged=JSON.parse(data)
 damaged.valley.village.plots[0]=damaged.valley.village.plots[16]
 damaged.valley.village.plots[0].guest=3
 assert.throws(()=>installSave(desktop,JSON.stringify(damaged),data))
 assert.deepEqual(boot(desktop).village.s,t.s)
})
test('Seasonal photos survive a transfer, retake and rollback to an older save',()=>{
 const desktop=storage(),phone=storage(new Map(),'phone.')
 const g=boot(desktop),old=JSON.parse(exportSave(g))
 delete old.photos
 const img='data:image/jpeg;base64,/9j/'+('A'.repeat(126))+'/9k='
 assert.equal(purchase(g,'finch','acorn'),false)
 const rewards=[]
 for(const card of chapters.flat()){
  const reward=g.album.keep(card.id,img)
  if(reward)rewards.push(reward.id)
  assert.equal(g.album.keep(card.id,img),undefined)
 }
 assert.deepEqual(rewards,['finch','chimes','starcap'])
 assert.equal(g.album.count,12)
 assert.equal(boot(desktop).album.count,12)
 g.wardrobe.equipped={hat:'starcap'}
 installSave(phone,exportSave(g),exportSave(boot(phone)))
 assert.equal(boot(phone).wardrobe.equipped.hat,'starcap')
 assert.equal(boot(phone).album.photos['2-fir'],img)
 installSave(phone,JSON.stringify(old),exportSave(boot(phone)))
 assert.equal(boot(phone).album.count,0)
 installSave(phone,recovery(phone),exportSave(boot(phone)))
 assert.equal(boot(phone).album.count,12)
 assert.equal(desktop.getItem(albumKey),phone.getItem(albumKey))
})
test('Photo imports allow only bounded local JPEGs with known assignment IDs',()=>{
 const src=JSON.parse(sample())
 for(const photos of [null,[],{'2-fir':'https://example.com/pic'},{bad:'data:image/jpeg;base64,/9j/'+'A'.repeat(96)},
   {'0-house':'data:image/svg+xml,<svg/>'},{'1-wings':'data:image/jpeg;base64,/9j/'+'B'.repeat(55001)}]){
  assert.equal(validAlbum(photos),false)
  assert.throws(()=>parseSave(JSON.stringify({...src,photos})))
 }
})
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
 assert.equal(d.seeds,56);assert.equal(d.options.quality,'ultra')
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
 for(let fail=1;fail<=8;fail++){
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

test('Full journal and 9,999 furniture pieces survive import interruption at every record',()=>{
 const g=boot(storage()),kinds=['chair','table','sofa','bookcase','bed','plant','lamp','chest','clock']
 g.village.s.furniture=Object.fromEntries(kinds.map(k=>[k,1111]))
 // Storage-only payload. Browser tests cover decoding and retakes with actual camera JPEGs.
 for(const c of chapters.flat())g.album.keep(c.id,'data:image/jpeg;base64,/9j/'+('A'.repeat(54960)))
 const make=i=>{
  g.seeds=i;g.farm.wood=i;g.valley.bag.coin=i;g.home.game.best=i
  g.options.volume=i;g.journal.enabled=!!(i%2)
  g.album.keep(chapters[0][0].id,'data:image/jpeg;base64,/9j/'+String(i).repeat(54960))
  return exportSave(g,i*1000)
 }
 const oldest=make(1),before=make(2),after=make(3)
 assert.ok(after.length>650000)
 const base=storage()
 installSave(protect(base),before,oldest)
 for(let stop=1;stop<=10;stop++){
  const raw=storage(new Map(base.map)),write=raw.setItem
  let count=0
  raw.setItem=(k,v)=>{if(++count>=stop)throw Error('simulated interruption');write(k,v)}
  const target=protect(raw)
  if(stop===1)assert.throws(()=>installSave(target,after,before),/storage/)
  else installSave(target,after,before)
  raw.setItem=write
  const fresh=protect(raw),live=boot(fresh)
  assert.equal(count,stop)
  assert.equal(live.seeds,stop===1?2:3)
  assert.equal(live.farm.wood,live.seeds);assert.equal(live.valley.bag.coin,live.seeds)
  assert.equal(live.options.volume,live.seeds);assert.equal(live.home.game.best,live.seeds)
  assert.equal(parseSave(recovery(fresh)).progress.seeds,stop===1?1:2)
  assert.equal(live.album.count,12)
  assert.deepEqual(live.village.s.furniture,g.village.s.furniture)
  assert.equal(fresh.pending,false)
 }
})

import {recordRun} from '../src/lanternRun.js'
test('Lantern records survive an older profile, a lower score, restart and desktop to phone transfer',()=>{
 const store=storage(),phone=storage(new Map(),'phone.')
 const old=boot(store)
 delete old.village.s.fair.run
 old.valley.save()
 const g=boot(store),r=g.village.s.fair.run
 assert.equal(r.rush,0)
 delete r.v084;delete r.flight;delete r.surge;delete r.rush; r.infinite=2710
 const legacy=exportSave(g)
 installSave(phone,legacy,exportSave(boot(phone)))
 assert.equal(boot(phone).village.s.fair.run.rush,0)
 assert.equal(boot(phone).village.s.fair.run.infinite,2710)
 assert.equal(boot(phone).village.s.fair.run.surge,0)
 assert.equal(boot(phone).village.s.fair.run.flight,0)
 assert.equal(boot(phone).village.s.fair.run.v084,0)
 r.rush=8250;r.surge=10991;r.flight=9600;r.v083=17770;r.badges=3
 for(const score of [1240,970])recordRun(r,{mode:'infinite',score})
 recordRun(r,{mode:'practice',score:4444})
 g.valley.save()
 const next=boot(store)
 assert.equal(next.village.s.fair.run.v084,1240)
 recordRun(next.village.s.fair.run,{mode:'infinite',score:1350})
 const file=exportSave(next)
 installSave(phone,file,exportSave(boot(phone)))
 assert.equal(boot(phone).village.s.fair.run.v084,1350)
 assert.equal(boot(phone).village.s.fair.run.v083,17770)
 assert.equal(boot(phone).village.s.fair.run.badges,3)
 assert.equal(boot(phone).village.s.fair.run.flight,9600)
 assert.equal(boot(phone).village.s.fair.run.surge,10991)
 assert.equal(boot(phone).village.s.fair.run.rush,8250)
 assert.equal(boot(phone).village.s.fair.run.infinite,2710)
 for(const score of [-1,.01,'24',null,1e20]){
  const bad=JSON.parse(file);bad.valley.village.fair.run.v084=score
  assert.throws(()=>parseSave(JSON.stringify(bad)))
  bad.valley.village.fair.run.v084=1350;bad.valley.village.fair.run.infinite=score
  assert.throws(()=>parseSave(JSON.stringify(bad)))
  bad.valley.village.fair.run.infinite=2710;bad.valley.village.fair.run.flight=score
  assert.throws(()=>parseSave(JSON.stringify(bad)))
  bad.valley.village.fair.run.flight=0;bad.valley.village.fair.run.surge=score
  assert.throws(()=>parseSave(JSON.stringify(bad)))
  bad.valley.village.fair.run.surge=0;bad.valley.village.fair.run.rush=score
  assert.throws(()=>parseSave(JSON.stringify(bad)))
 }
})

import {openSlots,readArchive,makeArchive} from '../src/valleySlots.js'
import {initCalendar,advanceTime,selectTime,sleepUntil} from '../src/clock.js'
import {stories} from '../src/stories.js'
test('An interrupted complete import never switches or overwrites the original valley',async()=>{
 const progress=exportSave(boot(storage())),archive=await readArchive(makeArchive(progress,[]))
 for(let i=0;i<=7;i++){
  const raw=storage(),put=raw.setItem
  let left=i
  raw.setItem=(k,v)=>{if(!left--)throw Error('Quota');put(k,v)}
  await assert.rejects(openSlots(raw).create('Copy',archive))
  assert.equal(openSlots(raw).active,'original')
  assert.equal(raw.map.size,0)
 }
 const raw=storage(),tab=openSlots(raw),other=openSlots(raw)
 await tab.create('Imported',archive)
 assert.throws(()=>other.raw.setItem('test','1'))
 const next=openSlots(raw)
 assert.equal(next.list.length,2)
 assert.deepEqual(parseSave(exportSave(boot(next.raw),1)),{...parseSave(progress),savedAt:1})
 next.select('original')
 assert.equal(openSlots(raw).active,'original')
 await assert.rejects(readArchive(makeArchive(progress,[{kind:1,season:0,lot:0,angle:0,height:2,zoom:1,src:'data:image/jpeg;base64,AAAA'}])))
 await assert.rejects(readArchive(makeArchive(progress,Array(13).fill({}))))
})
test('The calendar advances in fixed light, never on pause or lighting changes, and sleep preserves timers',()=>{
 const g=boot(storage());initCalendar(g)
 const c=g.clock
 c.time=23.99;c.date=6
 g.options.autoSeasons=true
 selectTime(g,1);g.panel='settings';advanceTime(g,60)
 assert.equal(c.date,6);assert.equal(c.time,23.99)
 g.panel='';advanceTime(g,1)
 assert.equal(c.date,7);assert.equal(g.options.season,1);assert.equal(g.mode,1)
 const before=g.village.s.clock
 sleepUntil(g,18);sleepUntil(g,8);assert.equal(c.date,8);assert.equal(g.village.s.clock,before)
})
test('Both gift menus share a receipt, cap and birthday year on an established valley',()=>{
 const raw=storage(),g=boot(raw),v=g.valley,t=g.village
 initCalendar(g);g.clock.date=0
 v.steps[0]=stories[0].length;g.farm.wood=10;v.bag.tea=20
 assert.ok(t.build(0,'home')&&t.change(0,'invite',0))
 assert.ok(v.gift(0));assert.ok(!t.neighbours.help(0,'gift'))
 assert.equal(v.bag.tea,19);assert.equal(t.s.neighbours[0].xp,2)
 assert.ok(t.neighbours.help(0,'celebrate'));t.s.clock+=720
 assert.ok(!t.neighbours.help(0,'celebrate'))
 v.bag.coin=999999;assert.ok(!v.gift(0));assert.equal(v.bag.tea,19)
 v.save();g.save()
 const next=boot(raw);assert.equal(next.village.neighbours.level(0),6)
 assert.ok(!next.village.neighbours.help(0,'celebrate'))
})

test('A walk reserves just one resident, pauses for Lantern Run, resumes after reload and leaves a cottage memory',()=>{
 const raw=storage(),g=boot(raw),t=g.village,v=g.valley
 initCalendar(g);v.steps[0]=stories[0].length;g.farm.wood=10
 assert.ok(t.build(0,'home')&&t.change(0,'invite',0))
 g.rain=.8;t.tick(1);g.rain=0;t.tick(1)
 assert.equal(t.s.walks.offer,0);assert.ok(t.walks.accept())
 assert.ok(t.social.away(0));assert.equal(t.social.current.walk,true)
 assert.ok(v.go(t.walks.target()));assert.ok(t.walks.share())
 assert.equal(t.s.walks.stage,2)
 const before=JSON.stringify(t.s.walks)
 g.panel='lantern';t.walks.tick(300);assert.equal(JSON.stringify(t.s.walks),before)
 const copy=boot(raw),next=copy.village
 assert.equal(next.s.walks.stage,2)
 assert.ok(copy.valley.go(next.walks.target()));assert.ok(next.walks.share())
 assert.equal(next.s.walks.visits,1);assert.ok(!next.walks.share())
 assert.match(boot(raw).village.walks.memory(0),/brook/)
 assert.ok(!next.walks.offer(2))
 next.walks.tick(91);assert.ok(next.walks.offer(2))
 next.walks.release();assert.equal(next.s.walks.friend,-1)
})
test('The calendar saves a chosen event and replays give seal credit without rewards',()=>{
 const raw=storage(),g=boot(raw),t=g.village
 initCalendar(g);t.events.tick()
 const n=t.s.events.deck.next
 const re=boot(raw).village
 re.s.wildlife.time=151;re.events.tick();assert.equal(re.s.events.index,n)
 const state=re.s.events
 state.replay=0;state.replayStage=0
 for(let j=0;j<3;j++){assert.ok(re.v.go(re.events.target()));assert.ok(re.events.finish())}
 assert.equal(state.replay,undefined);assert.equal(state.seen,1)
 assert.equal(re.v.bag.coin,0);assert.equal(state.index,n)
})

import {placement,applyLayout,previewLayout,occupied} from '../src/cottageFurniture.js'
test('Rotated furniture uses its true footprint and templates cannot mint stock',()=>{
 const raw=storage(),g=boot(raw),t=g.village
 g.farm.wood=60
 assert.ok(t.enter()&&t.build(16,'home')&&t.dwelling.enter(16))
 assert.ok(arrange(t,'craft',0,'bed')&&arrange(t,'craft',1,'lamp'))
 const room=t.dwelling.room(),old=JSON.stringify(room.layout)
 const a=structuredClone(room.layout)
 Object.assign(a[0],{x:0,z:3.5})
 assert.match(placement(a),/door/)
 assert.equal(validHome({...room,layout:a}),false)
 assert.ok(!applyLayout(t,a));assert.equal(JSON.stringify(room.layout),old)
 Object.assign(a[0],{x:-3.5,z:-1.5,turn:1})
 assert.equal(placement(a),'')
 assert.ok(applyLayout(t,a))
 assert.ok(occupied(room.layout,-4.65,-1.5))
 const other=structuredClone(a);other[2]={kind:'lamp',turn:0}
 assert.match(previewLayout(t,other).error,/Missing/)
 assert.ok(!applyLayout(t,other))
 const b=boot(raw).village
 assert.ok(b.enter()&&b.dwelling.enter(16))
 assert.ok(applyLayout(b,b.dwelling.room().undo))
 assert.equal(JSON.stringify(b.dwelling.room().layout),old)
 b.dwelling.leave()
 assert.ok(b.change(16,'move',15)&&b.change(15,'clear'))
 assert.equal(b.s.furniture.bed,1);assert.equal(b.s.furniture.lamp,1)
})

import {validRoom as validHome} from '../src/dwelling.js'
import {unlocked,milestones} from '../src/skills.js'
test('All seven skill paths unlock at the saved thresholds with one payment per crossing',()=>{
 const raw=storage(),g=boot(raw),t=g.village
 for(const k of Object.keys(milestones)){
  const before=t.v.bag.coin
  for(const level of [5,10,15,20]){
   const at=(level-1)*10
   assert.equal(unlocked(at-1,level),false);assert.ok(unlocked(at,level))
  }
  assert.ok(t.skills.earn(k,190));assert.ok(!t.skills.earn(k,20))
  assert.equal(t.v.bag.coin-before,12)
 }
 const next=boot(raw)
 assert.equal(next.valley.bag.coin,84);assert.equal(next.village.skills.total(),140)
})
test('Bonus yield, hive and time are unchanged when the bag is full',()=>{
 const g=boot(storage()),t=g.village,e=t.s.estate
 t.estate.enter();e.plots[1]=2;e.hive=2;e.colours[1]=1
 t.v.bag.flower=999996
 assert.ok(!t.estate.use(1));assert.equal(e.next[1],0);assert.equal(e.honey,0)
 t.v.bag.flower--;assert.ok(t.estate.use(1));assert.equal(e.honey,1);assert.equal(t.v.bag.flower,999999)
 assert.ok(!t.estate.use(1));assert.equal(e.honey,1)
})

import {sanctuaries} from '../src/seasonsChapter.js'
function orders(list){
 return !list.length?[[]]:list.flatMap(i=>orders(list.filter(j=>j!==i)).map(p=>[i,...p]))
}
const actions=[[0,2],[0,1,1,2],[0,1,2],[2,0,1],[0,1,2],[2,1,0],[0,2,1],[0,1,2]]
test('All 24 orders work from a legacy blossom, including mid-room saves and ceremony replays',()=>{
 const paths=orders([0,1,2,3])
 assert.equal(paths.length,24)
 for(const path of paths){
  const raw=storage()
  let t=boot(raw).village
  assert.ok(!t.sanctuaries.enter(8))
  t.s.guardian.seals=127;t.s.guardian.bloom=true
  delete t.s.sanctuaries;t.v.save()
  t=boot(raw).village
  const season=t.g.options.season
  assert.ok(t.sanctuaries.enter(8)&&!t.sanctuaries.finish())
  for(const i of path){
   assert.ok(t.sanctuaries.enter(i))
   assert.ok(!t.sanctuaries.use(1))
   for(const [k,j] of actions[i].entries()){
    if(k===1){
     t=boot(raw).village
     assert.ok(t.sanctuaries.enter(i))
     assert.equal(t.s.sanctuaries.at[i],1)
    }
    const h=t.sanctuaries
    h.moveTo(j)
    assert.equal(h.use(j,[2,0,1][j]),!(i===1&&k===1))
   }
   assert.ok(t.sanctuaries.complete(i))
   assert.ok(!t.sanctuaries.use(actions[i].at(-1)))
   assert.equal(t.g.options.season,season)
  }
  t=boot(raw).village
  assert.ok(t.sanctuaries.enter(8)&&t.sanctuaries.finish())
  assert.ok(!t.sanctuaries.finish())
  const record=structuredClone(t.s.sanctuaries)
  t=boot(raw).village
  assert.ok(t.sanctuaries.enter(8)&&t.sanctuaries.celebrate(true)&&!t.sanctuaries.finish())
  assert.deepEqual(t.s.sanctuaries,record)
  assert.equal(t.s.guardian.bloom,true)
  assert.ok(t.sanctuaries.leave())
 }
})
test('Quiet paths keep expedition progress and a dry escape, even when water rises',()=>{
 const raw=storage(),t=boot(raw).village,h=t.sanctuaries
 t.g.farm.wood=12
 assert.ok(!t.build(31,'home'))
 t.s.journeys.time[1]=122;t.s.journeys.steps[1]=1
 assert.ok(t.journeys.enter(1))
 const before=structuredClone(t.s.journeys)
 for(const i of [4,5,6,7]){
  assert.ok(h.enter(i))
  for(const j of actions[i]){
   h.moveTo(j)
   if(i===6){t.g.clock.time=j===0?2:2.75;assert.equal(h.tide(),j!==0)}
   if(i===7&&j===0){
    assert.ok(h.glide(2));h.tick(.29);assert.ok(h.height>0)
    t.g.speed=1;h.tick(.1);assert.equal(h.height,0);assert.equal(h.landing,0)
   }
   assert.ok(h.use(j))
  }
  assert.ok(h.complete(i)&&h.leave());assert.equal(t.v.zone,'expedition')
  assert.deepEqual(t.s.journeys,before)
 }
 assert.ok(!h.enter(8))
 const copy=boot(raw).village
 assert.equal(Object.keys(copy.s.sanctuaries.entries).length,4)
 assert.ok(!sanctuaries.valid({...copy.s.sanctuaries,receipt:true}))
 assert.ok(!sanctuaries.valid({...copy.s.sanctuaries,at:Array(8).fill(99)}))
})
test('Missed bells reset the echo only, with no dependency on audio or game season',()=>{
 const t=boot(storage()).village,h=t.sanctuaries
 t.s.guardian.bloom=true;t.s.guardian.seals=127
 assert.ok(h.enter(3))
 h.moveTo(2);assert.ok(h.use(2));assert.ok(!h.use(2))
 assert.equal(t.s.sanctuaries.at[3],0)
 for(const j of [2,0,1]){h.moveTo(j);assert.ok(h.use(j))}
 assert.equal(t.s.sanctuaries.panels,8)
})

import {lines,facts} from '../src/dialogue.js'
import {walks,walksFeature} from '../src/walks.js'
import {validVillage,plans} from '../src/village.js'
import {lotName,owner} from '../src/lots.js'
import {craftForStorage,furniture,timberFor} from '../src/cottageFurniture.js'

function neighbourhood(raw=storage(),who=0){
 const g=boot(raw),t=g.village,v=g.valley
 initCalendar(g);g.farm.wood=100;v.steps[who]=stories[who].length
 assert.ok(t.build(0,'home')&&t.change(0,'invite',who))
 return t
}
test('Six distinct speakers, 48 stable lines each, last six rotate across reload and required instructions win',()=>{
 assert.equal(new Set(lines.flat().map(x=>x.id)).size,288)
 assert.equal(new Set(lines.flat().map(x=>x.text)).size,288)
 for(const [i,set] of lines.entries()){
  assert.deepEqual(['place','friendship','story','change','clothing','greeting'].map(key=>set.filter(x=>x.topic===key).length),[12,10,8,8,6,4])
  assert.ok(set.every(x=>x.text&&x.speaker===i&&x.requires&&x.cooldown>=6))
  const raw=storage(),t=neighbourhood(raw,i),{v,g,s}=t
  const recent=[]
  for(let j=0;j<22;j++){
   const line=(j===21?boot(raw).village:t).walks.greeting(i)
   assert.ok(line&&!recent.slice(-6).includes(line),line);recent.push(line)
  }
  g.rain=.6;g.wardrobe.equipped.hat='leaf'
  assert.ok(facts(t,i).has('rain')&&facts(t,i).has('hat'))
  v.state.active=(i+1)%6
  assert.equal(t.walks.greeting(i),'');assert.ok(!t.walks.offer(0))
  v.state.active=-1
  assert.ok(t.walks.offer(11));assert.match(t.walks.greeting(i),/ripple/)
  s.walks.memory[i]=0;s.walks.follow=1<<i
  assert.match(t.walks.greeting(i),/brook/i);assert.equal(boot(raw).village.s.walks.follow,0)
 }
})
function waypoints(t,k,n=-1){
 const w=t.walks
 assert.ok(w.offer(k)&&w.accept()&&t.v.go(w.target()),'arrival '+k)
 if(k===1){assert.ok(!w.share());w.tick(2)}
 assert.ok(w.share('choose',n)&&t.v.go(w.target()),'second '+k)
}
test('Every two-stop outing resumes with its response, completes once and persists a diary entry',()=>{
 for(const [k,walk] of walks.entries()){
  const raw=storage(),t=neighbourhood(raw,k%6)
  waypoints(t,k,({12:0,13:1,14:3,16:2})[k]??-1)
  const g=boot(raw),u=g.village,v=g.valley,w=u.walks,s=u.s.walks
  assert.equal(s.stage,2,walk[0]);assert.equal(s.choice,t.s.walks.choice)
  assert.ok(v.go(w.target()));w.tick(2)
  v.bag.fish=1;v.bag.coin=5
  let done
  const seq=({4:[0,0,1],6:[2,0,1],8:[1,0,1],9:[0,0]})[k]
  if(seq){
   if(k!==9){assert.ok(!w.share('pattern',1-seq[0]));assert.equal(s.step,0)}
   for(const j of seq)done=w.share('pattern',j)
  }else if(k===11){
   assert.ok(w.share('cast',-1,0)&&!w.share('reel',-1,300))
   assert.ok(w.share('cast',-1,340));done=w.share('reel',-1,1540)
   assert.equal(u.s.farmstead.casts,1)
  }else if(k===12){
   assert.ok(!w.share('choose',0));done=w.share('choose',1);assert.equal(s.meals[0],1)
  }else if(k===14){
   assert.ok(u.change(0,'move',5));assert.ok(!w.share('apply',1))
   done=w.share('apply',3);assert.deepEqual(u.s.plots[5].room.style,[3,0,0])
  }else if([13,15,16].includes(k)){
   assert.ok(!w.share('choose',0));done=w.share('choose',k===15?1:2)
  }else if(k===2){done=w.share('awning');assert.equal(v.bag.coin,3)}
  else done=w.share(k===0?'dye':k===3?'sketch':'photo')
  assert.ok(done,walk[0]);assert.ok(!w.share());assert.equal(s.visits,1)
  assert.equal(w.reserved,-1);assert.equal(s.delay,90)
  assert.equal(boot(raw).village.s.walks.diary[0].what,k)
  assert.ok(parseSave(exportSave(g)))
 }
})
test('Leaving, changing story and moving out cannot spend a reward twice or lose a resident',()=>{
 const t=neighbourhood(),{v,s}=t,w=t.walks
 waypoints(t,0);v.bag.cloth=999999
 assert.ok(!w.share('dye'));assert.equal(s.walks.seen,0)
 v.state.active=1;t.social.tick();assert.equal(w.reserved,-1);assert.ok(!w.share())
 v.state.active=-1;t.social.tick();assert.ok(t.social.current.walk)
 assert.ok(t.change(0,'release'));assert.equal(w.reserved,-1)
 assert.equal(s.walks.stage,0);assert.equal(s.walks.diary.length,0)
 assert.equal(walksFeature.valid({...s.walks,history:[['bogus']]}),false)
 assert.equal(walksFeature.valid({...s.walks,diary:[{who:0,what:99}]}),false)
})
test('Three rain cycles unlock just one extra berry, even if storage is full on the first try',()=>{
 const raw=storage(),t=neighbourhood(raw),{g,s}=t
 for(let j=0;j<3;j++){g.rain=.7;t.walks.tick(1);g.rain=0;t.walks.tick(1);t.walks.release()}
 assert.equal(s.walks.rains,3)
 t.walks.tick(91);waypoints(t,5);assert.ok(t.walks.share());assert.ok(s.walks.bonus)
 const f=g.farm
 g.p.set(1,1,0);g.grounded=true
 f.beds.push({x:1,z:0,crop:0,age:32})
 f.fruit[0]=99996;assert.ok(!f.act('pick')&&s.walks.bonus)
 f.fruit[0]=0;assert.ok(f.act('pick'));assert.equal(f.fruit[0],4)
 assert.ok(!boot(raw).village.s.walks.bonus)
})
test('Every legal paired frontage preserves both access lanes, rejects overlap and refunds exactly once',()=>{
 const raw=storage(),t=neighbourhood(raw),{g,s}=t
 assert.ok(t.enter())
 for(const kind of ['workshop','cafe','stall']){
  for(let i=0;i<35;i++){
   const fits=[1,4,5,7,8,11,12,14,15,18,19,28,29,32,33].includes(i)
   assert.equal(t.canPlace(i,kind),fits,kind+' '+i)
   if(!fits)continue
   const before=g.farm.wood
   assert.ok(t.build(i,kind));assert.equal(owner(s.plots,i+1),i);assert.match(lotName(i,kind),/ \+ /)
   assert.equal(g.farm.wood,before-plans[kind][1]);assert.ok(!t.build(i+1,'home'))
   assert.ok(t.change(i+1,'upgrade')&&t.change(i,'upgrade'))
   assert.equal(boot(raw).village.s.plots[i].rank,3)
   const bad=structuredClone(s);bad.plots[i+1]=bad.plots[0];assert.ok(!validVillage(bad))
   const end=i===1?4:1
   assert.ok(t.change(i+1,'move',end));assert.equal(s.plots[i],null)
   assert.ok(t.change(end+1,'clear')&&!t.change(end,'clear'));assert.equal(g.farm.wood,before)
  }
 }
})
test('Workshop and café use the shared stock, prices and buffs. A picnic consumes the prepared meal once',()=>{
 const raw=storage(),t=neighbourhood(raw),{s,g,v}=t,w=t.walks
 assert.ok(t.enter()&&t.build(1,'workshop')&&t.build(4,'cafe')&&t.build(7,'seat'))
 const before=g.farm.wood,cost=timberFor(t,furniture.chair)
 assert.ok(craftForStorage(t,'chair'));assert.equal(g.farm.wood,before-cost)
 assert.equal(boot(raw).village.s.furniture.chair,1)
 v.bag.fish=2;assert.ok(w.serve(0,1));assert.ok(!w.serve(0,1));assert.equal(v.bag.fish,1)
 v.leave();waypoints(t,7)
 assert.equal(w.target().lot,7)
 assert.ok(w.share());assert.equal(s.walks.meals[0],-1);assert.match(w.memory(0),/fish stew/)
 assert.equal(s.walks.picnicLot,7)
})

test('An active legacy meeting migrates without losing the print, earned discoveries or next stop',()=>{
 const raw=storage(),t=neighbourhood(raw),key='mosslight.valley.v1'
 const old=JSON.parse(raw.getItem(key))
 old.village.walks={seen:3,visits:4,delay:0,friend:0,offer:6,stage:2,wet:false,
  lines:[34,0,0,0,0,0],memory:[1,-1,-1,-1,-1,-1],prints:['data:image/jpeg;base64,/9j/AA==',null,null,null,null,null]}
 raw.setItem(key,JSON.stringify(old))
 const u=boot(raw).village,w=u.walks
 assert.equal(u.s.walks.lines[0],34);assert.equal(u.s.walks.prints[0],old.village.walks.prints[0])
 assert.equal(u.s.walks.stage,2);assert.ok(u.v.go(w.target()))
 assert.ok(w.share('pattern',2));assert.equal(boot(raw).village.s.walks.step,1)
 assert.ok(w.share('pattern',0)&&w.share('pattern',1))
 assert.equal(u.s.walks.seen,67);assert.equal(u.s.walks.visits,5)
 assert.equal(u.social.away(0),false);assert.equal(t.s.walks.visits,0)
})
test('Room colour and a night-market purchase both wait for approval and leave other finishes intact',()=>{
 const t=neighbourhood(),p=t.s.plots[0]
 p.room={style:[3,1,2]};p.trim='213'
 waypoints(t,14,2);assert.ok(t.walks.share('keep'));assert.deepEqual(p.room.style,[3,1,2])
 t.walks.tick(91);waypoints(t,2)
 t.v.bag.coin=1;assert.ok(!t.walks.share('awning'));assert.equal(t.s.walks.market,0)
 assert.ok(t.walks.share('catalogue'));t.v.bag.coin=5
 const ctx={row:()=>'',card:()=>'',primary:()=>'',btn:()=>'',button:()=>''}
 for(let j=0;j<2;j++)t.walks.page(ctx,'buy','awning')
 assert.equal(t.v.bag.coin,3);assert.equal(p.trim,'213')
 t.walks.page(ctx,'trim','0','0');assert.equal(p.trim,'223')
})
