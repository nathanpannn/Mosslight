import {assembly} from './magic.js'
import {bud,wood,grain,gold,fern,cream} from './villageArt.js'
const crops=['Pumpkin','Sweetcorn','Snow turnip','Strawberry']
const fish=['Sun carp','Brook trout','Moon koi','Golden loach']
const stock=['herb','flower','thread','cloth','star','tea']
const labels=['Mint','Wildflowers','Reeds','Woven cloth','Star piece','Tea']
const time=38
const integer=n=>Number.isInteger(n)&&n>=0&&n<=999999
const four=a=>Array.isArray(a)&&a.length===4
const batch=()=>[0,0,0,0]
const goods=['Pole upgrade','Rich compost','Lunch basket']
const prices=[8,12,16]
export const dishes=['Orchard tart','Fish stew','Harvest lunch']
const effects=['Faster walking','Faster swimming','Faster growing']
const buffs=['stride','swim','grow']
const zeros=()=>({beds:[null,null,null,null],harvest:batch(),caught:batch(),crafted:0,buffs:[0,0,0],casts:0,meals:0,yields:0})
export const agriculture={
 key:'farmstead',fresh:zeros,
 valid:f=>!!f&&(f.orders===undefined||integer(f.orders))&&(f.deliveryDay===undefined||Number.isSafeInteger(f.deliveryDay)&&f.deliveryDay>=-1&&f.deliveryDay<=1e9)&&four(f.beds)&&f.beds.every(p=>p===null||p&&integer(p.kind)&&p.kind<4&&Number.isFinite(p.age)&&p.age>=0&&p.age<=time)&&
  [f.harvest,f.caught].every(a=>four(a)&&a.every(integer))&&integer(f.crafted)&&f.crafted<8&&
  Array.isArray(f.buffs)&&f.buffs.length===3&&f.buffs.every(n=>Number.isFinite(n)&&n>=0&&n<=180)&&[f.casts,f.meals,f.yields].every(integer),
 create(t,f){
  const {g,v,s}=t
  t.pages.push(['farm','Farm'],['market','Market'])
  t.layers.push(farmScene)
  const season=()=>g.options.season,has=i=>!!(f.crafted&(1<<i))
  const bond=i=>t.neighbours.bond(i)
  const broad=()=>!!s.estate?.bait||has(0)||bond(2)||t.skills?.master('fishing')
  const logs=()=>bond(1)?2:1
  const sale=()=>bond(3)?3:2
  const active=name=>f.buffs[buffs.indexOf(name)]>0
  const crop=()=>f.harvest.findIndex(n=>n>0)
  const consume=()=>{const i=crop();if(i<0)return false;f.harvest[i]--;return true}
  const stall=()=>Math.floor(s.clock/120)%3
  f.orders??=0;f.deliveryDay??=-1
  const delivery=()=>Math.floor(s.clock/120)
  const reward=()=>[5,4,3][stall()]
  function deliver(kind,index){
   const day=delivery()
   if(f.deliveryDay>=day||f.orders>=999999||!integer(index)||index>3)return false
   const counts=[f.harvest,f.caught,g.farm.fruit][kind]
   const amount=[2,1,2][kind]
   if(!counts||!(counts[index]>=amount)||g.seeds>99999-reward())return false
   // Match the normal sale price, even for rare fish and friendship perks.
   const coins=kind===0?sale()*2:kind===1?[2,3,4,8][index]:3
   if(v.bag.coin>999999-coins)return false
   counts[index]-=amount
   if(kind===2)g.farm.change()
   g.seeds+=reward();g.save()
   f.deliveryDay=day;f.orders++;v.bag.coin+=coins
   t.notice='Delivered! +'+coins+' coins · +'+reward()+' spirit seeds'
   t.guide.record('sell');t.save()
   return true
  }
  function orders({card,btn,row}){
   const done=f.deliveryDay>=delivery()
   const title=['Market picnic','Lantern supper','The gardener’s cart'][stall()]
   if(done)return card(title+' · Delivered',f.orders+' deliveries · New order next round.')
   const choices=[crops,fish,['Raspberry','Blueberry','Goldenberry']].flatMap((list,k)=>list.map((name,i)=>{
    const n=[f.harvest,f.caught,g.farm.fruit][k][i],amount=[2,1,2][k]
    const value=k===0?sale()*2:k===1?[2,3,4,8][i]:3
    return n>=amount?btn('deliver:'+k+':'+i,'Give '+amount+' × '+name+' · +'+value+' coins'):''
   })).filter(Boolean)
   return card(title+' · +'+reward()+' spirit seeds',
    'Once today, deliver two matching crops or berries, or one fish. You also earn coins. Every two orders add Heart Tree growth, up to 10.',
    row(...(choices.length?choices:[btn('farm','Plant crops'),btn('fish','Catch fish')])))
  }
  let cast=0
  function plant(i){
   if(!integer(i)||i>3||f.beds[i])return false
   f.beds[i]={kind:season(),age:0};t.save();return true
  }
  function pick(i){
   const p=f.beds[i]
   if(!p||p.age<time||f.harvest[p.kind]>999996)return false
   f.harvest[p.kind]+=has(1)?3:2;t.skills?.earn('farming',6);f.yields++;f.beds[i]=null;t.save();return true
  }
  function tick(dt){
   for(let i=0;i<3;i++)f.buffs[i]=Math.max(0,f.buffs[i]-dt)
   for(const p of f.beds)if(p)p.age=Math.min(time,p.age+dt*(1+(g.rain||0)*.6+(active('grow')?.75:0)+(bond(4)?.3:0)))
  }
  const mealCost=[{fruit:1},{fish:1},{}]
  function cook(i){
   if(!dishes[i]||f.buffs[i]>0||i===2&&crop()<0||!v.pay(mealCost[i]))return false
   if(i===2)consume()
   f.buffs[i]=Math.min(180,(has(2)?180:90)+(bond(0)?30:0));t.skills?.earn('cooking',10);f.meals++;t.save();return true
  }
  function reel(now,seaStart){
   if(seaStart===undefined&&!cast)return false
   const elapsed=now-(seaStart??cast);if(seaStart===undefined)cast=0
   const phase=(elapsed%2400)/2400
   if(elapsed<0||Math.abs(phase-.5)>(broad()?.24:.15))return false
   const index=(f.casts+season())%9===8?3:Math.floor((f.casts*5+season())%9/3)
   if(f.caught[index]>=999999)return false
   if(s.estate)s.estate.bait=false
   f.caught[index]++;f.casts++;t.skills?.earn('fishing',8)
   if(t.skills?.master('fishing'))f.caught[2]=Math.min(999999,f.caught[2]+1)
   t.notice='Caught a '+fish[index]+'! Trade at the market or fillet it for supper.'
   t.save();return true
  }
  function trade(action,i){
   if(!integer(i))return false
   if(action==='sell'&&f.harvest[i]>0){if(!v.pay({},{coin:sale()}))return false;f.harvest[i]--}
   else if(action==='fish'&&f.caught[i]>0){if(!v.pay({},{coin:[2,3,4,8][i]}))return false;f.caught[i]--}
   else if(action==='fillet'&&f.caught[i]>0){if(!v.pay({},{fish:1}))return false;f.caught[i]--}
   else if(action==='buy'&&stock[i]&&Math.floor(i/2)===stall()&&v.pay({coin:3},{[stock[i]]:1})){}
   else if(action==='craft'&&goods[i]&&!has(i)&&v.pay({coin:prices[i],wood:1}))f.crafted|=1<<i
   else if(action==='timber'&&g.farm.wood<=99999-logs()&&v.pay({coin:1},{wood:logs()})){}
   else return false
   if(action==='sell'||action==='fish')t.guide.record('sell')
   t.save();return true
  }
  function menu({show,row,card,btn,primary},op,a,b){
   if(op==='deliver'){
    if(!deliver(Number(a),Number(b)))t.notice='Check your supplies, wallet space and today’s order.'
    op='market';a=''
   }
   if(!['farm','market','fish','kitchen'].includes(op))return false
   const i=Number(b)
   if(op==='farm'){
    if(a==='plant')plant(i)
    if(a==='pick'&&pick(i))t.notice='Harvest stored. Cook with it or sell at the market.'
    show('Kitchen garden','<p>Free '+crops[season()].toLowerCase()+' seeds this season. Crops grow as you play, even outside the village. Rain and snow help.</p>'+
     row(primary('fish','Go fishing'),btn('kitchen','Cook a meal'))+
     '<div class="v-recipes">'+f.beds.map((p,j)=>card('Bed '+(j+1),p?crops[p.kind]+' · '+(p.age>=time?'Ripe':Math.ceil(time-p.age)+'s left'):'Ready to sow',
     row(p?btn('farm:pick:'+j,'Harvest',p.age<time):btn('farm:plant:'+j,'Plant')))).join('')+'</div>'+
     '<p>Play time pauses while menus are open. Your produce is listed at the market.</p>','farm')
   }else if(op==='fish'){
    if(a==='reel'&&!reel(performance.now()))t.notice='It slipped away! Try again when the float reaches the gold.'
    const line=a==='cast'
    show('The village brook',(t.skills.level('fishing')>=5&&(f.casts+season())%9===8?'<p>Golden ripples · Rare fish!</p>':'')+'<p>Reel in while the float is on the gold stripe. You can wait for the next pass.</p>'+
     (line?'<div class="v-cast '+(broad()?'wide':'')+'"><b></b></div>'+row(primary('fish:reel','Reel in')):row(primary('fish:cast','Cast line'),btn('market','Trade catch'),btn('kitchen','Cook')))+
     '<p>'+fish.map((name,j)=>name+' × '+f.caught[j]).join(' · ')+'</p>','farm')
    cast=line?performance.now():0
    v.dialog.querySelector('[data-act="town/fish:'+(line?'reel':'cast')+'"]')?.focus()
   }else if(op==='kitchen'){
    if(a==='cook'&&cook(i))t.notice=dishes[i]+' served. '+effects[i]+' for '+f.buffs[i]+' seconds.'
    const ready=[v.count('fruit'),v.count('fish'),f.harvest.reduce((a,b)=>a+b)]
    show('Cottage kitchen',(t.skills.level('cooking')>=5?'<p>One serving · '+(has(2)?180:90)+' seconds per boost.</p>':'')+row(btn('farm','Garden'),btn('fish','Fishing'))+dishes.map((name,j)=>card(name,
     effects[j]+' · Needs 1 '+['valley fruit','filleted fish','garden crop'][j]+' ('+ready[j]+' stored)'+(f.buffs[j]?' · Active '+Math.ceil(f.buffs[j])+'s':''),
     row(btn('kitchen:cook:'+j,'Cook & eat',!ready[j]||f.buffs[j]>0)))).join(''),'farm')
   }else{
    if(a&&trade(a,i))t.notice='Trade complete.'
    const sell=(list,counts,type)=>list.map((name,j)=>counts[j]?card(name+' × '+counts[j],(type==='sell'?sale():[2,3,4,8][j])+' coins each',
     row(btn('market:'+type+':'+j,'Sell one'),type==='fish'?btn('market:fillet:'+j,'Fillet for cooking'):' ')):'').join('')
    const ready=sell(crops,f.harvest,'sell')+sell(fish,f.caught,'fish')
    show('Travelling market',card('The trader’s cart','New stock in '+Math.ceil(120-s.clock%120)+' seconds of play.',
     row(btn('market:timber:0',logs()+' wood · 1 coin',!v.bag.coin),...labels.map((name,j)=>Math.floor(j/2)===stall()?btn('market:buy:'+j,name+' · 3 coins',v.bag.coin<3):'')))+
     orders({card,btn,row})+'<h3>Your basket</h3>'+(ready||'<p>Harvest a crop or catch a fish to sell it here.</p>')+
     '<h3>Workshop</h3>'+goods.map((name,j)=>card(name,['Larger fishing target','Extra produce per bed','Meals last twice as long'][j],
      row(btn('market:craft:'+j,has(j)?'Crafted':'Craft · 1 wood + '+prices[j]+' coins',has(j)||v.bag.coin<prices[j]||!g.farm.wood)))).join(''),'market')
   }
   return true
  }
  return {plant,pick,tick,trade,deliver,cook,active,consume,crop,reel,broad,castAt:now=>{cast=now},menu,
   points:()=>Math.min(12,f.yields+f.meals+f.caught.filter(Boolean).length)+Math.min(10,Math.floor(f.orders/2)),
   targets:()=>[{key:'farm',name:'Kitchen garden',x:2.5,z:-1,r:3},{key:'market',name:'Market',x:-2.6,z:-1,r:2.8},{key:'fish',name:'Fish the brook',x:0,z:6.3}],
   blocksVillage:(x,z)=>Math.abs(x+2.6)<1.46&&Math.abs(z+1)<1.23||Math.abs(x-2.5)<1.06&&Math.abs(z+1)<3.45}
 }
}
function farmScene({t,add}){
 const a=assembly(),plants=[],f=t.s.farmstead
 for(let i=0;i<4;i++){
  const z=i*1.5-3.25
  a.box(wood,2.5,.115,z,1.6,.29,1.38);a.box(0x673829,2.5,.29,z,1.4,.1,1.2)
  const p=assembly()
  for(let j=-1;j<=1;j++){
   bud(p,0xffffff,j*.39,.21,0,.246,.298,.24)
   for(const d of [-1,1])bud(p,fern,.39*j+.102*d,.49,.03*d,.12,.24,.17)
  }
  const crop=add(p.done(),2.5,.33,z)
  crop.material=crop.material.clone();plants.push(crop)
 }
 a.box(wood,-2.6,.64,-1,2.3,1.25,1.45)
 for(const d of [-1,1])a.cylinder(grain,-2.6+d,1.3,-1,.08,2.67,.08)
 for(let j=-3;j<=3;j++){
  const x=-2.6+j*.4,c=j%2?cream:0xc44237
  a.box(c,x,2.56,-1,.4,.15,2,.18);a.ball(c,x,2.25,-.02,.201,.225,.1)
  bud(a,j%2?gold:fern,x*.78-.57,1.42,-.48,.205)
 }
 add(a.done())
 return ()=>plants.forEach((p,i)=>{
  const bed=f.beds[i];p.visible=!!bed
  if(bed){p.scale.setScalar(.24+.81*bed.age/time);p.material.color.setHex([0xff9f36,0xffed59,0xeae9ff,0xe8424a][bed.kind])}
 })
}
