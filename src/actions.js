import {atPorch} from './home.js'
import {distance} from './land.js'

// The prompt, the action list and keyboard input share the same priority order.
export function choices(g){
 const list=[]
 function add(id,label){list.push({id,label})}
 if(g.rest){
  add('soar','Soar over the valley');add('rise','Get up')
  return list
 }
 const a=g.home,game=a?.game
 if(g.inside){
  if(game.state==='count')return list
  const tag=a.canTag()
  if(tag)add('tag','Tag '+tag.who)
  if(a.exit)add('door','Step outside')
  if(game.state==='seek')add('clue','Ask for a clue')
  else if(game.state==='won'&&!a.exit&&g.journal?.current?.[0]==='dream')add('porch','Return to the garden')
  if(game.state!=='seek')add('invite',game.state==='won'?'Play another round':'Play hide-and-seek')
  if(!a.exit&&!list.some(o=>o.id==='porch'))add('porch','Return to the garden')
  add('view',a.first?'Follow camera':'First person')
  add('map','Floor plan')
  add('pose','Pose and wave')
  return list
 }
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
 const nearby=g.items.some(o=>o.felled&&distance(o,g.p)<11&&distance(o,g.p)>o.r+1.06)
 const restoreFirst=nearby&&g.journal?.current?.[0]==='restore'
 if(restoreFirst)add('restore','Regrow nearby objects')
 if(!g.swim&&!g.slam){
  const o=g.attention
  if(!g.grounded)add('slam','Ground pound')
  else if(o){
   const name=o.tree?'tree':o.kind==='wood'?'crate':o.kind
   add('smash','Smash '+name+(o.max>1?'   '+'●'.repeat(o.hp)+'○'.repeat(o.max-o.hp):''))
  }
 }
 if(nearby&&!restoreFirst)add('restore','Regrow nearby objects')
 if(!list.length)add('more','Actions')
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
 return choices(g).filter(q=>q.id!=='more')
}
