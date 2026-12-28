import {forecast,draw,validDeck} from './forecast.js'
import * as T from 'three'
import {assembly} from './magic.js'
import {growTime} from './farm.js'
import {distance} from './land.js'
import {creature} from './wildArt.js'
import {whole,closest,spot} from './wildlife.js'
const cycle=[
 ['Firefly migration',8,72,0xdbfa69,'Follow the fireflies','flower'],
 ['Travelling merchant',57,79,0xffaa76,'Trade 2 coins','cloth'],
 ['Lost kit',-61,65,0xf19248,'Guide the kit','herb'],
 ['Meteor shower',56,-75,0x87deff,'Collect a star fragment','star'],
 ['The fog grove',-91,24,0xadc9d8,'Find the next clearing','thread'],
 ['Golden rain',-33,59,0xffcc48,'Bless your berry beds','fruit'],
 ['Lantern parade',-3,89,0xff7831,'Light a lantern','lamp'],
 ['Northern lights',-55,-50,0x75ffcb,'Greet the pale stag','tea']
]
const fresh=()=>({round:0,index:0,stage:0,seen:0,count:0,shift:0,trades:0,held:null})
const valid=s=>!!s&&(s.deck===undefined||validDeck(s.deck))&&(s.replay===undefined||whole(s.replay,7)&&whole(s.replayStage,2))&&whole(s.round,1e9)&&whole(s.index,7)&&whole(s.stage,3)&&whole(s.count)&&whole(s.seen,255)&&whole(s.shift,1e9)&&(s.trades===undefined||whole(s.trades))&&
 (s.paid===undefined||whole(s.paid,s.round))&&(s.held==null||s.held===s.round)
