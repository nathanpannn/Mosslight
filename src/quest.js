import {nextStory,storyGuide} from './storyGuide.js'
import {gate} from './villageMap.js'
import {beacons,distance,destinations} from './land.js'
import {atPorch} from './home.js'

export function makeJournal(g,store,party){
 const id='mosslight.journal.v1'
 let saved
 try{saved=JSON.parse(store?.getItem(id))}catch{}
 const marks=new Set(Array.isArray(saved?.marks)?saved.marks:[])
 const j={enabled:saved?.enabled!==false,override:false,marks,walk:0,flash:0,count:0}
 function save(){
  try{store?.setItem(id,JSON.stringify({marks:[...marks],enabled:j.enabled}))}catch{}
 }
 function record(k){
  if(marks.has(k))return
  marks.add(k);j.flash=1.9;save()
 }
 function toggle(){
  j.enabled=!j.enabled;j.override=false;save()
 }
 function follow(choice){
  if(!['guide','free','garden','village'].includes(choice))return
  g.valley?.track(-1)
  j.override=false;j.enabled=choice!=='free'
  if(g.farm)g.farm.pin=null
  if(g.activated.size===5&&['guide','garden'].includes(choice))marks.add('chapterFirst')
  else marks.delete('chapterFirst')
  if(choice==='garden'&&!marks.has('farm'))marks.add('gardenFirst')
  else marks.delete('gardenFirst')
  save();tick(0)
  if(choice==='village')g.select(7)
 }
 if(g.harvested.size||g.activated.size||g.found)marks.add('move')
 if(g.harvested.size)marks.add('smash')
 if(g.home.game.best>0)for(const k of ['meet','enter','seek'])marks.add(k)
 const chapters=[
  ['move','First steps','Walk with WASD and follow the paw prints. Drag to look around.'],
  ['smash','Seed gathering','Left-click the glowing crate. Walk up to the dropped seeds.'],
  ['restore','A green thumb','Step back and press E near the broken object to regrow it.'],
  ...(g.farm?[['farm','A little garden','Gather seeds and wood. Craft fences, plant and harvest.']]:[]),
  ['orchard','Over the brook','Cross the bridge east of the meadow. Press E at the orchard stone.'],
  ['meet','Garden friends','Press E to talk to Blue or White in the garden.'],
  ['enter','A door in the sun','Walk to the porch and press E to enter Orchard House.'],
  ['seek','Ready or not','Press E to play. Use E for a clue or to tag a nearby Totoro.'],
  ['dream','The mountain path','Follow the trail to Dreaming Peak. Rest beside the giant with E.'],
  ['soar','A shared dream','While resting with the giant, press E to soar over the valley.'],
  ['spirits','The waking valley','Use M to find sleeping spirits. Wake all five with E.'],
  ['trail','A full satchel','Collect the seven golden acorns along the winding mountain path.']
 ]
 function tick(dt){
  j.flash=Math.max(0,j.flash-dt)
  if(!marks.has('move')&&g.speed>1){
   j.walk+=g.speed*dt
   if(j.walk>4.8)record('move')
  }
  if(g.activated.has(1))record('orchard')
  if(g.activated.size===5)record('spirits')
  if(g.trail.size===7)record('trail')
  if(g.found)record('dream')
  if(g.farm?.picked&&g.farm.built)record('farm')
  j.count=chapters.filter(([k])=>marks.has(k)).length
  j.current=chapters.find(([k])=>!marks.has(k)&&!(k==='farm'&&g.farm.later))||chapters.find(([k])=>!marks.has(k))
  if(g.farm&&marks.has('gardenFirst')&&!marks.has('farm'))j.current=chapters.find(([k])=>k==='farm')
  if(g.farm)g.farm.task=j.current?.[0]==='farm'&&nextStory(g)<0?g.farm.lesson().task:null
  if(!j.current&&marks.delete('chapterFirst'))save()
  if(!j.current&&!marks.has('reward')){
   record('reward');g.seeds+=30;g.save()
   const double=g.home.game.state==='won'&&g.toast.startsWith('Both found!')&&g.toastTime>4.8
   g.message(double?'Both found!   ·   +12 seeds   ·   Questline complete   +30':'The valley is awake!    ·    +30 seeds',5)
  }
 }
 // Keep the opening focused on one instruction at a time. Use the live
 // action as the source of truth, even when the player leaves the trail.
 function pickupTarget(){
  const k=j.current?.[0]
  if(g.inside||j.override||g.farm?.pin)return
  if(k==='restore')return g.drops.nearest(16)
  if(k==='farm'&&g.farm.task==='bush')return g.drops.nearest(16,o=>o.kind==='berry')
  if(k==='farm'&&g.farm.task==='wood')return g.drops.nearest(16,o=>o.tree)
 }
 function firstSteps(action){
  const k=j.current?.[0],f=g.farm
  if(g.valley?.step()||g.valley?.near()||!j.enabled||j.override||f?.pin||!['move','smash','restore','farm'].includes(k)||g.inside||
     g.neighbor>=0||g.lift>=0||g.totem>=0||g.nearGiant||g.swim||g.rest||g.greeting||
     g.home.game.state==='seek'||!g.grounded)return
  if(g.village?.guardian?.guide()||storyGuide(g))return
  const walk=g.options?.footprints===false?'Walk toward the marker':'Follow the paw prints'
  const id=action?.id
  const drop=pickupTarget()
  if(drop)return ['WASD','Pick up '+drop.label,'Move near the glowing drop to collect it automatically.',k==='restore'?2:drop.source.tree?5:4]
  if(k==='move')return ['W',walk,'Hold W to walk forward. Use A and D to steer.',1]
  if(k==='smash'||k==='restore'&&!guidance().target?.felled){
   if(g.attention){
    const o=g.attention
    return ['LMB','Break the '+(o.kind==='wood'?'crate':o.tree?'tree':o.kind==='berry'?'berry bush':o.kind),o.max>1?'Hold the left mouse button until it breaks.':'Left-click to break it, then walk up to the drop.',2]
   }
   return ['WASD','Find a wooden crate',walk+'. Use the arrow keys to look around.',2]
  }
  if(k==='restore'&&id==='replant')return ['E','Replant the tree',g.plantingError(g.stump())||'Press E at the stump to use 1 spirit seed.',3]
  if(k==='restore')return id==='restore'?['E','Bring it back','Press E to regrow the object you just broke.',3]:
   ['WASD','Give it room to grow',distance(g.p,guidance().target)>10?'Walk back to the broken object.':'Take a step back, then press E to regrow it.',3]
  const {target,task,tip}=f.lesson()
  if(task==='craft')return ['Craft','Craft fence sections','Open Crafting. Turn 4 wood into 4 separate fences.',6]
  if(task==='fence')return f.slot===2&&f.equipped?
   ['RMB','Place one fence','Right-click to place. Aim at a post to join. Z rotates.',9]:
   ['3','Select your fence','Scroll to the fence or press 3, then right-click to place.',9]
  if(!target)return ['Tab','Gather supplies',tip,4]
  if(task==='bush'||task==='wood'){
   const wood=task==='wood',ready=g.attention&&(wood?g.attention.tree:g.attention.kind==='berry')
   const title=wood?'Collect 4 wood':'Collect fruit seeds'
   if(ready)return ['LMB',title,wood?'Hold left-click until the tree falls. Pick up the logs.':'Left-click the bush. Walk up to the seed pouch.',wood?5:4]
   const facing=((target.x-g.p.x)*Math.sin(g.aim)-(target.z-g.p.z)*Math.cos(g.aim))/Math.max(.01,distance(g.p,target))
   const aim=id==='guideFarm'&&facing<.81
   return [aim?'E':facing>.81?'W':'WASD',title,(aim?'Press E to turn toward the ':facing>.81?'Walk closer to the glowing ':walk+' to the ')+(wood?'tree.':'berry bush.'),wood?5:4]
  }
  if(task==='plot')return ['E','Choose a spot for your plot','Press E to preview a patch of soil on open grass.',7]
  if(f.nearby()!==target)return ['WASD','Return to your plot',walk+' back to your garden.',8]
  if(id==='plant')return ['E','Plant your first seed','Press E or select a seed and right-click the soil.',8]
  if(id==='water')return ['E','Water the seedlings','Press E to make your fruit grow twice as fast.',10]
  if(id==='pick')return ['E','Pick your first fruit','Press E to add 3 berries and a seed to your inventory.',11]
  if(task==='fruit')return ['Tab','Growing berries · '+f.seconds(target)+'s','Try Tab → Acorn Shop. Spirit seeds buy accessories.',10]
 }
 function guidance(){
  if(!g.inside&&g.village?.tracking&&j.override)return {title:gate.name,tip:'Follow the paw prints to the south gate',target:gate}
  const k=j.current?.[0],a=g.home.game
  let [title,tip,target]=[j.current?.[1]||'The valley is awake','All chapters complete',null]
  if(!g.inside&&(a.state==='seek'||a.state==='count'))return {title:'Ready or not',tip:'Return via the front door',target:{x:73,z:29.6}}
  const story=storyGuide(g)
  if(g.inside){
   if(a.state==='seek'||a.state==='count')return {title:'Ready or not',tip:'Find both Totoros',target:a.clue>0?g.home.nearest():null}
   if(story)return {...story,target:{x:0,z:11.55,level:0}}
   if(k==='move')tip='WASD   Explore the house'
   else if(!marks.has('seek')){title='Ready or not';tip='E   Invite Blue and White to play'}
   else if(k){tip=g.home.exit?'E   Step outside':'Find the front door';target={x:0,z:11.55,level:0}}
   return {title,tip,target}
  }
  const tracked=g.village?.guardian?.guide()
  if(tracked)return tracked
  if(story)return story
  const pending=pickupTarget()
  if(pending)return {title:'Pick up '+pending.label,tip:'Walk near the glowing drop',target:pending}
  if(g.farm?.pin){
   const q=g.farm.pin,i=g.farm.beds.indexOf(q)
   return {title:i>=0?'Plot '+(i+1):q.tree?'Gather wood':'Wild berries',tip:i>=0?g.farm.status(q):q.tree?'Hold left-click to chop the tree':'Left-click the berry bush',target:q}
  }
  if(j.override&&g.marker>=0){
   const dest=destinations[g.marker]
   return {title:dest.name,tip:g.marker===5?'Follow the mountain trail':'E   Wake the spirit at the stone',target:dest}
  }
  switch(k){
   case 'move':case 'smash':{
    if(g.attention&&k==='smash')target=g.attention
    else for(const o of g.items)if(!o.felled&&o.kind==='wood'&&(!target||distance(g.p,o)<distance(g.p,target)))target=o
    tip=k==='move'?(g.options?.footprints===false?'WASD   Walk    ·    Arrows   Look':'WASD   Follow the footprints'):g.attention?'Left-click to break the object':'Approach the marked crate'
    break
   }
   case 'restore':{
    for(const o of g.items)if(o.felled&&o.kind!=='berry'&&(!target||distance(g.p,o)<distance(g.p,target)))target=o
    if(!target){
     target=g.farm?.nearest(g.items,o=>o.kind==='wood'&&!o.felled)||null
     tip='Break a crate to practice regrowing it';break
    }
    if(target.tree)tip=distance(g.p,target)>target.r+3.25?'Return to the stump':g.plantingError(target)||'E   Replant with 1 spirit seed'
    else tip=distance(g.p,target)>10?'Return to the broken object':distance(g.p,target)<target.r+1.06?'Step back a little':'E   Regrow the broken object'
    break
   }
   case 'farm':return g.farm.lesson()
   case 'orchard':
    target=beacons[1];tip=g.totem===1?'E   Wake the orchard spirit':'Cross the brook to Orchard House';break
   case 'meet':
    target=party.friends[0].root.position
    tip=g.neighbor>=0?'E   Greet the little Totoro':'Look for Blue in the garden';break
   case 'enter':
    target={x:73,z:29.6};tip=atPorch(g)?'E   Enter Orchard House':'Walk to the front porch';break
   case 'seek':
    target={x:73,z:29.6}
    tip=a.state==='seek'?'E   Return via the front door':'Enter the house to play';break
   case 'dream':case 'trail':
    target=g.acorns.find((p,i)=>!g.trail.has(i)&&(k==='trail'||g.p.y<p.y+4))??{x:-10,z:-102}
    tip=k==='trail'?'Find the last mountain acorns':g.nearGiant?'E   Rest beside the giant':'Follow the acorn trail north';break
   case 'soar':
    target={x:-10,z:-102};tip=g.nearGiant?'E   Rest, then E to soar':'Return to the sleeping giant';break
   case 'spirits':
    target=beacons.find((o,i)=>!g.activated.has(i));tip='M   Find the remaining spirits';break
  }
  return {title,tip,target}
 }
 function destination(){
  if(!g.inside&&g.village?.tracking&&j.override)return gate
  if(g.inside||g.farm?.pin)return guidance().target
  if(j.override&&g.marker>=0){
   if(g.marker===5&&!g.found&&!g.nearGiant&&g.p.y<55){
    const next=g.acorns.find((a,i)=>!g.trail.has(i)&&a.y>=g.p.y-4)
    if(next)return next
   }
   return destinations[g.marker]
  }
  return guidance().target
 }
 g.journal=Object.assign(j,{tick,record,toggle,follow,chapters,guidance,destination,firstSteps})
 tick(0)
 return j
}
