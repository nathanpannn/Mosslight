import {lots,owner} from './lots.js'
import {gate} from './villageMap.js'
import {selectTime} from './clock.js'
const choices=['estate','wildlife','town:friends','estate','town:nature','town:fair','events']
const stops=['Home gate','Animal sign','Village guests','Farm lots','Nature guide','Festival table','Event trail']
const ids=['','walk','event','friends','home',...choices.map((_,i)=>'goal'+i),...choices.map((_,i)=>'wild'+i)]
export const validTrail=s=>(s.until===undefined||Number.isFinite(s.until)&&s.until>=0)&&(s.trail===undefined||ids.includes(s.trail))&&['tour','fixed'].every(k=>s[k]===undefined||typeof s[k]==='boolean')
export function valleyGuide(t,s,goals){
 const {g,v}=t
 const clear=()=>{if(s.trail){s.trail='';v.save()}}
 function pin(id){
  if(!ids.includes(id))return false
  if(id){
   if(v.zone)v.leave()
   v.track(-1)
   g.journal.override=false;g.farm.pin=null;t.tracking=false
   if(!g.journal.enabled)g.journal.toggle?.()
  }
  const now=t.s.wildlife.time,len=id==='friends'?100:150
  s.until=now+len-now%len+25
  if(id==='event'||id==='goal6')t.events.extend()
  s.trail=id;v.save()
  return true
 }
 function guide(){
  const k=s.trail
  if(!k||g.inside||v.zone||g.farm.pin||g.journal.override||v.step())return
  const i=+k.at(-1),goal=k.startsWith('goal')
  let target,title,tip
  if(goal){
   const [name,n,total]=goals()[i]
   title=name+' · '+Math.min(total,n)+' / '+total
   if(n>=total)return {title,tip:t.age()===4?'Living world → Guardian · Claim seal':'Grow the Heart Tree · '+t.score()+' / 90',target:gate,tracked:true}
   target=i===1?t.wildlife.suggest():i===6?t.events.target():choices[i]==='estate'?t.estate.gate:gate
   tip=stops[i]
  }else if(k.startsWith('wild'))target=t.wildlife.sites[i]
  else if(k==='home')target=t.estate.gate
  else if(k==='walk')target=t.walks.target()
  else if(k==='friends')target=t.social.current?.at
  else target=t.events.target()
  return {target,tracked:true,title:title||target?.name||'Trail complete',tip:target?(tip||'Follow the paw prints')+' · '+Math.round(Math.hypot(g.p.x-target.x,g.p.z-target.z))+' m':'Open Living world for the next stop'}
 }
 function shortcut(i){
  const page=choices[i]
  if(!page)return
  if(page.startsWith('town:')){
   if(v.zone!=='village'&&!t.enter())return
   return v.open('town',page.slice(5))
  }
  v.open('field:'+page)
 }
 function help({row,btn,primary,button,card,close},op,a){
  if(op==='pin'&&pin(a||'')){close();return true}
  if(op==='activity'&&choices[+a]){shortcut(+a);return true}
  if(op==='dismiss'||op==='tour'){s.tour=op==='dismiss';v.save()}
  if(op==='auto'||op==='fixed'){
   s.fixed=true;v.save()
   if(op==='auto'){selectTime(g,3);g.save()}
  }
  const intro=!s.tour?card('Three places to start','Find the paw sign and observe its visitor. Follow the home gate trail to build your cabin garden. Travel to Bamboo Forest and approach a beetle slowly.',
   row(button('wildlife','Animals'),btn('pin:home','Walk home'),button('journeys','Expeditions'),btn('dismiss','Got it'))):btn('tour','Show introduction')
  const day=card('What changes when?','A day lasts 24 minutes on Auto. Village requests refresh every 2 minutes, outings every 100 seconds and events every 150 seconds of play. Changing the light keeps those timers running.')
  return op==='intro'?intro:intro+day
 }
 function growth({card}){
  const w=g.farm.wood,plots=t.s.plots,open=plots.filter((p,i)=>!p&&owner(plots,i)===i&&!lots[i].green&&!lots[i].stream).length
  const upgrades=plots.filter(p=>p&&p.rank<3).map(p=>3*p.rank).sort((a,b)=>a-b)
  const lines=[
   open&&w?'Build a path · 1 wood for 2 growth':'Collect logs or trade a coin for wood in the market',
   upgrades.length&&w>=upgrades[0]?'Upgrade a building · '+upgrades[0]+' wood for 2 growth':v.ready()?'Deliver an order every village day · 1 growth per pair':'Finish a character story · 2 growth each',
   t.forest.points()<24?'Record a new Nature discovery · 3 growth, no wood':'Harvest crops in the village garden for growth'
  ]
  return card('Growth · '+t.score()+' / 90 · '+w+' wood',lines.join('<br>'))
 }
 function grace(kind){
  if(kind==='event')return t.events.grace()
  const left=(s.until||0)-t.s.wildlife.time
  return left>0&&left<=25&&s.trail===kind?Math.ceil(left):0
 }
 return {guide,pin,clear,help,growth,grace}
}
