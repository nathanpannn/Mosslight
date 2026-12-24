// Used in the browser as well as Node. Only the input state and camera yaw
// are written here. Position, velocity, floor changes and visits are gameplay.
const step=.2,dt=1/90,width=181,depth=131,area=width*depth
const X=i=>(i%width-90)*step,Z=i=>(Math.floor(i%area/width)-65)*step
const cell=(x,z,level)=>Math.round(x/step)+90+(Math.round(z/step)+65)*width+level*area
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function makeWalker(g){
  const {home,p,keys}=g
  const upper=home.height(home.stairs.x,home.stairs.z0+1,1)
  const floor=y=>Number(y>=upper/2)
  const cache=new Map()
  const queue=new Int32Array(area*2),parent=new Int32Array(area*2)
  const result={to,room,error:''}
  const fail=reason=>{result.error=reason;return false}

  function grid(radius){
    if(cache.has(radius))return cache.get(radius)
    const heights=new Float32Array(area*2).fill(-1)
    for(let i=0;i<heights.length;i++){
      const x=X(i),z=Z(i),level=Number(i>=area)
      const y=home.height(x,z,level)
      // Both floor queries return the same height within the stair opening.
      // Keep only the one that gameplay would assign after stepping here.
      if(floor(y)===level&&home.canStand(x,z,level,radius))heights[i]=y
    }
    cache.set(radius,heights)
    return heights
  }

  function clear(a,b,radius){
    const n=Math.max(1,Math.ceil(distance(a,b)/.067))
    let y=a.y
    for(let j=1;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n,level=floor(y)
      const next=home.height(x,z,level)
      if(Math.abs(y-next)>=.19||!home.canStand(x,z,level,radius))return false
      y=next
    }
    return Math.abs(b.y-y)<.01
  }

  function plan(target,radius){
    const heights=grid(radius)
    const point=i=>({x:X(i),y:heights[i],z:Z(i)})
    const origin=cell(p.x,p.z,home.level)
    let first=-1,nearest=.75
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
      const id=origin+j*width+k
      if(heights[id]<0)continue
      const q=point(id),d=distance(q,p)
      if(d<nearest&&clear(p,q,.69)){nearest=d;first=id}
    }
    if(first<0)return
    parent.fill(-1);parent[first]=first;queue[0]=first
    let head=0,tail=1,goal=-1,best=Infinity
    const directions=[1,-1,width,-width]
    while(head<tail){
      const i=queue[head++],level=Number(i>=area),y=heights[i]
      if(level===target.level&&Math.abs(y-upper*level)<.001){
        const x=X(i),z=Z(i),dx=x-target.x,dz=z-target.z
        const s=home.stairs
        if(!(Math.abs(x-s.x)<s.w/2&&z<s.z0&&z>s.z1)){
          if(target.w){
            // Prefer looking across the room with space behind for the camera.
            if(Math.abs(dx)<target.w*.5-.88&&Math.abs(dz)<target.d*.5-.88){
              const d=Math.hypot(dx,dz)
              if(d>1.7){
                let back=0
                while(back<4.5&&home.canStand(x+dx*back/d,z+dz*back/d,level,.31))back+=.5
                const score=Math.abs(d-3.95)-back*.37-dz*.12+Math.abs(x)*.064
                if(score<best){best=score;goal=i}
              }
            }
          }else{
            const d=dx*dx+dz*dz
            // Stop beside a friend instead of walking through its model.
            const score=target.tag?Math.abs(d-.91**2):d
            if(d<.96**2&&score<best){best=score;goal=i}
          }
        }
      }
      for(const d of directions){
        let next=i+d
        // The two grids may meet only on a step across the staircase midpoint.
        if(heights[next]<0&&Math.abs(y-upper*.5)<.2)next+=level?-area:area
        if(parent[next]>=0||heights[next]<0||Math.abs(heights[next]-y)>=.19)continue
        parent[next]=i;queue[tail++]=next
      }
    }
    if(goal<0)return
    const route=[]
    for(let i=goal;;i=parent[i]){
      route.push(point(i))
      if(i===first)break
    }
    return route
  }

  function move(q){
    const limit=Math.ceil((distance(p,q)/4+1)/dt)
    // Sum the remaining momentum of home.tick's exponential braking curve.
    const lag=dt/Math.expm1(24*dt)
    for(let i=0;i<limit;i++){
      const dx=q.x-p.x-g.v.x*lag,dz=q.z-p.z-g.v.z*lag
      if(Math.hypot(dx,dz)<.027)break
      g.aim=Math.atan2(dx,-dz)
      keys.add('KeyW');g.tick(dt)
    }
    keys.delete('KeyW')
    // Release early and let the real movement integrator brake into the turn.
    for(let i=0;i<30&&g.speed>.002;i++)g.tick(dt)
    return distance(p,q)<.19&&Math.abs(q.y-p.y)<.19
  }

  function follow(target){
    result.error=''
    if(!g.inside||g.panel)return fail('Walk requires the unpaused house')
    if(!target)return fail('Unknown room')
    keys.clear()
    for(let i=0;i<360&&home.game.state==='count';i++)g.tick(dt)
    // A little extra clearance at turns absorbs walking inertia. Fall back to
    // the normal player radius for tight spots between pieces of furniture.
    for(const radius of [.81,.69]){
      const path=plan(target,radius)
      if(!path)continue
      let next=path.length-1
      while(next>=0){
        // Replace runs of grid steps with one unobstructed straight walk.
        let k=0
        while(k<next&&!clear(p,path[k],radius))k++
        if(!move(path[k]))break
        next=k-1
      }
      if(next>=0||home.level!==target.level||home.stairsNow)continue
      if(target.w?g.title!==target.name:distance(p,target)>1)continue
      g.aim=Math.atan2(target.x-p.x,p.z-target.z)
      return true
    }
    return fail('Could not reach '+(target.name||[target.x,target.z].join(', '))+
      ' on floor '+target.level+' from '+p.x.toFixed(2)+', '+p.z.toFixed(2))
  }

  function to(x,z,level=home.level){
    const tag=home.game.targets.some(h=>!h.found&&h.x===x&&h.z===z&&h.level===level)
    return follow({x,z,level,tag})
  }
  function room(r){return follow(typeof r==='string'?home.rooms.find(q=>q.name===r):r)}
  return result
}
