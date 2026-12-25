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
 (o&&typeof o.kind==='string'&&Object.hasOwn(furniture,o.kind)&&Number.isInteger(o.turn)&&o.turn>=0&&o.turn<=3))
export function validStorage(s){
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
  const {w,d}=furniture[o.kind],side=o.turn%2
  const dx=Math.max(0,Math.abs(x-spots[i][0])-(side?d:w)),dz=Math.max(0,Math.abs(z-spots[i][1])-(side?w:d))
  if(dx*dx+dz*dz<.44*.44)return true
 }
 return false
}

export function arrange(t,op,i,value){
 const {g,v,s,dwelling:h}=t
 if(v.zone!=='dwelling'||!h.plot()||!Number.isInteger(i)||!spots[i])return false
 const r=h.room(),layout=r.layout||spots.map(()=>null),old=layout[i]
 if(op==='rotate'&&old)old.turn=(old.turn+1)%4
 else if(op==='store'&&old){putAway(s,old);layout[i]=null}
 else if(op==='move'&&old&&Number.isInteger(value)&&spots[value]&&value!==i){
  layout[i]=layout[value];layout[value]=old
 }else{
  if(typeof value!=='string'||!Object.hasOwn(furniture,value)||old?.kind===value)return false
  const item=furniture[value]
  if(op==='place'){
   if(!s.furniture?.[value])return false
   s.furniture[value]--
  }else{
   const total=Object.values(s.furniture||{}).reduce((a,b)=>a+b,0)+(s.estate?.room?.layout?.filter(Boolean).length||0)+t.list().reduce((n,p)=>n+(p.room?.layout?.filter(Boolean).length||0),0)
   if(total>=9999)return false
   if(op==='craft'){
    if(!v.pay({wood:t.skills?.master('crafting')?Math.max(1,item.wood-2):item.wood}))return false
    t.skills?.earn('crafting',6)
   }else if(op==='buy'){
    if(!Number.isSafeInteger(g.seeds)||g.seeds<item.seeds)return false
    g.seeds-=item.seeds;g.save()
   }else return false
  }
  if(old)putAway(s,old)
  layout[i]={kind:value,turn:spots[i][2]}
 }
 r.layout=layout;h.plot().room=r
 // The player may be standing in a corner when a wide item is moved there.
 if(occupied(layout,v.pos.x,v.pos.z))v.pos.set(0,0,3.35)
 t.save()
 return true
}
