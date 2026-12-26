import * as T from 'three'
const {sin,cos,PI}=Math
export const V=T.Vector3

// One shared watercolour palette. Keep small ink marks readable against
// the sky fill, while retaining the game's key light, shadows and room light.
const paint=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
paint.userData.illustrated=true
paint.customProgramCacheKey=()=> 'cast-wash'
paint.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 albedoCast=max(vec3(.006),diffuseColor.rgb);
  vec3 illumCast=outgoingLight/albedoCast;
  float keyCast=dot(illumCast,vec3(.25,.63,.12));
  float stepCast=smoothstep(.68,.80,keyCast);
  float edgeCast=abs(dot(normal,normalize(vViewPosition)));
  vec3 toneCast=mix(vec3(.81,.75,.85),vec3(1.06,1.01,.94),stepCast);
  vec3 fillCast=vec3(.32,.34,.4)+min(vec3(1.),illumCast)*.62;
  outgoingLight=diffuseColor.rgb*toneCast*fillCast;
  outgoingLight*=mix(.49,1.,smoothstep(.035,.185,edgeCast));
  #include <opaque_fragment>
 `)
}
export const firePaint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})

// Wrap rows of a continuous surface into an indexed mesh. Batch each group
// that moves as a unit. All dimensions are in local model space.
export function drawing(){
 const pos=[],rgb=[],indices=[]
 function patch(cols,rows,colour,point,closed=false){
  const base=pos.length/3,n=closed?cols:cols+1
  const tint=new T.Color()
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
   const u=i/cols,v=j/rows
   const [x,y,z,shade=1]=point(u,v,i,j)
   pos.push(x,y,z)
   tint.set(typeof colour==='function'?colour(u,v,i,j):colour)
   rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
   if(i>=cols||j===rows)continue
   const a=base+j*n+i,b=base+j*n+(i+1)%n
   indices.push(a,b,a+n,b,b+n,a+n)
  }
 }
 function loft(c,rows,n=22,folds=0,phase=0){
  patch(n,rows.length-1,c,(u,v,i,j)=>{
   const [y,w,d,z=0,x=0,shade=1]=rows[j],a=u*PI*2
   const pleat=folds*(sin(a*7+phase+.4*v)+.55*sin(a*11+phase-v))
   return [x+w*sin(a)*(1+pleat),y,z+d*cos(a)*(1+pleat),shade*(1+pleat*2.6)]
  },true)
 }
 function oval(c,x,y,z,w,h,d,rz=0,rx=0,n=12,ry=0){
  patch(n,Math.ceil(n*.64),c,(u,v)=>{
   const a=PI*(v-.5),b=u*2*PI,X=sin(b)*cos(a)*w,Y=sin(a)*h,Z=cos(b)*cos(a)*d
   const q=Y*cos(rx)-Z*sin(rx)
   const dx=X*cos(rz)-q*sin(rz),dz=Y*sin(rx)+Z*cos(rx)
   return [x+dx*cos(ry)+dz*sin(ry),y+q*cos(rz)+X*sin(rz),z+dz*cos(ry)-dx*sin(ry)]
  },true)
 }
 // A tapered brush or limb swept along a curve, with an elliptical section.
 function sweep(c,points,depth=1,n=8,steps=0,axis=[0,0,1]){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x,y,z)),false,'catmullrom',.42)
  const dir=new V(...axis),p=new V(),tangent=new V(),right=new V(),up=new V(),last=new V()
  let w,h,tone
  const start=pos.length/3
  patch(n,steps||Math.max(4,points.length*2-2),c,(u,v,i)=>{
   if(!i){
    path.getPoint(v,p);path.getTangent(v,tangent)
    right.crossVectors(tangent,dir)
    if(right.lengthSq()<.0001)right.copy(last.lengthSq()?last:new V(1,0,0))
    if(right.dot(last)<0)right.negate()
    last.copy(right.normalize());up.crossVectors(right,tangent).normalize()
    const f=v*(points.length-1),k=Math.min(Math.floor(f),points.length-2)
    const a=points[k],b=points[k+1],r=f-k
    w=a[3]+(b[3]-a[3])*r
    h=(a[4]??a[3]*depth)*(1-r)+(b[4]??b[3]*depth)*r
    tone=(a[5]??1)*(1-r)+(b[5]??1)*r
   }
   const x=w*sin(u*PI*2),y=h*cos(u*PI*2)
   return [p.x+right.x*x+up.x*y,p.y+right.y*x+up.y*y,p.z+right.z*x+up.z*y,tone]
  },true)
  const end=pos.length/3-n
  for(let k=1;k<n-1;k++)indices.push(start,start+k+1,start+k,end,end+k,end+k+1)
 }
 function mesh(name,material=paint){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const m=new T.Mesh(geo,material)
  m.castShadow=m.receiveShadow=material===paint
  m.name=name
  return m
 }
 return {patch,oval,sweep,loft,mesh}
}
