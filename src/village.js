import {sanctuaries} from './seasonsChapter.js'
import {walksFeature} from './walks.js'
import {journeys} from './journeys.js'
import {guardian} from './guardian.js'
import {skills} from './skills.js'
import {estate} from './estate.js'
import {events} from './events.js'
import {social} from './social.js'
import {wildlife} from './wildlife.js'
import {agriculture} from './agriculture.js'
import {neighbours} from './neighbours.js'
import {forest} from './forest.js'
import {heart} from './heart.js'
import {villageGuide} from './villageGuide.js'
import {festivals} from './festivals.js'
import {people} from './stories.js'
import {distance} from './land.js'

import {clearRoom,validStorage} from './cottageFurniture.js'
import {makeDwelling,validRoom} from './dwelling.js'
import {lots,wide,widePlans,owner,footprintFits,openStreets} from './lots.js'
import {connectVillage} from './villageMap.js'
import {validTrim,validCode} from './cottage.js'
export {lots}
export const plans={
 home:['Cottage',5,'⌂'],garden:['Wild garden',2,'✿'],pond:['Lily pond',3,'≈'],
 seat:['Picnic bench',2,'☕'],lamp:['Lantern walk',2,'☼'],path:['Stone path',1,'⋯'],
 bridge:['Footbridge',4,'≋'],...widePlans
}
export const colors=['Rose','Lagoon','Honey','Plum']
export const ages=['Seedling','Sapling','Young tree','Great boughs','Ancient Heart']
export const levels=[0,8,24,52,90]
export const extensions=[agriculture,neighbours,forest,heart,festivals,villageGuide,wildlife,social,events,estate,skills,guardian,journeys,walksFeature,sanctuaries]
const whole=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const fresh=()=>({claimed:false,plots:Array(35).fill(null),memory:0,clock:0})
export function validVillage(s){
 if(!s||typeof s!=='object'||typeof s.claimed!=='boolean'||!whole(s.memory,999999)||
  !Number.isFinite(s.clock)||s.clock<0||s.clock>1e10||!Array.isArray(s.plots)||s.plots.length!==35)return false
 const assigned=new Set()
 for(const [i,p] of s.plots.entries()){
  if(p===null)continue
  if(!p||typeof p!=='object'||!Object.hasOwn(plans,p.kind)||!footprintFits(s,i,p.kind,i)||wide(p.kind)&&s.plots[i+1]!==null||
   !whole(p.rank,3)||!p.rank||!whole(p.paint,3)||!Number.isInteger(p.guest)||p.guest< -1||p.guest>=people.length)return false
  if(p.front!==undefined&&(!whole(p.front,3)||p.kind!=='home'))return false
  if(p.porch!==undefined&&(!whole(p.porch,3)||!whole(p.offset,6)||p.kind!=='home'))return false
  if(p.border!==undefined&&!whole(p.border,3))return false
  if(p.room!==undefined&&(p.kind!=='home'||!validRoom(p.room)))return false
  if(p.trim!==undefined&&(p.kind!=='home'||!validTrim(p.trim)))return false
  if(p.guest>=0){
   if(p.kind!=='home'||assigned.has(p.guest))return false
   assigned.add(p.guest)
  }
 }
 return validStorage(s)&&extensions.every(e=>s[e.key]===undefined||e.valid(s[e.key]))
}
export function makeVillage(g){
 const v=g.valley
 const s=v.state.village=validVillage(v.state.village)?v.state.village:fresh()
 const town=g.village={g,v,s,revision:0,residents:[],extras:[],notice:'',pages:[],layers:[]}
 const list=()=>s.plots.filter(Boolean)
 const homes=()=>list().filter(p=>p.guest>=0)
 const stars=()=>{
  const all=list()
  const goals=[all.length>=1,all.length>=4,new Set(all.map(p=>p.kind)).size>=4,
   all.some(p=>p.rank===3)&&homes().length>0,all.length>=12&&homes().length>=3]
  return goals.indexOf(false)===-1?5:goals.indexOf(false)
 }
 const score=()=>Math.max(s.memory,list().reduce((a,p)=>a+p.rank*2+(p.guest>=0?3:0),0)+
  people.filter(p=>v.done(p.i)).length*2+(g.album?.count||0)+Math.min(6,g.farm.beds.length)+
  town.extras.reduce((n,e)=>n+(e.points?.()||0),0))
 const age=()=>levels.filter(n=>score()>=n).length-1
 function save(){
  town.guide.sync();s.memory=score();town.revision++;v.save()
 }
 const route=connectVillage(town)
 town.dwelling=makeDwelling(town)
 function claim(){
  if(!s.claimed){
   s.claimed=true
   g.farm.wood=Math.min(99999,g.farm.wood+12);g.farm.change()
   town.notice='Welcome! You have 12 starter logs. Open Tutorial for a guided tour.'
  }
  save()
 }
 function enter(){
  if(g.inside||v.flight||g.farm.placing)return false
  route.remember()
  if(!v.enter('village'))return false
  v.pos.set(0,0,3.5);route.arrived();claim()
  return true
 }
 function blocked(x,z,plots=s.plots){
  if(Math.abs(x)>25.7||Math.abs(z)>18.8)return true
  if(z>5.58&&z<8.42){
   const index=Math.round(x/7)+24
   if(Math.abs(x-lots[index].x)>1.31||index!==24&&!plots[index])return true
  }
  if(Math.hypot(x,z+9)<1.85)return true
  for(const e of town.extras)if(e.blocksVillage?.(x,z))return true
  for(const [i,p]of plots.entries()){
   if(!p)continue
   if(wide(p.kind)&&Math.abs(x-lots[i].x-3.5)<6.18&&Math.abs(z-lots[i].z)<2.48)return true
   const a=Math.abs(x-lots[i].x),b=Math.abs(z-lots[i].z)
   if(a>3.4||b>3.4)continue
   if(p.kind==='home'&&a<2.68&&b<2.31||p.kind==='pond'&&Math.hypot(a,b)<2.52||
    p.kind==='seat'&&a<1.95&&b<1.32||p.kind==='lamp'&&Math.abs(a-1.94)<.67&&b<.69)return true
  }
  return false
 }
 function approach(i){
  i=owner(s.plots,i)
  const l=lots[i]
  v.pos.set(l.x+(wide(s.plots[i]?.kind)?3.5:0),0,l.z+(l.stream?2.64:3.07))
  if(blocked(v.pos.x,v.pos.z))v.pos.set(0,0,3.5)
  g.speed=0;g.heading=Math.PI
 }
 function canPlace(i,kind,from=-1){
  if(!Object.hasOwn(plans,kind)||!footprintFits(s,i,kind,from))return false
  if(!wide(kind)&&!s.plots.some(q=>wide(q?.kind)))return true
  const next=s.plots.slice()
  if(from>=0)next[from]=null
  next[i]={kind}
  return openStreets(next,blocked)
 }
 function build(i,kind){
  if(!canPlace(i,kind))return false
  const cost=plans[kind][1]
  if(!v.pay({wood:cost}))return false
  s.plots[i]={kind,rank:1,paint:0,guest:-1}
  approach(i);save();return true
 }
 function change(i,act,value){
  if(!Number.isInteger(i))return false
  i=owner(s.plots,i)
  const p=s.plots[i]
  if(!p||v.zone==='dwelling')return false
  if(act==='front'&&p.kind==='home'&&whole(value,3)){
   p.front=value
  }else if(act==='porch'&&p.kind==='home'&&whole(value,3)){
   p.porch=value;p.offset??=3
  }else if(act==='offset'&&p.porch&&whole(value,6))p.offset=value
  else if(act==='border'&&p.kind!=='bridge'&&whole(value,3))p.border=value
  else if(act==='finish'){
   if(p.kind!=='home'||!validCode(value)||value[1]==='4'&&!(s.sanctuaries.panels&4))return false
   p.paint=Number(value[0])-1;p.trim=value.slice(1)
  }else if(act==='paint')p.paint=(p.paint+1)%colors.length
  else if(act==='upgrade'){
   if(p.rank>=3||!v.pay({wood:p.rank*3}))return false
   p.rank++
  }else if(act==='invite'){
   if(p.kind!=='home'||p.guest!==-1||!whole(value,5)||!v.done(value)||homes().some(q=>q.guest===value))return false
   p.guest=value
  }else if(act==='release'){
   if(p.guest>=0&&p.guest===s.walks.friend)town.walks.release()
   p.guest=-1
  }
  else if(act==='move'){
   if(i===value||!canPlace(value,p.kind,i))return false
   s.plots[value]=p;s.plots[i]=null;approach(value)
  }else if(act==='clear'){
   if(p.guest!==-1||wide(p.kind)&&!v.roomFor({},{wood:plans[p.kind][1]+[0,0,3,9][p.rank]}))return false
   clearRoom(s,p)
   s.plots[i]=null
   if(blocked(v.pos.x,v.pos.z))approach(i)
   v.pay({}, {wood:Math.min(99999-g.farm.wood,plans[p.kind][1]+[0,0,3,9][p.rank])})
  }else return false
  save();return true
 }
 function near(){
  if(town.walks.outside())return {name:town.walks.target().name,key:'walkMeet',x:v.pos.x,z:v.pos.z}
  const door=town.dwelling.doorway(v.pos.x,v.pos.z)
  if(door>=0)return {name:'Enter cottage',key:'enterHome:'+door}
  const p=v.pos,targets=[{x:0,z:-9,name:'Heart Tree',key:'heart',r:4.7}]
  for(const e of town.extras)if(e.targets)targets.push(...e.targets())
  for(const [i,l] of lots.entries()){
   const anchor=owner(s.plots,i),q=s.plots[anchor]
   if(wide(q?.kind)){
    targets.push({...l,key:'plot:'+anchor,name:plans[q.kind][0],r:4.3})
    if(i===anchor)targets.push({x:l.x+3.5,z:l.z+2.55,key:'plot:'+i,name:plans[q.kind][0],r:2.8})
    continue
   }
   if(!l.green||i===31&&s.sanctuaries.receipt)targets.push({...l,key:'plot:'+i,name:q?plans[q.kind][0]:'Build · '+l.label,r:3.55})
  }
  let win,rank=Infinity
  for(const q of targets){
   const d=distance(q,p)
   if(d<=(q.r||2.75)&&d+(q.key.startsWith('plot:')?2:0)<rank){win=q;rank=d+(q.key.startsWith('plot:')?2:0)}
  }
  return win
 }
 function tick(dt){
  route.goLocal()
  if(dt>0&&!v.flight&&!g.inside&&['','village','estate'].includes(v.zone)&&g.landmark!==(v.zone||'meadow')){g.landmark=v.zone||'meadow';g.save()}
  if(s.claimed){
   const last=s.clock
   s.clock+=dt
   if(Math.floor(last/10)!==Math.floor(s.clock/10))v.save()
  }
  for(const e of town.extras)e.tick?.(dt)
 }
 Object.assign(town,{age,score,stars,save,enter,claim,route,near,blocked,approach,canPlace,build,change,tick,list,homes})
 for(const e of extensions){
  s[e.key]??=e.fresh()
  const feature=e.create(town,s[e.key])
  town.extras.push(feature);town[e.key]=feature
 }
 return town
}
