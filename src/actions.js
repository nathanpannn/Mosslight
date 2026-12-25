import {atPorch} from './home.js'
import {distance} from './land.js'

// The prompt, the action list and keyboard input share the same priority order.
export function choices(g,menu=false){
 const list=[]
 function add(id,label){list.push({id,label})}
 if(g.rest){
  add('soar','Soar over the valley');add('rise','Get up')
  return list
 }
 const a=g.home,game=a?.game,f=g.farm
 if(f?.placing){add('place',f.error||'Place farm plot');return list}
 if(g.inside){
  if(game.state==='count')return list
  const tag=a.canTag()
  if(tag)add('tag','Tag '+tag.who)
  if(a.exit)add('door','Step outside')
  if(game.state==='seek')add('clue','Ask for a clue')
  else if(game.state==='won'&&!a.exit&&g.journal?.current?.[0]==='dream')add('porch','Return to the garden')
  // The first indoor lesson explicitly asks the player to press E to invite
  // both friends. Later rounds are available through Tab.
  if(!menu&&list.length)return list
  if(!menu&&(!g.journal?.enabled||g.journal.marks?.has('seek')||game.state==='won'))return list
  if(game.state!=='seek')add('invite',game.state==='won'?'Play another round':'Play hide-and-seek')
  if(!menu)return list
  if(!a.exit&&!list.some(o=>o.id==='porch'))add('porch','Return to the garden')
  if(f){add('bag','Inventory');add('craft','Crafting');add('barber','Barber');add('shop','Acorn Shop')}
  if(g.valley?.unlocked()&&game.state!=='seek')add('companions','Little Totoro companions')
  add('view',a.first?'Follow camera':'First person')
  add('map','Floor plan')
  add('pose','Pose and wave')
  return list
 }
 const guest=g.valley?.near()
 if(guest)add('guest',guest.name)
 if(g.greeting&&g.neighbor>=0)add('invite','Play hide-and-seek')
 if(g.nearGiant&&g.grounded)add('giant','Rest with the giant')
 if(a&&atPorch(g))add('door','Enter Orchard House')
 const awake=g.totem>=0&&g.activated.has(g.totem)
 if(g.totem>=0&&!awake)add('stone','Wake spirit')
 if(g.lift>=0)add('lift','Ride the wind')
 if(g.neighbor>=0){
  add('talk',g.greeting?'Talk again':g.neighbor?'Talk to White':'Talk to Blue')
  if(!g.greeting)add('invite','Play hide-and-seek')
 }
 if(awake)add('stone','Fast travel')
 const bed=f?.nearby()
 const tutorial=!g.valley?.step()&&g.journal?.enabled&&g.journal.current?.[0]==='farm'&&!g.journal.override&&!f?.pin
 const task=tutorial?f.task:null
 const tracked=g.attention&&f?.pin===g.attention
 if(task==='craft')add('craft','Craft fence sections')
 const plotFirst=bed&&!tracked&&!['bush','wood'].includes(task)
 const bedOptions=()=>{for(const [id,label] of f.plotOptions(bed))add(id,label)}
 if(plotFirst)bedOptions()
 const offer=task==='plot'&&!bed&&g.grounded
 if(offer)add('newBed','Preview farm plot')
 const restoreLesson=g.journal?.current?.[0]==='restore'
 const stump=g.stump?.()
 const nearby=g.items.some(o=>o.felled&&!o.tree&&!g.drops?.all.has(o.id)&&o.kind!=='berry'&&distance(o,g.p)<(menu||restoreLesson?11:o.r+3.25)&&distance(o,g.p)>o.r+1.06)
 const restoreFirst=nearby&&restoreLesson
 if(restoreFirst)add('restore','Regrow nearby objects')
 if(stump&&g.grounded&&!g.swim&&!g.swing)add('replant',g.plantingError(stump)||(g.village?.skills?.master('forestry')?'Replant tree · Free':'Replant tree · 1 spirit seed'))
 const gather=(task==='bush'||task==='wood')&&g.grounded&&!g.swim&&g.journal.enabled
 const guide=gather&&(task==='wood'?!g.attention?.tree:g.attention?.kind!=='berry')&&f.lesson().target
 if(guide&&!list.length)add('guideFarm',task==='wood'?'Find the tree':'Find the berry bush')
 if(nearby&&!restoreFirst)add('restore','Regrow nearby objects')
 if(bed&&!plotFirst)bedOptions()
 // Only Tab offers general shortcuts. An empty list means E has no target.
 if(!menu)return list
 if(g.valley){
  add('book','The Living Valley')
  if(g.valley.unlocked())add('companions','Little Totoro companions')
 }
 if(f){
  if(!bed)add('bag','Inventory')
  if(task!=='craft')add('craft','Crafting')
  if(!offer&&g.grounded)add('newBed','New farm plot')
  add('barber','Barber')
  add('shop','Acorn Shop')
 }
 if(a){
  if(game.state==='count'||game.state==='seek')add('resume','Resume hide-and-seek')
  else if(g.neighbor<0)add('invite','Play hide-and-seek')
  if(!atPorch(g))add('porch','Visit Orchard House')
 }
 if(g.grounded)add('wind',g.activated.size===5||g.found?'Call the wind':'Call the wind   ·   5 seeds')
 add('pose','Pose and wave')
 add('map','Map and travel')
 return list
}
export function actionsForMenu(g){
 return choices(g,true)
}
export function interactionPrompt(g){
 // Prevent prompts for incidental targets from flashing up while passing by.
 if(!g.rest&&(g.speed>.35||g.swim||!g.grounded))return
 return choices(g)[0]
}
