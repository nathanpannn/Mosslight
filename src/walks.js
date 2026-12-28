import {walkArt} from './walkArt.js'
import {people} from './stories.js'
import {dishes} from './agriculture.js'
import {converse,validHistory} from './dialogue.js'
import {whole,spot,closest,listOf} from './wildlife.js'
import {lots} from './lots.js'
import {villageOrigin} from './villageMap.js'

export const walks=[
 ['After the shower',23,41,'Photograph the rainbow','The light split into seven bands on the brook.','a little picture of the brook',0x69b6d0],
 ['Firefly gathering',8,72,'Wait for the last light','The lights settled on the reeds, one by one.','a jar of paper fireflies',0xf1ce58],
 ['Night market',43,73,'Sample a honey cake','The last stall smelled of toasted rice.','a striped stall pennant',0xf67f41],
 ['Winter migration',-55,-50,'Sketch the hoofprints','The smallest tracks led all the way to the lookout.','a sketch of the stag',0x90d3fa],
 ['Lost kit',-61,65,'Follow the little calls','Two sets of ears rose over the ferns.','a drawing of the family',0xe3914a],
 ['Windfall harvest',-33,59,'Search under fallen leaves','A seedling had taken root inside an acorn cap.','a pressed leaf',0x9cb942],
 ['Meteor pond',56,-75,'Trace the constellation','One star lingered on the water.','a folded star chart',0x9990e7],
 ['Picnic beneath the trees',-49,59,'Share a lunch','We left the blanket out until dusk.','a square of picnic cloth',0xde655a],
 ['The travelling craftsman',48,66,'Try the visitor’s pattern','We took turns weaving the border.','a braided sample',0xe0bb61],
 ['The mist train',-70,44,'Listen for a bell','It rang twice, then the fog closed in.','a hand-drawn timetable',0x78ab90],
 ['Midnight bloom',-70,-52,'Press a fallen petal','The petals shone even with our eyes closed.','a moonflower print',0xe8a9e5],
 ['Brook fishing',26,39,'Land the catch','You watched the line while I followed the ripple.','a little fish sketch',0x83c7ed],
 ['Supper for two',44,72,'Cook together','We made our own supper beside the market.','a recipe card',0xd88043],
 ['The missing keepsake',-28,48,'Mend the clasp','A scrap of thread led us to the missing locket.','the mended locket',0xffbb63],
 ['A little colour',-14,89,'Choose the accent','We tried colours beside the cottage lane.','a paint swatch',0x9ed295],
 ['Expedition partners',77,30,'Mark the route','We reached the old orchard landing together.','a stamped trail map',0x61bcb9],
 ['Festival lanterns',-10,85,'Light a lantern','We carried our paper lantern under the village gate.','a folded lantern',0xffaa49],
 ['Sunset by the bridge',23,41,'Frame a portrait','The last light made a golden line across the water.','a sunset sketch',0xea8052]
]

