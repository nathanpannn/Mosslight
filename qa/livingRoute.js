import {parseSave,exportSave} from '../src/saveFile.js'
export async function livingRoute({g,click,snap,check}){
 const t=g.village,v=t.v,f=g.farm
 const hit=id=>click('#valley [data-act="'+id+'"]')
 const open=()=>{g.press('KeyU');hit('field/wildlife')}
 const field=id=>hit('field/'+id)
 const width=()=>v.dialog.scrollWidth<=v.dialog.clientWidth+2
 f.wood=200;f.fruit=[100,0,0];v.bag.coin=250;g.seeds=500
 g.mode=0;g.clock.auto=false
 open();check('Field guide opens',width())
 field('wildlife:go:0');await snap()
 check('Reach the deer',v.near()?.key==='field:wildlife:look:0')
 g.press('KeyE');field('wildlife:build:0');field('wildlife:feed:0')
 const focus=document.activeElement
 check('Spent reward leaves enabled focus',v.dialog.contains(focus)&&focus.matches('button:enabled'))
 g.press('ArrowRight')
 check('Arrow focus advances after a disabled reward',document.activeElement!==focus&&document.activeElement.matches('button:enabled'))
 check('Feeder',t.s.wildlife.nests[0].trust===1&&width());hit('back')
 const {stories}=await import('../src/stories.js')
 for(const i of [0,2])v.steps[i]=stories[i].length
 t.social.tick()
 open();field('social');field('social:go');await snap()
 open();field('social');field('social:join');check('Shared moment',t.s.social.visits===1);hit('back')
 open();field('social');check('Outings page',width());hit('back')
 for(let j=0;j<3;j++){
  open();field('events');field('events:go');await snap()
  open();field('events');field('events:act');hit('back')
 }
 check('Firefly trail',t.s.events.count===1)
 open();field('estate');field('estate:enter');await snap()
 check('Private grounds',v.zone==='estate')
 g.press('KeyU');field('estate:lot:0');field('estate:set:0:3');field('estate:use:0')
 field('estate:plan');check('Farm plan fits',width()&&v.dialog.querySelectorAll('.lot-grid button').length===12)
 field('estate:lot:0');field('estate:set:0:4')
 check('Preview before rebuild',t.s.estate.plots[0]===3&&v.dialog.textContent.includes('Refund 1 wood'))
 field('estate:confirm:0:4');field('estate:undo:0')
 check('Undo keeps cooldown',t.s.estate.plots[0]===3&&!t.estate.use(0))
 field('estate:plan');field('estate:upgrade');field('estate:upgrade');field('estate:door');await snap()
 g.press('KeyU');hit('room/floor');check('Upstairs',t.dwelling.upper&&width());hit('room/floor');hit('room/walk')
 check('Personal cabin',v.zone==='dwelling'&&t.s.estate.harvest===1)
 v.leave();await snap();v.leave();check('Home exit',!v.zone)
 open();field('skills');check('Career progress',width()&&t.s.skills.care>0);hit('back')
 open();field('guardian');check('Guardian objectives',width()&&!t.guardian.blossom());hit('back')
 for(let i=0;i<6;i++){
  open();field('journeys');field('journeys:start:'+i);await snap()
  check('Region '+i,v.zone==='expedition')
  const r=t.journeys,state=t.s.journeys
  const step=p=>{
   const dx=p.x-v.pos.x,dz=p.z-v.pos.z
   r.move(1/60,key=>({KeyA:dx<-.15,KeyD:dx>.15,KeyW:dz<-.15,KeyS:dz>.15}[key]||false))
  }
  for(let lap=0;lap<2;lap++){
   if(lap){
    g.press('KeyU');field('journeys:repeat')
    check('Replay resets time '+i,state.steps[i]===0&&state.time[i]===0&&r.variant(i)===1)
   }
   for(let j=0;j<3;j++){
    const p=r.goal()
    if(lap&&j===1){
     const jet=r.current()
     check('Wind appears '+i,!!jet);await snap()
     for(let n=0;n<240&&r.current();n++)step(jet)
     for(let n=0;n<39;n++)r.move(1/60,()=>false)
     check('Wind reaches stop '+i,!r.current()&&Math.hypot(p.x-v.pos.x,p.z-v.pos.z)<2.55)
    }else{
     for(let n=0;n<1200&&state.steps[i]===j;n++){
      if(Math.hypot(p.x-v.pos.x,p.z-v.pos.z)<1.4&&i!==5)break
      step(p)
     }
    }
    for(let n=0;n<160&&(i===0&&!r.settled()||i===1&&!r.bite());n++)r.move(1/60,()=>false)
    if(i!==5){g.press('KeyE');field('journeys:'+(i===4?'rune:'+(lap?[1,2,0]:[2,0,1])[j]:'take'))}
    check('Expedition beacon '+i+' '+lap+' '+j,state.steps[i]===j+1)
   }
   if(!lap){g.press('KeyU');field('journeys:craft:'+i);hit('back')}
  }
  check('Replay recorded '+i,state.awards[i]===2&&state.best[i]>0&&state.best[i]<=state.time[i])
  g.press('KeyU');field('journeys:leave')
  check('Region keepsake',t.s.journeys.decor===i&&!v.zone&&g.wardrobe.owned.includes('trail'+i))
  g.satchel.open('barber')
  for(const id of ['wardrobe','wear-trail'+i,'apply'])click('#satchel [data-run="'+id+'"]')
  check('Wear prize '+i,g.wardrobe.equipped.hat==='trail'+i)
  const saved=parseSave(exportSave(g))
  check('Export expedition and wardrobe',saved.valley.village.journeys.decor===i&&saved.progress.wardrobe.equipped.hat==='trail'+i)
 }
}
