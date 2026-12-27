import {validRoom} from './dwelling.js'
import {whole,spot,closest,listOf,sane} from './wildlife.js'
import {distance} from './land.js'
export const projects=['Empty','Orchard','Flower patch','Hen house','Sheep barn','Greenhouse','Workshop','Pond','Bridge','Stone path','Gallery']
const costs=[0,2,1,3,4,5,6,3,4,1,4]
export const beds=Array.from({length:12},(_,i)=>({x:(i%4-1.5)*7,z:(Math.floor(i/4)-1)*7}))
export const cabin={x:0,z:-12}
const names=['Pip','Clover','Hazel','Maple','Bean','Juniper','Pudding','Basil']
export const growth=seconds=>seconds<=0?3:seconds<=24?2:seconds<=50?1:0
const fresh=()=>({rank:1,plots:beds.map(()=>0),next:beds.map(()=>0),harvest:0,photo:0,pantry:[0,0,0],frames:beds.map(()=>0)})
const valid=s=>!!s&&(s.names===undefined||listOf(s.names,12,n=>whole(n,7)))&&(s.hive===undefined||whole(s.hive,12))&&(s.honey===undefined||whole(s.honey,12))&&(s.colours===undefined||listOf(s.colours,12,n=>whole(n,3)))&&whole(s.rank,3)&&s.rank>0&&listOf(s.plots,12,n=>whole(n,10))&&listOf(s.next,12,sane)&&whole(s.harvest)&&whole(s.photo,11)&&(!s.room||validRoom(s.room))&&
 (s.pantry===undefined||listOf(s.pantry,3,n=>whole(n,20))&&s.pantry.reduce((a,b)=>a+b,0)<=20)&&(s.learned===undefined||whole(s.learned,4095))&&(!s.loft||s.rank===3&&validRoom(s.loft.room))&&
 (s.frames===undefined||listOf(s.frames,12,n=>whole(n,11)))
