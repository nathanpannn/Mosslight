import {cloudBanks,paintedSky} from './cloudBanks.js'
import * as T from 'three'
import {rng,noise,ease,PI,TAU,V,mix,clamp} from './land.js'

export function noiseTex(){
 const n=512,data=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  let x=(i%n)/n,y=Math.floor(i/n)/n,v=0
  for(let j=0;j<6;j++){let f=8<<j;v+=noise(x*f,y*f,f-1)*(.54/(2.12**j))}
  data[i*4]=Math.min(255,v*255);data[i*4+1]=255*noise(x*64,y*64,63)
  data[i*4+2]=255*noise(x*128+61,y*128+11,127);data[i*4+3]=255
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
export function haloTexture(){
 let c=document.createElement('canvas');c.width=c.height=128
 let ctx=c.getContext('2d'),q=ctx.createRadialGradient(64,64,0,64,64,63)
 for(let [n,a] of [[0,1],[.09,.93],[.21,.47],[.45,.17],[.78,.054],[1,0]])q.addColorStop(n,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=q;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const skies=[
 {name:'Morning',top:0x0879bd,rim:0xafe1ef,fog:0x8dbfd2,cloud:0xfffdf1,sun:0xffebc6,ambient:0xb8e4ff,earth:0xe5d8b9,power:4.21,fill:1.26},
 {name:'Apricot dusk',top:0x777bc7,rim:0xffc69a,fog:0xf0bec0,cloud:0xffb98b,sun:0xffab73,ambient:0xc7d6ff,earth:0xe49bba,power:3.16,fill:1.27},
 {name:'Firefly night',top:0x101d54,rim:0x306997,fog:0x497095,cloud:0x4874a0,sun:0x9db8ff,ambient:0x8eb9ff,earth:0xb5a1cf,power:1.29,fill:1.02}
]
const harvest={name:'Harvest light',top:0x247daa,rim:0xf4dfbe,fog:0x91b7cd,cloud:0xfff4de,sun:0xffe0ac,ambient:0xb5d9ff,earth:0xe3bd99,power:4.78,fill:1.17}
export function makeSky(scene,tex){
 const autumn=scene.userData.autumn||{value:0}
 const dawn=new V(-.58,.326,-1).normalize()
 const dirs=[new V(-.405,.345,-1).normalize(),new V(-.55,.167,-1).normalize(),new V(.52,.39,-1).normalize()]
 const u={cloudStrip:{value:null},keyRay:{value:new V()},dayMix:{value:1},autumn,illustration:scene.userData.illustration||{value:0},tex:{value:tex},storm:{value:0},clock:{value:0},night:{value:0},solar:{value:dirs[0].clone()},...Object.fromEntries(['topC','rimC','sunC','cloudC'].map(k=>[k,{value:new T.Color()}]))}
 const dome=new T.Mesh(new T.SphereGeometry(605,56,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:`varying vec3 ray;
  void main(){ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform sampler2D tex;uniform float clock,night,storm,autumn,illustration;uniform vec3 solar,topC,rimC,sunC,cloudC;
  ${paintedSky}
  void main(){
   vec3 d=normalize(ray);float h=max(.0,d.y),s=max(0.,dot(d,solar));
   vec3 sky;
   if(illustration>.5){
    sky=gouache(d);
   }else{
   vec2 p=d.xz/(.12+h)*.148+vec2(.365+clock*.0019,.253);
   float n=texture2D(tex,p).r*.75+texture2D(tex,p*2.2+vec2(.27,.3)).r*.19+texture2D(tex,p*5.6).r*.06;
   sky=mix(rimC,topC,smoothstep(-.09,.36,h)*.73+.24*min(1.,h*2.2));
   // A band of clear blue above the valley, most visible away from the sun.
   float clearDay=(1.-night)*(1.-storm)*smoothstep(.12,.3,solar.y);
   sky=mix(sky,topC,.23*clearDay*smoothstep(.025,.19,h)*(1.-smoothstep(.22,.6,h)));
   float cover=0.;
   // Layer sunward edges over denser, cool cloud bases. The viewing angle
   // displaces successive layers and the high wisps drift at another rate.
   float cirrus=texture2D(tex,p*vec2(.7,2.9)+vec2(clock*.004,0.)).r;
   sky=mix(sky,cloudC,.32*smoothstep(.565,.83,cirrus)*(1.-night*.86));
   for(int j=0;j<7;j++){
     float t=float(j)/6.;
     vec2 q=p+(t-.5)*d.xz*.048+vec2(.009*t,-.01*t);
     float a=texture2D(tex,q).r*.615+texture2D(tex,q*2.24+vec2(.27,.3)).r*.20+
       texture2D(tex,q*11.17-t*.027).r*.055+
       texture2D(tex,q*6.3+vec2(.047*t,0.)).r*.09+n*.04;
     float thick=smoothstep(.54,.602,a+.162*storm-.21*(t-.46)*(t-.46))*smoothstep(.01,.151,h);
     float depth=texture2D(tex,q+solar.xz*.018).r;
     float scatter=clamp((a-depth)*4.2+.59*t+.3,.0,1.);
     vec3 base=mix(topC,rimC,.51)*vec3(.57,.63,.71);
     vec3 overcast=mix(base,cloudC*(1.15+1.23*pow(s,17.)-.43*storm),scatter);
     float edge=smoothstep(.39,.69,a)*smoothstep(.02,.12,a-depth+.02);
     overcast+=vec3(.235,.23,.21)*edge*clearDay*(.35+.65*t);
     float lining=(1.-storm)*(1.-night)*pow(s,6.)*(1.-thick)*scatter;
     overcast+=sunC*lining*(.68+.51*t);
     sky=mix(sky,overcast,thick*.58);
     cover+=(1.-cover)*.53*thick;
   }
   float dist=distance(d,solar);
   sky=mix(sky,sky*vec3(1.16,.84,.57),autumn*(1.-night)*pow(s,4.)*(1.-storm));
   sky+=(1.-storm*.96)*(1.-.64*cover)*sunC*(pow(s,9.)*.092+pow(s,42.)*.41+pow(s,400.)*1.48)*(1.-night*.73);
   sky+=(1.-storm)*(1.-cover)*(1.-cover)*mix(sunC*vec3(13.,12.,10.),vec3(3.),night)*(1.-smoothstep(.026,.031,dist));
   float moon=night*(1.-cover)*(1.-storm);
   float maria=texture2D(tex,(d.xy-solar.xy)*3.5+vec2(.52,.74)).r;
   sky=mix(sky,vec3(.91,1.12,1.48)*(.65+.82*maria),moon*(1.-smoothstep(.027,.031,dist)));
   sky+=moon*vec3(.085,.154,.31)*exp(-12.*dist);
   vec2 star=d.xz/(h+.32)*370.;
   float point=step(.986,fract(sin(dot(floor(star),vec2(32.23,52.03)))*2435.43))*(1.-smoothstep(.02,.31,length(fract(star)-.5)));
   sky+=vec3(point*night*(1.-storm)*1.87*(1.-cover));
   }
   gl_FragColor=vec4(sky,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}))
 dome.renderOrder=-100;scene.add(dome)
 const sun=new T.DirectionalLight(),fill=new T.HemisphereLight(),rim=new T.DirectionalLight(0xfff5d1,.45)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.00014;sun.shadow.normalBias=.019;sun.shadow.radius=2
 Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:225});sun.shadow.camera.updateProjectionMatrix()
 rim.position.set(2,4,6);scene.add(sun,fill,rim,sun.target);scene.fog=new T.FogExp2(0xd8efec,.0063)
 const random=rng(429)
 for(let j=0;j<3;j++){
  const pos=[],colors=[],idx=[],rings=30,w=536
  for(let y=0;y<rings;y++)for(let x=0;x<w;x++){
   const a=x/w*TAU,r=y/(rings-1),dist=153+j*71+r*129,xx=Math.sin(a)*dist,z=Math.cos(a)*dist
   const base=noise(xx*.009+j*17,z*.009)*.81+noise(xx*.023,z*.023)*.19
   const bright=noise(xx*.026,z*.026)
   // Ridged noise and a displaced spine break up the distant contour.
   const crest=.5+.21*(noise(xx*.023+7,z*.023)-.5)
   const ridge=1-Math.abs(2*noise(xx*.034+j*5,z*.034)-1)
   const crag=1-Math.abs(2*noise(xx*.105,z*.105+51)-1)
   const peak=(j===0?29:j===1?38:56)+(60+j*54)*base**1.46
   const height=(peak+ridge*(7+8*j)+crag*4+3*noise(xx*.19,z*.19))*Math.max(0,1-Math.abs(r-crest)*1.86)**(j?.84:.63)
   const h=-17+height
   pos.push(xx,h,z)
   const c=new T.Color([0x153f45,0x193447,0x354465][j]).lerp(new T.Color([0x638681,0x647b86,0x7a9dc0][j]),base*.45+bright*.21+ridge*.22)
   if(j>0)c.lerp(new T.Color(0xfff6de),ease(81,118,h+20*crag+ridge*9))
   colors.push(c.r,c.g,c.b)
   let i=y*w+x,a1=y*w+(x+1)%w
   if(y<rings-1)idx.push(i,a1,i+w,a1,a1+w,i+w)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals()
  const rock=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  rock.onBeforeCompile=s=>{
   s.uniforms.ridgeNoise={value:tex}
   s.uniforms.ridgeClock=u.clock
   s.uniforms.ridgeNight=u.night
   s.uniforms.illustration=u.illustration
   s.uniforms.keyRay=u.keyRay
   s.uniforms.coldSeason=scene.userData.calendar||{value:1}
   s.vertexShader='varying vec3 highland,ridgeNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhighland=position;ridgeNormal=normal;')
   s.fragmentShader='varying vec3 highland,ridgeNormal; uniform sampler2D ridgeNoise;uniform float coldSeason,ridgeClock,ridgeNight,illustration;uniform vec3 keyRay;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 ridgeUV=(highland.xz+vec2(.27,.38)*highland.y)*.003;
    vec3 crest=texture2D(ridgeNoise,ridgeUV).rgb;
    float ledge=texture2D(ridgeNoise,ridgeUV*3.1+crest.rg*.012).r;
    vec2 fracture=vec2(dot(highland.xz,vec2(.73,.41))+.13*highland.y,highland.y);
    vec3 strata=texture2D(ridgeNoise,fracture*vec2(.006,.022)+.023*crest.rr).rgb;
    float gorge=smoothstep(.2,.71,crest.r*.52+ledge*.32+strata.r*.16);
    diffuseColor.rgb*=.78+.36*strata.r+.09*strata.g;
    diffuseColor.rgb*=mix(vec3(.51,.62,.75),vec3(1.22,1.16,1.12),gorge);
    float ravine=smoothstep(.31,.66,strata.g*.61+crest.r*.39);
    float facets=smoothstep(.28,.73,ledge+.22*strata.b);
    diffuseColor.rgb*=mix(vec3(.74,.84,.97),vec3(1.14,1.087,1.),.63*ravine+.37*facets);
    float snowLine=coldSeason==2.?34.:coldSeason==3.?58.:coldSeason==1.?78.:70.;
    float snow=smoothstep(snowLine,snowLine+9.,highland.y+crest.g*13.-gorge*26.+ledge*8.);
    // Snow catches on shelves, leaving diagonally broken blue rock exposed.
    float cut=texture2D(ridgeNoise,vec2(fracture.x*.008-highland.y*.0018,highland.y*.002)+crest.rr*.028).r;
    float seams=smoothstep(.41,.59,.62*cut+.24*strata.r+.14*crest.g);
    float alpine=smoothstep(snowLine-11.,snowLine+28.,highland.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.225,.31)*(.70+.47*ledge),alpine*(1.-seams)*.78);
    snow*=.42+.31*ravine+.27*seams;
    vec3 ice=mix(vec3(.34,.51,.69),vec3(.96,.925,.84),smoothstep(.32,.75,.69*ledge+.31*seams));
    diffuseColor.rgb=mix(diffuseColor.rgb,ice,snow);
    if(illustration>.5){
     // Large blue cuts on the lee side, warm ledges facing the key light.
     vec3 facet=normalize(ridgeNormal)*(gl_FrontFacing?1.:-1.);
     float slant=dot(facet,keyRay);
     float slope=smoothstep(-.08,.12,slant+.86*(ledge-.5)+.29*(cut-.5));
     vec3 slate=mix(vec3(.064,.147,.24),vec3(.35,.49,.51),slope);
     vec3 powder=mix(vec3(.29,.51,.75),vec3(.985,.95,.84),slope);
     float cap=smoothstep(-5.,8.,highland.y-snowLine-12.+30.*(seams-.5)+ravine*12.);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,powder,cap)*(.77+.4*ledge),.63*alpine);
    }
   `).replace('#include <fog_fragment>',`
    float veil=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*mix(.72,.265,smoothstep(19.,117.,highland.y)));
    // Narrow drifting ribbons disappear below the first foothills.
    vec2 driftUV=highland.xz*.0021+ridgeClock*vec2(.00053,-.00021);
    float wisp=texture2D(ridgeNoise,driftUV).r;
    float bank=(1.-smoothstep(2.,18.,abs(highland.y-12.-wisp*36.)))*smoothstep(.33,.68,wisp);
    vec3 haze=mix(fogColor,vec3(.85,.91,.95),.33*(1.-ridgeNight)*bank);
    haze*=mix(vec3(1.),vec3(.78,.93,1.09),illustration*(1.-ridgeNight));
    veil*=1.-.37*illustration*smoothstep(20.,82.,highland.y);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,veil+(1.-veil)*.31*bank);
   `)
  }
  const mountain=new T.Mesh(geo,rock);scene.add(mountain)
 }
 const birds=[]
 const wing=new T.BufferGeometry();wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.23,1,.34,.15,0,0,.2,0,0,-.23,0,0,.2,-1,.34,.15],3))
 const feather=new T.MeshBasicMaterial({color:0x264455,side:T.DoubleSide})
 for(let i=0;i<11;i++){
  const bird=new T.Mesh(wing,feather);scene.add(bird);birds.push({bird,a:random()*TAU,r:random()*31+22,y:17+random()*11})
 }
 let mode=-1,season=-1,month=-1
 const snowDay={...skies[0],top:0x477bad,rim:0xe6efff,fog:0xc2daef,cloud:0xfffaff,sun:0xffe2c6,ambient:0xc2dcff,earth:0xa1b2c9,power:3.27,fill:1.58}
 const blossomDay={...skies[0],top:0x188cc3,rim:0xe2edf1,fog:0xaccfde,cloud:0xfff9ed,sun:0xffe4c8,earth:0xf9d1b8,power:4.25}
 const steel=new T.Color(0x48667f),pearl=new T.Color(0xadc6d4),silver=new T.Color(0xd1e6ec)
 const ice=new T.Color(0xaccdfa),petal=new T.Color(0xffc8ba)
 // Interpolate linear sky radiance, irradiance and direction together, including
 // when a second time preset is selected halfway through a transition.
 const channels=[u.topC.value,u.rimC.value,u.sunC.value,u.cloudC.value,scene.fog.color,sun.color,fill.color,fill.groundColor,u.solar.value]
 const previous=channels.map(c=>c.clone())
 let last=0,until=-1,lift=.265,density=0
 const warm=new T.Color(),cool=new T.Color()
 let cycling=false
 function update(t,pos,camera,m,storm=0,path=null){
  const first=mode<0,blend=first?1:1-Math.exp(-4*Math.max(0,t-last));last=t
  const calendar=scene.userData.calendar?.value??(autumn.value?0:1)
  const changed=m!==mode||month!==calendar||cycling!==!!path
  cycling=!!path
  if(changed&&!first)until=t+2
  if(cycling||changed||storm!==u.storm.value||t<=until){
   const direct=sun.intensity,ambient=fill.intensity,edge=rim.intensity,dark=u.night.value
   for(let i=0;i<channels.length;i++)previous[i].copy(channels[i])
   mode=m;season=autumn.value;month=calendar
   const sky=m===0?[harvest,skies[0],snowDay,blossomDay][month]:skies[m]
   u.topC.value.set(sky.top);u.rimC.value.set(sky.rim);u.sunC.value.set(sky.sun);u.cloudC.value.set(sky.cloud)
   u.solar.value.copy(season&&m===0?dawn:dirs[m]);u.night.value=m===2?1:0
   scene.fog.color.set(sky.fog);scene.fog.density=m===2?.0073:.00465
   sun.color.set(sky.sun);sun.intensity=sky.power;fill.color.set(sky.ambient);fill.groundColor.set(sky.earth);fill.intensity=sky.fill;rim.intensity=m===2?.15:.37
   u.storm.value=storm
   if(path){
    const noon=[harvest,skies[0],snowDay,blossomDay][month]
    const tint=(color,k)=>color.set(noon[k]).multiplyScalar(path.day)
      .add(warm.set(skies[1][k]).multiplyScalar(path.dusk)).add(cool.set(skies[2][k]).multiplyScalar(path.night))
    tint(u.topC.value,'top');tint(u.rimC.value,'rim');tint(u.cloudC.value,'cloud')
    tint(u.sunC.value,'sun');sun.color.copy(u.sunC.value);tint(scene.fog.color,'fog')
    tint(fill.color,'ambient');tint(fill.groundColor,'earth')
    u.solar.value.set(path.x,path.y,path.z).normalize();u.night.value=path.night
    sun.intensity=noon.power*path.day+3.16*path.dusk+1.29*path.night
    fill.intensity=noon.fill*path.day+1.27*path.dusk+1.02*path.night
    rim.intensity=.37-.22*path.night
   }
   if(month===2){
    fill.color.lerp(ice,.24);fill.groundColor.lerp(ice,m===2?.16:.27)
    scene.fog.color.lerp(ice,m===2?.05:.115)
   }else if(month===3&&m!==2){
    u.rimC.value.lerp(petal,.105);fill.groundColor.lerp(petal,.19)
   }
   let tint=path?path.day+.48*path.dusk+.12*path.night:m===2?.12:m===1?.48:1
   u.topC.value.lerp(steel,tint*storm);u.rimC.value.lerp(pearl,.84*tint*storm)
   u.sunC.value.lerp(silver,.76*tint*storm);u.cloudC.value.lerp(pearl,.92*tint*storm)
   scene.fog.color.lerp(pearl,.68*tint*storm);scene.fog.density+=.0072*storm
   sun.color.lerp(silver,storm*.84);sun.intensity*=1.03-.75*storm
   fill.color.lerp(pearl,.65*storm);fill.groundColor.lerp(steel,.64*storm)
   fill.intensity*=.96+.33*storm;rim.intensity*=1-.56*storm
   const amount=t<=until?blend:1
   for(let i=0;i<channels.length;i++)channels[i].lerp(previous[i],1-amount)
   u.solar.value.normalize()
   sun.intensity=mix(direct,sun.intensity,amount);fill.intensity=mix(ambient,fill.intensity,amount)
   rim.intensity=mix(edge,rim.intensity,amount);u.night.value=mix(dark,u.night.value,amount)
  }
  density=mix(density,mode===2?.0073:season?.00405:month===2?.0063:.00465,blend)
  scene.fog.density=density*(1.-.39*ease(18,75,camera.position.y))+.0072*storm
  u.clock.value=t;dome.position.copy(camera.position)
  // Quantize the tracked region in the light's basis so shadows stay still
  // on the terrain while the camera moves through the valley.
  lift=mix(lift,season&&mode!==2?.074:mode===1?.20:.265,blend)
  const ray=u.solar.value.clone();ray.y+=lift;ray.normalize()
  u.keyRay.value.copy(ray)
  const east=new V().crossVectors(new V(0,1,0),ray).normalize()
  const up=new V().crossVectors(ray,east),texel=72/sun.shadow.mapSize.x
  sun.target.position.copy(pos)
  for(const axis of [east,up]){
   const v=axis.dot(pos)
   sun.target.position.addScaledVector(axis,Math.round(v/texel)*texel-v)
  }
  sun.position.copy(sun.target.position).addScaledVector(ray,105)
  sun.shadow.radius=mix(sun.shadow.radius,(mode===1?2.36:1.94)+.97*storm,blend)
  for(const {bird,a,r,y}of birds){
   let spin=a+t*.087;bird.position.set(Math.sin(spin)*r,y+Math.sin(t+a)*.72,-40+Math.cos(spin)*r*.76)
   bird.scale.set(.57,.38+.93*Math.sin(a+t*4.3),.87);bird.rotation.y=spin+PI/2;bird.rotation.z=.16*Math.sin(a+t*.42)
  }
 }
 function paint(phase){
  u.cloudStrip.value??=cloudBanks()
  u.dayMix.value=phase.day
 }
 dome.material.addEventListener('dispose',()=>u.cloudStrip.value?.dispose())
 return {update,sun,skies,solar:u.solar.value,keyRay:u.keyRay.value,paint}
}
