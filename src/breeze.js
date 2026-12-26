import * as T from 'three'
import {rng,ease,TAU,nest,summit,lifts,bridges,sites,beacons,falls} from './land.js'

const {sin,cos,hypot,min,max,floor}=Math
const bladeBudget=2380
const distance=(x,z,p)=>hypot(x-p.x,z-p.z)

// Soft, individually swept awns. The little one-channel mask has mipmaps so
// that the feathered tips stay quiet when a ridge is viewed from far away.
function silk(){
 const width=96,height=192,data=new Uint8Array(width*height),r=rng(6275)
 for(let i=0;i<550;i++){
  const y0=r()*.87,sign=i%2?1:-1
  const span=(.28+.7*r())*sin(Math.PI*(y0+.075))**.67
  const length=(.10+.27*r())*(1-y0),intensity=56+185*r()
  for(let j=0;j<68;j++){
   const f=j/68,y=floor((y0+f*length)*height)
   const x=47.5+sign*(f*.56+.44*f*f)*span*46
   for(let k=floor(x)-1;k<=x+1;k++){
    const a=(1-Math.abs(x-k)*.59)*intensity*(1-.79*f)
    const idx=y*width+k
    data[idx]=min(255,data[idx]+max(0,a))
   }
  }
 }
 const tex=new T.DataTexture(data,width,height,T.RedFormat)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}

// A few families of irregular drifts grow alongside the trails and over
// convex hills. Every stalk, including the outer fringe, must clear the path.
function drifts(t){
 const r=rng(921842),patches=[],spread=rng(4816)
 function field(x,z){
  if(hypot(x,z)>149||hypot(x,z-48)<13||distance(x,z,nest)<34||
     distance(x,z,summit)<25||distance(x,z,falls)<20)return false
  if(t.shore(x,z)<4||t.path(x,z)>.001||t.slope(x,z)>.54)return false
  if(sites.some(s=>distance(x,z,s)<(s===sites[1]?21:17))||
     beacons.some(s=>distance(x,z,s)<6)||lifts.some(s=>distance(x,z,s)<5)||
     bridges.some(s=>distance(x,z,s)<10))return false
  return true
 }
 function drift(x,z,a,width){
  if(!field(x,z)||patches.some(p=>distance(x,z,p)<6.5))return
  const stems=[],u=cos(a),v=sin(a),size=1.02+r()*.27,colour=r()
  for(let j=0;j<8;j++){
   const k=(j+r())*.25-1,l=k*width,d=sin(k*3)*.7+r()-.5
   const xx=x+u*l-v*d,zz=z+v*l+u*d,scale=size*(1-.23*k*k)*(.81+.27*r())
   for(let i=0;i<10;i++){
    const next=i<6?r:spread
    const theta=(i+next())*TAU/6,dx=cos(theta),dz=sin(theta)
    const radius=i<6?.32:.68
    const sx=xx+dx*next()*radius,sz=zz+dz*next()*radius
    if(!field(sx,sz))continue
    const h=scale*(.85+.42*next())
    stems.push(sx,t.height(sx,sz)-.043,sz,h,dx,dz,colour*.74+next()*.26,next()*TAU)
   }
  }
  if(stems.length)patches.push({x,z,stems:new Float32Array(stems)})
 }
 for(const route of t.routes){
  let next=4+r()*11
  for(let i=1;i<route.length;i++){
   const v=route[i],p=route[i-1],dx=v.x-p.x,dz=v.z-p.z,d=hypot(dx,dz)
   next-=d
   if(next>0||!d)continue
   next=11+r()*13
   const side=(r()<.5?-1:1)*(3.68+1.66*r())/d
   drift(v.x-dz*side,v.z+dx*side,Math.atan2(dz,dx),3+r()*2.3)
  }
 }
 for(let i=0;i<2100&&patches.length<171;i++){
  const x=r()*272-136,z=r()*272-136
  if(!field(x,z))continue
  const h=t.height(x,z)
  const ridge=4*h-t.height(x-6,z)-t.height(x+6,z)-t.height(x,z-6)-t.height(x,z+6)
  if(h>3.5&&ridge>1.35)drift(x,z,r()*Math.PI,2.6+r()*2.9)
 }
 // The first crest is visible beyond the meadow from the starting trail.
 drift(-8,34,.3,3.7)
 drift(-14,26,.23,4.3)
 drift(8,22,-.52,3.9)
 return patches
}