export const estate={key:'estate',fresh,valid,create(t,s){
 const {g,v}=t
 s.frames??=beds.map(()=>s.photo);s.pantry??=[0,0,0];s.learned??=0
 s.names??=beds.map((_,i)=>i%8);s.colours??=beds.map(()=>0);s.hive??=0;s.honey??=0
 const stored=()=>s.pantry.reduce((a,b)=>a+b,0)
 let last=null
 const fed=beds.map(()=>-10)
 const yieldText=['','3 fruit','3 flowers','2 meals for 1 fruit','2 cloth for 1 fruit','3 herbs','5 coins for 1 wood','1 fish','Stream crossing','Footpath','Photo display']
 const gate=spot(t,15,90,'estate:gate','Homestead trail')
 const outside=()=>closest(g,[gate],3.6)
 const home=()=>v.zone==='estate'
 let selected=-1
 function here(){
  let best=-1,nearest=3.8
  for(let i=0;i<beds.length;i++){
   const d=distance(beds[i],v.pos)
   if(d<nearest){best=i;nearest=d}
  }
  if(selected>=0&&best!==selected){
   const previous=distance(beds[selected],v.pos)
   if(previous<3.8&&previous<=nearest+.08)return selected
  }
  return selected=best
 }
 function near(){
  if(v.pos.z>11.8&&Math.abs(v.pos.x)<2.2)return {name:'Return to valley',key:'field:estate:exit'}
  if(distance(cabin,v.pos)<4.32)return {name:'Enter home',key:'field:estate:door'}
  const i=here()
  if(i>=0)return {name:s.plots[i]?projects[s.plots[i]]:'Build here',key:'field:estate:lot:'+i}
  return undefined
 }
 const blocked=(x,z)=>distance(cabin,{x,z})<2.65||beds.some((p,i)=>[3,4,5,6,10].includes(s.plots[i])&&Math.abs(p.x-x)<2.4&&Math.abs(p.z-z)<2.14)
 function enter(){
  if(!v.enter('estate'))return false
  selected=-1;v.pos.set(0,0,11);g.heading=Math.PI
  return true
 }
 const time=()=>t.s.wildlife.time
 const quote=(i,n)=>{
  const refund=Math.floor(costs[s.plots[i]]/2)
  return {refund,net:costs[n]-refund}
 }
 function moveClear(i){
  if(blocked(v.pos.x,v.pos.z))v.pos.set(beds[i].x,0,beds[i].z+2.82)
 }
 function build(i,n){
  if(!home()||!Number.isInteger(i)||!beds[i]||!whole(n,10)||s.plots[i]===n)return false
  const {net}=quote(i,n),wood=g.farm.wood
  if(!v.pay(net>0?{wood:net}:{},net<0?{wood:-net}:null))return false
  last={i,was:s.plots[i],balance:wood-g.farm.wood,when:s.next[i],frame:s.frames[i]}
  s.plots[i]=n;s.next[i]=Math.max(s.next[i],time());moveClear(i)
  if(n&&net>0&&!(s.learned&(1<<i))){s.learned|=1<<i;t.skills?.earn('crafting',5)}
  t.save();return true
 }
 function undo(i){
  if(!home()||!last||last.i!==i)return false
  const {was,balance,when,frame}=last
  if(g.farm.wood+balance>99999||!v.pay(balance<0?{wood:-balance}:null,balance>0?{wood:balance}:null)){
   t.notice='Check timber storage before undoing this change.';return false
  }
  s.plots[i]=was;s.next[i]=when;s.frames[i]=frame;moveClear(i)
  last=null;t.save();return true
 }
 function pantry(amount){
  if(!home()||s.rank<2||![-1,1].includes(amount)||!whole(stored()+amount,20))return false
  const i=g.farm.fruit.findIndex((n,k)=>amount>0?n>0:n<99999&&s.pantry[k]>0)
  if(i<0)return false
  g.farm.fruit[i]-=amount;s.pantry[i]+=amount;g.farm.change();t.save();return true
 }
 function use(i,fromPantry=false){
  const k=s.plots[i]
  if(!home()||!(k>=1&&k<=7)||s.next[i]>time())return false
  const cost=[null,null,null,{fruit:1},{fruit:1},null,{wood:1},null][k]
  const reward=[null,{fruit:3},{flower:3},{meal:2},{cloth:2},{herb:3},{coin:5},{fish:1}][k]
  if(k===1&&t.skills.level('farming')>=5&&g.options.season===0)reward.fruit++
  if(k===2&&s.colours[i])reward.flower++
  if(k===7&&t.skills.level('fishing')>=15)reward.fish++
  if(k===7&&t.skills.level('care')>=15)reward.star=1
  if(!v.roomFor(fromPantry?null:cost,reward))return false
  if(fromPantry){
   if(s.rank<2||k!==3&&k!==4||!stored())return false
   const slot=s.pantry.findIndex(n=>n>0)
   if(slot<0)return false
   s.pantry[slot]--
   v.pay(null,reward)
  }else if(!v.pay(cost,reward)){t.notice='You need '+(k===6?'one log.':'one fruit to feed your animals.');return false}
  if(k===2&&s.hive===i+1)s.honey=Math.min(12,s.honey+1)
  if(last?.i===i)last=null
  if(k===3||k===4)fed[i]=g.time
  s.next[i]=time()+75;s.harvest=Math.min(999999,s.harvest+1)
  t.skills?.earn(k===3||k===4?'care':k===6?'crafting':k===7?'fishing':'farming',5)
  t.notice='Collected '+Object.entries(reward).map(([key,n])=>n+' '+key).join('')+'.'
  t.save();return true
 }
 function page({card,btn,row,button,primary,close},op,a,b){
  if(!home()){
   if(op==='enter'&&enter()){close();return}
   return card('A place of your own','A trail east of the Woodland Village entrance leads to your farm. Build on twelve lots and furnish your cabin.',row(button('guardian:pin:home','Walk to gate'),primary('enter','Visit homestead')))
  }
  if(op==='gallery'&&g.postcards){close();g.postcards.open();return}
  if(op==='exit'){close();v.leave();return}
  if(op==='door'&&t.dwelling.enter(-2)){close();return}
  if(op==='upgrade'&&s.rank<3&&v.pay({wood:s.rank*6})){s.rank++;t.save()}
  if(op==='store'||op==='withdraw')pantry(op==='store'?1:-1)
  const i=Number(a),n=Number(b)
  if(beds[i]){
   if(op==='postcard'&&s.plots[i]&&g.postcards){close();g.postcards.open(i);return}
   if(op==='camera'&&s.plots[i]===10){close();if(v.leave())g.photos?.enter();return}
   if(op==='undo')undo(i)
   if((op==='set'||op==='confirm')&&whole(n,10)&&n!==s.plots[i]){
    const {refund,net}=quote(i,n)
    if(op==='set'&&s.plots[i])return card('Lot '+(i+1)+' · '+projects[s.plots[i]]+' → '+projects[n],
     'Refund '+refund+' wood · Price '+costs[n]+' wood · '+(net>=0?'Pay '+net:'Receive '+(-net))+' wood. '+(yieldText[n]||''),
     row(primary('confirm:'+i+':'+n,'Confirm',net>g.farm.wood),btn('lot:'+i,'Cancel')))
    if(!build(i,n)&&net>g.farm.wood)t.notice='You need more timber.'
   }
   if(op==='use'||op==='feed')use(i,op==='feed')
   const k=s.plots[i],wait=Math.ceil(s.next[i]-time()),count=g.album?.count||0
   if(op==='photo'&&k===10&&count){s.frames[i]=(s.frames[i]+1)%count;t.save()}
   const act=['','Pick fruit','Gather flowers','Feed hens · 1 fruit','Feed sheep · 1 fruit','Pick herbs','Sell carvings · 1 wood','Catch fish'][k]
   const animals=k===3||k===4,fruit=v.count('fruit')
   if(op==='name'&&animals){s.names[i]=(s.names[i]+1)%names.length;t.save()}
   if(op==='pollen'&&k===2&&t.skills.level('farming')>=10&&v.pay({flower:1})){
    s.colours[i]=1+(s.colours[i]+i+g.options.season)%3;t.save()
   }
   if(op==='favourite'&&k===2&&t.skills.level('farming')>=15){s.favourite=s.colours[i];t.save()}
   if(op==='reuse'&&k===2&&t.skills.level('farming')>=15&&whole(s.favourite,3)){s.colours[i]=s.favourite;t.save()}
   if(op==='hive'&&k===2&&t.skills.level('care')>=10){s.hive=i+1;t.save()}
   if(op==='bake'&&s.honey>0&&v.pay({fruit:1},{meal:2})){s.honey--;t.save()}
   const habits=animals?names[s.names[i]]+' · '+(k===3?'Curious · follows the bucket':'Shy · likes quiet feeding')+'. ':''
   const care=row(animals?btn('name:'+i,'Change name'):'',
    k===2&&t.skills.level('farming')>=10?btn('pollen:'+i,'Swap pollen · 1 flower'):'',
    k===2&&t.skills.level('farming')>=15?btn('favourite:'+i,'Remember hybrid')+btn('reuse:'+i,'Use saved colour',!whole(s.favourite,3)):'',
    k===2&&t.skills.level('care')>=10?btn('hive:'+i,s.hive===i+1?'Bees at work':'Move hive here',s.hive===i+1):'',
    s.honey?btn('bake:'+i,'Honey cakes · 1 fruit + honey ('+s.honey+')'):'')
   const stock=animals?'Bag · '+fruit+' fruit   /   Pantry · '+stored()+' fruit. ':''
   const withdraw=animals&&s.rank>=2&&!fruit&&stored()>0
   return card('Lot '+(i+1)+' · '+projects[k],k?habits+stock+(k===1?['Bud','Blossom','Green fruit','Ripe'][growth(wait)]+' · '+(t.skills.level('farming')>=5?'Autumn bonus · ':''):'')+yieldText[k]+(act?' every 75 seconds.':''):'Choose a project. Each price is in wood.',
    care+row(act?primary((withdraw?'feed:':'use:')+i,wait>0?'Ready in '+wait+'s':withdraw?'Withdraw one and feed':act,wait>0||animals&&!fruit&&!withdraw):'',k===10?(count?btn('photo:'+i,'Photo '+(s.frames[i]%count+1)+' / '+count+' · Next'):btn('camera:'+i,'Blank frame · Open camera in valley')):'',k?btn('postcard:'+i,'Take postcard'):'',last?.i===i?btn('undo:'+i,'Undo build'):'',btn('plan','Back to plan')))+
    card('Landscaping',k?'Preview the refund before replacing. Outdoor projects return half their timber, rounded down.':'Build directly on this empty lot.',
     '<div class="lot-options">'+projects.map((name,j)=>btn('set:'+i+':'+j,(j?name+' · '+costs[j]+' wood':'Clear')+'<small>'+yieldText[j]+'</small>',j===k||quote(i,j).net>g.farm.wood)).join('')+'</div>')
  }
  const short=['Open','Fruit','Flowers','Hens','Sheep','Glass','Tools','Pond','Bridge','Path','Photos']
  const at=here(),icons=['＋','♣','✿','◉','♧','♢','⚒','≈','⌒','⋯','▣']
  const plan='<div class="lot-grid">'+s.plots.map((n,j)=>btn('lot:'+j,'<b>'+icons[n]+'</b><span class="lot-long">'+projects[n]+'</span><span class="lot-short" aria-hidden="true">'+short[n]+'</span>'+(at===j?'<small>You</small>':''),false,at===j?'main':'')).join('')+'</div>'
  return card(['','Cabin','Farmhouse','Woodland estate'][s.rank],['','Use the porch to go inside. Upgrade to store fruit.','The pantry stores 20 fruit. Upgrade to furnish an upstairs loft.','Visit the loft from Room style to furnish a second floor.'][s.rank],
   row(primary('door','Enter home'),s.rank<3?btn('upgrade','Upgrade · '+s.rank*6+' wood',g.farm.wood<s.rank*6):'',btn('gallery','Postcards'),btn('exit','Return to valley')))+
   card('↑ North · Home','Choose a built lot to take a postcard. The gate is due south.',plan)+
   (s.rank>=2?card('Pantry · '+stored()+' / 20','Store fruit for the animals.',row(btn('store','Store 1',stored()===20||!v.count('fruit')),btn('withdraw','Take 1',!stored()))):'')
 }
 return {id:'estate',label:'Homestead',gate,outside,near,blocked,enter,page,build,use,quote,undo,pantry,fed,points:()=>s.rank-1}
}}