const firstSteps=['Find the mushroom ring','Wait for the lights','Browse the paper stalls','Inspect the split prints','Listen for the kit','Shake the low branch','Find the reflected star','Lay out a blanket','Choose a thread','Read the old ticket','Trace the silver stem','Point out a ripple','Choose ingredients','Examine the broken clasp','View the swatches','Check the trail sign','Fold the paper','Sit beside the brook']
const instructions=[
 'Follow the cap mushrooms to the colour on the water.',
 'Let the lights settle while standing still, then follow them to the clearing.',
 'The vendor offers a patterned awning or a warm snack. The catalogue stays open after your visit.',
 'The split marks belong to a stag. Follow the prints to the lookout.',
 'Two high calls and a low one come from the ferns. Echo them to bring the family out.',
 'Search the rustling leaves. Three showers and a windfall give one berry bed an extra fruit.',
 'Join the reflected stars in order, from the reed to the moon and back to the island.',
 'Share food you made together or bring your own. The blanket stays until evening.',
 'Copy the pattern on the travelling loom. Gold, fern, gold.',
 'The train answers two short rings. Listen for the bell or watch the lamps.',
 'The silver stem still catches the light by day. Press a petal to reveal what it marks.',
 'Take turns watching. Reel in when the float crosses the gold band.',
 'Pick a dish and bring the ingredients to the second stop. Change the recipe there if you need to.',
 'Look for matching threads near the path. The second clue reveals the clasp.',
 'Preview the wall paint together. Only the colour you approve will change.',
 'Follow the blue flags to the landing. This outing leaves expedition records alone.',
 'Pick a paper shape, then follow the lanterns towards the village.',
 'Take a seat for the last light. Keep a portrait or leave the spot as you found it.'
]
const patterns={4:['High','High','Low'],6:['Reed','Moon','Island'],8:['Gold','Fern','Gold'],9:['Ring','Ring']}
const paints=[0xffe2a4,0xb5cfa5,0xe6a08c,0x99bed2]
const colours=['Buttermilk','Sage','Rose clay','Rain blue']
const places=['Willow Brook','Firefly clearing','Lantern market','Winter lookout','Fox hollow','Clover Hill','Meteor pond','Fernwood picnic','Weavers’ row','Forest railway','Petal Grove','Willow Brook','Market kitchen','Hill orchard','Village lane','Orchard landing','Village gate','Willow Brook']
const fresh=()=>({seen:0,delay:0,offer:-1,friend:-1,stage:0,wet:false,memory:people.map(()=>-1),visits:0})
const fill=n=>people.map(()=>n)
const defaults=()=>({lines:fill(0),prints:fill(null),history:people.map(()=>[]),follow:0,choice:-1,step:0,
 meals:fill(-1),trips:fill(0),souvenirs:fill(0),responses:fill(-1),rains:0,bonus:false,market:0,diary:[],picnic:-1,picnicLot:-1,bench:-1})
const has=(i,k)=>!!(i&1<<k)
const entry=n=>Number.isInteger(n)&&n>=-1&&n<walks.length
const selection=n=>Number.isInteger(n)&&n>=-1&&n<6
const mask=n=>whole(n,(1<<walks.length)-1)
const validBook=b=>listOf(b.lines,6,n=>whole(n))&&listOf(b.prints,6,validPrint)&&validHistory(b.history)&&whole(b.follow,63)&&selection(b.choice)&&whole(b.step,3)&&
 listOf(b.meals,6,n=>selection(n)&&n<=2)&&listOf(b.trips,6,mask)&&listOf(b.souvenirs,6,mask)&&listOf(b.responses,6,selection)&&
 whole(b.rains,3)&&typeof b.bonus==='boolean'&&whole(b.market,3)&&Number.isInteger(b.picnic)&&b.picnic>=-1&&b.picnic<=1e9&&[b.bench,b.picnicLot].every(i=>Number.isInteger(i)&&i>=-1&&i<35)&&
 Array.isArray(b.diary)&&b.diary.length<=36&&b.diary.every(e=>e&&whole(e.who,5)&&whole(e.what,walks.length-1)&&selection(e.answer)&&whole(e.day,1e9)&&whole(e.season,3)&&(e.lot===undefined||whole(e.lot,34)))
export const validPrint=p=>p===null||typeof p==='string'&&p.length<=26000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p)
const validRoute=s=>{
 const choice=s.choice??-1,step=s.step??0
 if(!s.stage)return choice===-1&&step===0
 if(s.delay||step>=(patterns[s.offer]?.length??1))return false
 if(s.stage===1)return choice===-1&&!step
 if(s.offer===14)return whole(choice,3)
 if(s.offer===12||s.offer===16)return whole(choice,2)
 return s.offer!==13||choice===1
}
const valid=s=>!!s&&validRoute(s)&&mask(s.seen)&&whole(s.visits)&&Number.isFinite(s.delay)&&s.delay>=0&&s.delay<=90&&
 typeof s.wet==='boolean'&&entry(s.offer)&&selection(s.friend)&&whole(s.stage,2)&&listOf(s.memory,6,entry)&&
 (s.offer<0?s.friend===-1&&!s.stage:s.friend>=0)&&validBook({...defaults(),...s})
