import {exportSave,parseSave} from '../src/saveFile.js'
import {lots} from '../src/lots.js'

// Start after the six stories on the same save. Stock the test pantry,
// advance waiting intervals and use travel points rather than real-time walks.
export async function afterAwakening({g,snap,check}){
 const t=g.village,{s,v}=t,inventory=g.farm
 const step=(label,result)=>check('After Awakening · '+label,!!result)
 g.clock.auto=false;g.mode=1
 inventory.wood=380;inventory.fruit=[87,11,3]
 for(const k of Object.keys(v.bag))v.bag[k]=Math.max(18,v.bag[k])
 step('Six endings carry over',v.state.festival&&v.ready())
 step('Found a village',t.enter())
 const pads=lots.filter(p=>!p.green&&!p.stream).map(p=>p.i)
 for(let i=0;i<12;i++){
  const p=pads[i]
  step('Build '+p,t.build(p,i<6?'home':i%2?'garden':'seat'))
  if(i<6)step('Invite '+i,t.change(p,'invite',i))
  step('Upgrade '+p,t.change(p,'upgrade'))
  if(i<6)step('Finish cottage '+p,t.change(p,'upgrade'))
 }
 for(let i=0;i<6;i++)step('First gifts '+i,t.neighbours.help(i,'gift'))
 t.tick(121)
 for(let i=0;i<6;i++)step('Second gifts '+i,t.neighbours.help(i,'gift'))
 step('Ancient Heart reached',t.age()===4)
 await snap()
 for(const k of [0,2,3,1]){
  g.options.season=k
  if(k===0)t.fair.play('face',1)
  if(k===2)t.fair.play('gift')
  if(k===3)for(const j of [0,2,1])t.fair.play('flower',j)
  if(k===1){
   t.fair.play('start')
   for(let i=0;i<3;i++){t.farmstead.castAt(400);step('Reel '+i,t.farmstead.reel(1600))}
  }
  for(const q of t.fair.locations()){v.pos.set(q.x,0,q.z);step('Collect '+q.name,t.fair.play('find',q.i))}
  step('Celebrate season '+k,t.fair.play('finish'))
  for(let i=0;i<4;i++)step('Plant '+i,t.farmstead.plant(i))
  t.tick(80)
  for(let i=0;i<4;i++)step('Harvest '+i,t.farmstead.pick(i))
 }
 t.farmstead.cook(2);v.leave()
 g.options.season=3;g.cloud=.66;g.wet=.54
 for(const i of [0,1,2,3,4,6,5,7]){
  g.mode=i===2?2:1
  const p=t.forest.sites[i]
  if(p.area)v.pos.set(p.x,0,p.z)
  else v.go(p)
  step('Discover '+p.name,t.forest.observe(i))
  if(p.area)v.leave()
 }
 for(let i=0;i<7;i++){
  g.mode=i<5?1:2
  v.go(t.wildlife.sites[i])
  step('Find habitat '+i,v.near()?.key==='field:wildlife:look:'+i)
  for(const op of ['look','build','feed','feed','feed']){
   step(op+' '+i,t.wildlife.act(op,i))
   if(op==='feed')t.tick(31)
  }
 }
 step('All seven restored',t.wildlife.count()===7)
 // The habitat visits above leave us partway through a shuffled cycle.
 // Seven remaining draws plus one whole cycle cover every starting offset.
 for(let i=0;i<15&&s.events.seen!==255;i++){
  const e=t.events
  for(let j=0;j<3&&e.target();j++){
   const p=e.target()
   v.go(p);step(p.name+' stop '+j,e.finish())
  }
  t.tick(150)
 }
 step('Completed all events',s.events.seen===255)
 step('Homestead',t.estate.enter())
 for(let i=0;i<12;i++)step('Design lot '+i,t.estate.build(i,i<3?1:i-1))
 step('Home inside',t.dwelling.enter(-2));step('Change floor',t.dwelling.style(1,3))
 v.leave();v.leave()
 step('Return to the Heart Tree',t.enter());v.pos.set(0,0,-5);t.route.arrived()
 for(let i=0;i<7;i++)step('Seal '+i,t.guardian.seal(i))
 step('Blossom',t.guardian.blossom())
 await snap()
 const saved=parseSave(exportSave(g))
 step('Endgame exports with all collections',saved.valley.village.guardian.bloom&&saved.valley.village.estate.room.style[1]===3&&saved.valley.festival)
 v.leave()
}
