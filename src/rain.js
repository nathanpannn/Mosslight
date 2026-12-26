import * as T from 'three'
import {bridges,clamp,ease} from './land.js'
import {lots} from './lots.js'
import {villageOrigin} from './villageMap.js'

// A rain lane is a repeating, wind-tilted column. Its clock and landing point
// are shared by the falling streak, short splash crown and reflected ripples.
// Rotate the lattice so that its axes never follow the roads or terrain grid.
const weather=`
 uniform float clockRain,storm,wetness,illustration;
 uniform vec3 gleam;
 const float pitch=.74;
 const mat2 grid=mat2(.8,-.6,.6,.8);
 const mat2 inverseGrid=mat2(.8,.6,-.6,.8);
 vec3 hashRain(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yxz+33.33);
  return fract((h.xxy+h.yxx)*h.zyx);
 }
 // Return the position within a cell, time since collision, and visibility.
 vec4 strike(vec2 id, float next, out float period){
  vec3 rnd=hashRain(id);
  period=1.21+.57*rnd.x;
  float phase=clockRain/period+rnd.y;
  vec3 eventSeed=hashRain(id+vec2(9.,31.)*mod(floor(phase)+next,127.));
  float strength=smoothstep(eventSeed.z-.085,eventSeed.z+.085,storm)*smoothstep(.0,.15,storm);
  return vec4(.5+.39*(eventSeed.xy-.5),fract(phase)*period,strength);
 }
`
const finish=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

// Store the same integer vertices as the landscape. Three-point sampling
// follows its diagonal exactly, even on the switchbacks below the summit.
function heightMap(terrain){
 const side=353,values=new Float32Array(side*side)
 for(let i=0;i<side*side;i++)values[i]=terrain.height(i%side-176,Math.floor(i/side)-176)
 const tex=new T.DataTexture(values,side,side,T.RedFormat,T.FloatType)
 tex.minFilter=tex.magFilter=T.NearestFilter
 tex.needsUpdate=true
 return tex
}

