import {stories} from '../src/stories.js'
import {exportSave,parseSave} from '../src/saveFile.js'
export async function villageRoute({g,click,key,snap,check,hold}){
 const t=g.village,v=g.valley,act=id=>click('[data-act="town/'+id+'"]')
 await snap()
 click('#ml-map');await snap();click('[data-do="go:7"]')
 check('Choose village trail without a warp',t.tracking&&!v.zone&&g.journal.destination()?.name==='Woodland Village')
 v.land(-13,93);g.aim=Math.PI;hold(45,true);await snap()
 check('Walk under the arch with the stick',v.zone==='village'&&g.p.z>99&&!g.panel&&!t.tracking&&g.farm.wood===12)
 g.aim=0;hold(55,true);await snap()
 check('Walk out without a menu',!v.zone&&g.p.z<99)
 key('U');click('[data-act="village"]')
 check('Village plan',v.zone==='village'&&document.querySelectorAll('.v-map button').length===35)
 act('plot:16');act('build:16:home');await snap()
 check('New home',t.stars()===1&&g.farm.wood===7)
 v.steps[0]=stories[0].length
 key('E');act('invite:16:0');await snap()
 check('Resident appears',t.residents[0]?.id===0)
 key('U');act('friends');act('friend:0');act('friend:0:celebrate')
 check('Birthday party',t.s.neighbours[0].xp===3&&v.bag.coin===4)
 act('plan');act('plot:23');act('build:23:bridge');await snap()
 check('Cross bridge',!t.blocked(-7,7))
 key('U');act('heart');act('tree');await snap()
 check('Tree is reachable',v.near()?.key==='heart')
 key('E');act('farm');act('farm:plant:0')
 act('walk');t.tick(40);await snap()
 key('U');act('farm');act('farm:pick:0');act('market');act('market:sell:'+g.options.season)
 check('Harvest and sale',v.bag.coin===6)
 act('farm');act('fish');act('fish:cast');t.farmstead.castAt(performance.now()-1200);act('fish:reel')
 check('Timed catch',t.s.farmstead.casts===1)
 act('walk')
 key('U');act('nature');act('nature:visit:4');await snap()
 check('Cave entrance',!v.zone&&v.near()?.key==='wild:4')
 key('E');await snap()
 check('Crystal grotto',v.zone==='grotto')
 v.pos.set(-3,0,-2);key('E');await snap()
 check('Quartz reward',t.s.forest.quartz===1)
 check('Village save',!!parseSave(exportSave(g)))
 key('Tab');await snap()
 check('Leave safely',!v.zone)
 key('U');click('[data-act="village"]')
 t.s.memory=90;g.journal.marks.add('seek')
 act('heart');act('power:hat:0');act('power:follow');act('power:south');await snap()
 key('E');await snap()
 check('Carry cedar',t.s.power.carrying&&t.s.power.hats[0]===1)
 v.pos.set(0,0,-5.8);key('E');await snap()
 check('Deliver cedar',!t.s.power.carrying&&v.bag.coin>=9)
 key('U');act('heart');act('power:climb');await snap()
 check('Treetop library',v.zone==='loft')
 key('U');key('Escape');key('Tab');await snap()
 check('Ladder return',v.zone==='village'&&!v.blocked(v.pos.x,v.pos.z))
 for(const k of [0,2,3,1]){
  g.options.season=k;await snap()
  key('U');act('fair')
  if(k===0)act('fair:face:1')
  if(k===2)act('fair:gift')
  if(k===3){
   v.bag.flower++;act('fair')
   for(const i of [0,2,1])act('fair:flower:'+i)
  }
  if(k===1){
   act('fair:start')
   for(let i=0;i<3;i++){
    if(!i)act('fish')
    act('fish:cast');t.farmstead.castAt(performance.now()-1200);act('fish:reel')
   }
   act('fair')
  }
  for(const q of t.fair.locations()){
   act('walk');v.pos.set(q.x,0,q.z);await snap();key('E')
  }
  act('fair:finish');await snap()
  check('Festival stamp '+k,t.s.fair.rounds[k]===1&&v.zone==='village')
 }
 check('Festival save',!!parseSave(exportSave(g)))
}
