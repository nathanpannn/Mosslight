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
export const milestones={
 farming:['Season preview','Swap flower pollen','Remember hybrid colours'],
 fishing:['Spot a rare ripple','Prepare bait','Deep-water catch'],
 forestry:['Find mature trees','Collect fallen twigs','Grow a grove'],
 cooking:['Preview portions','Pack a picnic','Regional supper'],
 exploration:['Sketch a landmark','Read treasure maps','Mark an updraft'],
 care:['Learn preferences','Keep bees','Pond visitors'],
 crafting:['Preview timber costs','Paint a sign','Keep workshop plans']
}
export const unlocked=(xp,step)=>Number.isInteger(xp)&&[5,10,15,20].includes(step)&&xp>=(step-1)*10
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
 function page({card,btn,button,row,visit},op){
  const e=t.s.estate
  if(op==='sketch'&&level('exploration')>=5){const place=g.title||'Valley';t.notice='Sketch added · '+place;g.journal.record('sketch'+g.options.season)}
  if(op==='picnic'&&level('cooking')>=10&&v.pay({fruit:1,herb:1},{meal:1}))t.notice='A picnic is packed in Supplies.'
  if(op==='local'&&level('cooking')>=15&&v.pay({[ ['fruit','fish','herb','flower'][g.options.season] ]:1},{meal:1}))t.notice='A seasonal supper is ready.'
  if(op==='bait'&&level('fishing')>=10&&!e.bait&&v.pay({herb:1})){e.bait=true;t.notice='Your next catch has a wider window.';t.save()}
  if(op==='twigs'&&level('forestry')>=10&&e.twigs!==t.neighbours.day()&&v.roomFor({},{wood:1})&&v.pay({},{wood:1})){e.twigs=t.neighbours.day();t.notice='Collected one fallen twig.';t.save()}
  if(op==='grove'&&level('forestry')>=15&&!e.grove&&v.pay({wood:2})){e.grove=true;t.save()}
  if(op==='tree'&&level('forestry')>=5){
   const tree=g.items.filter(q=>q.tree&&!q.felled).sort((a,b)=>Math.hypot(a.x-g.p.x,a.z-g.p.z)-Math.hypot(b.x-g.p.x,b.z-g.p.z))[0]
   if(tree&&visit(tree))return
  }
  if(op==='lift'&&level('exploration')>=15&&visit({x:0,z:4,y:g.terrain.floor(0,4)}))return
  const controls={
   farming:[button('estate','Orchards and flowers')],
   fishing:[level('fishing')>=10?btn('bait',e.bait?'Bait ready':'Prepare bait · 1 herb',!!e.bait):''],
   forestry:[btn('tree','Visit a mature tree'),level('forestry')>=10?btn('twigs','Gather twig',e.twigs===t.neighbours.day()):'',level('forestry')>=15?btn('grove','Plant a grove · 2 wood',!!e.grove):''],
   cooking:[level('cooking')>=10?btn('picnic','Picnic · fruit + herb'):'',level('cooking')>=15?btn('local','Supper · 1 '+['fruit','fish','herb','flower'][g.options.season]):''],
   care:[button('estate','Tend animals')],
   exploration:[btn('sketch','Sketch landmark'),level('exploration')>=10?button('journeys','Expedition map'):'',level('exploration')>=15?btn('lift','Visit meadow updraft'):''],
   crafting:[button('estate','Visit workshop')]
  }
  if(op==='soup'&&master('cooking')&&v.pay({herb:1,star:1})){
   t.s.farmstead.buffs.fill(180);t.notice='All three boosts are active for three minutes.';t.save()
  }
  return card('Level total · '+total()+' / 140','Practice any skill. Every five levels earns three coins. Reach level 20 to unlock its specialty.')+
   Object.entries(trades).map(([k,[name,hint,prize]])=>card(name+' · '+level(k)+' / 20',
    (master(k)?'Mastered. ':hint+' · '+(s[k]%10)+' / 10 XP · '+(Math.ceil((level(k)+1)/5)*5*10-10-s[k])+' XP to level '+(Math.ceil((level(k)+1)/5)*5)+'. ')+prize+'.<br>'+milestones[k].map((name,i)=>(unlocked(s[k],5+i*5)?'✓ ':'○ ')+(5+i*5)+' · '+name).join('<br>')+(master(k)?'<br>✦ Master emblem':''),
    (level(k)>=5?row(...controls[k]):'')+(
    k==='cooking'&&master(k)?btn('soup','Star soup · 1 herb + 1 star',!v.count('herb')||!v.count('star')):''))).join('')
 }
 return {id:'skills',label:'Skills',earn,level,master,total,tick,page}
}}
