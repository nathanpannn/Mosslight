import {validRoom} from './dwelling.js'
import {whole,spot,closest,listOf,sane} from './wildlife.js'
import {distance} from './land.js'
export const projects=['Empty','Orchard','Flower patch','Hen house','Sheep barn','Greenhouse','Workshop','Pond','Bridge','Stone path','Gallery']
const costs=[0,2,1,3,4,5,6,3,4,1,4]
export const beds=Array.from({length:12},(_,i)=>({x:(i%4-1.5)*7,z:(Math.floor(i/4)-1)*7}))
export const cabin={x:0,z:-12}
const fresh=()=>({rank:1,plots:beds.map(()=>0),next:beds.map(()=>0),harvest:0,photo:0})
const valid=s=>!!s&&whole(s.rank,3)&&s.rank>0&&listOf(s.plots,12,n=>whole(n,10))&&listOf(s.next,12,sane)&&whole(s.harvest)&&whole(s.photo,11)&&(!s.room||validRoom(s.room))
export const estate={key:'estate',fresh,valid,create(t,s){
 const {g,v}=t
 const gate=spot(t,15,90,'estate:gate','Homestead trail')
 const outside=()=>closest(g,[gate],3.6)
 const home=()=>v.zone==='estate'
 const here=()=>beds.findIndex(p=>distance(p,v.pos)<3.8)
 function near(){
  if(distance(cabin,v.pos)<4.32)return {name:'Enter home',key:'field:estate:door'}
  const i=here()
  if(i>=0)return {name:s.plots[i]?projects[s.plots[i]]:'Build here',key:'field:estate:lot:'+i}
  return undefined
 }
 const blocked=(x,z)=>distance(cabin,{x,z})<2.65||beds.some((p,i)=>[3,4,5,6,10].includes(s.plots[i])&&Math.abs(p.x-x)<2.4&&Math.abs(p.z-z)<2.14)
 function enter(){
  if(!v.enter('estate'))return false
  v.pos.set(0,0,11);g.heading=Math.PI
  return true
 }
 const time=()=>t.s.wildlife.time
 function build(i,n){
  if(!home()||!beds[i]||!whole(n,10)||s.plots[i]===n)return false
  if(!v.pay({wood:costs[n]},{wood:Math.floor(costs[s.plots[i]]/2)}))return false
  s.plots[i]=n;s.next[i]=time()
  if(blocked(v.pos.x,v.pos.z))v.pos.set(beds[i].x,0,beds[i].z+2.82)
  if(n)t.skills?.earn('crafting',5)
  t.save();return true
 }
 function use(i){
  const k=s.plots[i]
  if(!home()||!(k>=1&&k<=7)||s.next[i]>time())return false
  const cost=[null,null,null,{fruit:1},{fruit:1},null,{wood:1},null][k]
  const reward=[null,{fruit:3},{flower:3},{meal:2},{cloth:2},{herb:3},{coin:5},{fish:1}][k]
  if(!v.pay(cost,reward)){t.notice='You need '+(k===6?'one log.':'one fruit to feed your animals.');return false}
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
  if(op==='exit'){close();v.leave();return}
  if(op==='door'&&t.dwelling.enter(-2)){close();return}
  if(op==='upgrade'&&s.rank<3&&v.pay({wood:s.rank*6})){s.rank++;t.save()}
  const i=Number(a)
  if(beds[i]){
   if(op==='set')build(i,+b)
   if(op==='use')use(i)
   if(op==='photo'){s.photo=(s.photo+1)%Math.max(1,g.album?.count||0);t.save()}
   const k=s.plots[i],wait=Math.ceil(s.next[i]-time())
   const act=['','Pick fruit','Gather flowers','Feed hens · 1 fruit','Feed sheep · 1 fruit','Pick herbs','Sell carvings · 1 wood','Catch fish'][k]
   return card('Lot '+(i+1)+' · '+projects[k],k?'Replacing this project returns half its timber, rounded down.':'Choose a project. Each price is in wood.',
    row(act?primary('use:'+i,wait>0?'Ready in '+wait+'s':act,wait>0):'',k===10?btn('photo:'+i,'Next photo · '+(g.album?.count||0),!g.album?.count):'',btn('plan','Back to plan')))+
    card('Landscaping','Select a project to build immediately.',row(...projects.map((name,j)=>btn('set:'+i+':'+j,j?name+' · '+costs[j]:'Clear',j===k||costs[j]>g.farm.wood))))
  }
  return card(['','Cabin','Farmhouse','Woodland estate'][s.rank],'Walk to your front door to decorate, or choose a lot below. Use the gallery to display journal photos and trophies.',
   row(primary('door','Enter home'),s.rank<3?btn('upgrade','Upgrade · '+s.rank*6+' wood',g.farm.wood<s.rank*6):'',btn('exit','Return to valley')))+
   [0,4,8].map((start,j)=>card(['North','Middle','South'][j]+' lots','West to east',row(...s.plots.slice(start,start+4).map((n,k)=>btn('lot:'+(start+k),(start+k+1)+' · '+projects[n]))))).join('')
 }
 return {id:'estate',label:'Homestead',gate,outside,near,blocked,enter,page,build,use,points:()=>s.rank-1}
}}
