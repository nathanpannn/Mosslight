// Permanent IDs keep rooms portable when the catalogue order changes.
export const furniture={
 chair:{name:'Reading chair',wood:2,seeds:4,w:.78,d:.72},
 table:{name:'Tea table',wood:3,seeds:5,w:1.01,d:.63},
 sofa:{name:'Fern sofa',wood:5,seeds:9,w:1.16,d:.66},
 bookcase:{name:'Bookcase',wood:4,seeds:7,w:1.01,d:.4},
 bed:{name:'Patchwork bed',wood:6,seeds:10,w:.88,d:1.2},
 plant:{name:'Potted fern',wood:1,seeds:2,w:.49,d:.49},
 lamp:{name:'Acorn lamp',wood:2,seeds:4,w:.44,d:.44},
 chest:{name:'Oak chest',wood:3,seeds:5,w:.84,d:.54},
 clock:{name:'Grand clock',wood:5,seeds:8,w:.61,d:.41}
}
// The two central areas leave an unobstructed route to the hearth.
export const spots=[
 [-4.69,-3.62,0,'Left window'],[4.69,-3.62,0,'Right window'],
 [-5,0,1,'Left wall'],[-2.1,0,1,'Inner left'],[2.1,0,3,'Inner right'],[5,0,3,'Right wall'],
 [-4.69,3.67,2,'Left corner'],[4.69,3.67,2,'Right corner']
]
export const validLayout=layout=>Array.isArray(layout)&&layout.length===spots.length&&layout.every(o=>o===null||
 (o&&anchored(o)&&typeof o.kind==='string'&&Object.hasOwn(furniture,o.kind)&&Number.isInteger(o.turn)&&o.turn>=0&&o.turn<=3))
export function validStorage(s){
 if(s.blueprint!==undefined&&!validLayout(s.blueprint))return false
 const stock=s.furniture
 if(stock!==undefined&&(!stock||typeof stock!=='object'||Array.isArray(stock)||Object.entries(stock).some(([kind,n])=>
   !Object.hasOwn(furniture,kind)||!Number.isInteger(n)||n<0||n>9999)))return false
 let n=Object.values(stock||{}).reduce((a,b)=>a+b,0)
 for(const p of s.plots)if(p?.room?.layout)n+=p.room.layout.filter(Boolean).length
 if(Array.isArray(s.estate?.loft?.room?.layout))n+=s.estate.loft.room.layout.filter(Boolean).length
 return n+(Array.isArray(s.estate?.room?.layout)?s.estate.room.layout.filter(Boolean).length:0)<=9999
}
function putAway(s,o){
 const stock=s.furniture??={}
 stock[o.kind]=(stock[o.kind]||0)+1
}
export function clearRoom(s,p){
 for(const o of p.room?.layout||[])if(o)putAway(s,o)
}
export function occupied(layout,x,z){
 if(!layout)return false
 for(const [i,o] of layout.entries()){
  if(!o)continue
  const {w,d}=furniture[o.kind],side=o.turn%2,[cx,cz]=centre(o,i)
  const dx=Math.max(0,Math.abs(x-cx)-(side?d:w)),dz=Math.max(0,Math.abs(z-cz)-(side?w:d))
  if(dx*dx+dz*dz<.44*.44)return true
 }
 return false
}

export const timberFor=(t,item)=>t.skills?.master('crafting')?Math.max(1,item.wood-2):item.wood
export function craftForStorage(t,kind){
 if(!Object.hasOwn(furniture,kind)||t.v.zone!=='village'||!t.list().some(p=>p.kind==='workshop'))return false
 const stock={...t.s.furniture,[kind]:(t.s.furniture?.[kind]||0)+1}
 if(!validStorage({...t.s,furniture:stock}))return false
 if(!t.v.pay({wood:timberFor(t,furniture[kind])}))return false
 t.s.furniture=stock;t.skills.earn('crafting',6);t.save();return true
}

