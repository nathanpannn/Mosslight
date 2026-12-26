import {Box3,Vector3} from 'three'
import {beds} from './estate.js'

// Sample once when the camera opens. Use separate boxes for the building,
// ground and moving stock so a barn roof never extends out to the fence.
export function lotOutline(root,kind){
 const points=[]
 function box(x,y,z,u,v,w){
  for(const a of [x,u])for(const b of [y,v])for(const c of [z,w])points.push(new Vector3(a,b,c))
 }
 root.updateWorldMatrix(true,true)
 const {x,z}=root.position
 for(const part of root.children){
  if(part.name.startsWith('pen')||part.material?.transparent&&part.geometry.type==='PlaneGeometry')continue
  const {min:l,max:h}=new Box3().setFromObject(part,true)
  if(!isFinite(l.x))continue
  box(l.x-x-.05,l.y-.04,l.z-z-.05,h.x-x+.05,h.y+(kind===1?.25:.12),h.z-z+.05)
 }
 if(kind===3||kind===4){
  // Full grazing ellipse plus turned head, nod, door sweep and raised ears.
  box(-3.07,-.34,1.08,3.07,1.51,3.78)
  box(-1.57,0,.95,1.57,1.8,2.42)
 }
 return points
}
export function postcardPose(camera,card,angle,height,zoom,outline){
 const {x,z}=beds[card.lot],a=angle*Math.PI/180
 const centre=[0,1.75,.7,1.55,1.55,1.55,1.55,.55,.62,.4,1.48][card.kind]
 const reach=6.8
 camera.position.set(x+Math.sin(a)*reach,height,z+Math.cos(a)*reach)
 camera.lookAt(x,centre,z);camera.updateMatrixWorld()
 let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity
 const p=new Vector3()
 for(const corner of outline){
  p.copy(corner);p.x+=x;p.z+=z;p.applyMatrix4(camera.matrixWorldInverse)
  const u=-p.x/p.z,v=-p.y/p.z
  l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v)
 }
 // Fit in slope space, then shift the principal point without changing the
 // orbit or the player's relative zoom. The print mount is outside the image.
 const half=Math.max((r-l)/camera.aspect,t-b)/(1.8*zoom)
 camera.fov=2*Math.atan(half)*180/Math.PI
 camera.updateProjectionMatrix()
 const m=camera.projectionMatrix
 m.elements[8]=(r+l)*.5*m.elements[0]
 m.elements[9]=(t+b)*.5*m.elements[5]
 camera.projectionMatrixInverse.copy(m).invert()
}
