import {distance} from './land.js'
const entries=[
 ['Sunwing butterflies',-93,-56,'Spring at Petal Grove','They follow the first flowering trees.','flower'],
 ['Mist stag',-86,57,'Misty weather in the western forest','Its antlers collect drops of silver fog.','herb'],
 ['Falling star',51,-85,'Night at Cloudrest Peak','Still warm after a journey through the night.','star'],
 ['Giant parasols',-41,8,'Wet ground near Clover Hill','The caps open after a soaking shower.','herb'],
 ['Crystal grotto',-101,4,'Look below the western ridge','The rock sings as you walk through it.'],
 ['Sky island',-10,-94,'Record four discoveries to open the sky gate','An orchard in the clouds, held aloft by a single root.'],
 ['Singing quartz',-4,-3,'Inside the crystal grotto','Trade quartz for coins at the village.'],
 ['Cloud pear',3.8,-2.5,'On the sky island','A sweet fruit with no shadow.','fruit']
]
const fresh=()=>({seen:0,quartz:0,visits:entries.map(()=>-1)})
const whole=(v,limit)=>Number.isInteger(v)&&v>=0&&v<=limit
const valid=f=>!!f&&whole(f.seen,255)&&whole(f.quartz,999999)&&Array.isArray(f.visits)&&f.visits.length===entries.length&&f.visits.every(n=>n===-1||whole(n,1e9))
export const forest={key:'forest',fresh,valid,create(t,f){
 const {g,v,s}=t
 t.pages.push(['nature','Nature'])
 const sites=entries.map(([name,x,z],i)=>{
  const area=i===6?'grotto':i===7?'isle':''
  const spot=area?null:v.safe(x,z,1.2,650)
  return {x:spot?.x??x,y:spot?.y??0,z:spot?.z??z,key:'wild:'+i,name,area}
 })
 const day=()=>Math.floor(s.clock/120)
 const seen=i=>!!(f.seen&(1<<i))
 const count=()=>sites.filter((q,i)=>seen(i)).length
 const room=()=>['grotto','isle'].includes(v.zone)
 function visible(i){
  if(!s.claimed)return false
  switch(i){
   case 0:return g.options.season===3
   case 1:return g.cloud>.33||g.mode===1
   case 2:return g.mode===2
   case 3:return g.wet>.18
   case 5:return count()>=4
   default:return true
  }
 }
 const near=()=>sites.find((q,i)=>q.area===v.zone&&visible(i)&&distance(v.zone?v.pos:g.p,q)<3.85&&Math.abs((v.zone?v.pos:g.p).y-q.y)<3.6)
 function observe(i){
  const q=sites[i]
  if(!q||q!==near())return false
  const first=!seen(i),reward=entries[i][5],ready=f.visits[i]!==day()
  f.seen|=1<<i;f.visits[i]=day()
  if(ready&&reward)v.pay({},{[reward]:1})
  if(ready&&i===6)f.quartz++
  if(first)v.pay({},{coin:3})
  t.save()
  if(i===4||i===5)return v.enter(i===4?'grotto':'isle')
  g.message((first?'Recorded · ':ready?'Found · ':'Already visited · ')+q.name+(first?' · +3 coins':''),3.2)
  return true
 }
 function menu({row,btn,primary,show,close,card},op,a,b){
  if(op!=='nature')return false
  if(a==='visit'){
   const i=Number(b),q=sites[i]
   if(visible(i)&&q&&!q.area&&v.go(q)){close();return true}
   t.notice='Try again when the conditions match.'
  }
  if(a==='sell'&&f.quartz&&v.pay({},{coin:8})){f.quartz--;t.save();t.notice='Quartz sold · +8 coins'}
  show('Nature encyclopedia','<p>'+count()+' / 8 recorded · Visit a habitat, then interact with the glowing discovery. Gather one sample per village day. Set a season in Landscapes. Mist also falls at dusk.</p>'+
   row(btn('nature:sell','Sell quartz ('+f.quartz+') · 8 coins',!f.quartz))+
   entries.map(([name,x,z,hint,story],i)=>card((seen(i)?'✓ ':'')+name,hint+(seen(i)?' · '+story:''),
    i<6?row(primary('nature:visit:'+i,visible(i)?'Visit habitat':'Out of sight',!visible(i))):'')).join(''),'nature')
  return true
 }
 return {sites,seen,near,visible,room,observe,menu,points:()=>count()*3}
}}
