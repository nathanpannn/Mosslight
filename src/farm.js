import {makeBuilding,sectionYield} from './building.js'
import {reserve} from './villageMap.js'
import {distance,TAU,clamp,lifts,sites,nest,falls} from './land.js'

export const crops=[
 {name:'Raspberry',fruit:'Raspberries',ink:'#e14b5e',tint:0xff284a},
 {name:'Blueberry',fruit:'Blueberries',ink:'#7b98ed',tint:0x5472ee},
 {name:'Goldenberry',fruit:'Goldenberries',ink:'#f8ab2b',tint:0xffae12}
]
export const styles=[
 ['Woodsmoke','Chestnut','Blue mist','Fern','Plum','Snow'],
 ['Natural','Tousled','Side sweep','Twin tufts'],
 ['None','Sprout','Daisy','Berries','Leaf'],
 ['Classic','Rainy day','Big laugh','Wide grin']
]
export const swatches=['#827e71','#b26941','#6297c1','#6a9c77','#a1769f','#ece6d9']
export const fenceCost=4,maxBeds=12,growTime=32
const key='mosslight.garden.v1'
const count=(n,limit=99999)=>Number.isSafeInteger(n)?clamp(n,0,limit):0
const cropIndex=n=>Number.isInteger(n)&&n>=0&&n<crops.length
const clearings=[...lifts,...sites,nest,falls,{x:0,z:48}]
export function footprint(t,b){
 const posts=[]
 for(let j=1;j<12;j++){
  const angle=j*TAU/12,x=b.x+1.59*Math.sin(angle),z=b.z+1.59*Math.cos(angle)
  posts.push({x,z,r:.135,h:1.03,base:t.floor(x,z),fence:b})
 }
 return posts
}
export function makeFarm(g,store,burst=()=>{}){
 let data
 try{data=JSON.parse(store?.getItem(key))}catch{}
 const t=g.terrain,beds=[],wild=g.items.filter(e=>e.kind==='berry')
 const array=k=>crops.map((_,i)=>count(data?.[k]?.[i]))
 const f={beds,fences:count(data?.fences),wood:count(data?.wood),seeds:array('seeds'),fruit:array('fruit'),style:styles.map((a,i)=>count(data?.style?.[i],a.length-1)),
  chosen:count(data?.chosen,2),picked:!!data?.picked,built:!!data?.built,later:!!data?.later,
  placing:false,pin:null,version:0,revision:0}
 const seed=()=>f.seeds[f.chosen]?f.chosen:f.seeds.findIndex(n=>n>0)
 function progress(){
  return {layout:2,pieces:f.pieces,slot:f.slot,turn:f.turn,equipped:f.equipped,wood:f.wood,fences:f.fences,seeds:f.seeds,fruit:f.fruit,style:f.style,chosen:f.chosen,
   picked:f.picked,built:f.built,later:f.later,beds,cooldown:wild.map(o=>o.felled?Math.max(1,o.delay):0)}
 }
 function save(){
  try{store?.setItem(key,JSON.stringify(progress()))}catch{}
 }
 function change(){
  f.revision++;save()
  if(f.picked&&f.built)g.journal?.record('farm')
 }
 function announce(msg,b){
  g.message(msg,2.6)
  if(b)burst({x:b.x,y:t.floor(b.x,b.z)+.6,z:b.z})
 }
 function blocked(b){
  if(t.woodland&&reserve(b.x,b.z,2.55))return 'Keep the village and its lane clear'
  if(!Number.isFinite(b.x)||!Number.isFinite(b.z)||Math.hypot(b.x,b.z)>149)return 'Stay inside the valley'
  if(beds.some(q=>distance(q,b)<4.95))return 'Leave space between plots'
  if(clearings.some(a=>distance(b,a)<(a===nest||a===falls?17:a.name?15:4)))return 'Move away from the landmark'
  const y=t.floor(b.x,b.z)
  for(let i=0;i<13;i++){
   const a=i*TAU/12,r=i===12?0:1.95,x=b.x+Math.sin(a)*r,z=b.z+Math.cos(a)*r
   if(t.shore(x,z)<1.25||t.floor(x,z)<.3||t.deck(x,z)>0)return 'Move away from water'
   if(t.path(x,z)>.24)return 'Keep the path clear'
   if(Math.abs(t.floor(x,z)-y)>.55||t.slope(x,z)>.43)return 'Find flatter ground'
  }
  if(g.obstacles.some(o=>!o.fence&&distance(b,o)<o.r+2.45))return 'Leave room for trees and objects'
  return ''
 }
 function rails(b){
  if(b.fenced)g.obstacles.push(...footprint(t,b))
  else for(let i=g.obstacles.length-1;i>=0;i--)if(g.obstacles[i].fence===b)g.obstacles.splice(i,1)
  f.version++
 }
 // Place valid beds first. Move older plots displaced by the new gate to the
 // nearest free soil, keeping the crop, age, water and fencing on each bed.
 const savedBeds=Array.isArray(data?.beds)?data.beds.slice(0,maxBeds):[]
 const affected=q=>q&&t.woodland&&q.z>51&&q.x>-62&&q.x<34&&q.z<155
 const shifted=[]
 for(const q of savedBeds){
  if(!q)continue
  if(blocked(q)){
   if(affected(q)&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&Math.hypot(q.x,q.z)<149)shifted.push(q)
   continue
  }
  restoreBed(q)
 }
 for(const q of shifted){
  for(let i=1;i<=8000;i++){
   const r=1.15*Math.sqrt(i),a=2.4*i
   const b={...q,x:Math.round((q.x+r*Math.sin(a))*4)/4,z:Math.round((q.z+r*Math.cos(a))*4)/4}
   if(blocked(b))continue
   restoreBed(b);f.movedBeds=(f.movedBeds||0)+1;break
  }
 }
 function restoreBed(q){
  const b={x:q.x,z:q.z,r:1.6,crop:cropIndex(q.crop)?q.crop:-1,fenced:q.fenced===true,water:q.water===true,
   age:Number.isFinite(q.age)?clamp(q.age,0,growTime):0}
  beds.push(b);if(b.fenced)rails(b)
 }
 wild.forEach((o,i)=>{if(o.felled)o.delay=count(Math.ceil(data?.cooldown?.[i]),75)||60})
 function highlight(slot){f.recent=slot;f.litUntil=g.time+1.65}
 function craft(){
  if(f.wood<fenceCost||f.fences+sectionYield>99999)return false
  g.village?.skills?.earn('crafting',5);f.wood-=fenceCost;f.fences+=sectionYield;f.equip(2);highlight(2)
  change()
  g.journal?.tick(0)
  return true
 }
 function loot(o){
  if(f.pin===o)f.pin=null
  if(o.kind==='berry'){
   o.delay=60;f.seeds[o.crop]+=3;f.chosen=o.crop;highlight(3+o.crop)
   change();return '+3 '+crops[o.crop].name.toLowerCase()+' seeds'
  }
  if(o.tree){
   g.village?.skills?.earn('forestry',4)
   const logs=g.village?.skills?.master('forestry')?6:4
   f.wood=Math.min(99999,f.wood+logs);highlight(1);change()
   return '+'+logs+' wood   ·   +4 spirit seeds'
  }
 }
 function nearby(){
  if(g.inside||!g.grounded||g.swim||g.rest)return null
  let result=null,d=3.95
  for(const b of beds){
   const gap=distance(b,g.p)
   if(gap<d&&Math.abs(g.p.y-t.floor(b.x,b.z))<2){result=b;d=gap}
  }
  return result
 }
 function nearest(list,ok=()=>true){
  let best=null,d=Infinity
  for(const q of list){
   if(!ok(q))continue
   const r=distance(q,g.p)
   if(r<d){best=q;d=r}
  }
  return best
 }
 let spot=null
 function suggest(placing=false){
  if(spot&&(!placing||distance(spot,g.p)<3.86&&distance(spot,g.p)>2.6)&&distance(spot,g.p)<22)return spot
  for(let r=3.35;r<21;r+=1.25)for(let i=0;i<24;i++){
   const a=g.aim+(i%2?1:-1)*Math.ceil(i/2)*TAU/24
   const q={x:Math.round(2*(g.p.x+r*Math.sin(a)))/2,z:Math.round(2*(g.p.z-r*Math.cos(a)))/2}
   if(!blocked(q))return spot=q
  }
  return spot={x:4,z:48}
 }
 function growing(b){return b.crop>=0&&b.age<growTime}
 function seconds(b){return Math.ceil((growTime-b.age)/(b.water||g.rain>.28?2:1))}
 function status(b){
  if(b.crop<0)return 'Ready to plant'
  return crops[b.crop].name+'   ·   '+(growing(b)?seconds(b)+'s left':'Ripe')
 }
 function lesson(){
  let task,tip,target
  const crop=nearest(beds,b=>b.crop>=0&&b.age>=growTime)||nearest(beds,b=>b.crop>=0)
  const empty=nearest(beds,b=>b.crop<0)
  if(!f.picked&&!crop&&seed()<0){
   task='bush';target=nearest(wild,b=>!b.felled)
   tip=target?distance(target,g.p)>target.r+3.25?'Follow the prints to a berry bush':'Left-click the bush for seeds':'Wait for wild berries to regrow'
  }else if(!f.built&&!f.fences&&f.wood<fenceCost){
   task='wood';target=nearest(g.items,b=>b.tree&&!b.felled)
   tip=target?distance(target,g.p)>target.r+3.25?'Follow the prints to a tree':'Hold left-click to chop the tree':'Regrow a fallen tree for wood'
  }else if(!f.built&&!f.fences){
   task='craft';tip='Open Crafting and make fence sections'
  }else if(!beds.length){
   task='plot';target=suggest()
   tip='E   Preview a plot on open grass'
  }else if(!f.picked&&!crop){
   task='plant';target=empty;tip='E   Plant a seed in the soil'
  }else if(!f.built){
   task='fence';tip='Select slot 3 and right-click open ground'
  }else if(crop){
   task='fruit';target=crop
   tip=!growing(crop)?'E   Pick your first fruit':crop.water?'Growing   ·   '+seconds(crop)+'s until harvest':'E   Water to speed up growth'
  }else tip='Your garden is thriving'
  return {title:'A little garden',tip,target,task}
 }
 function begin(){
  if(g.inside||g.swim||!g.grounded||g.rest)return g.message('Stand on dry ground outside')
  if(beds.length>=maxBeds)return g.message('All 12 plots are in use')
  const q=suggest(true)
  if(distance(q,g.p)<3.86&&distance(q,g.p)>2.6){
   g.aim=Math.atan2(q.x-g.p.x,g.p.z-q.z)
   f.anchor={...q,px:g.p.x,pz:g.p.z,a:g.aim}
  }else f.anchor=null
  g.v.x=g.v.z=0;g.speed=0;g.keys.clear();g.greeting=null;g.free=false
  f.placing=true;g.toastTime=0;preview()
 }
 function preview(){
  const a=f.anchor
  if(a&&(Math.hypot(g.p.x-a.px,g.p.z-a.pz)>.07||Math.abs(g.aim-a.a)>.03))f.anchor=null
  const x=f.anchor?.x??Math.round(2*(g.p.x+3.4*Math.sin(g.aim)))/2
  const z=f.anchor?.z??Math.round(2*(g.p.z-3.4*Math.cos(g.aim)))/2
  const b={x,z}
  f.preview=b;f.error=(!g.grounded||g.swim)?'Stand on dry ground':blocked(b)
 }
 function place(){
  preview()
  if(f.error)return
  const b={...f.preview,r:1.6,crop:-1,age:0,water:false,fenced:false}
  beds.push(b);f.placing=false;spot=null;change();announce('Plot '+beds.length+'   ·   Ready to plant',b)
 }
 function plotOptions(b){
  const options=[],n=seed()
  if(b.crop<0&&n>=0)options.push(['plant','Plant '+crops[n].name.toLowerCase()])
  if(b.crop>=0){
   if(!growing(b))options.push(['pick','Pick '+crops[b.crop].fruit.toLowerCase()])
   else if(!b.water)options.push(['water','Water crop   ·   '+seconds(b)+'s left'])
  }
  options.push(['bag',b.crop<0?'Inventory   ·   Find seeds':status(b)])
  if(b.fenced)options.push(['unfence','Pack old fence   ·   +4 sections'])
  if(b.crop<0&&!b.fenced)options.push(['removeBed','Pack up empty plot'])
  return options
 }
 function plant(b,i){
  b.crop=i;f.seeds[i]--;b.age=0;b.water=false;announce(crops[i].name+' planted',b)
 }
 function act(id){
  if(id==='newBed'){begin();return true}
  const b=nearby()
  if(!b||!plotOptions(b).some(o=>o[0]===id)||id==='bag')return false
  if(id==='plant'){
   plant(b,seed())
  }else if(id==='water'){
   b.water=true;announce('Watered   ·   Growing twice as fast',b)
  }else if(id==='pick'){
   const walks=g.village?.s.walks,amount=walks?.bonus?4:3
   if(f.fruit[b.crop]+amount>99999||f.seeds[b.crop]>=99999){g.message('Make room for fruit and seeds first.');return false}
   if(walks?.bonus){walks.bonus=false;g.valley.save()}
   g.village?.skills?.earn('farming',5)
   const other=(b.crop+1)%3,bonus=g.village?.skills?.master('farming')?Math.min(2,99999-f.seeds[other]):0
   if(bonus>0)f.seeds[other]+=bonus
   f.fruit[b.crop]+=amount;f.seeds[b.crop]++;f.picked=true;f.chosen=b.crop;highlight(6+b.crop)
   announce('+'+amount+' '+crops[b.crop].fruit.toLowerCase()+'   ·   +1 seed'+(bonus>0?'   ·   +'+bonus+' '+crops[other].name+' seeds':''),b)
   b.crop=-1;b.age=0;b.water=false
   if(f.pin===b)f.pin=null
  }else if(id==='unfence'){
   f.fences+=sectionYield;highlight(2);b.fenced=false;rails(b);announce('Recovered 4 fence sections',b)
  }else if(id==='removeBed'){
   beds.splice(beds.indexOf(b),1);if(f.pin===b)f.pin=null
   announce('Packed up the empty plot',b)
  }
  change();return true
 }
 let elapsed=0
 function tick(dt){
  if(f.placing)preview()
  let running=false
  for(const b of beds)if(growing(b)){
   running=true
   b.age=Math.min(growTime,b.age+dt*((b.water||g.rain>.28)?2:1))
   if(!growing(b)){
    change()
    if(!g.inside)g.message('Plot '+(beds.indexOf(b)+1)+'   ·   '+crops[b.crop].fruit+' ready!',2.5)
   }
  }
  for(const o of wild)if(o.felled&&!g.drops.all.has(o.id)){
   running=true
   o.delay-=dt
   if(o.delay<=0&&!g.inside&&distance(g.p,o)>o.r+1.25){
    o.felled=false;o.hp=1;o.recoil=0;g.harvested.delete(o.id)
    burst(o,true);g.save();change()
   }
  }
  if(running&&(elapsed+=dt)>3){elapsed=0;save()}
 }
 g.farm=Object.assign(f,{plant,highlight,craft,loot,nearby,change,seed,act,place,begin,tick,plotOptions,blocked,save,progress,lesson,seconds,status,nearest,wild})
 makeBuilding(g,f,data,announce)
 return f
}
