import * as T from 'three'
import {assembly} from './magic.js'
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
const fresh=()=>({round:0,index:0,stage:0,seen:0,count:0,shift:0})
const valid=s=>!!s&&whole(s.round,1e9)&&whole(s.index,7)&&whole(s.stage,3)&&whole(s.count)&&whole(s.seen,255)&&whole(s.shift,1e9)
export const events={key:'events',fresh,valid,create(t,s){
 const {g,v}=t
 const paths=cycle.map(([title,x,z],i)=>[0,1,2].map(j=>spot(t,x+6*j,z-6*j,(i===7?'events:lights':'events:touch'),title)))
 const round=()=>Math.floor(t.s.wildlife.time/150)+s.shift-(s.stage<3&&t.guardian?.grace('event')?1:0)
 const target=()=>paths[s.index][s.stage]
 const outside=()=>target()&&closest(g,[target()],3.9)
 const aurora=()=>s.index===7&&g.options.season===2
 const offer=()=>['cloth','star','fish','tea'][Math.floor(s.round/8)%4]
 function tick(){
  if(round()===s.round)return
  s.round=round();s.index=s.round%8;s.stage=0
  if(!v.zone&&!g.inside)g.message(cycle[s.index][0]+' · Living world → Events',4)
  v.save()
 }
 function finish(){
  if(!outside()||v.zone||g.inside||s.round!==round())return false
  const i=s.index
  if(i===1&&!v.pay({coin:2},{[offer()]:2})){t.notice='Bring two spirit coins.';return false}
  if(i===5)for(const b of g.farm.beds)if(b.crop>=0)b.age=32
  if(i!==1)v.pay(null,{[cycle[i][5]]:1})
  s.stage=[1,5,7].includes(i)?3:s.stage+1
  if(s.stage===3){
   s.seen|=1<<i;s.count=Math.min(999999,s.count+1)
   if(i!==1)v.pay(null,{coin:3})
   t.notice=i===2?'The kit is home!':i===5?'Your planted berries are ripe.':i===1?'Trade complete.':'The valley remembers your visit.'
   t.skills?.earn('exploration',6)
  }else t.notice='Follow the lights to the next stop.'
  t.save();return true
 }
 function page({btn,row,card,visit,primary,button},op){
  tick()
  if(op==='next'&&s.stage===3){s.shift++;tick();t.save()}
  if(op==='go'&&target()&&visit(target()))return
  if(op==='act')finish()
  const [name,,, ,action,loot]=cycle[s.index],done=s.stage===3
  const hint=s.index===1?'Two '+offer()+' for two coins.':s.index===7?'The stag visits in every season. In winter the aurora calls pale wildlife across the valley.':s.index===5?'The rain will ripen all your planted berries.':'Follow the lights. Each stop gives you one '+loot+'.'
  return card(name,done?'Complete. You can call the next event early.':hint+' Next · '+cycle[(s.index+1)%8][0]+' in '+(t.guardian.grace('event')||Math.ceil(150-t.s.wildlife.time%150))+'s.',
   row(done?primary('next','Next event'):outside()&&!v.zone?primary('act',action):button('guardian:pin:event','Walk')+primary('go','Find event')))+
   card('Valley calendar · '+s.count+' complete',cycle.map(([n],i)=>((s.seen>>i)&1?'✓ ':'○ ')+n).join('  ·  ')+'. Every event returns. No progress is lost for missing one.')
 }
 function art(scene){
  const root=new T.Group();scene.add(root)
  const shine=new T.MeshBasicMaterial(),dot=new T.SphereGeometry(.084,6,5)
  const motes=Array.from({length:36},()=>{const mesh=new T.Mesh(dot,shine);root.add(mesh);return mesh})
  const props=cycle.map(([, , ,color],i)=>{
   const a=assembly()
   if(i===1){
    a.box(0x895431,0,.53,0,2.65,1.04,1.26)
    for(const side of [-1,1])a.cylinder(0x865231,side*1.16,1.6,0,.069,2.1,.069)
    for(let j=-3;j<=3;j++){
     a.box(j%2?0xc6413a:0xffdbac,.39*j,2.55,0,.39,.14,1.93,.19)
     a.ball(j%2?0xed8950:0x84ae48,.29*j,1.21,.21,.16,.16,.16)
    }
   }else if(i===4){
    for(let j=0;j<6;j++){const x=Math.cos(j)*4,z=Math.sin(j)*4
     a.cylinder(0x64533b,x,1,z,.31,5,.31);a.ball(0x428779,x,4,z,1.85,2.41,1.64)}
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
  const trail=Array.from({length:12},()=>{const b=new T.Mesh(new T.SphereGeometry(.075,5,4),shine);scene.add(b);return b})
  let prev=-1
  return ()=>{
   const q=target(),u=g.time,i=s.index
   root.visible=!!q&&distance(g.p,q)<66
   trail.forEach((p,j)=>{
    p.visible=root.visible&&!!s.stage&&s.stage<3
    if(!p.visible)return
    const from=paths[i][s.stage-1],f=(j+u%1)/12,x=from.x+(q.x-from.x)*f,z=from.z+(q.z-from.z)*f
    p.position.set(x,g.terrain.floor(x,z)+.63+.24*Math.sin(j+u),z)
   })
   if(!root.visible)return
   root.position.copy(q)
   props.forEach((p,j)=>p.visible=i===j)
   if(i===2||i===7)props[i].rotation.y=Math.atan2(g.p.x-q.x,g.p.z-q.z)
   if(prev!==i){prev=i;shine.color.setHex(cycle[i][3]);shine.transparent=true;shine.opacity=i===4?.061:.91;shine.depthWrite=i!==4}
   motes.forEach((m,j)=>{
    const a=u*.7+j*1.71,h=1-((j*.372+u*.59)%1)
    m.position.set(1.4*Math.sin(a),1.41+.75*Math.sin(j*.354+u*2),1.4*Math.cos(a))
    m.scale.setScalar(1);m.rotation.z=0
    if(i===3||i===5){m.position.set((j%6-2)*1.8+(i===3?h*5:0),h*9,Math.cos(j)*4);m.scale.set(.67,i===3?6:2,.67);m.rotation.z=i===3?-.55:0}
    else if(i===4){m.position.set(4*Math.sin(a*.25),1+Math.cos(a),4*Math.cos(a*.25));m.scale.set(17,7,18)}
    else if(i===6){m.position.set(Math.sin(j)*1.6,1.6+Math.sin(u+j)*.27,j*.57-10+u%2);m.scale.set(1.51,2.25,1.51)}
    else if(i===7){m.position.set(j*.57-10,6+Math.sin(j*.31+u),-8+Math.cos(j*.33+u));m.scale.set(4,13+6*Math.sin(a),3)}
   })
  }
 }
 return {id:'events',label:'Events',page,tick,finish,art,aurora,target,outside}
}}