export const events={key:'events',fresh,valid,create(t,s){
 const {g,v}=t
 s.trades??=0
 let changed=-10,ripened=[],prize=''
 const paths=cycle.map(([title,x,z],i)=>[0,1,2].map(j=>spot(t,x+6*j,z-6*j,(i===7?'events:lights':'events:touch'),title)))
 const routes=[paths,...[1,-1].map(sign=>cycle.map(([title,x,z],i)=>[0,1,2].map(j=>spot(t,x+sign*[0,7,11][j],z+[0,4,-3][j],i===7?'events:lights':'events:touch',title))))]
 const index=()=>s.replay??s.index
 const stage=()=>s.replay===undefined?s.stage:s.replayStage
 const path=()=>routes[s.deck?.variant||0][index()]
 const prefer=()=>[g.rain>.2?5:g.mode===2?3:g.mode===1?0:g.options.season===2?7:2,g.p.x>30?1:g.p.x< -30?4:6]
 const seed=()=>Math.floor(Math.random()*4294967296)
 // One extension belongs to one round, independently of the map pin.
 const clock=()=>t.s.wildlife.time
 const deadline=()=>150*(s.round-s.shift+1)
 const scheduled=()=>Math.floor(clock()/150)+s.shift
 const old=t.s.guardian
 if(s.stage===3)s.paid=s.round
 else if(s.held===undefined&&['event','goal6'].includes(old?.trail)&&Math.abs(old.until-deadline()-25)<.001)s.held=s.round
 s.held??=null
 function grace(){
  const left=deadline()+25-clock()
  return s.held===s.round&&s.stage<3&&left>0&&left<=25?Math.ceil(left):0
 }
 function extend(){
  tick()
  if(s.stage<3&&s.round===scheduled())s.held=s.round
 }
 const round=()=>grace()?s.round:Math.max(s.round,scheduled())
 const target=()=>path()[stage()]
 const outside=()=>target()&&closest(g,[target()],3.9)
 const aurora=()=>s.index===7&&g.options.season===2
 const offer=(next=0)=>['cloth','star','fish','tea'][((s.deck?s.trades:Math.floor(s.round/8))+next)%4]
 function tick(){
  if(!s.deck&&g.clock?.date!==undefined){forecast(s,prefer(),seed());v.save()}
  if(round()===s.round||s.replay!==undefined)return
  s.round=round();s.held=null;if(s.deck)draw(s,prefer());else s.index=s.round%8;s.stage=0;changed=-10;ripened=[]
  if(!v.zone&&!g.inside)g.message(cycle[s.index][0]+' · Living world → Events',4)
  v.save()
 }
 function finish(){
  if(!outside()||v.zone||g.inside)return false
  if(s.replay!==undefined){
   if([1,5,7].includes(s.replay)||++s.replayStage===3){
    s.seen|=1<<s.replay;delete s.replay;delete s.replayStage
    t.notice='Recorded for Keeper of the valley. The regular calendar resumes.'
   }
   t.save();return true
  }
  if(s.round!==round()||s.paid===s.round)return false
  const i=s.index
  if(i===1&&v.count('coin')<2){t.notice='Bring two spirit coins.';return false}
  const next=[1,5,7].includes(i)?3:s.stage+1
  const cost=i===1?{coin:2}:null
  const reward=i===1?{[offer()]:2}:{[cycle[i][5]]:1,...(next===3?{coin:3}:{})}
  if(!v.roomFor(cost,reward))return false
  changed=g.time;prize=''
  if(i===1){
   s.trades=Math.min(999999,s.trades+1)
   if(s.trades>=3&&g.wardrobe&&!g.wardrobe.owned.includes('topper')){
    g.wardrobe.owned.push('topper');g.save();prize=' Tiny tycoon hat unlocked in the barber!'
   }
  }
  if(i===5){
   ripened=g.farm.beds.filter(b=>b.crop>=0&&b.age<growTime)
   for(const b of ripened)b.age=growTime
   g.save()
  }
  s.stage=next
  if(s.stage===3){
   s.seen|=1<<i;s.count=Math.min(999999,s.count+1)
   s.paid=s.round;s.held=null
  }
  // The first save containing the reward must also contain its receipt.
  v.pay(cost,reward)
  if(s.stage===3){
   t.notice=i===2?'The kit is home!':i===5?ripened.length+' berry bed'+(ripened.length===1?'':'s')+' just ripened.':i===1?'Trade complete.'+prize:'The valley remembers your visit.'
   t.skills?.earn('exploration',6)
  }else t.notice='Follow the lights to the next stop.'
  t.save();return true
 }
 function page({btn,row,card,visit,primary,button},op,arg){
  tick()
  if(op==='return'){delete s.replay;delete s.replayStage;tick();t.save()}
  if(op==='reserve'&&s.deck&&whole(+arg,7)&&!(s.seen&(1<<arg))&&+arg!==s.index){
   const i=+arg
   if(s.deck.pool.includes(i)&&!s.deck.recent.includes(i)){s.deck.next=i;t.notice='Reserved for the next event.'}
   else {s.replay=i;s.replayStage=0}
   t.save()
  }
  if(s.replay!==undefined){
   if(op==='go'&&visit(target()))return
   if(op==='act')finish()
   if(s.replay!==undefined)return card('Replay · '+cycle[s.replay][0],'For seal credit only. No extra items or coins.',row(outside()?primary('act',cycle[s.replay][4]):primary('go','Visit replay'),btn('return','Return to calendar')))
  }
  if(op==='next'&&s.stage===3){s.shift++;tick();t.save()}
  if(op==='go'&&target()&&visit(target()))return
  if(op==='act')finish()
  const [name,,, ,action,loot]=cycle[s.index],done=s.stage===3
  const hint=s.index===6?'Light three lanterns on the trail. Village residents carry lanterns and gather by the Heart Tree on their next walk.':s.index===1?'Two '+offer()+' for two coins. Next visit · '+offer(1)+'.':s.index===7?'The stag visits in every season. In winter the aurora calls pale wildlife across the valley.':s.index===5?'The rain will ripen all your planted berries.':'Follow the lights. Each stop gives you one '+loot+'.'
  return card(name,done?'Complete. You can call the next event early.':hint+' Next · '+cycle[s.deck?.next??(s.index+1)%8][0]+' in '+(t.guardian.grace('event')||Math.ceil(150-t.s.wildlife.time%150))+'s.',
   row(done?primary('next','Next event'):outside()&&!v.zone?primary('act',action):button('guardian:pin:event','Walk')+primary('go','Find event')))+
   (s.index===1?card('Merchant stamp card',s.trades+' trades · '+(g.wardrobe?.owned.includes('topper')?'Tiny tycoon hat owned.':'Three trades earn the Tiny tycoon hat.')+' Next offer · two '+offer(1)+'.'):'')+
   card('Valley calendar · '+s.count+' complete',cycle.map(([n],i)=>((s.seen>>i)&1?'✓ ':'○ ')+n).join('  ·  ')+'. Every event returns.',row(...cycle.map(([n],i)=>s.deck&&s.index!==i&&!(s.seen&(1<<i))?btn('reserve:'+i,(s.deck.pool.includes(i)&&!s.deck.recent.includes(i)?'Reserve · ':'Replay · ')+n):'')))
 }
 function art(scene){
  const root=new T.Group();scene.add(root)
  const shine=new T.MeshBasicMaterial(),dot=new T.SphereGeometry(.084,6,5)
  const motes=Array.from({length:36},()=>{const mesh=new T.Mesh(dot,shine);root.add(mesh);return mesh})
  const props=cycle.map(([, , ,color],i)=>{
   const a=assembly()
   if(i===1){
    // A travelling badger in a straw hat behind the counter.
    a.ball(0x405866,0,1.08,-.64,.43,.61,.31)
    a.ball(0xefe2bb,0,1.75,-.62,.42,.41,.38)
    for(const k of [-1,1]){
     a.ball(0x3a2e33,k*.19,1.75,-.32,.102,.16,.067,0,0,-k*.25)
     a.ball(0xffefbb,k*.19,1.78,-.26,.027,.027,.024)
    }
    a.ball(0x432c28,0,1.58,-.23,.088,.059,.064)
    a.cylinder(0xefbd6e,0,2.16,-.59,.13,.32,.71)
    a.box(0x895431,0,.53,0,2.65,1.04,1.26)
    for(const side of [-1,1])a.cylinder(0x865231,side*1.16,1.6,0,.069,2.1,.069)
    for(let j=-3;j<=3;j++){
     a.box(j%2?0xc6413a:0xffdbac,.39*j,2.55,0,.39,.14,1.93,.19)
     a.ball(j%2?0xed8950:0x84ae48,.29*j,1.21,.21,.16,.16,.16)
    }
   }else if(i===4){
    for(let j=0;j<6;j++){const x=Math.cos(j)*4,z=Math.sin(j)*4
     a.cylinder(0x64533b,x,1,z,.31,5,.31);a.ball(0x428779,x,4,z,1.85,2.41,1.64)}
   }else if(i===3){
    a.add(new T.IcosahedronGeometry(),0x62bde7,0,.84,0,.54,.78,.54,.14,.3,.45)
    for(let k=0;k<6;k++)a.ball(0x493d56,Math.sin(k)*.67,.1,Math.cos(k)*.67,.36,.19,.33)
   }else if(i!==2&&i!==7){
    for(let j=-1;j<=1;j++)a.add(new T.OctahedronGeometry(),color,j*.31,.48,.1,.26,.75-Math.abs(j)*.32,.28,0,0,-j*.54)
   }
   const m=i===2?creature(1):i===7?creature(0,true):a.done()
   if(i===4){
    // Keep the forest apparitions translucent even when the camera passes through them.
    m.material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.16,depthWrite:false})
    m.castShadow=m.receiveShadow=false
   }
   root.add(m);return m
  })
  props[2].scale.setScalar(.64)
  const parent=creature(1);parent.scale.setScalar(1.16);root.add(parent)
  const dancers=[0,1,2,5].map((k,j)=>{
   const animal=creature(k),b=assembly()
   b.cylinder(0x613723,.42,.84,.46,.027,1.36,.027)
   b.ball(j%2?0xff9238:0xffdc52,.42,1.34,.46,.18,.25,.18)
   b.cylinder(0x5d3123,.42,1.6,.46,.15,.062,.15)
   animal.add(b.done());root.add(animal);return animal
  })
  const veil=new T.Group();root.add(veil)
  for(let j=0;j<50;j++){
   const beam=new T.Mesh(new T.PlaneGeometry(2.7,1),new T.MeshBasicMaterial({color:j%5?0x40ffcb:0x77afff,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,fog:false}))
   veil.add(beam)
  }
  const trail=Array.from({length:12},()=>{const b=new T.Mesh(new T.SphereGeometry(.091,5,4),shine.clone());scene.add(b);return b})
  let prev=-1
  return ()=>{
   const u=g.time,i=index(),elapsed=u-changed,done=stage()===3
   const q=target()||(done&&[2,5,6].includes(i)&&elapsed<8?path()[i===5?0:2]:null)
   const prevPoint=path()[stage()-1],progress=Math.min(1,Math.max(0,elapsed/3.4))
   const walk=t.walks?.reserved>=0&&t.walks.target()
   root.visible=!!q&&(!walk||distance(q,walk)>6)&&distance(g.p,q)<([4,7,5].includes(i)?200:85)
   trail.forEach((p,j)=>{
    p.visible=root.visible&&!!stage()&&!done
    if(!p.visible)return
    const f=(j+.5+.25*Math.sin(u*2+j))/12,x=prevPoint.x+(q.x-prevPoint.x)*f,z=prevPoint.z+(q.z-prevPoint.z)*f
    p.material.transparent=true;p.material.color.setHex(cycle[i][3])
    p.material.opacity=Math.min(1,Math.max(.07,(distance(g.p,q)-(1-f)*distance(prevPoint,q)+2)/2))
    p.position.set(x,g.terrain.floor(x,z)+.63+.24*Math.sin(j+u),z)
   })
   if(!root.visible)return
   root.position.copy(q)
   parent.visible=i===2&&s.stage>=2;parent.position.set(1.24,0,0);parent.rotation.y=-1.57
   if(i===2){
    const f=prevPoint&&!done?1-progress:0
    const x=f?(prevPoint.x-q.x)*f:0,z=f?(prevPoint.z-q.z)*f:0
    props[2].position.set(x+(done?.49:0),g.terrain.floor(q.x+x,q.z+z)-q.y+(f||done?.14*Math.abs(Math.sin(9*u)):0),z)
   }
   dancers.forEach((p,j)=>{
    p.visible=i===6
    if(!p.visible)return
    const f=prevPoint&&!done?Math.min(1,1-progress+j*.061):0,a=j*1.57+u*.15
    const x=(f?(prevPoint.x-q.x)*f:0)+Math.sin(a)*1.71,z=(f?(prevPoint.z-q.z)*f:0)+Math.cos(a)*1.71
    p.position.set(x,g.terrain.floor(x+q.x,z+q.z)-q.y+.13*Math.abs(Math.sin(u*5+j)),z);p.rotation.y=a+Math.PI
   })
   veil.visible=i===7||i===4
   if(veil.visible)veil.children.forEach((beam,j)=>{
    const high=i===7&&aurora()&&g.mode===2
    beam.position.set((j-25)*(high?1.2:.37),(high?24:9)+Math.sin(j*.17+u*.7)*(high?4:1.2),-9+Math.cos(j*.32)*2)
    beam.scale.set(high?1:.27,(high?18:7)+Math.cos(u*.7+j*.24)*3,1)
    beam.material.opacity=(high?.17:i===4?.08:.11)*Math.sin(j/50*Math.PI)
    beam.material.color.setHex(i===4?0xbde3ed:j%5?0x40ffcb:0x77afff)
   })
   props.forEach((p,j)=>p.visible=i===j)
   if(i===2||i===7)props[i].rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
   if(i===2&&done)props[i].rotation.y=1.57
   if(i===2&&prevPoint&&!done&&progress<1)props[i].rotation.y=Math.atan2(q.x-prevPoint.x,q.z-prevPoint.z)
   if(prev!==i){prev=i;shine.color.setHex(cycle[i][3]);shine.transparent=true;shine.opacity=i===4?.061:.91;shine.depthWrite=i!==4}
   motes.forEach((m,j)=>{
    const a=u*.7+j*1.71,h=1-((j*.372+u*.59)%1)
    m.position.set(1.4*Math.sin(a),1.41+.75*Math.sin(j*.354+u*2),1.4*Math.cos(a))
    m.scale.setScalar(1);m.rotation.z=0
    if(i===0&&prevPoint&&!done){
     const f=Math.min(1,Math.max(0,progress*1.73-j*.02))
     m.position.x+=(prevPoint.x-q.x)*(1-f);m.position.z+=(prevPoint.z-q.z)*(1-f)
     m.position.y+=(prevPoint.y-q.y)*(1-f)
    }
    if(i===3||i===5){m.position.set((j%6-2)*1.8+(i===3?h*5:0),h*9,Math.cos(j)*4);m.scale.set(.67,i===3?6:2,.67);m.rotation.z=i===3?-.55:0}
    if(i===5&&done&&ripened.length){
     const b=ripened[j%ripened.length],f=Math.min(1,Math.max(0,(elapsed-j*.048)/3.7))
     m.position.set((b.x-q.x)*f+Math.sin(j),1+Math.sin(f*Math.PI)*14+f*(g.terrain.floor(b.x,b.z)-q.y),(b.z-q.z)*f+Math.cos(j))
    }
    if(i===4){m.position.set(4*Math.sin(a*.25),1+Math.cos(a),4*Math.cos(a*.25));m.scale.set(17,7,18)}
    else if(i===6){m.position.set(Math.sin(j)*1.6,1.6+Math.sin(u+j)*.27,j*.57-10+u%2);m.scale.set(1.51,2.25,1.51)}
    else if(i===7){m.position.set(j*.57-10,6+Math.sin(j*.31+u),-8+Math.cos(j*.33+u));m.scale.set(4,13+6*Math.sin(a),3)}
   })
  }
 }
 return {id:'events',label:'Events',page,tick,grace,extend,finish,art,aurora,target,outside}
}}
