import * as T from 'three'
import {people} from './stories.js'
import {assembly} from './magic.js'
import {distance} from './land.js'
import {spot,whole,closest,listOf} from './wildlife.js'

const meetings=[
 ['Fish the brook',23,41,'Watch the ripples','fish'],
 ['Flower walk',-70,-52,'Press a flower','flower'],
 ['Market morning',43,73,'Wrap a parcel','cloth'],
 ['Forest picnic',-49,59,'Share lunch','meal'],
 ['Embers after dark',-20,40,'Toast fruit','tea'],
 ['Rain shelter',79,56,'Trade rainy-day stories','herb'],
 ['Hearth supper',-8,-5,'Toast a marshmallow','meal']
]
const fresh=()=>({shared:-1,visits:0,hearth:0,memory:Array(17).fill(0),bonds:Array(16).fill(0)})
const valid=s=>!!s&&(s.shared===-1||whole(s.shared,1e9))&&whole(s.visits)&&(s.hearth===undefined||whole(s.hearth,5))&&(s.memory===undefined||listOf(s.memory,17,n=>whole(n,7)))&&listOf(s.bonds,16,n=>whole(n,5))
export const social={key:'social',fresh,valid,create(t,s){
 const {g,v}=t
 s.memory??=Array(17).fill(0);s.hearth??=0
 const departed=new Map()
 const away=j=>!!current?.ids.includes(j)&&(current.walk||!(s.shared===current.round&&(v.zone==='village'||v.zone==='dwelling')))
 const atHome=j=>away(j)?0:Math.min(1,Math.max(0,(g.time-(departed.get(j)??-5))*1.31))
 const resting=()=>t.s.walks?.delay>0?t.s.walks.diary?.[0]?.who:-1
 const fireside=()=>g.mode===2&&v.done(4)&&v.done(5)&&!(resting()>=4)
 const level=k=>k===16?s.hearth:s.bonds[k]
 const recall=['Remember chasing that last ripple?','That pressed flower is still in my book.','I kept the ribbon from our parcel.','We should bring that picnic blanket again.','The smoke smelled of apples.','I still hear the rain on that roof.','That last marshmallow did get a little crispy.']
 const sites=meetings.map(([name,x,z],i)=>i===6?v.points.castleGate:spot(t,x,z,'social:meet',name,2.55))
 const round=()=>Math.floor(t.s.wildlife.time/100)-(t.guardian?.grace('friends')?1:0)
 let current=null,last=-1
 function tick(){
  const now=round(),i=fireside()?6:g.rain>.22?5:g.mode===2?4:now%4
  const available=i===6?[4,5]:[0,1,2,3].filter(j=>v.done(j)&&j!==resting())
  const reserved=t.walks?.reserved??-1,walk=reserved>=0?t.walks.target():null
  const code=walk?[reserved,t.s.walks.stage,walk.x,walk.z].join('/'):[now,i,...available].join(':')
  if(last!==code){
   if(!walk&&!current?.walk&&current&&distance(g.p,current.at)<6&&!v.zone&&now===current.round)return
   last=code
   if(current)for(const j of current.ids){
    const q=v.points[v.peopleKeys[j]]
    departed.set(j,g.time)
    Object.assign(q,{x:q.home.x,y:q.home.y,z:q.home.z,outing:false})
   }
   current=null
   if(walk)current={round:now,start:g.time,ids:[reserved],pair:reserved*5,i:0,at:walk,names:people[reserved].name,walk:true}
   else {
   if(!available.length)return
   const j=now%available.length,k=(j+1+Math.floor(now/available.length)%Math.max(1,available.length-1))%available.length
   const ids=[...new Set([available[j],available[k]])].sort((a,b)=>a-b)
   const pair=i===6?16:ids[0]*4+ids.at(-1)
   current={round:now,start:g.time,ids,pair,i,at:sites[i],names:ids.map(n=>people[n].name).join(' & ')}
   if(!g.inside&&!v.zone)g.message(current.names+' invited you · Living world → Friends',4)
   }
  }
  if(!current)return
  const {ids,at}=current
  ids.forEach((j,k)=>{
   if(current.walk&&j>=4)return // castle residents use separate outdoor figures
   const q=v.points[v.peopleKeys[j]],a=t.s.wildlife.time*.52+k*Math.PI
   const x=at.x+(current.walk?-1.88:k?1.21:-1.21)+Math.cos(a)*.24,z=at.z+Math.sin(a)*.4
   q.outing=true
   if(current.i===6){
    if(j===5){q.x=-5.95;q.z=-4.1;q.y=0}
   }else{q.x=x;q.z=z;q.y=g.terrain.floor(x,z)}
  })
 }
 const outside=()=>current&&!current.walk&&current.i!==6&&closest(g,[current.at],3.8)
 const hearth=()=>current?.i===6&&v.zone==='castle'&&distance(v.pos,v.points.calcifer)<3.84
 const together=()=>current?.i===6?hearth():!v.zone&&outside()
 function join(){
  if(current?.walk||g.inside||!together()||s.shared===round()||current.round!==round())return false
  const {pair,i,names}=current
  if(!v.roomFor(null,{[meetings[i][4]]:1,coin:Math.min(5,level(pair)+1)===5?3:1}))return false
  s.shared=round()
  const lastMeeting=s.memory[pair]
  if(pair===16)s.hearth=Math.min(5,s.hearth+1)
  else s.bonds[pair]=Math.min(5,s.bonds[pair]+1)
  s.memory[pair]=i+1
  s.visits=Math.min(999999,s.visits+1)
  v.pay(null,{[meetings[i][4]]:1,coin:level(pair)===5?3:1})
  t.notice=names+' left you a keepsake and '+(level(pair)===5?'three coins.':'a coin.')+(level(pair)>=2&&lastMeeting?' “'+recall[lastMeeting-1]+'”':'')
  g.cheer=1.4;t.skills?.earn(i===0?'fishing':'exploration',5);t.save();return true
 }
 function page({row,card,primary,btn,visit,button},op){
  tick()
  if(current?.walk)return card('A walk with '+current.names,'Your walk will wait while you play.',row(button('walks','Resume walk')))
  if(!current)return card('Meet the neighbours','Finish a story for Chihiro, No-Face, Haku or Sophie. Finish both castle stories for evening suppers. They will invite you out to fish, shop or share a meal.')
  if(op==='go'&&visit(current.i===6?v.points.calcifer:current.at))return
  if(op==='join')join()
  const {names,i,pair}=current,ready=s.shared!==round()
  return card(meetings[i][0]+' with '+names,(i===6?'Meet at the hearth inside the castle. ':'')+'Together '+level(pair)+' / 5 · '+s.visits+' outings. Next · '+meetings[fireside()?6:g.rain>.22?5:g.mode===2?4:(round()+1)%4][0]+' in '+(t.guardian.grace('friends')||Math.ceil(100-t.s.wildlife.time%100))+'s. '+(ready?'Visit the gathering to take part.':'You joined this gathering. Another invitation arrives soon.'),
   row(together()?primary('join',meetings[i][3],!ready):button('guardian:pin:friends','Walk')+primary('go','Join friends')))+
   card('Around the valley','Plans change every 100 seconds of play. Look for the campfire after dark or a shared canopy in the rain. Close friends leave extra coins.')+
   [...s.bonds,s.hearth].map((n,j)=>n?card(j===16?'Calcifer & Howl':[...new Set([people[Math.floor(j/4)].name,people[j%4].name])].join(' & '),'♥'.repeat(n)+(n>=2&&s.memory[j]?' “'+recall[s.memory[j]-1]+'”':'')):'').join('')
 }
 function art(scene){
  const root=new T.Group();scene.add(root)
  const props=meetings.map((_,i)=>{
   const a=assembly()
   if(i===5){
    for(const k of [-1,1])a.cylinder(0x875333,k*2,1.4,0,.068,2.8,.068)
    for(let j=-3;j<=3;j++)a.box(j%2?0xfed78d:0x638a7c,j*.64,2.8,0,.65,.09,3.4)
   }else if(i===4){
    for(let j=0;j<7;j++)a.ball(0x695747,.54*Math.sin(j*.9),.14,.54*Math.cos(j*.9),.22,.21,.22)
    a.ball(0xff7823,0,.48,0,.33,.58,.32);a.ball(0xffdd5e,0,.38,.19,.25,.45,.22)
   }else if(!i){
    a.cylinder(0x825531,0,1.14,0,.036,2.9,.036,-.63)
    a.cylinder(0xb2cecd,.35,.29,0,.24,.52,.24)
   }else{
    a.box(0xb34c44,0,.063,0,1.65,.08,1.3)
    a.box(0xbd8247,0,.26,0,.91,.42,.61)
    for(let j=0;j<7;j++)a.ball(i===1?0xffb9da:0xffac34,Math.sin(j)*.3,.51,Math.cos(j)*.19,.14,.14,.14)
   }
   const mesh=a.done();root.add(mesh);return mesh
  })
  const light=new T.PointLight(0xff9629,3,6);light.position.y=1;root.add(light)
  const scarves=[0,1].map(()=>{const a=assembly(new T.MeshStandardMaterial({vertexColors:true}))
   a.ball(0xffffff,0,0,0,.33,.092,.25);a.box(0xffffff,.14,-.22,.17,.16,.47,.095)
   const o=a.done();root.add(o);return o})
  return ()=>{
   root.visible=!!current&&!current.walk&&current.i!==6&&distance(g.p,current.at)<55
   if(!root.visible)return
   const {at,i,ids}=current
   root.position.copy(at);props.forEach((p,j)=>p.visible=j===i)
   light.visible=i===4;light.intensity=3.5+Math.sin(g.time*6)*.44
   scarves.forEach((o,j)=>{
    const q=v.points[v.peopleKeys[ids[j]]]
    o.visible=!!q&&ids[j]!==1
    if(!o.visible)return
    o.position.set(q.x-at.x,q.y-at.y+1.22,q.z-at.z)
    o.rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
    o.material.color.setHex([0x40aa93,0xe89c39,0xc34449,0xf990bb][g.options.season]||0xbf6464)
   })
  }
 }
 return {id:'social',label:'Friends',page,tick,art,join,outside,hearth,away,atHome,get current(){return current}}
}}
