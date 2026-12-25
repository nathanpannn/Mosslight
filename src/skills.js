import {whole} from './wildlife.js'
const trades={
 farming:['Farming','Harvest fields and berry beds','Cross-pollinate fruit to grow extra seeds'],
 fishing:['Fishing','Reel in fish or fish at your home pond','Moon rod widens the catch window and lands a bonus koi'],
 forestry:['Forestry','Chop or replant trees','Ancient timber adds two logs and free replanting'],
 cooking:['Cooking','Make meals at the village kitchen','Cook star soup to fill all three village boosts'],
 exploration:['Exploration','Explore on foot, awaken spirits or finish events','Glide faster and climb steep slopes'],
 care:['Animal care','Leave treats or tend hens and sheep','Rare sanctuary visitors appear in every habitat'],
 crafting:['Crafting','Make fences, furniture and projects','Masterwork joinery saves two wood on furniture']
}
const fresh=()=>Object.fromEntries(Object.keys(trades).map(k=>[k,0]))
const valid=s=>!!s&&Object.keys(trades).every(k=>whole(s[k],200))
export const skills={key:'skills',fresh,valid,create(t,s){
 const {g,v}=t
 const level=k=>Math.min(20,1+Math.floor(s[k]/10))
 const master=k=>level(k)===20
 const total=()=>Object.keys(trades).reduce((n,k)=>n+level(k),0)
 let walk=0
 function earn(k,n){
  if(!Object.hasOwn(trades,k)||!whole(n,200)||!n||master(k))return false
  const before=level(k),old=s[k]
  s[k]=Math.min(190,s[k]+n)
  g.skillCue={until:g.time+2.2,label:trades[k][0]+'  +'+(s[k]-old)+' XP  ·  '+(master(k)?'Mastered':s[k]%10+' / 10')}
  if(level(k)>before){
   const milestones=Math.floor(level(k)/5)-Math.floor(before/5)
   if(milestones>0)v.pay(null,{coin:3*milestones})
   g.message?.(trades[k][0]+' · Level '+level(k)+(master(k)?' · Mastered':''),3)
  }
  v.save();return true
 }
 function tick(dt){
  if(!g.inside&&!g.free&&!v.flight&&g.speed>1&&g.speed<20&&!master('exploration')){
   walk+=dt*Math.min(g.speed,10)
   if(walk>=85){walk=0;earn('exploration',1)}
  }
 }
 function page({card,btn},op){
  if(op==='soup'&&master('cooking')&&v.pay({herb:1,star:1})){
   t.s.farmstead.buffs.fill(180);t.notice='All three boosts are active for three minutes.';t.save()
  }
  return card('Level total · '+total()+' / 140','Practice any skill. Every five levels earns three coins. Reach level 20 to unlock its specialty.')+
   Object.entries(trades).map(([k,[name,hint,prize]])=>card(name+' · '+level(k)+' / 20',
    (master(k)?'Mastered. ':hint+' · '+(s[k]%10)+' / 10 XP · '+(Math.ceil((level(k)+1)/5)*5*10-10-s[k])+' XP to level '+(Math.ceil((level(k)+1)/5)*5)+'. ')+prize+'.',
    k==='cooking'&&master(k)?btn('soup','Star soup · 1 herb + 1 star',!v.count('herb')||!v.count('star')):'')).join('')
 }
 return {id:'skills',label:'Skills',earn,level,master,total,tick,page}
}}