export function arrange(t,op,i,value){
 const {g,v,s,dwelling:h}=t
 if(v.zone!=='dwelling'||!h.plot()||!Number.isInteger(i)||!spots[i])return false
 const r=h.room(),layout=copy(r.layout||spots.map(()=>null)),old=layout[i]
 if(op==='rotate'&&old)old.turn=(old.turn+1)%4
 else if(op==='store'&&old){putAway(s,old);layout[i]=null}
 else if(op==='move'&&old&&Number.isInteger(value)&&spots[value]&&value!==i){
  layout[i]=layout[value];layout[value]=old
  for(const o of [layout[i],old])if(o){delete o.x;delete o.z}
 }else{
  if(typeof value!=='string'||!Object.hasOwn(furniture,value)||old?.kind===value)return false
  const item=furniture[value]
  layout[i]={kind:value,turn:spots[i][2]}
  if(layout.some(o=>o?.x!==undefined)&&placement(layout))return false
  if(op==='place'){
   if(!s.furniture?.[value])return false
   s.furniture[value]--
  }else{
   const total=(s.estate?.loft?.room?.layout?.filter(Boolean).length||0)+Object.values(s.furniture||{}).reduce((a,b)=>a+b,0)+(s.estate?.room?.layout?.filter(Boolean).length||0)+t.list().reduce((n,p)=>n+(p.room?.layout?.filter(Boolean).length||0),0)
   if(total>=9999)return false
   if(op==='craft'){
    if(!v.pay({wood:timberFor(t,item)}))return false
    t.skills?.earn('crafting',6)
   }else if(op==='buy'){
    if(!Number.isSafeInteger(g.seeds)||g.seeds<item.seeds)return false
    g.seeds-=item.seeds;g.save()
   }else return false
  }
  if(old)putAway(s,old)
 }
 if((op==='rotate'||op==='move')&&layout.some(o=>o?.x!==undefined)&&placement(layout))return false
 r.undo=copy(r.layout||spots.map(()=>null))
 r.layout=layout;h.plot().room=r
 // The player may be standing in a corner when a wide item is moved there.
 if(occupied(layout,v.pos.x,v.pos.z))v.pos.set(0,0,3.35)
 t.save()
 return true
}

// Coordinates are optional. Old pieces remain on their named pads until moved.
export const centre=(o,i)=>o.x===undefined?spots[i]:[o.x,o.z]
const anchored=o=>o.x===undefined&&o.z===undefined||[o.x,o.z].every(v=>Number.isFinite(v)&&Number.isInteger(v*8)&&Math.abs(v)<=6)
const copy=layout=>layout.map(o=>o?{...o}:null)
export function footprint(o,i){
 const [x,z]=centre(o,i),item=furniture[o.kind]
 return {x,z,w:o.turn%2?item.d:item.w,d:o.turn%2?item.w:item.d}
}
export function placement(layout){
 const boxes=[]
 for(const [i,o] of layout.entries())if(o){
  if(!anchored(o))return 'Use eighth-metre steps.'
  const a=footprint(o,i)
  if(Math.abs(a.x)+a.w>6.53||Math.abs(a.z)+a.d>5.38)return 'Outside the room.'
  if(Math.abs(a.x)-a.w<.82)return 'Keep the door and central aisle clear.'
  if(a.z-a.d< -3.18&&Math.abs(a.x)-a.w<2.01)return 'Leave space around the fireplace.'
  if(boxes.some(b=>Math.abs(a.x-b.x)<a.w+b.w+.035&&Math.abs(a.z-b.z)<a.d+b.d+.035))return 'Another piece is in the way.'
  boxes.push(a)
 }
 // Flood from the door on a half-metre grid. Require an approach to each
 // object from the same walkable component, with the avatar radius applied.
 const seen=new Set(),queue=[[0,4]],reachable=new Set()
 for(let j=0;j<queue.length;j++){
  const [x,z]=queue[j],id=x*100+z
  if(seen.has(id)||Math.abs(x)>5.7||Math.abs(z)>4.8)continue
  seen.add(id)
  if(z< -3.25&&Math.abs(x)<2.09||occupied(layout,x,z))continue
  for(const a of boxes)if(Math.hypot(Math.max(0,Math.abs(a.x-x)-a.w),Math.max(0,Math.abs(a.z-z)-a.d))<1.22)reachable.add(a)
  for(const [u,w] of [[.5,0],[-.5,0],[0,.5],[0,-.5]])queue.push([x+u,z+w])
 }
 return reachable.size===boxes.length?'':'Leave a path to every piece.'
}
export function previewLayout(t,target){
 const before=t.dwelling.room().layout||spots.map(()=>null)
 if(!validLayout(target))return {error:'Invalid furniture plan.'}
 const error=placement(target)
 if(error)return {error}
 const stock={...t.s.furniture}
 for(const o of before)if(o)stock[o.kind]=(stock[o.kind]||0)+1
 for(const o of target)if(o)stock[o.kind]=(stock[o.kind]||0)-1
 const missing=Object.entries(stock).filter(([,n])=>n<0)
 if(missing.length)return {error:'Missing '+missing.map(([kind,n])=>furniture[kind].name+' × '+(-n)).join(', ')}
 return {stock,before}
}
export function applyLayout(t,layout){
 const h=t.dwelling
 if(t.v.zone!=='dwelling'||!h.plot())return false
 const {stock,before}=previewLayout(t,layout)
 if(!stock)return false
 const r=h.room()
 r.undo=copy(before);r.layout=copy(layout);t.s.furniture=stock;h.plot().room=r
 const p=t.v.pos
 if(occupied(layout,p.x,p.z))p.set(0,0,3.35)
 t.save();return true
}
