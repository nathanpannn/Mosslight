import {records,validRecords} from './lanternRun.js'
import {distance} from './land.js'
import {fairground} from './fairground.js'
const names=['Harvest lantern hunt','Fireworks on the brook','Christmas market','Blossom show']
const items=['Buried treasure','','Snowball','Wild bouquet']
const stops=[[-24.6,-17.65],[24.6,-17.65],[24.6,17.65],[-24.6,17.65]]
const directions=['northwest','northeast','southeast','southwest']
const flowers=['Camellia','Iris','Primrose']
const faces=['Happy','Sleepy','Surprised']
const fresh=()=>({run:records(),rounds:[0,0,0,0],found:[0,0,0,0],carved:-1,fish:-1,snow:0,gift:false,bouquet:[],ribbon:0})
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const four=(a,max)=>Array.isArray(a)&&a.length===4&&a.every(n=>int(n,0,max))
const valid=f=>!!f&&(f.run===undefined||validRecords(f.run))&&four(f.rounds,999999)&&four(f.found,7)&&int(f.carved,-1,2)&&int(f.fish,-1,999999)&&int(f.snow,0,3)&&
 typeof f.gift==='boolean'&&Array.isArray(f.bouquet)&&f.bouquet.length<=3&&f.bouquet.every(n=>int(n,0,2))&&int(f.ribbon,0,3)