// A small spatial index keeps the air clear of walls and standing trunks.
// Clearance for moving particles is continuous as they drift past a surface.
function clearance(obstacles){
 const cells=new Map(),key=(i,j)=>i*256+j
 for(const o of obstacles){
  const r=o.r+.84
  for(let i=floor((o.x-r)/6);i<=floor((o.x+r)/6);i++)
   for(let j=floor((o.z-r)/6);j<=floor((o.z+r)/6);j++){
    const k=key(i,j)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(o)
   }
 }
 return (x,y,z)=>{
  const cell=cells.get(key(floor(x/6),floor(z/6)))
  let gap=.84
  if(cell)for(const o of cell){
   if(o.felled)continue
   const above=y-o.base-o.h
   if(above<gap)gap=min(gap,max(above,distance(x,z,o)-o.r))
  }
  return gap
 }
}

function drawBatch(scene,name,geometry,uniforms,vertexShader,fragment){
 const material=new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader:fragment+`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,side:T.DoubleSide,transparent:true,depthTest:true,depthWrite:false
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geometry,material)
 mesh.name=name;mesh.frustumCulled=false;scene.add(mesh)
 return mesh
}

function grass(scene,terrain,uniforms){
 const patches=drifts(terrain),geo=new T.InstancedBufferGeometry()
 const points=[],uvs=[],index=[]
 // A rolled midrib gives the two basal leaves and arched plume a separate
 // sunlit face and shaded face. The narrow stem only needs one strip.
 function strip(part,n,pointed){
  const steps=part===0?1:2
  for(let j=0;j<=n;j++){
   const tip=pointed && j===n
   const k=points.length/3
   for(let i=0;i<(tip?1:steps+1);i++){
    const v=tip?.5:i/steps
    points.push(v*2-1,j/n,part)
    uvs.push(v,j/n)
   }
   if(j>0)for(let i=0;i<steps;i++){
    const a=k-steps-1+i
    index.push(a,a+1,tip?k:k+i)
    if(!tip)index.push(a+1,k+i+1,k+i)
   }
  }
 }
 strip(0,2,false);strip(-1,2,true);strip(1,2,true);strip(2,3,false)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(index)
 const batch=new T.InstancedInterleavedBuffer(new Float32Array(bladeBudget*8),8).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('seat',new T.InterleavedBufferAttribute(batch,4,0))
 geo.setAttribute('form',new T.InterleavedBufferAttribute(batch,4,4))
 geo.instanceCount=0
 const mesh=drawBatch(scene,'Silvergrass',geo,{...uniforms,feather:{value:silk()}},`
  attribute vec4 seat,form;
  uniform float breeze;
  uniform vec3 player,lightTint;uniform float autumn,calendar;
  varying vec4 pigment;
  varying vec2 petalUV;
  void main(){
   vec3 base=seat.xyz;
   float d=length(base-cameraPosition);
   float visible=smoothstep(1.45,3.45,d)*(1.-smoothstep(30.,43.,d));
   vec3 axis=cameraPosition-player;
   vec3 rel=base+vec3(0.,.76,0.)-player;
   float lane=length(rel-axis*clamp(dot(rel,axis)/max(.01,dot(axis,axis)),0.,1.));
   visible*=smoothstep(.7,1.68,lane);
   float u=position.y,side=position.z;
   bool plume=side>1.5,blade=abs(side)==1.;
   float v=plume?.66+.34*u:blade?.06+u*(.65+.07*side)-u*u*.29:u*.74;
   // Same two pressure fronts as the existing meadow and tree crowns.
   float swell=sin(dot(base.xz,vec2(.62,.39))-breeze*1.61);
   float tick=sin(dot(base.xz,vec2(1.79,-.91))-breeze*3.36);
   float gust=smoothstep(.13,.97,sin(dot(base.xz,vec2(.115,.064))-breeze*.47));
   vec2 force=vec2(.12+.112*swell+.029*tick+.18*gust,.051+.038*tick+.084*gust);
   force+=form.xy*(.13+.068*cos(form.w));
   vec3 stem=vec3(0.,v-.37*v*v*dot(force,force),0.);
   stem.xz=force*v*v;
   if(blade)stem.xz+=side*form.xy*u*u*.31;
   float width=plume?.077:blade?.038*(1.-u*.61):.009;
   vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
   vec3 lateral=vec3(form.y,0.,-form.x);
   vec3 plane=blade?lateral:plume?normalize(right+.27*lateral):right;
   vec3 p=stem+plane*(width*position.x);
   float fold=(1.-abs(position.x))*sin(u*3.14159);
   if(blade){
    p.y+=width*(.64*fold+.41*position.x*side);
    p.xz+=form.xy*side*(.071*u-.08*u*u*u);
   }
   if(plume)p+=width*fold*.58*vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
   p=base+seat.w*p;
   float shimmer=.5+.5*sin(form.w+3.8*breeze+2.8*swell);
   float rim=pow(max(0.,dot(normalize(base-cameraPosition),normalize(vec3(-.405,.345,-1.)))),4.);
   vec3 head=mix(vec3(.95,.69,.38),vec3(1.12,1.10,.93),form.z);
   head*=.86+.18*u+.18*shimmer+.42*rim+.19*gust+.27*fold+.11*position.x;
   vec3 green=mix(vec3(.052,.139,.015),vec3(.57,.68,.126),min(1.,v*1.47));
   green=mix(green,mix(vec3(.193,.066,.006),vec3(1.23,.743,.191),min(1.,v*1.52)),autumn);
   head*=mix(vec3(1.),vec3(1.23,.77,.42),autumn);
   green*=.88+.26*fold+.21*side*position.x+.13*shimmer;
   vec3 fiber=plume?head:green;
   if(calendar==2.)fiber=mix(vec3(.16,.25,.34),vec3(.89,.95,1.),plume?.91:.52);
   pigment=vec4(fiber*lightTint,visible*(plume?.91:.87));
   petalUV=plume?uv:vec2(-1.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  uniform sampler2D feather;
  varying vec4 pigment;
  varying vec2 petalUV;
  void main(){
   float alpha=petalUV.x<0.?1.:texture2D(feather,petalUV).r;
   gl_FragColor=vec4(pigment.rgb,pigment.a*alpha);
  `)
 let lastX=Infinity,lastZ=Infinity,filtered=false
 return (camera,space)=>{
  if(!filtered){
   for(const patch of patches){
    const src=patch.stems
    let n=0
    for(let i=0;i<src.length;i+=8)if(space(src[i],src[i+1],src[i+2])>.59){
     src.copyWithin(n,i,i+8);n+=8
    }
    patch.stems=src.subarray(0,n)
   }
   filtered=true
  }
  const {x,z}=camera.position
  if(hypot(x-lastX,z-lastZ)<1.75)return
  lastX=x;lastZ=z
  let used=0
  for(const patch of patches){
   if(distance(x,z,patch)>52)continue
   if(used+patch.stems.length>batch.array.length)break
   batch.array.set(patch.stems,used);used+=patch.stems.length
  }
  batch.needsUpdate=true;geo.instanceCount=used/8;mesh.visible=used>0
 }
}

// Each group stays on a world-space streamline. Repetition is outside the
// visible radius, so a camera turn or a sprint doesn't drag the wind along.
function floating(scene,terrain,uniforms){
 const r=rng(2357),objects=[]
 for(let k=0;k<154;k++){
  const kind=k<42?0:k<68?1:2
  const x=r()*72,z=r()*72,baseHeight=1.4+r()*6.8,phase=r()*TAU
  const speed=kind===0?.92+.55*r():1.7+r()*1.6
  for(let j=0;j<5;j++)objects.push({
   x:x+3.7*(r()-.5),z:z+5.1*(r()-.5),phase,speed,
   h:baseHeight+2.4*(r()-.5),turn:TAU*r(),kind,
   autumnOnly:k>=94,size:(kind===0?.105:kind===1?.179:.123)*(.63+.67*r()),tint:r()
  })
 }
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,4,4))
 const batch=new T.InstancedInterleavedBuffer(new Float32Array(objects.length*8),8).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('drifter',new T.InterleavedBufferAttribute(batch,4,0))
 geo.setAttribute('flutter',new T.InterleavedBufferAttribute(batch,4,4))
 geo.instanceCount=0
 const mesh=drawBatch(scene,'Milkweed, leaves and cherry blossom',geo,uniforms,`
  attribute vec4 drifter,flutter;
  uniform vec3 lightTint;uniform float autumn;
  varying vec2 shape;
  varying vec4 ink;
  varying float kind;
  void main(){
   kind=flutter.x;
   float f=flutter.y;
   float turn=kind<.5?.65*sin(f)-.49:f;
   vec3 p=position;
   float tilt=kind<.5?0.:.94*sin(f*.74);
   p.x*=kind<.5?1.:.75;
   p.z=abs(p.x)*.42+sin(p.y*4.6+f*.42)*.088+p.y*p.y*.49;
   p.xz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xz;
   p.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xy;
   vec4 eye=viewMatrix*vec4(drifter.xyz,1.);
   eye.xyz+=p*drifter.w;
   gl_Position=projectionMatrix*eye;
   shape=position.xy*2.;
   vec3 leaf=mix(vec3(.31,.65,.035),vec3(1.24,.89,.12),flutter.z);
   vec3 pink=mix(vec3(1.26,.31,.52),vec3(1.35,.81,.9),flutter.z);
   vec3 maple=mix(vec3(.72,.027,.002),vec3(1.72,.54,.027),flutter.z*flutter.z);
   leaf=mix(leaf,maple,autumn);
   pink=mix(pink,maple,autumn);
   vec3 color=kind<.5?vec3(1.68,1.62,1.31):kind<1.5?leaf:pink;
   ink=vec4(lightTint*color*(1.+.22*sin(f*1.74)+p.x*.49+position.y*.17),flutter.w);
  }`,`
  varying vec2 shape;
  varying vec4 ink;
  varying float kind;
  uniform float autumn;
  void main(){
   float x=abs(shape.x),y=shape.y;
   vec3 dye=ink.rgb;
   float coverage;
   if(kind<.5){
    vec2 q=vec2(x,y+.15);
    float fluff=1.-smoothstep(.21,.99,length(q));
    float spokes=.66+.34*cos(15.*atan(q.x,q.y));
    float hair=fluff*spokes*smoothstep(-.38,.39,y);
    float stem=(1.-smoothstep(.036,.124,x))*(1.-smoothstep(-.27,.07,y));
    coverage=max(stem,hair);
   }else{
    float edge=kind<1.5?x*(1.+.34*abs(y))+y*y:
     x*x+y*y+.57*max(0.,-y)*x+.28*exp(-22.*x)*smoothstep(.5,.8,y);
    if(autumn>.5){
     float a=atan(x,y+.23);
     float blade=length(vec2(x,y+.23))/(.731+.241*cos(a*6.3)-.08*cos(a*12.6));
     edge=min(blade*(1.+a*a*.054),max(15.*x,2.1*(y+.45)));
    }
    float aa=max(.055,fwidth(edge));
    coverage=1.-smoothstep(.91-aa,.91+aa,edge);
    float veins=fract(3.4*y-2.*x);
    dye*=.86+.20*y+.27*(1.-smoothstep(.014,.08,x))+.12*step(.85,veins)*smoothstep(.06,.26,x);
   }
   gl_FragColor=vec4(dye,ink.a*coverage);
  `)
 const wrap=(x,center)=>x-72*floor((x-center+36)/72)
 return (g,camera,space)=>{
  if(uniforms.calendar.value===2){mesh.visible=false;return}
  const time=g.time,pos=camera.position,out=batch.array
  let n=0
  for(const o of objects){
   if(!uniforms.autumn.value&&(o.autumnOnly||o.kind===2&&distance(pos.x,pos.z,sites[2])>86))continue
   const f=time*.81+o.turn,gust=sin(time*.47+o.phase)
   const drift=time*o.speed+.85*gust
   const x=wrap(o.x+drift+.53*sin(f),pos.x)
   const z=wrap(o.z+drift*.48+.87*cos(f*.78),pos.z)
   const d2=(x-pos.x)**2+(z-pos.z)**2
   if(d2>32*32)continue
   const blossom=o.kind===2&&!uniforms.autumn.value?ease(54,27,distance(x,z,sites[2])):1
   if(!blossom)continue
   const wave=sin(.62*x+.39*z-time*1.61)
    +(g.options.quality==='anime'?.67*sin(.19*x+.11*z-time*.92+.46*gust):0)
   const altitude=o.h+sin(f)*.68+gust*.54+.57*cos(f*1.72)+.22*wave
   // Let the streamlines round off a crest. Extend the bridge profile over
   // the rails so neither the deck nor its edge produces an altitude step.
   let ground=max(.12,terrain.height(x,z))
   for(const b of bridges){
    const dx=Math.abs(x-b.x),dz=Math.abs(z-b.z)
    if(dx<10&&dz<5){
     const arch=terrain.deck(b.x+min(dx,7.999),b.z)
     ground+=max(0,arch-ground)*ease(5,2.4,dz)*ease(10,8,dx)
    }
   }
   const nearby=(terrain.height(x-2,z-1)+terrain.height(x+2,z+1))*.5
   const y=ground+altitude+.44*max(0,nearby-ground)
   const d=Math.sqrt(d2+(y-pos.y)**2)
   const alpha=blossom*ease(.4,1.4,altitude)*ease(2.8,6,d)*ease(32,18,d)*ease(.11,.83,space(x,y,z))*
    ease(1.25,2.3,hypot(x-g.p.x,y-g.p.y-1.36,z-g.p.z))
   if(alpha<.002)continue
   out[n++]=x;out[n++]=y;out[n++]=z;out[n++]=o.size*(o.kind?1+.46*uniforms.autumn.value:1)
   out[n++]=o.kind;out[n++]=time*(1.52+o.tint*1.58)+o.turn+gust
   out[n++]=o.tint;out[n++]=alpha
  }
  batch.needsUpdate=true;geo.instanceCount=n/8;mesh.visible=n>0
 }
}

export function makeBreeze(scene,terrain){
 const uniforms={autumn:scene.userData.autumn||{value:0},breeze:{value:0},player:{value:new T.Vector3()},lightTint:{value:new T.Color()}}
 uniforms.calendar=scene.userData.calendar||{value:0}
 const meadow=grass(scene,terrain,uniforms),air=floating(scene,terrain,uniforms)
 const colors=[new T.Color(1,1,.97),new T.Color(1,.66,.53),new T.Color(.15,.24,.45)]
 let space
 return {update(dt,g,camera){
  space??=clearance(g.obstacles||[])
  uniforms.breeze.value=g.time
  uniforms.player.value.copy(g.p);uniforms.player.value.y+=1.2
  uniforms.lightTint.value.copy(colors[g.mode]||colors[0])
  meadow(camera,space);air(g,camera,space)
 }}
}
