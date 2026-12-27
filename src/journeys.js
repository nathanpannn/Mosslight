import {zoneLimits} from './zoneMotion.js'
import {distance,clamp} from './land.js'
import {whole,listOf} from './wildlife.js'
import {regions} from './regionList.js'

const zeros=()=>regions.map(()=>0)
const fresh=()=>({area:0,steps:zeros(),awards:zeros(),gems:zeros(),decor:-1,paints:0,best:zeros(),time:zeros()})
const six=a=>listOf(a,6,n=>whole(n))
const valid=s=>!!s&&whole(s.area,5)&&listOf(s.steps,6,n=>whole(n,3))&&six(s.awards)&&six(s.gems)&&(s.decor===-1||whole(s.decor,5))&&
 (s.paints===undefined||whole(s.paints,63))&&[s.best,s.time].every(v=>v===undefined||six(v))
const mirror=regions.map(r=>r.route.map((p,j)=>({x:-p.x+(j===1?1:0),z:p.z-(j===0?1:0)})))
const sets=regions.map((r,i)=>[r.route,mirror[i]])
// Place the replay current just off the direct line between the first two stops.
const currents=new Map(sets.flat().map(route=>{
 const [a,b]=route,x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z)*Math.sign(x)
 return [route,{x:a.x+x*.51+z*1.9/d,z:a.z+z*.51-x*1.9/d}]
}))
export const journeys={key:'journeys',fresh,valid,create(t,s){
 const {g,v}=t
 s.paints??=s.decor<0?0:1<<s.decor;s.best??=zeros();s.time??=zeros()
 let vx=0,vz=0,still=0,bob=0,alt=0,carry=0,bonus=0
 let riding=false,used=false
 const inside=()=>v.zone==='expedition'
 const route=(i=s.area)=>sets[i][(s.awards[i]-(s.steps[i]===3?1:0))&1]
 const goal=()=>route()[s.steps[s.area]]
 const current=()=>inside()&&s.awards[s.area]>0&&s.steps[s.area]===1&&!used?currents.get(route()):null
 const rune=j=>((route(4)===mirror[4]?[1,2,0]:[2,0,1])[j])
 const settled=()=>still>=.45
 const bite=()=>Math.abs((bob%2.4)-1.2)<.35
 const observed=()=>inside()&&goal()&&distance(v.pos,goal())<2.55
 const near=()=>observed()?{name:action(),key:'field:journeys:stop'}:undefined
 function action(){
  if(s.area===0&&!settled())return 'Stand still to settle the beetle'
  if(s.area===1)return bite()?'Bite! Reel now':'Wait for a bite'
  return regions[s.area].act
 }
 function reset(){
  vx=vz=still=bob=alt=carry=0
  riding=used=false
  const j=s.steps[s.area],p=j>0&&j<3?route()[j-1]:null
  v.pos.set(p?.x??0,0,p?.z??12)
  g.speed=0;g.heading=Math.PI
 }
 function enter(i){
  if(!whole(i,5)||!v.enter('expedition'))return false
  s.area=i;bonus=0;reset()
  t.save();g.message(regions[i].title+' · Follow the gold light',4);return true
 }
 function move(dt,down){
  const x=down('KeyD')-down('KeyA'),z=down('KeyS')-down('KeyW'),i=s.area
  const speed=[5,6.6,10,5.5,5.4,8.5][i]*(down('ShiftLeft')?1.32:1)/Math.max(1,Math.hypot(x,z))
  const brake=i===2&&!x&&!z
  const k=1-Math.exp(-dt*(brake?8:[17,4,2.7,5,18,5][i]))
  vx+=(x*speed-vx)*k;vz+=(z*speed-vz)*k;g.aim=0
  const p=v.pos,prevZ=p.z,wind=current()
  if(wind&&distance(p,wind)<1.35)riding=used=true
  if(riding){
   const q=goal(),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)
   // Brake just inside the target. Steering back breaks out early.
   if(dx*x+dz*z<-.45*d||d<=2.06||s.steps[i]!==1){riding=false;vx=vz=0}
   else{
    const step=Math.min(18,(d-2)/Math.max(.001,dt))/d
    vx=dx*step;vz=dz*step
   }
  }
  const [r,d,minZ]=zoneLimits('expedition',i)
  p.x=clamp(p.x+vx*dt,-r,r);p.z=clamp(p.z+vz*dt,minZ,d)
  g.speed=Math.hypot(vx,vz)
  if(g.speed>.25){
   const gap=Math.atan2(vx,vz)-g.heading
   g.heading+=Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-dt*11))
  }
  if(s.steps[i]<3){
   carry+=dt*100
   const inc=Math.floor(carry);carry-=inc;s.time[i]=Math.min(999999,s.time[i]+inc)
   still=observed()&&g.speed<.65?still+dt:0
   bob=observed()?bob+dt:0
   if(i===5){
    if(Math.abs(p.x)<1.9&&Math.abs(p.z-3)<2)alt=3.4
    else alt=Math.max(0,alt-dt*.41)
    if(observed())collect()
   }
   if(i===2&&prevZ>=-17&&p.z< -17&&!observed())g.message('Missed an arch? Open Regions to retry this checkpoint.')
  }else alt=Math.max(0,alt-dt*1.7)
  return true
 }
 function collect(choice){
  const i=s.area,region=regions[i],j=s.steps[i]
  if(!observed()||j>2)return false
  if(i===0&&!settled()){t.notice='Let go of movement for half a second to let it land.';return false}
  if(i===1&&!bite()){t.notice='Resume the trip and wait for the green ripple. Then interact.';return false}
  if(i===4&&choice!==rune(j)){t.notice='The stone stays dark. Look at the carved symbol.';return false}
  if(i===1){
   if(!t.farmstead.reel(bob*1000,0))return false
   v.pay(null,{fish:1})
  }
  if(i===5&&j>0&&alt>1.1){bonus++;v.pay(null,{star:1})}
  if(riding){riding=false;vx=vz=g.speed=0}
  still=bob=0
  s.gems[i]=Math.min(999999,s.gems[i]+1);s.steps[i]++
  if(j===2){
   const elapsed=Math.max(1,s.time[i])
   s.best[i]=Math.min(s.best[i]||elapsed,elapsed)
   s.awards[i]=Math.min(999999,s.awards[i]+1)
   v.pay(null,{coin:6});t.skills.earn('exploration',10)
   const id='trail'+i
   if(g.wardrobe&&!g.wardrobe.owned.includes(id)){g.wardrobe.owned.push(id);g.save()}
   g.message(region.title+' · '+(elapsed/100).toFixed(2)+'s · '+(bonus?bonus+' high rings':'Cap in Wardrobe'),5)
  }else if(current())g.message('Optional shortcut · Cross the mint arrows to ride the wind',4)
  else g.message(region.ore+' · '+(j+1)+' / 3')
  t.save();return true
 }
 function paint(k){
  if(!whole(k,5)||s.decor===k)return false
  if(!(s.paints&(1<<k))){
   if(s.gems[k]<3)return false
   s.gems[k]-=3;s.paints|=1<<k;t.skills.earn('crafting',7)
  }
  s.decor=k;t.save();t.notice='Your homestead lantern glows with '+regions[k].ore+'.';return true
 }
 function page({row,btn,primary,card,close,button},op,a){
  const i=s.area,k=Number(a),r=regions[i],n=s.steps[i]
  if(op==='start'&&enter(k)){close();return}
  if(op==='leave'){close();v.leave();return}
  if(op==='retry'&&inside()&&n<3){reset();close();return}
  if(op==='repeat'&&n===3&&inside()){s.steps[i]=0;s.time[i]=0;enter(i);close();return}
  if(op==='craft')paint(k)
  if((op==='take'||op==='rune')&&collect(k)){close();return}
  let html=''
  if(inside()){
   const buttons=i===4?[0,1,2].map(j=>btn('rune:'+j,['Sun','Moon','Leaf'][j])).join(''):
    (i===0&&!settled()||i===1&&!bite())?btn('resume','Resume and wait'):primary('take',r.act)
   html=card(r.title+' · '+n+' / 3',n===3?'Complete. Find your cap in the barber. Replay for another trail and a wind shortcut.':r.tip+(current()?' Take the mint arrows for a lift. Steer back to cancel.':''),
    row(n===3?primary('repeat','Other trail'):observed()?buttons:primary('resume','Keep exploring'),n<3?btn('retry','Retry checkpoint'):'',btn('leave','Return to valley')))
   if(i===1&&button)html+=card('Shell trail','Your expedition will pause at the last checkpoint.',row(button('seasons:enter:6','Take the coastal path')))
   if(op==='resume'){close();return}
  }
  return html+card('Passage book','Follow the beacons. Your progress saves at each stop. Craft a lantern finish once, then switch it for free.')+
   regions.map((q,j)=>card(q.title+' · '+s.steps[j]+' / 3',q.tip+' '+q.ore+' × '+s.gems[j]+' · '+s.awards[j]+' trips'+(s.best[j]?' · Best '+(s.best[j]/100).toFixed(2)+'s':''),
    row(!inside()||j!==i?btn('start:'+j,'Travel'):'',s.decor===j?'Lantern lit':s.paints&(1<<j)?btn('craft:'+j,'Use finish'):s.gems[j]>=3?btn('craft:'+j,'Make lantern · 3'):'')
   )).join('')
 }
 const title=()=>regions[s.area].title
 const hint=()=>s.steps[s.area]===3?'Complete · Open Regions to replay':(s.steps[s.area]+1)+' / 3 · '+(observed()?action():regions[s.area].act)
 return {title,hint,id:'journeys',label:'Regions',enter,move,near,goal,current,collect,page,variant:i=>Number(route(i)===mirror[i]),settled,bite,rune,route,paint,get alt(){return alt}}
}}
