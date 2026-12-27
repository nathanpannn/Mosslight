import {stories,puzzles} from '../src/stories.js'
import {distance} from '../src/land.js'
export async function valleyRoute({g,party,simulate,check,snap,hold,key,stageAt}){
 const v=g.valley,d=v.dialog
 const click=id=>{
  const b=d.querySelector('[data-act="'+id+'"]:enabled')
  if(!b)throw Error('Missing '+id+' at '+v.step()?.[0]+' '+d.innerText.slice(0,180))
  b.click()
 }
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
 if(g.inside)g.home.leave()
 g.panel='';g.mode=0;g.free=false;g.farm.wood=17;g.farm.fruit[0]=4
 stageAt(0,48)
 check('Prior hide-and-seek win unlocks companions',v.unlocked())
 const unlock=g.home.game.best
 key('U');click('companions');click('company/follow');click('back')
 hold(50,'KeyW');await snap('following')
 check('Both companions stay with Totoro while walking',party.friends.every(f=>f.root.visible&&distance(f.root.position,g.p)<5))
 key('I');hold(22,'KeyW')
 check('Followers enter Orchard House outside a round',g.inside&&party.friends.every(f=>f.root.visible&&distance(f.root.position,g.p)<4))
 key('I');hold(2)
 v.enter('castle');hold(49,'KeyW');await snap('castle-friends')
 check('Both followers can board the castle',party.friends.every(f=>f.root.visible&&distance(f.root.position,v.pos)<4))
 key('Tab');hold(2)
 key('U');click('companions');click('company/hidden');key('Escape');hold(2)
 check('Hidden companions have no lingering interactions',party.friends.every(f=>!f.root.visible)&&g.neighbor<0)
 key('U');click('companions');click('company/roam');key('Escape');hold(2)
 check('Both return to their actual garden routes',party.friends.every((f,i)=>party.routes[i].some(([x,z])=>distance(f.root.position,{x,z})<.55)))
 key('X');hold(4)
 check('Garden routines resume independently',party.friends.every(f=>distance(f.root.position,g.p)>15))
 check('Changing companions preserves the best time',g.home.game.best===unlock)
 const shots={chihiro:'chihiro',bathgate:'lantern',basin:'bath',noface:'bridge',loom:'loom',tablet:'shrine',sophie:'sophie',calcifer:'hearth',portal:'portal',red:'rose',blue:'ice',amber:'amber'}
 for(let i=0;i<6;i++){
  for(const [n,a]of stories[i].entries()){
   const [k,title,,mode]=a,q=v.points[k]
   if(v.zone&&v.zone!==q.area){key('Tab');if(v.zone&&v.zone!==q.area&&!q.area)key('Tab')}
   if(!v.zone){
    key('U');click('desk/stories');click('visit/'+i);simulate(.016,true)
    if(q.area){
     const gate=v.goal()
     if(!gate||v.near()!==gate)throw Error('Wrong entrance '+v.near()?.key+' instead of '+gate?.key+' for '+k)
     if(i===3){await snap('castle');check('Boarding bell arrival keeps the camera clear',g.arm>6)}
     key('E');click('enter/'+gateArea(gate.key));simulate(.016,true)
    }
   }
   if(['rose','ice','sun'].includes(q.area)&&v.zone==='castle'){
    v.go(v.points.portal);simulate(.016,true);key('E');click('portals');click('enter/'+q.area);simulate(.016,true)
   }
   if(q.area){v.go(q);simulate(.016,true)}
   if(v.near()!==q)throw Error('Cannot reach '+k+' in '+v.zone+' instead '+v.near()?.key)
   if(shots[k]){await snap(shots[k]);delete shots[k]}
   key('E')
   if(puzzles[mode]){
    click('begin')
    if(mode==='tea'){
     click('piece/0')
     check('Incorrect tea recipe can be retried',d.innerText.includes('Try again'))
    }
    for(const j of puzzles[mode][3])click('piece/'+j)
   }else if(['choice','shelter','dye','giftChoice','tidy'].includes(mode))click('choose/0')
   else if(['fish','meteor'].includes(mode)){click('begin');await wait(1360);click('catch')}
   else if(mode==='soar'){
    click('begin');await snap('wings');hold(399,'KeyW')
    check('Storm flight through five rings',!v.flight&&v.ring===5)
   }else{
    if(mode==='harvest')await wait(6333)
    click('begin')
   }
   if(d.open)key('Escape')
   check('Story '+(i+1)+'.'+(n+1)+' '+title,v.steps[i]===n+1)
   if(v.steps[i]!==n+1)throw Error('Story failed '+title)
  }
  check('Friendship rank 5 for story '+i,v.friends(i)===5)
  if(i===2){
   key('U');click('desk/stories');click('dragon');hold(42,'KeyW');await snap('dragon')
   key('U');await snap('cloud')
   check('Dragon ride reaches Cloud Orchard',v.zone==='sky')
   key('Tab')
  }
 }
 if(v.zone)key('Tab')
 key('U');click('desk/stories');click('pack');click('goto/market');simulate(.02,true);key('E')
 const coins=v.bag.coin,wood=g.farm.wood
 click('buy/wood');click('sell/wood');key('Escape')
 check('Spirit market trades adjust both wallets and pack',v.bag.coin===coins-1&&g.farm.wood===wood)
 key('U');click('companions');click('company/hidden');click('back')
 key('J');hold(214)
 check('Replay overrides hidden companions for the next round',g.home.game.state==='seek'&&party.friends.some(q=>q.root.visible))
 g.home.leave()
 g.home.game.state='won';g.home.game.targets=[];g.panel=''
 key('U');click('desk/stories');click('peak');simulate(.02,true);key('E');click('begin');hold(24)
 check('Awakening unlocks after all six endings',v.state.festival&&g.mode===2)
 g.pitch=-.05;await snap('festival')
 function gateArea(k){return v.zones[k]}
}
