import {distance,clamp} from './land.js'
import {whole,listOf} from './wildlife.js'
import {regions} from './regionList.js'

const fresh=()=>({area:0,steps:regions.map(()=>0),awards:regions.map(()=>0),gems:regions.map(()=>0),decor:-1})
const six=a=>listOf(a,6,n=>whole(n))
const valid=s=>!!s&&whole(s.area,5)&&listOf(s.steps,6,n=>whole(n,3))&&six(s.awards)&&six(s.gems)&&(s.decor===-1||whole(s.decor,5))
export const journeys={key:'journeys',fresh,valid,create(t,s){
 const {g,v}=t
 let vx=0,vz=0
 const inside=()=>v.zone==='expedition'
 const checkpoints=()=>regions[s.area].route
 const goal=()=>checkpoints()[s.steps[s.area]]
 function enter(i){
  if(!whole(i,5)||!v.enter('expedition'))return false
  s.area=i;vx=vz=0;g.heading=Math.PI;v.pos.set(0,0,12)
  t.save();g.message(regions[i].title+' · Follow the gold light',4);return true
 }
 const nearby=()=>inside()&&goal()&&distance(v.pos,goal())<2.55
 const near=()=>nearby()?{name:regions[s.area].act,key:'field:journeys:stop'}:undefined
 function move(dt,down){
  const x=down('KeyD')-down('KeyA'),z=down('KeyS')-down('KeyW'),i=s.area
  const speed=[5,6.6,10,5.5,5.4,8.5][i]*(down('ShiftLeft')?1.32:1)/Math.max(1,Math.hypot(x,z))
  const k=1-Math.exp(-dt*[17,4,2.7,5,18,5][i])
  vx+=(x*speed-vx)*k;vz+=(z*speed-vz)*k;g.aim=0
  const p=v.pos
  p.x=clamp(p.x+vx*dt,-13,13);p.z=clamp(p.z+vz*dt,-13,13)
  g.speed=Math.hypot(vx,vz)
  if(i===5&&nearby())collect()
  return true
 }
 function collect(choice){
  const i=s.area,region=regions[i],j=s.steps[i]
  if(!nearby()||j>2)return false
  if(i===4&&choice!==[2,0,1][j]){t.notice='The stone stays dark. Look at the carved symbol.';return false}
  s.gems[i]=Math.min(999999,s.gems[i]+1);s.steps[i]++
  if(i===1){v.pay(null,{fish:1});t.skills.earn('fishing',5)}
  if(j===2){
   s.awards[i]=Math.min(999999,s.awards[i]+1)
   v.pay(null,{coin:6});t.skills.earn('exploration',10)
   const id='trail'+i
   if(g.wardrobe&&!g.wardrobe.owned.includes(id)){g.wardrobe.owned.push(id);g.save()}
   g.message(region.title+' complete · Check your Wardrobe',5)
  }else g.message(region.ore+' · '+(j+1)+' / 3')
  t.save();return true
 }
 function page({row,btn,primary,card,close},op,a){
  const i=s.area,k=Number(a),r=regions[i],n=s.steps[i]
  if(op==='start'&&enter(k)){close();return}
  if(op==='leave'){close();v.leave();return}
  if(op==='repeat'&&n===3){s.steps[i]=0;enter(i);close();return}
  if(op==='craft'&&whole(k,5)&&s.gems[k]>=3&&s.decor!==k){
   s.gems[k]-=3;s.decor=k;t.skills.earn('crafting',7);t.save();t.notice='Your homestead lantern now glows with '+regions[k].ore+'.'
  }
  if((op==='take'||op==='rune')&&collect(k)){close();return}
  let html=''
  if(inside()){
   const buttons=i===4?[0,1,2].map(j=>btn('rune:'+j,['Sun','Moon','Leaf'][j])).join(''):primary('take',r.act)
   const puzzle=i===4&&n<3?' The stone shows '+['a leaf','the sun','the moon'][n]+'.':''
   html=card(r.title+' · '+n+' / 3',n===3?'Complete. Find your new cap at the barber.':r.tip+puzzle,
    row(n===3?primary('repeat','Try again'):nearby()?buttons:primary('resume','Keep exploring'),btn('leave','Return to valley')))
   if(op==='resume'){close();return}
  }
  return html+card('Passage book','Follow each gold beacon. Interact close to it. Your route saves after every stop. Three local treasures light the lantern beside your cabin.')+
   regions.map((q,j)=>card(q.title+' · '+s.steps[j]+' / 3',q.tip+' '+q.ore+' × '+s.gems[j]+' · '+s.awards[j]+' trips',
    row(!inside()||j!==i?btn('start:'+j,'Travel'):'',s.decor===j?'Lantern lit':s.gems[j]>=3?btn('craft:'+j,'Make lantern · 3'):'')
   )).join('')
 }
 const title=()=>regions[s.area].title
 const hint=()=>s.steps[s.area]===3?'Complete · Open Regions to replay':(s.steps[s.area]+1)+' / 3 · '+regions[s.area].act
 return {title,hint,id:'journeys',label:'Regions',enter,move,near,goal,collect,page}
}}