const dropVertex=weather+`
 uniform sampler2D elevation;
 uniform vec2 bridgesXZ[2];
 attribute vec2 lane;
 varying vec3 rainUV;
 varying float opacity;
 float level(vec2 p){return texture2D(elevation,(p+176.5)/353.).r;}
 float groundAt(vec2 p){
  vec2 b=floor(p),f=fract(p);
  float stepDir=1.;
  if(f.x+f.y>1.){f=1.-f;b+=1.;stepDir=-1.;}
  float h=max(.012,level(b)*(1.-f.x-f.y)+f.x*level(b+vec2(stepDir,0.))+f.y*level(b+vec2(0.,stepDir)));
  // Deck edges are vertical. Interpolating the deck into the brook would
  // create a strip of impacts suspended beside each handrail.
  for(int i=0;i<2;i++){
   vec2 d=abs(p-bridgesXZ[i]);
   if(d.x<=8. && d.y<=2.33)h=max(h,1.36-.67*d.x*d.x/64.);
  }
  return h;
 }
 void main(){
  vec2 block=floor(grid*cameraPosition.xz/pitch)+lane;
  bool crown=position.z<.5;
  float period;
  vec4 hit=strike(block,position.z,period);
  vec2 impact=inverseGrid*(block+hit.xy)*pitch;
  vec3 anchor=vec3(impact.x,groundAt(impact),impact.y);
  vec3 side=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 p=anchor;
  float age=hit.z;
  float mask=hit.w;
  if(crown){
   float f=clamp(age/.214,0.,1.);
   float distanceToEye=distance(cameraPosition,anchor);
   mask*=(1.-smoothstep(.24,1.,f))*(1.-smoothstep(10.,20.,distanceToEye));
   p+=side*position.x*(.041+.089*f);
   p.y+=.006+(position.y*.5+.5)*(.022+.146*4.*f*(1.-f));
   rainUV=vec3(position.xy,f);
  }else{
   // The upper layer fills the view during updrafts and high glides.
   float h=(1.-age/period)*22.;
   if(position.z>1.5)h+=22.;
   vec2 wind=vec2(.127+.047*sin(.86*clockRain+anchor.z*.09),.042+.021*cos(clockRain*.81));
   vec3 trail=vec3(-wind.x,1.,-wind.y);
   p+=trail*h;
   float d=distance(cameraPosition,p);
   float width=min(.017,.004+.00068*d);
   float lengthOfDrop=min(.027*d,.116+.16*(1.78-period)/.57);
   // Slender tapered streaks with a few longer highlights on the gusts.
   float gust=.5+.5*sin(dot(anchor.xz,vec2(.19,.11))-.92*clockRain);
   lengthOfDrop*=1.+illustration*(.31+.31*gust);
   width*=1.+illustration*(.46-.25*position.y);
   p+=trail*position.y*lengthOfDrop+side*position.x*width;
   mask*=smoothstep(.01,.22,h)*(1.-smoothstep(38.,44.,h));
   mask*=smoothstep(.96,3.35,d)*(1.-smoothstep(21.,39.,d));
   mask*=.24+.23*(1.78-period)/.57;
   mask*=1.-illustration*.53*smoothstep(1.21,1.71,period);
   rainUV=vec3(position.xy,-1.);
  }
  mask*=1.-smoothstep(21.,28.,length(anchor.xz-cameraPosition.xz));
  opacity=mask;
  gl_Position=mask<.002?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const dropFragment=`
 varying vec3 rainUV;
 varying float opacity;
 uniform vec3 gleam;
 void main(){
  float x=abs(rainUV.x),y=rainUV.y;
  float alpha;
  if(rainUV.z<0.){
   float trail=1.-smoothstep(.08,1.,x);
   alpha=trail*(1.-smoothstep(.55,1.,abs(y)))*(.72-.28*y);
  }else{
   float height=y*.5+.5;
   float droplets=1.-smoothstep(.047,.23,length(vec2(x-.73,height-.68-.15*rainUV.x)));
   float shell=1.-smoothstep(.012,.185,abs(x-.31-.48*height*height));
   alpha=(shell*(1.-smoothstep(.06,.66,height))+.83*droplets)*.85;
  }
  gl_FragColor=vec4(gleam,alpha*opacity);
 `+finish

function rainVolume(root,uniforms){
 const geo=new T.InstancedBufferGeometry(),points=[],index=[],lanes=[]
 for(let kind=0;kind<3;kind++){
  const k=points.length/3
  points.push(-1,-1,kind,1,-1,kind,1,1,kind,-1,1,kind)
  index.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(let z=-40;z<=40;z++)for(let x=-40;x<=40;x++)if(x*x+z*z<=40*40)lanes.push(x,z)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('lane',new T.InstancedBufferAttribute(new Float32Array(lanes),2))
 geo.setIndex(index);geo.instanceCount=lanes.length/2
 const mat=new T.ShaderMaterial({uniforms,vertexShader:dropVertex,fragmentShader:dropFragment,
  transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true
 const drops=new T.Mesh(geo,mat)
 drops.name='Wind-driven rain and impact crowns';drops.frustumCulled=false;drops.renderOrder=6
 root.add(drops)
 return drops
}

const surfaceVertex=`
 attribute vec3 catchment;
 varying vec3 world,basin;
 void main(){
  world=position;basin=catchment;
  vec4 eye=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
 }`

const surfaceFragment=weather+`
 varying vec3 world,basin;
 uniform sampler2D mirrorMap,field;
 uniform mat4 mirrorVP;
 uniform float mirrorOn,planeY;
 uniform vec2 texel;
 uniform vec3 walker,horizon,overhead;
 void main(){
  vec2 p=world.xz;
  vec3 toEye=cameraPosition-world;
  float distanceToEye=length(toEye);
  vec3 viewDir=toEye/max(.001,distanceToEye);
  float range=(1.-smoothstep(17.,29.,length(walker.xz-p)))*(1.-smoothstep(23.,39.,distanceToEye));
  float pixel=length(fwidth(p));
  float detail=1.-smoothstep(.042,.213,pixel);
  // Broken mineral edges, washed-out wheel tracks and hollows that retain
  // their water longer. Only a thin dark margin survives as a pool recedes.
  vec3 soil=texture2D(field,p*.044+vec2(.12,.45)).rgb;
  vec3 grit=texture2D(field,p*.094+soil.gb*.009).rgb;
  vec3 wind=texture2D(field,p*vec2(.037,.063)-clockRain*vec2(.008,.004)).rgb;
  float low=.78*(soil.r-.5)+.39*(grit.r-.5)+.088*(soil.g-.5)+.048*(grit.b-.5);
  float level=low+basin.x+.31*wetness-.482;
  float fringe=max(.009,.57*fwidth(level));
  float spread=smoothstep(-fringe,.016+fringe,level);
  float pond=range*basin.y*smoothstep(0.,.36,wetness);
  float water=spread*pond;
  float edge=(smoothstep(-.074-fringe,.002,level)-spread)*pond;
  float eye=clamp(viewDir.y,0.,1.);
  float fresnel=pow(1.-eye,3.);
  float contact=0.;
  vec2 slope=vec2(0.);
  // An expanding front and a weaker secondary trough share the precise
  // landing time of each drop. Fade before reaching the next rain lane.
  if(storm>.001 && detail>.001){
   vec2 loc=grid*p/pitch;
   float cycle;
   vec4 impact=strike(floor(loc),0.,cycle);
   vec2 offset=inverseGrid*(fract(loc)-impact.xy)*pitch;
   float r=length(offset),phase=impact.z;
   float radius=.011+.316*phase;
   float wave=r-radius;
   float width=.008+.26*min(.08,pixel);
   float decay=(1.-smoothstep(.075,.628,phase))*impact.w*detail;
   float front=1.-smoothstep(.0,width,abs(wave));
   float inner=1.-smoothstep(.0,width*.81,abs(wave+.044));
   float trough=1.-smoothstep(.0,width,abs(wave+.021));
   float glint=.68+.32*dot(offset/max(.001,r),vec2(.6,.8));
   contact=decay*(front+.57*inner)*glint*min(1.,.018/width);
   slope=offset/max(.001,r)*decay*(front+.49*inner-trough);
  }
  float splash=range*contact*mix(.17,.81,water)*basin.z;
  if(water+edge+splash<.003)discard;
  vec2 breeze=(wind.gb-.5)*.084+(grit.gb-.5)*.026;
  vec2 tilt=breeze*(.42+.58*storm)+slope*.115;
  vec3 reflected=reflect(-viewDir,normalize(vec3(tilt.x,1.,tilt.y)));
  float cloud=texture2D(field,reflected.xz*.153+vec2(.03,.07)-clockRain*.0014).r;
  vec3 sky=mix(horizon,overhead,smoothstep(.01,.94,reflected.y))*(.78+.39*cloud);
  vec3 radiance=sky;
  if(mirrorOn>.5){
   // Reproject the reflected sightline at the local ground height. A single
   // planar capture loses accuracy on distant hills, where cloud light takes over.
   vec3 probe=world;
   probe.y+=1.55*(planeY-world.y);
   vec4 clip=mirrorVP*vec4(probe,1.);
   vec2 uv=.5+.5*clip.xy/max(clip.w,.01);
   vec2 right=vec2(viewMatrix[0][0],viewMatrix[2][0]);
   uv+=vec2(dot(tilt,right)*.071,dot(tilt,vec2(-right.y,right.x))*.113);
   vec2 guard=min(uv,1.-uv);
   float bound=smoothstep(.0,.044,min(guard.x,guard.y))*step(.01,clip.w);
   float accuracy=1.-smoothstep(.22,1.46,abs(world.y-planeY));
   vec2 tap=texel*vec2(.51,.91)*(1.03+1.62*storm);
   vec3 light=.49*texture2D(mirrorMap,uv).rgb+
    .255*(texture2D(mirrorMap,uv+tap).rgb+texture2D(mirrorMap,uv-tap).rgb);
   radiance=mix(sky,light*vec3(.93,.975,.99),.96*accuracy*bound);
  }
  float wetAlpha=(.30+.57*fresnel)*water;
  float lipAlpha=.32*max(0.,edge);
  float alpha=wetAlpha+lipAlpha+splash;
  vec3 radianceSum=radiance*wetAlpha+overhead*.086*lipAlpha+gleam*.97*splash;
  gl_FragColor=vec4(radianceSum/max(.001,alpha),min(.96,alpha));
 `+finish

function puddles(root,terrain,uniforms){
 const half=34,span=half*2
 const geo=new T.PlaneGeometry(span,span,span,span)
 const coords=geo.attributes.position.setUsage(T.DynamicDrawUsage)
 const basin=new T.BufferAttribute(new Float32Array(3*coords.count),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('catchment',basin)
 const mat=new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:surfaceFragment,
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.35,polygonOffsetUnits:-2})
 const cover=new T.Mesh(geo,mat)
 cover.name='Rain pools along the trail';cover.frustumCulled=false;cover.renderOrder=-3
 root.add(cover)
 let ox=Infinity,oz=Infinity
 const h=terrain.height
 return p=>{
  // Recenter beyond the fade radius. Geometry stays in integer world space,
  // with exactly the same diagonals and elevations as the visible terrain.
  if(Math.max(Math.abs(p.x-ox),Math.abs(p.z-oz))<=4)return
  ox=Math.round(p.x);oz=Math.round(p.z)
  for(let z=oz-half,k=0;z<=oz+half;z++)for(let x=ox-half;x<=ox+half;x++,k++){
   const y=h(x,z),incline=terrain.slope(x,z),path=terrain.path(x,z)
   const hollow=.25*(h(x+2,z)+h(x-2,z)+h(x,z+2)+h(x,z-2))-y
   const soil=terrain.wet(x,z)||terrain.floor(x,z)>y+.025?0:1
   const drain=soil*(1-ease(.087,.249,incline))
   const depth=.086+path*.136+clamp(hollow*.31,-.067,.079)-.17*incline
   coords.setXYZ(k,x,y,z)
   basin.setXYZ(k,depth,drain,soil)
  }
  coords.needsUpdate=basin.needsUpdate=true
 }
}

// Keep runoff in the same hidden reflection layer as the rain. One bounded
// vertex buffer covers every nearby eave, even in a fully built village.
function runoff(root,terrain,gleam){
 const geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(768*3),3)
 geo.setAttribute('position',points.setUsage(T.DynamicDrawUsage))
 const drops=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}))
 drops.name='Roof runoff';drops.frustumCulled=false;drops.renderOrder=5
 root.add(drops)
 const base=terrain.height(73,22)
 return (g,amount)=>{
  let n=0
  function eave(x,y,z,length,side){
   if(Math.hypot(g.p.x-x,g.p.z-z)>18)return
   const count=Math.ceil(length*2.6)
   for(let i=0;i<count&&n<points.count-4;i++){
    const seed=Math.sin(i*63.79+x*4.2)*.5+.5
    if(seed>amount)continue
    const v=z+length*((i+.16+seed*.68)/count-.5)
    const h=y-terrain.height(x,v),period=Math.sqrt(.204*h)+.27+seed*.36
    if(!(h>0))continue
    const t=(g.time+seed*3.9)%period,fall=4.9*t*t
    const u=x+side*t*.128
    if(fall<h){
     points.setXYZ(n++,u,y-fall,v)
     points.setXYZ(n++,u,y-Math.max(0,fall-.068-t*.23),v)
    }else{
     const age=t-Math.sqrt(.204*h)
     if(age>.171)continue
     for(const sign of [-1,1]){
      points.setXYZ(n++,u,y-h+.02,v+sign*age*.49)
      points.setXYZ(n++,u,y-h+.026+age*(1.53-8*age),v+sign*(age*.87+.017))
     }
    }
   }
  }
  if(amount>.018){
   for(const sign of [-1,1])eave(73+sign*3.84,base+4.05,25.48,3.95,sign)
   const plots=g.village?.s?.plots
   if(plots&&Math.abs(g.p.z-villageOrigin.z)<36)for(const {i,x,z} of lots){
    if(plots[i]?.kind==='home')for(const sign of [-1,1])
     eave(villageOrigin.x+x+sign*2.68,villageOrigin.y+2.46,villageOrigin.z+z,4.12,sign)
   }
  }
  drops.visible=n>0;geo.setDrawRange(0,n)
  if(n){
   points.needsUpdate=true
   drops.material.color.copy(gleam.value)
   drops.material.opacity=.36+.34*amount
  }
 }
}
export function makeRain(scene,terrain,noiseTex){
 const root=new T.Group()
 root.name='Passing shower';root.visible=false;scene.add(root)
 const u={illustration:scene.userData.illustration||{value:0},clockRain:{value:0},storm:{value:0},wetness:{value:0},
  field:{value:noiseTex},elevation:{value:heightMap(terrain)},walker:{value:new T.Vector3()},
  bridgesXZ:{value:bridges.map(b=>new T.Vector2(b.x,b.z))},
  gleam:{value:new T.Color()},horizon:{value:new T.Color()},overhead:{value:new T.Color()},
  mirrorMap:{value:null},mirrorVP:{value:new T.Matrix4()},texel:{value:new T.Vector2()},
  mirrorOn:{value:0},planeY:{value:0}}
 const drops=rainVolume(root,u),cover=puddles(root,terrain,u)
 const drips=runoff(root,terrain,u.gleam)
 const palettes=[[0xe5f7ff,0xbbd1db,0x73889b],[0xffe6d6,0xddb69e,0x827688],[0x9cbce3,0x577194,0x1b2d50]]
 const plane=g=>terrain.floor(g.p.x,g.p.z)
 function mirror(tex,vp,on){
  const valid=!!(on&&tex&&vp)
  u.mirrorOn.value=Number(valid);u.mirrorMap.value=valid?tex:null
  if(valid){
   u.mirrorVP.value.copy(vp)
   u.texel.value.set(1/(tex.image?.width||768),1/(tex.image?.height||432))
  }
 }
 function update(dt,g,camera){
  if(g.options?.season===2){root.visible=false;return}
  const storm=clamp(g.rain||0,0,1),wet=clamp(g.wet||0,0,1)
  root.visible=storm>.001||wet>.001
  if(!root.visible)return
  u.clockRain.value=g.time;u.storm.value=storm;u.wetness.value=wet
  u.planeY.value=plane(g);u.walker.value.copy(g.p)
  const [drop,horizon,overhead]=palettes[g.mode]||palettes[0]
  u.gleam.value.setHex(drop);u.horizon.value.setHex(horizon);u.overhead.value.setHex(overhead)
  drops.visible=storm>.001
  drips(g,Math.max(storm,.27*wet))
  cover(g.p)
 }
 return {root,update,mirror,plane}
}
