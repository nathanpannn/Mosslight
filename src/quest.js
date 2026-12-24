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
  marks.add(k);j.flash=1.9;j.override=false;save()
 }
 function toggle(){
  j.enabled=!j.enabled;j.override=false;save()
 }
 if(g.harvested.size||g.activated.size||g.found)marks.add('move')
 if(g.harvested.size)marks.add('smash')
 if(g.home.game.best>0)for(const k of ['meet','enter','seek'])marks.add(k)
 const chapters=[
  ['move','First steps','Walk with WASD and follow the paw prints. Drag to look around.'],
  ['smash','Seed gathering','Follow the prints to a crate. Press E to smash it for seeds.'],
  ['restore','A green thumb','Step back and press E near the broken object to regrow it.'],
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
  j.count=chapters.filter(([k])=>marks.has(k)).length
  j.current=chapters.find(([k])=>!marks.has(k))
  if(!j.current&&!marks.has('reward')){
   record('reward');g.seeds+=30;g.save()
   const double=g.home.game.state==='won'&&g.toast.startsWith('Both found!')&&g.toastTime>4.8
   g.message(double?'Both found!   ·   +12 seeds   ·   Questline complete   +30':'The valley is awake!    ·    +30 seeds',5)
  }
 }
 function guidance(){
  const k=j.current?.[0],a=g.home.game
  let [title,tip,target]=[j.current?.[1]||'The valley is awake','All chapters complete',null]
  if(!g.inside&&(a.state==='seek'||a.state==='count'))return {title:'Ready or not',tip:'Return via the front door',target:{x:73,z:29.6}}
  if(g.inside){
   if(a.state==='seek'||a.state==='count')return {title:'Ready or not',tip:'Find both Totoros',target:a.clue>0?g.home.nearest():null}
   if(k==='move')tip='WASD   Explore the house'
   else if(!marks.has('seek')){title='Ready or not';tip='E   Invite Blue and White to play'}
   else if(k){tip=g.home.exit?'E   Step outside':'Find the front door';target={x:0,z:11.55,level:0}}
   return {title,tip,target}
  }
  if(j.override&&g.marker>=0){
   const dest=destinations[g.marker]
   return {title:dest.name,tip:g.marker===5?'Follow the mountain trail':'E   Wake the spirit at the stone',target:dest}
  }
  switch(k){
   case 'move':case 'smash':{
    if(g.attention&&k==='smash')target=g.attention
    else for(const o of g.items)if(!o.felled&&o.kind==='wood'&&(!target||distance(g.p,o)<distance(g.p,target)))target=o
    tip=k==='move'?(g.options?.footprints===false?'WASD   Walk    ·    Arrows   Look':'WASD   Follow the footprints'):g.attention?'E   Smash the nearby object':'Approach the marked crate'
    break
   }
   case 'restore':{
    for(const o of g.items)if(o.felled&&(!target||distance(g.p,o)<distance(g.p,target)))target=o
    tip=!target?'E   Smash a nearby object':distance(g.p,target)>10?'Return to the broken object':distance(g.p,target)<target.r+1.06?'Step back a little':'E   Regrow the broken object'
    break
   }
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
  if(g.inside)return guidance().target
  if(j.override&&g.marker>=0){
   if(g.marker===5&&!g.found&&!g.nearGiant&&g.p.y<55){
    const next=g.acorns.find((a,i)=>!g.trail.has(i)&&a.y>=g.p.y-4)
    if(next)return next
   }
   return destinations[g.marker]
  }
  return guidance().target
 }
 g.journal=Object.assign(j,{tick,record,toggle,chapters,guidance,destination})
 tick(0)
 return j
}
