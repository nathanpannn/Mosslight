import {distance,clamp,beacons,lifts,nest} from './land.js'
import {reserve} from './villageMap.js'

export const sectionYield=4
export const reach=7
const kinds=[0,1,2,6,7,8],step=Math.PI/4
const reserved=[...lifts,...beacons,{x:0,z:48},{x:-10,z:-101.2}]
export function end(b,sign){
 return {x:b.x+sign*Math.cos(b.turn*step),z:b.z+sign*Math.sin(b.turn*step)}
}
export const postKey=p=>Math.round(p.x*10000)+'/'+Math.round(p.z*10000)
function samples(b){
 return b.slot===2?[-1,-.5,0,.5,1].map(i=>end(b,i)):[b]
}
function radius(b){return b.slot===2?.145:b.slot===1?.39:.29}
export function makeBuilding(g,f,saved,announce){
 const t=g.terrain,pieces=f.pieces=[],posts=new Map()
 let pivot=null
 f.slot=Number.isInteger(saved?.slot)?clamp(saved.slot,0,8):0
 f.turn=Number.isInteger(saved?.turn)?clamp(saved.turn,0,3):0
 f.equipped=!!saved?.equipped
 f.fences=Math.min(99999,f.fences*(saved?.layout===2?1:sectionYield))
 function quantity(i=f.slot){
  if(i===0)return g.seeds
  if(i===1)return f.wood
  if(i===2)return f.fences
  return i<6?f.seeds[i-3]:f.fruit[i-6]
 }
 function adjust(i,amount){
  if(i===0){g.seeds+=amount;g.save()}
  else if(i===1)f.wood+=amount
  else if(i===2)f.fences+=amount
  else if(i<6)f.seeds[i-3]+=amount
  else f.fruit[i-6]+=amount
 }
 function equip(i){
  if(!Number.isInteger(i)||i<0||i>8||g.panel&&g.panel!=='satchel'||f.placing)return
  pivot=null;f.slot=i;f.equipped=true;f.proposal=null
  if(i>=3&&i<=5)f.chosen=i-3
  f.save()
 }
 function selectSlot(i){
  if(i!==f.slot||!f.equipped)return equip(i)
  if(g.panel||f.placing)return
  f.equipped=false;f.proposal=null;f.save()
  g.message('Preview hidden   ·   Right-click to place',1.5)
 }
 function scroll(dir){
  if(!dir||g.panel||g.free||g.rest||f.placing)return
  equip((f.slot+Math.sign(dir)+9)%9)
 }
 function rotate(){
  if(f.slot!==2||g.inside||f.placing)return
  const current=pivot||f.proposal
  pivot=current?.joint?{joint:current.joint,aim:current.aim,sign:current.sign*(f.turn===3?-1:1)}:null
  f.turn=(f.turn+1)%4;f.equipped=true;f.save()
 }
 // Compare the unrounded cursor to possible new spans, not the quarter-metre
 // grid. A selected angle can extend in either direction from a shared post.
 function snap(target){
  if(pivot&&distance(target,pivot.aim)>.45)pivot=null
  const choices=[]
  for(const {point} of posts.values()){
   const gap=distance(target,point)
   if(pivot?point!==pivot.joint:gap>2.12)continue
   for(const sign of [-1,1]){
    const piece={slot:2,turn:f.turn,...end({...point,turn:f.turn},sign)}
    const d=distance(piece,target)
    if(!pivot&&d>.94&&gap>.39)continue
    const far=end(piece,sign)
    const joined=posts.has(postKey(far))?2:1
    // Prefer a complete gap fill, then the span nearest the cursor.
    const score=pivot?(sign===pivot.sign?0:3):d-(joined===2?.18:0)
    choices.push({piece,joint:point,aim:target,joined,score,sign})
   }
  }
  choices.sort((a,b)=>a.score-b.score)
  for(const option of choices){
   option.error=blocked(option.piece)
   if(!option.error)return option
  }
  return choices[0]
 }
 function blocked(b,loading=false){
  if(!Number.isFinite(b.x)||!Number.isFinite(b.z)||Math.hypot(b.x,b.z)>152)return 'Choose ground inside the valley'
  if(!loading&&distance(b,g.p)>reach)return 'Move closer to place it'
  const pts=samples(b),r=radius(b),y=t.floor(b.x,b.z)
  for(const p of pts){
   if(t.woodland&&reserve(p.x,p.z,.81))return 'Keep the village and its lane clear'
   const h=t.floor(p.x,p.z)
   if(!loading&&distance(g.p,p)<r+.78)return 'Leave room for Totoro'
   if(!loading&&Math.abs(g.p.y-h)>3.7)return 'Choose ground closer to your height'
   if(h<.12||t.shore(p.x,p.z)<.33||t.deck(p.x,p.z)>0)return 'Choose dry ground'
   if(t.slope(p.x,p.z)>.67||Math.abs(h-y)>.56)return 'Choose flatter ground'
   if(reserved.some(s=>distance(p,s)<1.95)||distance(p,nest)<6||
      (p.x>=64&&p.x<=82.5&&p.z>=26&&p.z<=35.25))return 'Keep the entrance and travel routes clear'
   if(f.beds.some(q=>distance(p,q)<1.65+r))return 'Leave the soil clear'
   for(const o of g.obstacles){
    if(o.piece)continue
    if(Math.abs(p.x-o.x)<r+o.r+.22&&distance(p,o)<r+o.r+.22)return 'Leave room for other objects'
   }
  }
  for(const q of pieces){
   if(distance(b,q)>2.9)continue
   const other=samples(q)
   const joined=b.slot===2&&q.slot===2&&[pts[0],pts[4]].some(a=>[other[0],other[4]].some(k=>distance(a,k)<.001))
   if(joined&&distance(b,q)>.62)continue
   for(const a of pts)for(const k of other)if(distance(a,k)<Math.max(.44,r+radius(q)+.09))return 'That space is occupied'
  }
  return ''
 }
 function attach(b){
  pieces.push(b)
  for(const [i,q] of samples(b).entries()){
   const collider={...q,r:radius(b),base:t.floor(q.x,q.z),h:b.slot===2?1.18:b.slot===1?.66:.52,piece:b}
   if(b.slot===2&&(i===0||i===4)){
    const key=postKey(q),post=posts.get(key)
    if(post){post.owners.add(b);continue}
    posts.set(key,{point:q,collider,owners:new Set([b])})
   }
   g.obstacles.push(collider)
  }
  f.version++
 }
 for(const o of Array.isArray(saved?.pieces)?saved.pieces:[]){
  if(!o||!kinds.includes(o.slot)||!Number.isInteger(o.turn)||o.turn<0||o.turn>3)continue
  const b={x:o.x,z:o.z,slot:o.slot,turn:o.turn}
  if(!blocked(b,true))attach(b)
  else if(t.woodland&&b.z>51&&b.z<155&&b.x>-62&&b.x<34&&quantity(b.slot)<99999){
   adjust(b.slot,1);f.returnedPieces=(f.returnedPieces||0)+1
  }
 }
 function candidate(target){
  const slot=f.slot
  if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z))return {error:'Aim at the ground'}
  if(slot===0){
   const stump=g.stump?.(target,true)
   if(stump)return {stump,error:g.plantingError(stump)}
  }
  if(slot>=3&&slot<6){
   const bed=f.beds.find(q=>distance(target,q)<1.8)
   const error=!bed?'Aim at an empty farm plot':distance(bed,g.p)>reach?'Move closer to plant':bed.crop>=0?'This plot is already planted':''
   return {bed,error}
  }
  if(slot===2&&posts.size){
   const match=snap(target)
   if(match)return match
  }
  const b={x:Math.round(4*target.x)/4,z:Math.round(4*target.z)/4,turn:f.turn,slot}
  return {piece:b,error:blocked(b)}
 }
 function canUse(){return !g.panel&&!g.inside&&!g.free&&!g.rest&&!g.swim&&g.grounded&&!g.slam&&!g.swing&&!f.placing&&!g.greeting}
 let lastPlaced=null
 function previewItem(target){
  f.proposal=canUse()&&f.equipped&&quantity()>0?candidate(target):null
  // Let the finished object show through until the player aims elsewhere.
  if(lastPlaced){
   const p=f.proposal?.piece
   if(p&&p.slot===lastPlaced.slot&&p.turn===lastPlaced.turn&&distance(p,lastPlaced)<.12)f.proposal=null
   else lastPlaced=null
  }
  return f.proposal
 }
 function useSlot(target){
  if(g.panel)return false
  if(f.placing){f.place();return true}
  if(!canUse()){g.message('Stand on dry ground outside to place items');return false}
  f.equipped=true
  if(!quantity()){
   g.message(f.slot===2?'Craft fences with 4 wood':'This slot is empty');return false
  }
  const q=candidate(target)
  if(q.error){g.message(q.error,1.4);return false}
  if(q.stump){
   f.proposal=null
   return g.replant(q.stump)
  }
  if(q.bed){
   f.chosen=f.slot-3;f.plant(q.bed,f.chosen)
  }else{
   pivot=null;attach(q.piece);lastPlaced=q.piece;adjust(f.slot,-1)
   if(f.slot===2)f.built=true
   announce(f.slot===2?'Fence placed':f.slot===0?'Acorn light placed':f.slot===1?'Logs placed':'Fruit placed',q.piece)
  }
  f.proposal=null;f.highlight(f.slot);f.change();g.journal?.tick(0)
  return true
 }
 function recover(b){
  if(!canUse()||!pieces.includes(b)||distance(b,g.p)>reach||Math.abs(g.p.y-t.floor(b.x,b.z))>3.7)return false
  if(lastPlaced===b)lastPlaced=null
  pivot=null
  if(b.slot===2)for(const sign of [-1,1]){
   const key=postKey(end(b,sign)),post=posts.get(key)
   post.owners.delete(b)
   if(post.owners.size)post.collider.piece=post.owners.values().next().value
   else posts.delete(key)
  }
  pieces.splice(pieces.indexOf(b),1)
  for(let i=g.obstacles.length-1;i>=0;i--)if(g.obstacles[i].piece===b)g.obstacles.splice(i,1)
  f.version++;adjust(b.slot,1);f.highlight(b.slot);f.change()
  announce(b.slot===2?'Fence returned to hotbar':'Item returned to hotbar',b)
  return true
 }
 Object.assign(f,{quantity,equip,selectSlot,scroll,rotate,previewItem,useSlot,recover})
}