export const festivals={key:'fair',fresh,valid,create(t,f){
 const {g,s,v}=t
 f.run??=records()
 f.run.rush??=0
 f.run.surge??=0
 f.run.flight??=0
 f.run.v083??=0
 f.run.v084??=0
 f.run.badges??=0
 t.pages.push(['fair','Festival'])
 t.layers.push(fairground)
 const season=()=>g.options.season
 const catches=()=>f.fish<0?0:Math.max(0,s.farmstead.casts-f.fish)
 const order=()=>[0,1,2].map(i=>(f.rounds[3]+i*2)%3)
 const matched=()=>f.bouquet.length===3&&order().every((j,i)=>f.bouquet[i]===j)
 const ready=()=>[f.carved>=0&&f.found[0]===7,catches()>=3,f.snow===3&&f.gift,matched()][season()]
 const standing=()=>({x:2.39,z:11.4,name:names[season()],key:'fair',r:2.71})
 function locations(){
  const k=season()
  if(k!==0&&k!==2||k===0&&f.carved<0)return []
  return [0,1,2].map(i=>{
   const n=(i+f.rounds[k]+k)%4,[x,z]=stops[n]
   return {x,z,i,name:items[k],key:'fair:find:'+i,r:2.65,hint:directions[n]+' corner'}
  }).filter(q=>!(f.found[k]&(1<<q.i)))
 }
 const options=()=>season()===3&&t.list().some(p=>p.kind==='garden')||v.bag.flower>0
 function play(a,i){
  const k=season()
  if(a==='find'){
   const q=locations().find(q=>q.i===i)
   if(!q||distance(q,v.pos)>q.r||v.zone!=='village')return false
   f.found[k]|=1<<i
   if(k===2)f.snow++
   t.notice=q.name+' found. '+(locations().length?locations().length+' left.':'The festival table is ready.')
  }else if(k===0&&a==='face'&&int(i,0,2))f.carved=i
  else if(k===1&&a==='start'&&f.fish<0)f.fish=s.farmstead.casts
  else if(k===2&&a==='gift'&&!f.gift){
   if(!v.roomFor(null,{star:1}))return false
   if(t.farmstead.crop()>=0)t.farmstead.consume()
   else if(v.count('fruit'))v.pay({fruit:1})
   else return false
   f.gift=true;v.pay({},{star:1});t.notice='Your parcel is under the tree. A guest left a star piece in exchange.'
  }else if(k===2&&a==='shop'&&int(i,0,2)&&v.pay({coin:2},{[['tea','cloth','flower'][i]]:1}))t.notice='Wrapped and packed!'
  else if(k===3&&a==='flower'&&options()&&int(i,0,2)&&f.bouquet.length<3)f.bouquet.push(i)
  else if(k===3&&a==='undo'&&f.bouquet.length)f.bouquet.pop()
  else if(a==='finish'&&ready()){
   if(!v.roomFor(null,{coin:10}))return false
   if(k===3&&!t.list().some(p=>p.kind==='garden')&&!v.pay({flower:1}))return false
   if(k===3)f.ribbon=1+f.rounds[k]%3
   f.rounds[k]++;f.found[k]=0
   if(k===0)f.carved=-1
   if(k===1)f.fish=-1
   if(k===2){f.snow=0;f.gift=false}
   if(k===3)f.bouquet=[]
   v.pay({},{coin:10})
   t.fireworks=g.time;v.pos.set(0,0,13.4);g.heading=0;g.cheer=1.9
   g.message(names[k]+' · +10 coins · stamp earned!',3.8)
  }else return false
  t.save();return true
 }
 function menu({show,card,row,btn,primary,close},op,a,b){
  if(op!=='fair')return false
  const k=season()
  if(a==='season'){close();g.settings.open('season');return true}
  if(a==='run'){close();g.lantern.open(f.run);return true}
  if(a==='go'){close();v.pos.set(0,0,12.54);return true}
  if(a==='repeat'){close();v.pos.set(0,0,13.4);t.fireworks=g.time;return true}
  if(a){
   if(!play(a,+b))t.notice='Check the requirements and try again.'
   else if(a==='finish'){close();return true}
  }
  const trail=()=>locations().length?card('Search the village edges','Look for a glowing '+items[k].toLowerCase()+' in the '+locations()[0].hint+'. Walk up to it and interact. The stone ford crosses the brook.',row(primary('walk','Continue searching'))):''
  let html=''
  if(k===0)html=card('Carve a pumpkin',f.carved<0?'Choose a face to begin the treasure hunt.':faces[f.carved]+' lantern · '+(3-locations().length)+' of 3 treasures found',
   row(...faces.map((face,i)=>btn('fair:face:'+i,face,false,i===f.carved?'selected':''))))+trail()
  if(k===1)html=card('Fishing challenge','Land three fish after signing up. Sell or cook them whenever you like. '+Math.min(3,catches())+' / 3 caught.',
   row(f.fish<0?primary('fair:start','Sign up'):primary('fish','Cast at the brook')))
  if(k===2)html=card('Build a snowman',f.snow+' / 3 snowballs · Watch your snowman grow at the festival stand.',row(btn('fair:go','See snowman')))+trail()+
   card('Exchange a gift','Wrap one garden crop or valley fruit for a neighbour. They’ll give you a star piece.',row(btn('fair:gift',f.gift?'Gift exchanged':'Wrap produce',f.gift||t.farmstead.crop()<0&&!v.count('fruit')),btn('farm','Grow a crop')))+
   card('Christmas stall','Two coins per parcel.',row(...['Spiced tea','Woven cloth','Winter flowers'].map((name,i)=>btn('fair:shop:'+i,name,v.bag.coin<2))))
  if(k===3)html=card('Flower competition','Plant a wild garden on the village plan or bring one wildflower. Arrange a bouquet for this year’s judges.<br>Requested · '+order().map(i=>flowers[i]).join(' → ')+'<br>Yours · '+(f.bouquet.map(i=>flowers[i]).join(' → ')||'Empty'),
   row(...flowers.map((name,i)=>btn('fair:flower:'+i,name,!options()||f.bouquet.length>=3)),btn('fair:undo','Undo',!f.bouquet.length),btn('plan','Garden plan')))
  show(names[k],card('Lantern Run','Festival · Practice · Infinite'+(f.run.lantern?' · Paper lantern earned':''),row(primary('fair:run','Play Lantern Run')))+row(btn('fair:season','Graphics → Season'))+'<p>Each celebration earns 10 coins and a stamp. Your unfinished events stay here.</p>'+
   (ready()?row(primary('fair:finish',k===1?'Launch fireworks':'Celebrate & collect')):'')+html+
   card('Festival passport',names.map((name,j)=>(f.rounds[j]?'★ ':'☆ ')+name+' · '+f.rounds[j]).join('<br>'),
   row(btn('fair:go','Visit festival'),f.rounds[k]?btn('fair:repeat','Replay celebration'):'')),'fair')
  return true
 }
 return {locations,play,menu,ready,targets:()=>[standing(),...locations()],points:()=>f.rounds.filter(Boolean).length*4}
}}