export const walksFeature={key:'walks',fresh,valid,create(t,s){
 const {g,v}=t
 for(const [key,value] of Object.entries(defaults()))s[key]??=value
 // The fishing and portrait stops belong on the bank, even where the
 // usual outdoor approach accepts a shallow ford.
 function station(title,x,z){
  const q=spot(t,x,z,'walks:meet',title,2)
  if(q.y>=.4&&g.terrain.floor(q.x-1.9,q.z)>.22)return q
  for(let j=1;j<210;j++){
   const a=2.4*j,d=.51*Math.sqrt(j),p=v.safe(x+d*Math.cos(a),z+d*Math.sin(a),2,1)
   if(p&&p.y>=.4&&g.terrain.floor(p.x-1.9,p.z)>.22)return {...q,x:p.x,y:p.y,z:p.z}
  }
  return q
 }
 const sites=walks.map(([title,x,z])=>[station(title,x,z),station(title,x+5,z-4)])
 const seat=i=>{
  if(i<0||t.s.plots[i]?.kind!=='seat')return null
  const {x,z,label}=lots[i]
  const u=x+villageOrigin.x,w=z+villageOrigin.z+2.87
  return {x:u,y:g.terrain.floor(u,w),z:w,name:'Picnic bench · '+label,key:'field:walks:meet',lot:i}
 }
 const target=()=>s.stage===2&&seat(s.bench)||sites[s.offer]?.[s.stage===2?1:0]
 const eligible=()=>v.step()?[]:people.filter(p=>v.done(p.i)&&t.neighbours.home(p.i)>=0)
 const resident=()=>{const choices=eligible();return choices.length?choices[s.visits%choices.length].i:-1}
 const outside=()=>s.stage&&target()&&!v.step()&&(!v.zone||v.zone==='village'&&target().lot!==undefined)&&!g.inside&&!v.flight?closest(g,[target()],3):null
 const hour=()=>g.clock?.time??g.clock?.hour??8
 const day=()=>Math.floor(g.clock?.date??0)
 const print=i=>!!s.prints[i]
 function memory(i){
  const k=s.memory[i]
  if(!walks[k])return ''
  const answer=s.responses[i]
  if(k===12&&dishes[answer])return 'We cooked '+dishes[answer].toLowerCase()+' together. I copied down our recipe.'
  if(k===14)return answer<0?'We decided to keep the original wall colour.':'The '+colours[answer].toLowerCase()+' walls remind me of our walk.'
  if(k===7&&dishes[answer])return 'We shared '+dishes[answer].toLowerCase()+' under the trees.'
  if(k===15&&has(s.trips[i],16))return 'Our lantern from the festival would light the whole landing. Let’s take it on our next expedition.'
  if(k===16&&has(s.trips[i],15))return 'I could see the orchard landing we visited from the lantern gate.'
  if(k===0&&answer===1)return 'We gathered a little rainbow dye beside the brook.'
  if(k===17&&answer===0&&print(i))return 'I kept our bridge portrait. The light was honey gold.'
  return walks[k][4]+' I kept '+walks[k][5]+'.'
 }
 function greeting(i){
  const active=s.friend===i&&s.offer>=0
  const meet=target()?.lot!==undefined?target().name:places[s.offer]
  const meeting=active?(i===1?'A long sleeve points towards ':'Let’s meet at ')+meet+'. '+(s.stage===2?instructions[s.offer]:firstSteps[s.offer]+'.'):''
  const recall=i===1&&memory(i)?'A page falls open at the sketch of '+places[s.memory[i]]+'. The mask tilts towards you.':memory(i)
  return converse(t,i,recall,meeting)
 }
 let quiet=0,cast=null,signal=-1,poseUntil=0
 const clear=()=>{
  s.stage=0;s.offer=s.friend=s.choice=s.bench=-1;s.step=0;s.delay=90
  quiet=0;cast=null;signal=-1;g.walkSeat=null
 }
 function release(){
  if(s.offer<0)return false
  clear()
  if(t.s.guardian.trail==='walk')t.guardian.clear()
  t.social.tick();t.save();return true
 }
 function offer(i){
  if(!whole(i,walks.length-1)||s.delay||s.stage||s.offer>=0||resident()===-1)return false
  s.offer=i;s.friend=resident();s.choice=-1;s.step=0;t.save();return true
 }
 const freeBench=()=>t.s.plots.findIndex((p,j)=>p?.kind==='seat'&&s.picnicLot!==j&&!t.residents.some(a=>{
  const q=a.position
  return Math.hypot(q.x-lots[j].x,q.z-lots[j].z)<3.2
 }))
 function tick(dt){
  if(g.panel||dt<=0)return
  if(g.walkSeat&&(!outside()||g.speed>.1||!g.grounded||s.offer!==17))g.walkSeat=null
  if(s.offer>=0&&t.neighbours.home(s.friend)<0){release();return}
  if(s.picnic>=0&&(day()>s.picnic||hour()>=18&&day()===s.picnic)){s.picnic=s.picnicLot=-1;v.save()}
  if(g.clock?.date!==undefined){
   if(g.rain>.3&&!s.wet){s.wet=true;t.v.save()}
   if(s.wet&&g.rain<.08){
    s.wet=false;s.rains=Math.min(3,s.rains+1);v.save()
    if(!v.zone&&!g.inside&&!v.flight&&offer(0)){g.message(people[s.friend].name+' found a mushroom ring · Walks',5);return}
   }
  }
  if(s.delay){
   const last=Math.ceil(s.delay/10)
   s.delay=Math.max(0,s.delay-dt)
   if(last!==Math.ceil(s.delay/10))v.save()
   return
  }
  if(s.stage){
   cast=null
   if(!outside()){quiet=0;signal=-1;return}
   if(s.offer===1){
    const was=quiet
    quiet=g.speed<1?Math.min(3,quiet+dt):0
    if(was<1.5&&quiet>=1.5)g.message('The lights have gathered · Walks',3)
   }
   if(s.offer===4||s.offer===9){
    const beat=Math.floor(g.time*1.6)%6
    if(beat!==signal&&beat<patterns[s.offer].length)g.chapterCue?.('bell',s.offer===4&&beat<2?2:0)
    signal=beat
   }
   return
  }
  if(g.clock?.date===undefined||s.offer>=0||g.inside||v.zone||v.flight||v.step()||!t.homes().length)return
  const season=g.options.season
  const possible=[season===1&&g.mode===1?1:-1,season===2?3:-1,g.mode===2?2:-1,
   g.mode===1?17:-1,4,season===0||s.rains>=3?5:-1,g.mode===2?6:-1,7,8,9,10]
  const i=possible.find(k=>k>=0&&!has(s.seen,k)&&closest(g,[sites[k][0]],15))
  if(i!==undefined&&offer(i))g.message(people[s.friend].name+' · '+walks[i][0]+' · Walks',5)
 }
 function accept(){
  if(s.stage||s.offer<0||!eligible().some(p=>p.i===s.friend))return false
  s.stage=1
  if([7,8].includes(s.offer))s.bench=freeBench()
  t.social.tick();t.save();return true
 }
 function remember(i,k,answer,lot=target()?.lot){
  s.memory[i]=k;s.seen|=1<<k;s.trips[i]|=1<<k;s.follow|=1<<i;s.responses[i]=answer
  s.diary.unshift({who:i,what:k,answer,lot,day:day(),season:g.options?.season??0})
  s.diary.length=Math.min(36,s.diary.length)
 }
 function serve(i,k,lot=t.s.plots.findIndex(p=>p?.kind==='cafe')){
  if(v.zone!=='village'||!whole(lot,34)||t.s.plots[lot]?.kind!=='cafe'||!whole(k,2)||
   !eligible().some(p=>p.i===i)||t.social.away(i)||!t.farmstead.cook(k))return false
  remember(i,12,k,lot);s.meals[i]=k;t.save();return true
 }
 function savePhoto(i){
  if(g.walkPhoto)try{const p=g.walkPhoto();if(p&&validPrint(p))s.prints[i]=p}catch{/* Keep the sketch when the canvas is unavailable. */}
 }
 function finish(answer=-1,cost={},reward={}){
  if(!selection(answer)||!outside()||s.stage!==2||v.missing(cost)||!v.roomFor(cost,reward))return false
  const i=s.friend,k=s.offer
  remember(i,k,answer)
  s.souvenirs[i]|=1<<k
  s.visits=Math.min(999999,s.visits+1)
  t.notice=memory(i)+' Visit '+people[i].name+' at home.'
  // Record completion before the economy performs its first durable write.
  clear();v.pay(cost,reward)
  if(t.s.guardian.trail==='walk')t.guardian.clear()
  t.social.tick();t.save();return true
 }
 function share(action='photo',n=-1,now=performance.now()){
  if(!selection(n)||!outside()||t.neighbours.home(s.friend)<0)return false
  const k=s.offer,i=s.friend
  if(s.stage===1){
   if(k===1&&quiet<1.5){t.notice='Stand still by the reeds for a moment.';return false}
   if([12,14,16].includes(k)&&!whole(n,k===14?3:2))return false
   if(k===13&&n!==1){t.notice='The clasp caught a green thread. Look for its match.';return false}
   s.choice=n;s.stage=2;s.step=0;quiet=0;cast=null;t.social.tick();t.save();return true
  }
  if(s.stage!==2)return false
  if(patterns[k]){
   const seq=patterns[k]
   if(action!=='pattern'||!seq.includes(actionNames[k][n]))return false
   if(seq[s.step]!==actionNames[k][n]){s.step=0;t.notice='Listen or look again. Try from the start.';t.save();return false}
   s.step++
   if(s.step<seq.length){t.save();return true}
   if(k===8)s.market|=2
   return finish()
  }
  switch(k){
   case 0:
    if(action==='dye')return finish(1,{},{cloth:1})
    if(action!=='photo')return false
    savePhoto(i);return finish(0)
   case 1:
    if(quiet<1.5){t.notice='Let the lights gather while you stand still.';return false}
    poseUntil=g.time+4;g.groupPhoto=4;return finish()
   case 2:
    if(action==='awning'&&!has(s.market,0)){
     if(v.count('coin')<2)return false
     s.market|=1;return finish(0,{coin:2})
    }
    if(action==='snack')return finish(1,{coin:1},{meal:1})
    return action==='catalogue'&&finish(2)
   case 3:case 17:
    if(action==='photo')savePhoto(i)
    else if(action!=='sketch')return false
    return finish(action==='photo'?0:1)
   case 5:
    if(s.rains>=3&&!s.bonus){s.bonus=true;s.rains=0}
    return finish()
   case 7:{
    const dish=s.meals[i]
    if(dish>=0){s.meals[i]=-1}
    else if(action==='bring'&&!v.count('meal'))return false
    s.picnicLot=s.bench;s.picnic=Math.min(1e9,day()+Number(hour()>=18))
    return finish(dish,dish<0&&action==='bring'?{meal:1}:{})
   }
   case 10:return finish()
   case 11:{
    if(action==='cast'){cast=now;return true}
    const start=cast;cast=null
    if(action!=='reel'||start===null||!t.farmstead.reel(now,start)){t.notice='The ripple slipped away. Cast again when ready.';return false}
    return finish()
   }
   case 12:
    if(!whole(n,2)||!t.farmstead.cook(n)){t.notice='Choose a substitute or wait for the current boost to end.';return false}
    s.meals[i]=n;return finish(n)
   case 13:
    if(n!==2){t.notice='Look for the little crescent sewn into the hem.';return false}
    return finish()
   case 14:{
    if(action==='keep')return finish(-1)
    if(!whole(n,3)||n!==s.choice)return false
    const p=t.s.plots[t.neighbours.home(i)]
    p.room??={style:[0,0,0]};p.room.style[0]=n;return finish(n)
   }
   case 15:
    if(n!==1){t.notice='The sign points toward the boat at the landing.';return false}
    return finish(n)
   case 16:
    if(n!==s.choice){t.notice='Choose the same paper shape you folded.';return false}
    return finish(n)
  }
  return false
 }
 const actionNames={4:['High','Low'],6:['Moon','Island','Reed'],8:['Fern','Gold'],9:['Ring']}
 function page({row,btn,primary,card,visit,button,close},op,arg,choice){
  if(op==='choose')offer(Number(arg))
  if(op==='friend'&&!s.stage&&s.offer>=0&&eligible().some(p=>p.i===+arg)){s.friend=+arg;t.save()}
  if(op==='accept')accept()
  if(op==='wait'){close();return}
  if(op==='sit'&&s.offer===17&&s.stage===2&&outside()){
   const q=target()
   g.walkSeat={x:q.x+1.32,y:q.y+.57,z:q.z}
   g.message('Seated · Open Walks for a photo or walk to stand.')
   close();return
  }
  if(op==='stop')release()
  if(op==='home'&&whole(+arg,5)&&s.offer<0){
   const lot=t.neighbours.home(+arg)
   if(lot>=0&&(v.zone==='village'||t.enter())&&t.dwelling.enter(lot)){close();return}
  }
  if(op==='go'&&s.stage&&!v.step()){
   const dest=target()
   if(dest.lot===undefined){if(visit(dest))return}
   else if(v.zone==='village'||t.enter()){
    t.approach(dest.lot);t.route.goLocal();t.guardian.clear();close();return
   }
  }
  if(op==='share')share(arg,choice===undefined?-1:+choice)
  if(op!=='share'||arg!=='cast')cast=null
  const shape=['Crane','Star','Lotus']
  const trade=()=>row(btn('buy:awning',has(s.market,0)?'Awning owned':'Awning · 2 coins',has(s.market,0)||v.count('coin')<2),btn('buy:snack','Snack · 1 coin',!v.count('coin')))
  if(op==='buy'&&has(s.seen,2)){
   if(arg==='awning'&&!has(s.market,0)&&v.count('coin')>=2){s.market|=1;v.pay({coin:2})}
   if(arg==='snack'&&v.pay({coin:1},{meal:1}))t.notice='One meal packed for a picnic.'
  }
  if(op==='trim'&&whole(+choice,1)&&has(s.market,+choice)){
   const p=t.s.plots[arg]
   if(p?.kind==='home'){
    const old=p.trim||'111'
    p.trim=old[0]+(+choice===0?'2':'3')+old[2];t.notice='Porch decorated at '+lots[arg].label+'.';t.save()
   }
  }
  if(op==='erase'&&whole(+arg,5)){s.prints[arg]=null;t.save()}
  if(op==='pose'&&has(s.seen,1)){
   poseUntil=g.time+6;g.groupPhoto=6;g.cheer=1.85;g.wave=.0001;g.heading=-g.aim;g.zoom=7.6;g.pitch=.066
   close();return
  }
  if(op==='diary'||op==='erase'){
   const seasons=['Autumn','Summer','Winter','Spring']
   return card('Shared diary','The last 36 visits, newest first.',row(btn('list','Back to walks')))+
    people.map(({i,name})=>print(i)?card(name+' · Cottage print','<img alt="Our walk" width="160" src="'+s.prints[i]+'">',row(btn('erase:'+i,'Remove print'))):'').join('')+
    s.diary.map(e=>card(people[e.who].name+' · '+walks[e.what][0],seasons[e.season]+' · Day '+(e.day+1)+' · '+(e.lot===undefined?places[e.what]:(e.what===12?'Village café':'Picnic bench')+' '+lots[e.lot].label)+
     '<br>'+walks[e.what][4]+(e.what===12&&dishes[e.answer]?' '+dishes[e.answer]+'.':e.what===16?' '+shape[e.answer]+'.':''))).join('')
  }
  const latest=s.diary[0]
  const records=row(btn('diary','Shared diary · '+s.diary.length),has(s.seen,1)?btn('pose','Firefly pose'):'',
   has(s.seen,10)?button('seasons:enter:0','Follow the flower',!t.s.guardian.bloom):'',has(s.seen,9)?button('seasons:enter:4','Visit the railway'):'')
  if(s.offer<0){
   const off=!!s.delay||resident()===-1
   const list=(a,b)=>row(...walks.slice(a,b).map(([name],i)=>btn('choose:'+(a+i),(has(s.seen,i+a)?'✓ ':'')+name,off)))
   return card('Take a short walk',s.delay?'Let your friends rest for '+Math.ceil(s.delay)+'s of play.':off?'Finish your current story trail and invite a friend to a cottage.':'Pick a route and a friend. You can come back at any time.',records)+
    (s.delay&&latest&&t.neighbours.home(latest.who)>=0?row(btn('home:'+latest.who,'Visit '+people[latest.who].name+' at home'),btn('wait','Later')):'')+
    (s.bonus?'<p>Windfall · An extra fruit is waiting in your next berry harvest.</p>':'')+
    card('With a friend','Choose a meeting place together.',list(11,18))+
    card('Local encounters','Look for clues in the valley or revisit a trail in any light.',list(0,11))+
    (has(s.seen,2)?card('Night market catalogue',v.count('coin')+' coins',trade()):'')+
    (s.market?card('Porch patterns','Apply a finish to a cottage. Your roof and garden will stay as they are.',row(...t.s.plots.flatMap((p,i)=>p?.kind==='home'?
     ['Striped awning','Woven garland'].map((name,j)=>has(s.market,j)?btn('trim:'+i+':'+j,lots[i].label+' · '+name):''):[]))):'')
  }
  const k=s.offer,i=s.friend,first=s.stage===1,here=outside()
  const choices=(names,action='choose')=>row(...names.map((label,n)=>btn('share:'+action+':'+n,label)))
  const swatch=n=>'<span style="color:#'+paints[n].toString(16)+'">■</span> '+colours[n]
  const recipes=()=>{
   const f=t.s.farmstead,stock=[v.count('fruit'),v.count('fish'),f.harvest.reduce((a,b)=>a+b,0)]
   return row(...dishes.map((d,j)=>btn('share:choose:'+j,d+' · '+['fruit','fish','crop'][j]+' × '+stock[j]+(f.buffs[j]?' · '+Math.ceil(f.buffs[j])+'s':''),!first&&(!stock[j]||!!f.buffs[j]))))
  }
  function actions(){
   if(k===1&&quiet<1.5)return row(primary('wait','Wait quietly by the lights'))
   if(first){
    if(k===12)return recipes()
    if(k===13)return choices(['Blue thread','Green thread','Red thread'])
    if(k===14)return choices(colours.map((_,j)=>swatch(j)))
    if(k===16)return choices(shape)
    return row(primary('share',firstSteps[k]))
   }
   if(patterns[k])return '<p>Step '+(s.step+1)+' of '+patterns[k].length+' · '+patterns[k].join(' → ')+'</p>'+choices(actionNames[k],'pattern')
   switch(k){
    case 0:return row(primary('share','Keep a cottage photo'),btn('share:dye','Gather dye · +1 cloth'))
    case 2:return row(btn('share:awning','Patterned awning · 2 coins',has(s.market,0)||v.count('coin')<2),btn('share:snack','Snack · 1 coin',!v.count('coin')),btn('share:catalogue','Keep the catalogue'))
    case 3:case 17:return row(k===17&&!g.walkSeat?btn('sit','Sit for the portrait'):'',primary('share','Keep a cottage photo'),btn('share:sketch','Keep a sketch only'))
    case 7:return s.meals[i]>=0?row(primary('share','Share '+dishes[s.meals[i]])):row(primary('share:bring','Bring a meal',!v.count('meal')),btn('share','Share wild berries'))
    case 11:return cast===null?row(primary('share:cast','Cast line')):'<div class="v-cast '+(t.farmstead.broad()?'wide':'')+'"><b></b></div>'+row(primary('share:reel','Reel in'))
    case 12:return '<p>Planned · '+dishes[s.choice]+'. Pick any available dish.</p>'+recipes()
    case 13:return choices(['Round button','Brass key','Crescent clasp'])
    case 14:return '<p style="border-left:1.5em solid #'+paints[s.choice].toString(16)+'"> '+colours[s.choice]+' walls</p>'+row(primary('share:apply:'+s.choice,'Apply to cottage'),btn('share:keep','Keep the current walls'))
    case 15:return choices(['Climb uphill','Follow the boat','Cross the bridge'])
    case 16:return choices(shape)
    default:return row(primary('share',walks[k][3]))
   }
  }
  const dest=target()
  const clue=k===13?'The clasp snagged on the way to '+t.neighbours.at(i).visit+'. Look for green thread, then the crescent clasp.':
   k===14?people[i].name+' suggests '+colours[(i+1)%4].toLowerCase()+'. '+instructions[k]:
   k===16&&!first&&s.stage?'You folded a '+shape[s.choice].toLowerCase()+'. '+instructions[k]:instructions[k]
  const body=v.step()?'':!s.stage?row(...eligible().map(p=>btn('friend:'+p.i,p.name,p.i===i)))+row(primary('accept','Accept walk')):
   here?actions():row(button('guardian:pin:walk','Follow trail'),primary('go','Resume here'))
  return card(walks[k][0]+' · '+people[i].name,v.step()?'Resume after your story trail.':
   (dest.lot!==undefined?dest.name:places[k])+' · '+(!s.stage?'Shall we walk together?':first?firstSteps[k]+' · First stop':'Last stop')+'<br>'+clue,
   body+row(btn('stop',s.stage?'End walk':'Later')))+records
 }
 const activity={get quiet(){return quiet},get signal(){return signal},get poseUntil(){return poseUntil}}
 const art=scene=>walkArt(scene,t,{sites,target,seat,walks,patterns,paints,activity})
 return {id:'walks',label:'Walks',page,tick,offer,accept,share,release,target,outside,art,memory,greeting,serve,get reserved(){return s.stage&&!v.step()?s.friend:-1}}
}}
