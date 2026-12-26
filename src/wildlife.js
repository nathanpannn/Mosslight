import {distance,river} from './land.js'
import {wildArt} from './wildArt.js'

export const habitats=[
 ['Orchard deer',7,36,'Graze by day. Approach slowly.'],
 ['Red fox',-65,34,'Hunts through dawn, dusk and night.'],
 ['Burrow rabbits',-31,-21,'Hop out in daylight.'],
 ['Duck family',river(35)-6.4,35,'Swim on Willow Brook by day.'],
 ['Rain frogs',-24,60,'Come out when the ground is wet.'],
 ['Tawny owl',-87,72,'Roosts by moonlight.'],
 ['Fireflies',63,48,'Gather at night.']
]
export const whole=(n,max=999999)=>Number.isInteger(n)&&n>=0&&n<=max
export const listOf=(a,n,check)=>Array.isArray(a)&&a.length===n&&a.every(check)
export const sane=n=>Number.isFinite(n)&&n>=0&&n<=1e10
export function closest(g,points,r){
 let best,score=r
 for(const p of points)if(p&&Math.abs(g.p.y-p.y)<3.8&&distance(g.p,p)<score){best=p;score=distance(g.p,p)}
 return best
}
export function spot(t,x,z,key,name,r=1.4){
 const p=t.v.safe(x,z,r,850)||t.v.safe(x,z,.7,1200)
 return {...(p||{x,z,y:t.g.terrain.floor(x,z)}),key:'field:'+key,name}
}
export const visitors=['Moonbeam stag','Silver brush','Snowdrop rabbits','Pearl drake','Mint frog','Ivory owl','Star lanterns']
const fresh=()=>({time:0,nests:habitats.map(()=>({seen:false,station:false,trust:0,next:0}))})
const valid=s=>!!s&&sane(s.time)&&listOf(s.nests,habitats.length,p=>!!p&&typeof p.seen==='boolean'&&typeof p.station==='boolean'&&whole(p.trust,3)&&sane(p.next))
export const wildlife={key:'wildlife',fresh,valid,create(t,s){
 const {g,v}=t,sites=habitats.map(([name,x,z],i)=>spot(t,x,z,'wildlife:look:'+i,name,2.3))
 const active=i=>[g.mode!==2,g.mode!==0,g.mode!==2,g.mode!==2,g.wet>.15||g.rain>.1,g.mode===2,g.mode===2][i]
 const count=()=>s.nests.filter(n=>n.trust===3).length
 const rare=i=>s.nests[i].trust===3||t.skills?.master('care')||t.events?.aurora?.()
 const outside=()=>closest(g,sites,4.8)
 function suggest(){
  const available=(_,i)=>{
   const n=s.nests[i]
   if(n.trust===3)return false
   if(!n.seen)return active(i)
   return n.station?s.time>=n.next&&v.count('fruit')>0:g.farm.wood>=2
  }
  return sites.find(available)||sites.find((_,i)=>s.nests[i].trust<3&&active(i))||sites.find((_,i)=>s.nests[i].trust<3)
 }
 function act(op,i){
  const n=s.nests[i]
  if(!n||v.zone||g.inside||outside()!==sites[i])return false
  if(op==='look'&&active(i)&&!n.seen){n.seen=true;v.pay(null,{coin:1});t.notice='First sighting! You earned a coin.'}
  else if(op==='build'&&n.seen&&!n.station&&v.pay({wood:2})){n.station=true;t.notice='Feeder ready. Leave fruit three times to restore this habitat.'}
  else if(op==='feed'&&n.station&&n.trust<3&&s.time>=n.next&&v.pay({fruit:1})){
   n.next=s.time+30;n.trust++;t.skills?.earn('care',4)
   if(n.trust===3){v.pay(null,{coin:4});t.notice='Habitat restored! Look for '+visitors[i]+'.'}
   else t.notice='You left a treat. Come back in 30 seconds of play.'
  }else return false
  t.save();return true
 }
 function page({card,row,btn,button,primary,visit},op,arg){
  const i=Number(arg),q=sites[i]
  if(op==='go'&&q&&visit(q)){
   if(i===3){g.aim=Math.atan2(river(36)-g.p.x,g.p.z-36)-.33;g.pitch=.37;g.zoom=5.6}
   return
  }
  if(q)act(op,i)
  const detail=q&&outside()===q&&!v.zone&&!g.inside
  const intro=card('Sanctuary   ·   '+count()+' / 7 restored','Visit a habitat, then use Interact near its sign. Observe an animal, build a feeder and earn trust. Change time or rain in Settings to find shy animals.')
  return intro+habitats.map(([name,,,hint],k)=>{
   const n=s.nests[k],wait=Math.max(0,Math.ceil(n.next-s.time)),local=detail&&k===i
   return card(name+'   ·   '+(active(k)?'Active':'Resting'),hint+' '+(n.trust===3?'Look for '+visitors[k]+'.':n.station?'Trust '+n.trust+' / 3':n.seen?'Observed.':''),
    row(local?(!n.seen?btn('look:'+k,'Observe',!active(k)):!n.station?primary('build:'+k,'Build feeder · 2 wood',g.farm.wood<2):n.trust<3?primary('feed:'+k,wait?'Return in '+wait+'s':'Leave 1 fruit',wait||!v.count('fruit')):''):'',button('guardian:pin:wild'+k,'Walk'),btn('go:'+k,'Visit habitat')))
  }).filter((_,k)=>!detail||k===i).join('')+(detail?btn('all','All habitats'):'')
 }
 return {id:'wildlife',label:'Wildlife',sites,suggest,outside,act,page,active,count,rare,art:scene=>wildArt(scene,t,s,sites,active,rare),
  tick(dt){
   const before=Math.floor(s.time/15)
   s.time+=dt
   if(!t.s.claimed&&Math.floor(s.time/15)!==before)v.save()
  },points:count}
}}
