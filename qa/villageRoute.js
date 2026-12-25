import {stories} from '../src/stories.js'
import {exportSave,parseSave} from '../src/saveFile.js'
export async function villageRoute({g,click,key,snap,check}){
 const t=g.village,v=g.valley,act=id=>click('[data-act="town/'+id+'"]')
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
 check('Village save',!!parseSave(exportSave(g)))
 key('Tab');await snap()
 check('Leave safely',!v.zone)
}
