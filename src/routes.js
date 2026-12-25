import {villageOrigin} from './villageMap.js'
import {distance} from './land.js'

// A small weighted navigation grid for each world. Snapping the outdoor grid
// to the terrain samples keeps the bridge and the sharp summit turns aligned.
function grid(g,inside){
 const t=g.terrain,h=g.home,delta=inside?.25:1,w=inside?145:311,d=inside?105:311
 const area=w*d,n=area*(inside?2:1),ox=(w-1)/2,oz=(d-1)/2
 const scale=inside?4:1
 const X=i=>(i%w-ox)*delta,Z=i=>(Math.floor(i%area/w)-oz)*delta
 const index=(x,z,level=0)=>Math.round(x*scale)+ox+(Math.round(z*scale)+oz)*w+area*level
 const height=new Float32Array(n),weight=new Float32Array(n)
 for(let i=0;i<n;i++){
  const x=X(i),z=Z(i)
  if(inside){
   const l=Number(i>=area),y=h.height(x,z,l)
   if(l!==Number(y>=2.4)||!h.canStand(x,z,l,.71))continue
   height[i]=y;weight[i]=1
  }else{
   if(x*x+z*z>153.7*153.7)continue
   const y=t.floor(x,z)
   if(y<.13)continue
   height[i]=y
   weight[i]=t.deck(x,z)>0?1:1+1.87*(1-t.path(x,z))+.55*Math.min(2,t.slope(x,z))
  }
 }
 const clear=weight.slice()
 function obstacles(){
  if(inside)return
  weight.set(clear)
  // The woodland workshop, river banks and occupied lots are walkable-world
  // blockers too. Exclude them from the same grid the paw trail follows.
  const route=g.village?.route
  if(route?.mapped)for(let z=-18;z<=18;z++)for(let x=-25;x<=25;x++){
   const u=x+villageOrigin.x,v=z+villageOrigin.z
   if(route.solid(u,v))weight[index(u,v)]=0
  }
  for(const o of g.obstacles){
   if(o.felled)continue
   const r=o.r+.87
   for(let x=Math.ceil(o.x-r);x<=o.x+r;x++)for(let z=Math.ceil(o.z-r);z<=o.z+r;z++){
    if(Math.abs(x)>154||Math.abs(z)>154)continue
    const i=index(x,z)
    if(height[i]<o.base+o.h-.04&&(x-o.x)**2+(z-o.z)**2<r*r)weight[i]=0
   }
  }
 }
 obstacles()
 function closest(pos,l,r){
  const dx=Math.round(pos.x*scale),dz=Math.round(pos.z*scale)
  let best=-1,score=Infinity
  for(let x=dx-r;x<=dx+r;x++)for(let z=dz-r;z<=dz+r;z++){
   if(Math.abs(x)>=ox||Math.abs(z)>=oz)continue
   const i=x+ox+(z+oz)*w+l*area
   if(!weight[i])continue
   const s=(pos.x-X(i))**2+(pos.z-Z(i))**2
   if(s<score){best=i;score=s}
  }
  return best
 }
 const dirs=[1,-1,w,-w,1+w,1-w,w-1,-w-1]
 const parent=new Int32Array(n),cost=new Float32Array(n),done=new Uint8Array(n)
 // Binary min-heap. Duplicate improved nodes are skipped once settled.
 const heap=[],scores=[]
 function push(node,value){
  let i=heap.length
  while(i){
   const p=(i-1)>>1
   if(scores[p]<=value)break
   heap[i]=heap[p];scores[i]=scores[p];i=p
  }
  heap[i]=node;scores[i]=value
 }
 function pop(){
  const result=heap[0],end=heap.pop(),value=scores.pop()
  if(!heap.length)return result
  let i=0
  for(;;){
   let j=i*2+1
   if(j>=heap.length)break
   if(j+1<heap.length&&scores[j+1]<scores[j])j++
   if(scores[j]>=value)break
   heap[i]=heap[j];scores[i]=scores[j];i=j
  }
  heap[i]=end;scores[i]=value;return result
 }
 function find(from,to){
  const start=closest(from,inside?Number(from.y>=2.4):0,4)
  if(start<0)return []
  const targetLevel=inside?to.level||0:0
  const goal=closest(to,targetLevel,inside?4:6)
  if(goal<0)return []
  const ax=X(goal),az=Z(goal)
  done.fill(0);cost.fill(Infinity);cost[start]=0;parent[start]=-1
  heap.length=scores.length=0;push(start,0)
  let stop=-1,best=Infinity
  while(heap.length){
   const i=pop()
   if(done[i])continue
   done[i]=1
   const gap=(X(i)-to.x)**2+(Z(i)-to.z)**2
   if((!inside||Number(i>=area)===targetLevel)&&gap<best){best=gap;stop=i}
   if(i===goal||!inside&&gap<=(to.r?to.r+1.43:1.99)**2)break
   for(let a=0;a<8;a++){
    const dir=dirs[a]
    let j=i+dir
    if(inside&&!weight[j]&&Math.abs(height[i]-2.4)<.21)j+=i>=area?-area:area
    if(!weight[j]||done[j])continue
    const dy=Math.abs(height[i]-height[j])
    if(dy>(inside?.19:1.65))continue
    if(a>=4){
     const dx=dir===w-1||dir===-w-1?-1:1
     if(!weight[i+dx]||!weight[i+dir-dx])continue
    }
    const next=cost[i]+weight[j]*(a>=4?Math.SQRT2:1)+(inside?0:dy*dy*2.6)
    if(next>=cost[j])continue
    cost[j]=next;parent[j]=i
    const dx=Math.abs(X(j)-ax),dz=Math.abs(Z(j)-az)
    push(j,next+scale*(Math.max(dx,dz)+.4142*Math.min(dx,dz)))
   }
  }
  if(stop<0||best>(inside?1.4:Math.max(3,(to.r||0)+1.75))**2)return []
  const path=[]
  for(let i=stop;i>=0;i=parent[i])path.push({x:X(i),y:height[i],z:Z(i)})
  return path.reverse()
 }
 return {find,obstacles}
}

export function makeRouter(g){
 let outdoor,house,stamp=-1
 function find(from,to,room=g.inside){
  if(room)return (house??=grid(g,true)).find(from,to)
  const next=[g.harvested.size,g.farm?.version,g.village?.revision].join('/')
  if(!outdoor)outdoor=grid(g,false)
  else if(next!==stamp)outdoor.obstacles()
  stamp=next
  return outdoor.find(from,to)
 }
 return {find}
}

// Offset left and right paws across a curved path. Phase remains fixed while
// the player walks, so previously placed prints stay pinned to the ground.
export function placeSteps(path,inside){
 const steps=[],span=inside?.72:1.17
 let along=0,next=span*.66
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],len=distance(a,b)
  if(len<.0001)continue
  while(next<=along+len){
   const t=(next-along)/len
   const front=path[Math.min(path.length-1,j+1)],back=path[Math.max(0,j-2)]
   const angle=Math.atan2(front.x-back.x,back.z-front.z)
   const side=steps.length%2?1:-1,offset=side*(inside?.112:.19)
   steps.push({x:a.x+t*(b.x-a.x)+Math.cos(angle)*offset,z:a.z+t*(b.z-a.z)+Math.sin(angle)*offset,
    y:a.y+t*(b.y-a.y),angle,side,along:next,index:j})
   next+=span
  }
  along+=len
 }
 return steps
}
