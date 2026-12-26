import * as T from 'three'
import {renderProfile} from './renderProfile.js'

// Full-resolution depth contacts, short-range light scatter, and film response.
// Keep the world in linear HDR until the final pass. Performance mode bypasses this.
export function makeLens(renderer,camera,sky,noise){
 const {solar,sun:key}=sky
 const ok=renderer.extensions.has('EXT_color_buffer_float')
 if(!ok)return null
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const view=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),depthTexture:new T.DepthTexture(1,1)})
 const glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const sun=new T.Vector3(),pixel=new T.Vector2(),u={sun:{value:sun},pixel:{value:pixel},frame:{value:view.texture},depth:{value:view.depthTexture},glow:{value:glow.texture},planes:{value:new T.Vector2(camera.near,camera.far)}}
 Object.assign(u,{
  worldFromView:{value:camera.matrixWorld},unproject:{value:camera.projectionMatrixInverse},
  fromSun:{value:key.shadow.matrix},shadeField:{value:null},grain:{value:noise},
  solarDir:{value:solar},lightTint:{value:key.color},cloud:{value:0},phase:{value:0},mist:{value:0},
  illustration:{value:0},harvest:{value:0},portrait:{value:0},subject:{value:8},dusk:{value:0},outside:{value:1},bounce:{value:0},seasonGrade:{value:new T.Vector3()}
 })
 const common=`uniform mat4 worldFromView,unproject,fromSun;
 uniform sampler2D shadeField,grain;
 uniform vec3 solarDir,lightTint,seasonGrade;
 uniform float cloud,phase,mist,portrait,subject,harvest,dusk,outside,bounce,illustration;
 varying vec2 uv0; uniform vec2 pixel,planes;uniform vec3 sun; uniform sampler2D frame,glow,depth;
 float zAt(vec2 p){float z=texture2D(depth,p).r;return planes.x*planes.y/(planes.y+z*(planes.x-planes.y));}
 vec3 sampleLight(vec2 p){
  vec3 c=texture2D(frame,p).rgb;
  float energy=max(c.r,max(c.g,c.b));
  // Soft knee preserves glowing lantern edges without veiling white paint.
  return min(c,vec3(5.))*smoothstep(1.17,2.36,energy)*(1.+.53*smoothstep(1.85,3.9,energy));
 }`
 const vertexShader='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'
 function pass(shader){return new T.ShaderMaterial({uniforms:u,vertexShader,depthTest:false,depthWrite:false,fragmentShader:common+shader})}
 const collect=pass(`
 #include <packing>
 // Integrate shafts against the actual sun depth map in world space.
 float scatter(){
   vec3 v=(unproject*vec4(uv0*2.-1.,1.,1.)).xyz;
   vec3 ray=mat3(worldFromView)*v;
   float reach=min(zAt(uv0),58.),ds=reach/32.;
   vec3 origin=worldFromView[3].xyz;
   float jitter=.25+.52*fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
   vec3 start=origin+ray*(jitter*ds);
   vec3 shadowPos=(fromSun*vec4(start,1.)).xyz;
   vec3 dir=mat3(fromSun)*ray*ds;
   float fog=0.;
   for(int i=0;i<32;i++){
    vec2 pos=shadowPos.xy;
    float depth=unpackRGBAToDepth(texture2D(shadeField,pos));
    float edge=smoothstep(.4,.495,max(abs(pos.x-.5),abs(pos.y-.5)));
    float lit=mix(step(shadowPos.z-.0007,depth),.62,edge);
    vec2 field=texture2D(grain,start.xz*.009+start.y*.005+phase*vec2(.0013,-.0007)).rg;
    float density=.28+smoothstep(.24,.74,dot(field,vec2(.86,.14)))*1.26;
    float low=1.-smoothstep(3.,15.,start.y);
    float extinction=exp(-float(i)*ds*(.008+.013*cloud));
    fog+=(1.+1.08*low)*lit*density*extinction;
    start+=ray*ds;shadowPos+=dir;
   }
   float lobe=pow(max(dot(normalize(ray),solarDir),.0),12.);
   return fog*ds*(.00042+.0051*lobe+.00086*harvest*lobe)*mist;
 }
 void main(){
  vec3 l=vec3(0.);
  for (int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
   vec2 d=vec2(float(i),float(j));
   l+=sampleLight(uv0+pixel*d*2.6)*(1.-dot(d,d)*.09);
  }
  gl_FragColor=vec4(l/16.,scatter());
 }`)
 const finish=pass(`
 float visibility(float h,float z,float r){
   return clamp((h-.0038*z)/r,0.,1.)*(1.-smoothstep(r,r*3.5,h));
 }
 void main(){
  vec3 c=texture2D(frame,uv0).rgb;
  float z=zAt(uv0),ao=0.;
  // Cluster similar pigments along the softer axis. Keep fine dark marks
  // intact, with no extra render target, motion history or random jitter.
  if(illustration>.5&&z<180.){
   vec2 brush=pixel*clamp(.0016/pixel.y,.8,2.25);
   vec2 x=vec2(brush.x,.27*brush.y),y=vec2(-.27*brush.x,brush.y);
   vec3 a=texture2D(frame,uv0+x).rgb,b=texture2D(frame,uv0-x).rgb;
   vec3 e=texture2D(frame,uv0+y).rgb,f=texture2D(frame,uv0-y).rgb;
   float vx=dot(a-c,a-c)+dot(b-c,b-c),vy=dot(e-c,e-c)+dot(f-c,f-c);
   float width=.04+.29*dot(c,c);
   float axis=smoothstep(-.1,.1,(vx-vy)/width);
   float weight=1.-smoothstep(.09,1.4,min(vx,vy)/width);
   c=mix(c,mix(a+b,e+f,axis)*.5,.71*weight);
  }
  if(z<69.){
    vec2 scale=vec2(pixel.x/pixel.y,1.)*.5/max(.01,unproject[1][1])/max(1.7,z);
    // Decorrelate neighbouring kernels without a time seed. Fixed screen
    // offsets stamp silhouettes from the depth buffer onto smooth surfaces.
    float turn=bounce*3.141593*fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
    vec2 a=vec2(cos(turn),sin(turn));
    vec3 nearby=vec3(0.);
    float weightSum=.001;
    for(int i=0;i<6;i++){
     float r=.055+.015*float(i*i);
     vec2 d=a*scale*r;
     float leftGap=z-zAt(uv0+d),rightGap=z-zAt(uv0-d);
     float l=visibility(leftGap,z,r),m=visibility(rightGap,z,r);
     float s=abs(leftGap+rightGap);
     ao+=(l+m)*smoothstep(.01,r*.85,s);
     // Short-range diffuse colour bleed from nearby lit surfaces. Reject
     // depth jumps, bright sky and image borders before accumulating light.
     if(bounce>.0&&i>=2&&z<32.){
       for(int side=0;side<2;side++){
       vec2 tap=side==0?uv0+d:uv0-d;
       float gap=abs(side==0?leftGap:rightGap);
       float weight=(1.-smoothstep(r,3.*r,gap))*step(.015,min(min(tap.x,tap.y),min(1.-tap.x,1.-tap.y)));
       // A coplanar surface receiving the same light contributes very little.
       weight*=.14+.86*smoothstep(.04,.86,s/r);
       // Transfer diffuse tint only. Neutral catchlights, pupils and
       // white trim must never project a copy of the framebuffer.
       vec3 donor=texture2D(frame,tap).rgb;
       float neutral=min(donor.r,min(donor.g,donor.b));
       nearby+=clamp(donor-neutral-c*.14-.045,vec3(0.),vec3(1.25))*weight;
       weightSum+=weight;
       }
     }
     a=mat2(.36236,.93204,-.93204,.36236)*a;
    }
    c*=mix(vec3(1.),vec3(.47,.53,.62),min(1.,ao*(.238-.066*illustration))*(1.-smoothstep(25.,69.,z)));
    float shade=1.-smoothstep(.06,.64,dot(c,vec3(.2126,.7152,.0722)));
    c+=bounce*nearby/max(3.,weightSum)*sqrt(max(c,vec3(0.)))*(.17+.25*min(ao,1.))*shade*(1.-smoothstep(17.,32.,z));
  }
  float shaft=texture2D(glow,uv0).a;
  vec3 light=texture2D(glow,uv0).rgb*4.;
  for(int i=0;i<8;i++){
    float t=float(i)*.785398;
    vec2 b=vec2(cos(t),sin(t))*pixel;
    light+=2.*texture2D(glow,uv0+b*8.).rgb+texture2D(glow,uv0+b*17.).rgb;
  }
  // A small aperture in play and a wider one in photo mode. Reject nearer
  // samples on the far side of the subject to keep the fur silhouette sharp.
  float coc=min(1.,abs(1.-subject/max(.3,z)));
  float radiusPx=(.39+portrait*2.42)*smoothstep(.17,1.,coc);
  if(radiusPx>.5&&portrait>.001){
    vec3 sum=c;
    float total=1.;
    vec2 a=vec2(0.,1.);
    for(int i=0;i<14;i++){
      a=mat2(-.73737,.67549,-.67549,-.73737)*a;
      vec2 q=uv0+a*pixel*radiusPx*sqrt(float(i+1)/14.);
      float weight=step(min(.9*subject,.81*z),zAt(q));
      vec3 v=texture2D(frame,q).rgb;
      weight*=1.+min(2.,.67*max(max(v.r,v.g),v.b));
      sum+=weight*v;total+=weight;
    }
    c=sum/total;
  }
  c+=light*(.0037+.0018*dusk)*(1.-.38*illustration);
  float travel=smoothstep(2.,26.,z);
  vec3 mistTint=mix(lightTint,vec3(.46,.68,.86),cloud*.57*outside);
  float scatterAmount=1.-exp(-shaft*mix(.31,1.16,travel));
  c=mix(c,mistTint*1.28,scatterAmount*(.78-.25*illustration));
  c+=mistTint*shaft*travel*.18;
  // The sun only scatters light into the lens when unobstructed in the depth buffer.
  if(sun.z<1.&&sun.z>0.&&all(lessThan(abs(sun.xy),vec2(1.)))){
    vec2 direction=sun.xy*.5;
    vec2 ratio=vec2(pixel.y/pixel.x,1.);
    float vis=0.;
    for(int i=0;i<8;i++){
      float phi=float(i)*.785398;
      vis+=smoothstep(360.,500.,zAt(.5+direction+.013*vec2(cos(phi),sin(phi))/ratio));
    }
    vis*=.125*(1.-.69*illustration)*(1.-cloud)*(1.-smoothstep(.80,1.,max(abs(sun.x),abs(sun.y))));
    vec2 delta=(uv0-.5-direction)*ratio;
    float radius=length(delta);
    c+=vis*vec3(1.,.65,.33)*.14*exp(-radius*5.);
    vec2 ghost=(uv0-.5+direction*.41)*ratio;
    c+=vis*vec3(.032,.057,.049)*(1.-smoothstep(.049,.065,length(ghost)));
    ghost=(uv0-.5-direction*.57)*ratio;
    c+=vis*vec3(.12,.06,.034)*(1.-smoothstep(.023,.035,length(ghost)));
  }
  // Let warm near light fall away to a cooler, height-dependent veil.
  if(outside>.5 && z>19. && z<490.){
    vec3 ray=mat3(worldFromView)*(unproject*vec4(uv0*2.-1.,1.,1.)).xyz;
    vec3 world=worldFromView[3].xyz+ray*z;
    float nearGround=1.-smoothstep(6.,31.,world.y);
    float drift=texture2D(grain,world.xz*.0041+phase*vec2(.0018,.00038)).r;
    float mistLine=nearGround*smoothstep(28.,126.,z)*smoothstep(.28,.81,drift)*mix(.4,.11,smoothstep(20.,72.,worldFromView[3].y));
    float sunrise=pow(max(0.,dot(normalize(ray),solarDir)),8.);
    vec3 veil=mix(vec3(.24,.475,.675),vec3(1.14,.804,.52),sunrise);
    float daylight=clamp(mist+.22-.65*dusk,0.,1.);
    c=mix(c,veil,mistLine*(.43+.43*harvest+.18*cloud)*daylight);
    // Slowly drifting cloud shade. Sample in world space so the patches
    // stay on a hillside as the camera moves.
    float underCloud=smoothstep(.43,.67,drift)*smoothstep(19.,46.,z)*(1.-smoothstep(77.,154.,z));
    float sunny=daylight*(1.-cloud)*(1.-dusk);
    c*=1.-vec3(.126,.082,.035)*underCloud*sunny;
    if(illustration>.5){
     float relief=smoothstep(33.,79.,z)*(1.-smoothstep(152.,242.,z))*sunny;
     vec3 blue=vec3(.34,.48,.56);
     c=max(vec3(.006),mix(c,blue+(c-blue)*1.28,relief));
    }
    c*=1.+harvest*.028*smoothstep(19.,38.,z);
    c+=vec3(.002,.009,.018)*harvest*smoothstep(19.,38.,z)*(1.-smoothstep(.0,.34,c.g));
  }
  // Looking down from the high pass, wisps settle in the ravines and
  // thin out between sunlit ridges. Trace only the distant part of the ray.
  if(z>72.&&worldFromView[3].y>14.&&cloud<.99){
    // Keep the far veil light enough to preserve the mountain silhouette.
    vec3 ray=mat3(worldFromView)*(unproject*vec4(uv0*2.-1.,1.,1.)).xyz;
    vec3 eye=worldFromView[3].xyz;
    float interval=(min(z,295.)-64.)/14.;
    float veil=0.;
    for(int j=0;j<14;j++){
     vec3 p=eye+ray*(64.+interval*(float(j)+.47));
     vec2 q=p.xz*.0046+phase*vec2(.0014,.0006);
     vec2 field=texture2D(grain,q).rg;
     float humps=texture2D(grain,q*3.3+p.y*.0038).r;
     float bank=smoothstep(.28,.69,field.x*.78+field.y*.06+humps*.16);
     float a=abs(p.y-19.-field.x*18.-humps*11.);
     veil+=(1.-smoothstep(4.,25.,a))*bank*smoothstep(97.,156.,length(p.xz));
    }
    float f=(1.-exp(-interval*.032*veil))*smoothstep(14.,46.,eye.y);
    c=mix(c,lightTint*vec3(.82,.95,1.25)*(.42+.74*mist),f*(.87-.36*illustration));
  }
  vec2 d=uv0-.5;
  c*=1.018-.65*dot(d,d);
  // Gentle luminance shoulder before ACES. Preserve hue on bright foliage,
  // white fur and snow, and retain the lantern core at twilight.
  float level=dot(c,vec3(.2126,.7152,.0722));
  c*=1.-(.101+.047*seasonGrade.y)*smoothstep(.74,3.9,level)*(1.-.52*dusk);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  float lum=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
  gl_FragColor.rgb=mix(vec3(lum),gl_FragColor.rgb,1.018-.034*cloud);
  float warm=smoothstep(.32,.86,lum)*(1.-.65*dusk)*(1.-cloud);
  vec3 cool=vec3(.941,.991,1.074)+seasonGrade.y*vec3(-.021,.003,.023);
  gl_FragColor.rgb*=mix(cool,vec3(1.),smoothstep(.025,.42,lum));
  vec3 sunGrade=vec3(.035,.009,-.037)+seasonGrade.x*vec3(.013,.004,-.012)
    +seasonGrade.z*vec3(.016,-.003,.035)+seasonGrade.y*vec3(-.019,-.009,.027);
  gl_FragColor.rgb*=1.+warm*sunGrade;
  // Preserve luminous yellow tips while cooling darker leaf clusters.
  float leaf=smoothstep(.012,.132,gl_FragColor.g-max(gl_FragColor.r,gl_FragColor.b));
  float fair=leaf*outside*(1.-dusk)*(1.-cloud)*(1.-seasonGrade.y);
  gl_FragColor.rgb*=1.+fair*mix(vec3(-.084,.014,.158),vec3(.067,.013,-.026),smoothstep(.1,.55,lum));
  gl_FragColor.rgb+=vec3(.001,.004,.009)*(1.-lum);
  if(illustration>.5){
   // Mute the vignette and preserve a touch of blue in the darkest washes.
   vec3 paper=gl_FragColor.rgb;
   paper=mix(vec3(lum),paper,mix(.984,.91,cloud*outside));
   // A continuous shoulder around each wash, with no hard colour steps.
   float tone=.32*smoothstep(.085,.27,lum)+.34*smoothstep(.31,.58,lum)
             +.34*smoothstep(.65,.96,lum);
   paper*=1.+.31*(tone-lum)/max(.22,lum);
   paper+=vec3(.018,.026,.036)*(1.-smoothstep(.05,.58,lum))*(1.-.59*dusk);
   paper*=1.+.19*dot(d,d);
   // A single hairline on the near side of silhouettes, derived from the
   // existing depth attachment. Avoid isolated grass tips and distant detail.
   if(z<22.){
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec4 gaps=vec4(zAt(uv0+dx),zAt(uv0-dx),zAt(uv0+dy),zAt(uv0-dy))-z;
    vec4 strokes=smoothstep(vec4(.085),vec4(.28),gaps/max(1.,z));
    float line=smoothstep(.43,2.15,dot(strokes,vec4(1.)))*(1.-smoothstep(10.,22.,z));
    paper=mix(paper,vec3(.039,.044,.063),.39*line*(1.-portrait));
   }
   gl_FragColor.rgb=clamp(paper,0.,1.);
  }
  #include <colorspace_fragment>
  if(illustration>.5){
   // Static sub-code-value dither removes contours in slow sky gradients.
   float fleck=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
   gl_FragColor.rgb+=vec3((fleck-.5)/255.);
  }
 }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),collect);quad.frustumCulled=false;scene.add(quad)
 function render(world,w,h,g,lighting=sky){
  const key=lighting.sun,inside=lighting.inside??g.inside
  const solar=g.options.quality==='anime'&&lighting.keyRay||lighting.solar
  u.solarDir.value=solar;u.lightTint.value=key.color;u.fromSun.value=key.shadow.matrix
  u.cloud.value=inside?1:g.cloud
  const profile=renderProfile(g)
  u.bounce.value=profile.bounce;u.illustration.value=Number(g.options.quality==='anime')
  const {day,dusk,night,autumn,winter,spring}=g.lightPhase
  u.outside.value=inside?0:1;u.dusk.value=night+.65*dusk
  u.seasonGrade.value.set(autumn,winter,spring).multiplyScalar(u.outside.value)
  u.harvest.value=inside?0:autumn*(1.-night)*(1.-.72*g.cloud)
  u.mist.value=inside?.59:(.91*day+1.12*dusk+.49*night)*(1-g.cloud*.49)*T.MathUtils.clamp(1.15-.01*camera.position.y,.39,1);u.phase.value=g.time
  const vista=T.MathUtils.smoothstep(camera.position.y,21,46)
  u.portrait.value=g.free?(g.photoDepth?.57:.115)*(1-.94*vista):0;u.subject.value=g.photoDepth||(g.rest?20:g.arm)
  sun.copy(solar).multiplyScalar(400).add(camera.position).project(camera)
  const downsample=profile.glow||5
  view.setSize(w,h);glow.setSize(Math.ceil(w/downsample),Math.ceil(h/downsample));pixel.set(1/w,1/h)
  renderer.setRenderTarget(view);renderer.render(world,camera)
  u.shadeField.value=key.shadow.map.texture
  quad.material=collect;renderer.setRenderTarget(glow);renderer.render(scene,cam)
  quad.material=finish;renderer.setRenderTarget(null);renderer.render(scene,cam)
 }
 render.target=view
 return render
}
// Only one local destination is ever on screen. Reuse a single shadow
// target instead of keeping a 2K depth map for every room and landscape.
export function destinationLighting(){
 const rooms=new WeakMap()
 let previous
 return (world,g)=>{
  let rig=rooms.get(world)
  if(!rig){
   const sun=world.children.find(o=>o.isDirectionalLight)
   if(!sun)return null
   const zone=g.valley.zone
   const inside=['castle','bath','cottage','dwelling','loft','deep','grotto'].includes(zone)
   const radius=zone==='estate'?24:zone==='expedition'?28:zone==='dwelling'?11:inside?18:21
   const shadow=sun.shadow
   Object.assign(shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:-36,far:72})
   shadow.camera.updateProjectionMatrix()
   shadow.bias=-.00019;shadow.normalBias=radius*.0017;shadow.radius=1.65
   rig={sun,solar:new T.Vector3(),inside,original:sun.castShadow}
   rooms.set(world,rig)
  }
  const {sun}=rig,shadow=sun.shadow
  rig.solar.subVectors(sun.position,sun.target.position).normalize()
  sun.castShadow=rig.original||g.options.quality!=='performance'
  if(!sun.castShadow)return rig
  const side=g.options.quality==='ultra'?(g.renderInfo?.pressure?1024:g.renderInfo?1536:2048):
   ['anime','high'].includes(g.options.quality)&&!g.renderInfo?1536:1024
  if(previous&&previous!==shadow){
   shadow.map=previous.map
   previous.map=null
  }
  previous=shadow
  if(shadow.map&&shadow.map.width!==side){shadow.map.dispose();shadow.map=null}
  shadow.mapSize.set(side,side)
  return rig
 }
}
