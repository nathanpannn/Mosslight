import * as T from 'three'

// The puddle mesh moves only when its 69x69 grid recentres. Batch complete
// four-metre cells including the far vertex so no triangle straddles a gap.
export function poolPatches(geo){
 const {position:p,catchment:basin}=geo.attributes,n=geo.parameters.widthSegments
 const boxes=[]
 for(let z=0;z<n;z+=4)for(let x=0;x<n;x+=4){
  let low=Infinity,high=-Infinity,drains=false
  const lastX=Math.min(n,x+4),lastZ=Math.min(n,z+4)
  for(let j=z;j<=lastZ;j++)for(let i=x;i<=lastX;i++){
   const k=j*(n+1)+i,h=p.getY(k)
   low=Math.min(low,h);high=Math.max(high,h)
   if(basin.getY(k)>0)drains=true
  }
  if(!drains)continue
  const first=z*(n+1)+x,last=lastZ*(n+1)+lastX
  boxes.push(new T.Box3(new T.Vector3(p.getX(first),low,p.getZ(first)),new T.Vector3(p.getX(last),high,p.getZ(last))))
 }
 return boxes
}

// Keep the full projection and pixel grid. Bound the *probe*, not the
// ground: the fragment shader moves it through the reflection plane.
// An uncertain projection must fall back to the full capture.
export function poolWindow(boxes,frustum,vp,y,width,height,out,corner){
 let l=1,r=0,b=1,t=0
 if(!boxes)return out.set(0,0,width,height)
 for(const box of boxes){
  if(box.min.y>y+1.461||box.max.y<y-1.461||!frustum.intersectsBox(box))continue
  for(let i=0;i<8;i++){
   const h=i&4?Math.min(box.max.y,y+1.461):Math.max(box.min.y,y-1.461)
   corner.set(i&1?box.min.x:box.max.x,y+.55*(y-h),i&2?box.min.z:box.max.z,1).applyMatrix4(vp)
   if(!(corner.w>.01))return out.set(0,0,width,height)
   const u=.5+.5*corner.x/corner.w,v=.5+.5*corner.y/corner.w
   l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v)
  }
 }
 // Wind plus radial waves: .113 * (sqrt(2)*.055 + .115*1.49)
 // < .029 UV. Four more texels cover both blur taps and bilinear support.
 const start=(x,n)=>Math.max(0,Math.floor((x*n-.034*n-4)/8)*8)
 const end=(x,n)=>Math.min(n,Math.ceil((x*n+.034*n+4)/8)*8)
 const x=start(l,width),z=start(b,height)
 if(l>r||b>t||end(r,width)<=x||end(t,height)<=z)return null
 return out.set(x,z,end(r,width)-x,end(t,height)-z)
}

export function prototypeWindow(app){
 const grid=app.rain.root.getObjectByName('Rain pools along the trail').geometry
 let boxes,version=-1
 return (frustum,vp,y,w,h,out,corner)=>{
  if(app.pool.fullCapture)return out.set(0,0,w,h)
  if(version!==grid.attributes.position.version){
   boxes=poolPatches(grid)
   version=grid.attributes.position.version
  }
  return poolWindow(boxes,frustum,vp,y,w,h,out,corner)
 }
}
