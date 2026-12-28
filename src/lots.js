// Shared geometry data, independent of the village logic and its art modules.
// Plot indices stay constant across saves and changes of season.
export const lots=Array.from({length:35},(_,i)=>({
 i,x:(i%7-3)*7,z:(Math.floor(i/7)-2)*7,
 label:String.fromCharCode(65+i%7)+(1+Math.floor(i/7)),stream:i>=21&&i<28,green:i%7===3
}))

export const widePlans={workshop:['Workshop',9,'⚒'],cafe:['Village café',8,'☕'],stall:['Market hall',6,'⚖']}
export const wide=kind=>Object.hasOwn(widePlans,kind)
// Keep one project, one cost and one refund. A second tile is a derived
// reservation, never an independent project that could drift on import.
export const owner=(plots,i)=>i%7&&wide(plots[i-1]?.kind)?i-1:i
export const lotName=(i,kind)=>lots[i].label+(wide(kind)?' + '+lots[i+1].label:'')
export function footprintFits(s,i,kind,from=-1){
 const l=lots[i]
 if(!Number.isInteger(i)||!l||l.green&&!(i===31&&s.sanctuaries?.receipt))return false
 if(l.stream!==(kind==='bridge'))return false
 const free=j=>{const anchor=owner(s.plots,j);return anchor===from||!s.plots[anchor]}
 if(!free(i))return false
 if(!wide(kind))return true
 const right=lots[i+1]
 return !l.green&&!!right&&right.z===l.z&&!right.green&&!right.stream&&free(i+1)
}

// Check the same one-metre street grid and midpoint clearance as resident
// walks. A path is needed from the ford to the service desk and every door.
export function openStreets(plots,blocked){
 const queue=[[0,4]],seen=new Set([0+4*64])
 const doors=[]
 plots.forEach((p,i)=>{
  if(p?.kind==='home'||wide(p?.kind)){
   const {x,z}=lots[i]
   doors.push(x+64*(z+3))
   if(wide(p.kind))doors.push(x+7+64*(z+3),x+3+64*(z+3))
  }
 })
 for(let n=0;n<queue.length;n++){
  const [x,z]=queue[n]
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const u=x+dx,w=z+dz,k=u+64*w
   if(seen.has(k)||blocked(u,w,plots)||blocked(x+dx*.5,z+dz*.5,plots))continue
   seen.add(k);queue.push([u,w])
  }
 }
 return doors.every(k=>seen.has(k))
}
