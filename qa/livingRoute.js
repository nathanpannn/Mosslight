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
 field('estate:plan');field('estate:door');await snap()
 check('Personal cabin',v.zone==='dwelling'&&t.s.estate.harvest===1)
 v.leave();await snap();v.leave();check('Home exit',!v.zone)
 open();field('skills');check('Career progress',width()&&t.s.skills.care>0);hit('back')
 open();field('guardian');check('Guardian objectives',width()&&!t.guardian.blossom());hit('back')
}
