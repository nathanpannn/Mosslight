import * as T from 'three'
// Keep a small pool of rings in world space so ripples stay behind a moving hull.
export function wake(scene,color,size=1,y=.048){
 const shape=new T.RingGeometry(.94,1,34),pool=Array.from({length:10},()=>{
  const ring=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}))
  ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
  return {ring,life:0}
 })
 let clock=0,n=0,lastX,lastZ
 return (dt,p,moving=true,active=true)=>{
  if(!active){for(const q of pool){q.life=0;q.ring.visible=false}return}
  if(lastX===undefined||Math.hypot(p.x-lastX,p.z-lastZ)>4)for(const q of pool)q.life=0
  lastX=p.x;lastZ=p.z;clock-=dt
  if(clock<=0){
   const q=pool[n++%pool.length];q.life=1;q.ring.position.set(p.x,y,p.z);clock=moving?.14:.72
  }
  for(const q of pool){
   q.life-=dt*.78;q.ring.visible=q.life>0
   if(q.life>0){q.ring.scale.setScalar(size*(2.23-1.43*q.life));q.ring.material.opacity=q.life*.8}
  }
 }
}
