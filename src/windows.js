import * as T from 'three'

// The shadow map handles the direct sun. This second, room-local field keeps a
// soft occlusion footprint under low furnishings even outside the lit window.
function contactMap(blocks){
 const w=432,h=312,field=new Uint8Array(w*h*2)
 field.fill(255)
 for(const b of blocks){
  const r=Math.min(.92,.25+b.h*.28)
  const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2
  const low=(p,mid)=>Math.max(0,Math.floor((p-r)*12)+mid)
  const high=(p,mid)=>Math.min(2*mid,Math.ceil((p+r)*12)+mid)
  for(let j=low(z0,h/2);j<high(z1,h/2);j++)for(let i=low(x0,w/2);i<high(x1,w/2);i++){
   const x=(i+.5-w*.5)/12,z=(j+.5-h*.5)/12
   const dist=Math.hypot(Math.max(x0-x,x-x1,0),Math.max(z0-z,z-z1,0))
   const k=i+j*w+b.level*w*h
   field[k]=Math.min(field[k],Math.round(255-128*(1-Math.min(1,dist/r))**2))
  }
 }
 const map=new T.DataTexture(field,w,h*2,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
const roomSample=`
 uniform vec3 feet[3];
 uniform sampler2D roomShade;
 varying vec3 roomP;
 float foot(vec3 pos,float radius){
  vec3 q=roomP-pos;
  float d=dot(q.xz,q.xz)/(radius*radius)+q.y*q.y*6.;
  return clamp(exp(-2.4*d),0.,1.);
 }
`
// Moving rain threads on the far side of each window. Slow droplets slide
// along the glass below the lattice, with refraction across the rounded lip.
const rainGlass=`
 uniform float shower,seconds,memory,frost;
 float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
 vec3 bead(vec2 p,float t){
  p.y+=t*.85;
  vec2 cell=floor(p);
  vec2 q=fract(p)-.5;
  float seed=grain(cell);
  q.x+=.61*(seed-.5)+.042*sin(q.y*5.+t+seed*22.);
  q.y+=.24*sin(seed*143.2+t*.92);
  q.y*=1.38;
  float f=length(q);
  float r=.091*seed+.036;
  float m=1.-smoothstep(r-.021,r+.019,f);
  return vec3(q*m,m*(1.-smoothstep(.0,.075,length(q-vec2(.042,-.063)))));
 }
`
export function glassAndShade(scene,house){
 const feet={value:[new T.Vector3(),new T.Vector3(),new T.Vector3()]},roomShade={value:contactMap(house.blocks)}
 const rain={shower:{value:0},memory:{value:0},seconds:{value:0},frost:{value:0}}
 scene.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(m.isMeshStandardMaterial){
   m.onBeforeCompile=s=>{
    s.uniforms.feet=feet;s.uniforms.roomShade=roomShade
    s.vertexShader='varying vec3 roomP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroomP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=roomSample+s.fragmentShader.replace('#include <opaque_fragment>',`
     float level=step(4.66,roomP.y);
     float h=abs(roomP.y-level*4.8);
     vec2 shadeUV=vec2(.5+roomP.x/36.,.25+roomP.z/52.+level*.5);
     float shade=texture2D(roomShade,shadeUV).r;
     outgoingLight*=mix(shade,1.,smoothstep(.05,.52,h));
     float occlusion=max(foot(feet[0],1.01),max(foot(feet[1],.72),foot(feet[2],.51)));
     outgoingLight*=1.-occlusion*.78;
     #include <opaque_fragment>`)
   }
  }
  if(['glass','blossom'].includes(o.userData.finish)){
   m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,rain)
    s.fragmentShader=rainGlass+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 v=vMapUv;
     vec3 drops=vec3(0.);
     float lines=0.;
     if(memory+shower>.001){
      drops=bead(v*vec2(32.,10.),seconds*.38)*memory;
      drops+=bead(v*vec2(67.,22.)+7.3,seconds*.097)*memory;
      v+=drops.xy*.123;
      vec2 p=vec2(v.x-.072*v.y,v.y)*vec2(123.,4.91);
      float col=grain(vec2(floor(p.x),9.));
      lines=(1.-smoothstep(.0,.155,abs(fract(p.x)-.5)))*smoothstep(.77,.99,fract(p.y+seconds*(7.+col)+col*45.));
      lines*=step(.31,col)*shower;
     }
     vec3 view=texture2D(map,v).rgb;
     if(frost>.0){
      vec2 side=min(v,1.-v);
      float ice=1.-smoothstep(.012,.12,min(side.x,side.y)+.015*sin(v.x*52.+v.y*19.)-.03*grain(floor(v*390.)));
      vec2 lane=v*vec2(16.,10.)+vec2(-.34,1.4)*seconds;
      float seed=grain(floor(lane));
      float flake=1.-smoothstep(.012,.066,length(fract(lane)-(.28+.43*seed)));
      view=mix(view,vec3(.78,.91,1.),.19+ice*.52+flake*frost*.27);
     }
     view=mix(view,vec3(.39,.52,.6),shower*.46);
     diffuseColor.rgb*=view+vec3(drops.z*.56+lines*.48);`)
   }
  }
 })
 return g=>{
  feet.value[0].copy(g.p)
  for(let i=0;i<2;i++){
   const h=g.home.game.targets[i]
   if(h)feet.value[i+1].set(h.x,h.level*4.8,h.z)
   else feet.value[i+1].set(-100,-100,0)
  }
  const winter=g.options?.season===2
  rain.shower.value=winter?0:g.rain;rain.memory.value=winter?0:g.wet;rain.seconds.value=g.time
  rain.frost.value=winter?(g.weather===2?.001:.46+.54*g.rain):0
 }
}
