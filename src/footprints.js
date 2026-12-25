import * as T from 'three'
import {distance} from './land.js'
import {makeRouter,placeSteps} from './routes.js'

// Draw a single mesh of small subdivided patches. Each vertex is draped over
// the same triangles as the collision surface. Stairs use individual treads.
const count=26,div=6,stride=(div+1)**2
function pawTexture(){
 const c=document.createElement('canvas');c.width=c.height=192
 const p=c.getContext('2d')
 const glow=p.createRadialGradient(96,96,22,96,96,94)
 glow.addColorStop(0,'#ffcc4caa');glow.addColorStop(1,'#ffcf3f00')
 p.fillStyle=glow;p.fillRect(0,0,192,192)
 const pad=new Path2D('M47 119 Q50 87 84 87 Q93 92 106 87 Q140 86 145 119 C154 168 117 157 96 153 C74 158 39 166 47 119Z')
 const toes=[[49,72,-.5],[96,50,0],[143,72,.5]].map(([x,y,r])=>{
  const toe=new Path2D()
  toe.ellipse(x,y,15,22,r,0,2*Math.PI)
  return toe
 })
 p.lineJoin='round'
 for(const shape of [pad,...toes]){
  p.lineWidth=19;p.strokeStyle='#603311';p.stroke(shape)
  p.lineWidth=8;p.strokeStyle='#ffb825';p.stroke(shape)
  p.fillStyle='#ffbe30';p.fill(shape)
  p.save();p.translate(-1,-4);p.fillStyle='#fff5a2';p.fill(shape);p.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function pawMesh(){
 const geo=new T.BufferGeometry(),index=[]
 const positions=new T.BufferAttribute(new Float32Array(count*stride*3),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(count*stride*2),2)
 const age=new T.BufferAttribute(new Float32Array(count*stride),1).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<count;i++)for(let z=0;z<=div;z++)for(let x=0;x<=div;x++){
  const k=i*stride+z*(div+1)+x
  uv.setXY(k,x/div,1-z/div)
  if(x<div&&z<div)index.push(k,k+div+1,k+1,k+1,k+div+1,k+div+2)
 }
 geo.setIndex(index);geo.setAttribute('position',positions);geo.setAttribute('uv',uv);geo.setAttribute('along',age)
 const mat=new T.ShaderMaterial({uniforms:{printMap:{value:pawTexture()},time:{value:0},reach:{value:26},traveler:{value:new T.Vector3()}},
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:`attribute float along;
   varying vec2 at; varying float d,phase; uniform vec3 traveler;
   void main(){at=uv;phase=along;d=distance(position,traveler);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 at; varying float d,phase;
   uniform sampler2D printMap;uniform float time,reach;
   void main(){
    vec4 paw=texture2D(printMap,at);
    float pulse=pow(max(0.,cos(time*3.6-phase*.99)),6.);
    float strength=smoothstep(.91,1.66,d)*(1.-smoothstep(reach*.6,reach,d));
    float alpha=paw.a*strength;
    if(alpha<.017)discard;
    gl_FragColor=vec4(paw.rgb*(1.21+pulse*.79),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Quest • paw prints';mesh.frustumCulled=false;mesh.renderOrder=5
 return mesh
}

export function makeGuidance(g,outside,house,lane){
 const mesh=pawMesh(),router=makeRouter(g)
 const {position,along}=mesh.geometry.attributes,uniforms=mesh.material.uniforms
 let path=[],steps=[],last=null,room=false,tile='',nearest=0,active=false
 function write(step,i){
  const {x,z,angle,side,y}=step,stair=g.home.stairs
  const onStair=room&&Math.abs(x-stair.x)<stair.w/2&&z<stair.z0&&z>stair.z1
  const size=onStair?.44:room?.67:1.14
  const a=angle+side*.095,c=Math.cos(a),s=Math.sin(a)
  const tread=Math.floor((stair.z0-z)/.4)
  for(let j=0;j<=div;j++)for(let k=0;k<=div;k++){
   const u=(k/div-.5)*size,v=(j/div-.5)*size
   const px=x+c*u-s*v,pz=(onStair?stair.z0-.4*(tread+.5):z)+s*u+c*v
   const h=room?(onStair?(tread+1)*.2:Math.round(y/4.8)*4.8):g.terrain.floor(px,pz)
   const index=i*stride+j*(div+1)+k
   position.setXYZ(index,px,h+(room?.046:.045),pz)
   along.setX(index,step.along)
  }
 }
 // Only turn at the player's request, and do it before camera collision checks.
 g.home.faceClue=target=>{
  const path=router.find(g.p,target,true),q=path[Math.min(path.length-1,8)]
  if(q){g.aim=Math.atan2(q.x-g.p.x,g.p.z-q.z);g.pitch=.43;g.arm=null}
 }
 function update(){
  // Do not include the tutorial decals in the two planar reflection passes.
  mesh.visible=active=false
  lane.value=0
  if(g.valley?.flight||g.valley?.zone||g.farm?.placing||!g.options.footprints||g.free||g.rest||g.greeting||g.panel||g.swim||g.groupPhoto>0||g.glide)return
  const target=g.journal.destination()
  if(!target)return
  const p=g.p,inside=g.inside
  const range=inside?12:28
  if(distance(p,target)<(inside?1.5:2.2)&&(!inside||g.home.level===target.level))return
  let best=Infinity
  for(let i=0;i<path.length;i++){
   const q=path[i],d=(p.x-q.x)**2+(p.z-q.z)**2+(inside?(p.y-q.y)**2:0)
   if(d<best){nearest=i;best=d}
  }
  const changed=!last||room!==inside||last.warp!==g.warpCount||last.n!==g.harvested.size||last.fences!==g.farm?.version||
   distance(last,target)>(inside?.25:1.18)||last.level!==target.level
  if(changed||best>(inside?.62:2.1)**2&&g.time-last.t>.32){
   last={x:target.x,z:target.z,level:target.level,t:g.time,n:g.harvested.size,fences:g.farm?.version,warp:g.warpCount}
   path=router.find(p,target);nearest=0;room=inside;tile=''
   steps=placeSteps(path,room)
   const scene=room?house:outside
   if(mesh.parent!==scene)scene.add(mesh)
  }
  if(!steps.length)return
  let first=steps.findIndex(s=>s.index>nearest)
  if(first<0)return
  // Allow sub-metre progress without rebuilding a whole trail every frame.
  const key=String(first)
  if(tile!==key){
   tile=key
   const n=Math.min(count,steps.length-first)
   for(let i=0;i<n;i++)write(steps[i+first],i)
   mesh.geometry.setDrawRange(0,n*div*div*6)
   position.needsUpdate=along.needsUpdate=true
   if(!room){
    for(let i=0;i<lane.points.length;i++){
     const a=steps[first+i]
     lane.points[i].set(a?.x??500,a?.z??500)
    }
   }
  }
  if(!room)lane.value=1
  uniforms.time.value=g.time;uniforms.traveler.value.copy(g.p);uniforms.reach.value=range
  active=true
 }
 function show(){mesh.visible=active}
 return {mesh,update,show,get route(){return path}}
}
