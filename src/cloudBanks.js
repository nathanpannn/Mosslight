import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {rng} from './land.js'

// An unwrapped strip of low cloud. Each group has a location, a base, a
// breadth and a crown. Layers of smaller lobes catch the light independently.
// The two middle channels store opposing relief tones so the bright edge can
// follow the sun across the valley. The strip wraps through the first group.
export function cloudBanks(){
 const width=1536,height=224,bytes=new Uint8Array(width*height*4)
 const random=rng(11209)
 function puff(cx,cy,rx,ry,shade){
  for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(height-1,cy+ry);y++){
   const v=(y-cy)/ry
   for(let x=Math.floor(cx-rx);x<=cx+rx;x++){
    const u=(x-cx)/rx,z=1-u*u-v*v
    if(z<=0)continue
    const k=4*(y*width+(x+width)%width)
    const opacity=Math.min(1,z*7)
    const lift=.31+v*.34+.15*Math.sqrt(z)+shade
    bytes[k]=Math.max(bytes[k],Math.round(255*opacity))
    for(let side=1;side<=2;side++){
     const tone=Math.min(1,Math.max(0,lift+u*(side===1?-.41:.41)))
     bytes[k+side]=Math.round(bytes[k+side]*(1-opacity)+255*tone*opacity)
    }
    bytes[k+3]=Math.round(255*Math.min(1,z*3))
   }
  }
 }
 for(const [x,y,w,h] of [[7,52,181,93],[171,91,90,24],[308,44,183,67],
  [401,66,147,95],[530,46,85,18],[683,69,134,38],[776,54,122,73],
  [939,44,170,52],[1061,74,97,20],[1163,62,174,99],[1261,50,83,27],
  [1428,77,121,47]]){
  const peak=x+(random()-.5)*w*.39
  puff(x,y,w*.56,h*.105,-.23)
  for(let row=0;row<3;row++){
   const n=7+row*3
   for(let j=0;j<n;j++){
    const centre=x+w*((j+random()*.74)/n-.5)
    const bell=Math.max(.08,1-Math.abs(centre-peak)/(w*.52))
    const rise=h*(.12+.88*bell)*(.74+.34*random())*(1-row*.33)
    const rad=Math.min(w*(.06+.14*random())/(1+row*.24),rise*(.33+.33*random()))
    const high=Math.min(rise*.58,rad*(.93+random()*.51))
    puff(centre,y+rise-high,rad,high,.12-.15*row+random()*.09)
    if(high<rise*.5)puff(centre,y+(rise-high)*.45,rad*1.17,(rise-high)*.6,-.16)
    if(j%2===0)puff(centre+rad*.76,y+rise-high*.7,rad*.44,high*.48,.08-row*.11)
   }
  }
  for(let j=0;j<8;j++)puff(x+(random()-.5)*w*1.46,y-4-random()*11,w*(.03+random()*.13),1.2+random()*3,-.22)
 }
 const map=new DataTexture(bytes,width,height)
 map.name='Summer cloud relief'
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
 map.wrapS=RepeatWrapping;map.generateMipmaps=true;map.needsUpdate=true
 return map
}

export const paintedSky=`
 uniform sampler2D cloudStrip;
 uniform vec3 keyRay;
 uniform float dayMix;
 // Project to a cylinder only below the crown of the sky. Explicit gradients
 // keep mip selection continuous where atan passes through +/- pi.
 vec4 cumulus(vec2 uv){
  vec2 x=dFdx(uv),y=dFdy(uv);
  x.x-=floor(x.x+.5);y.x-=floor(y.x+.5);
  return textureGrad(cloudStrip,uv,x,y);
 }
 vec3 gouache(vec3 d){
  float h=max(d.y,0.);
  float toward=clamp(dot(d,keyRay),0.,1.);
  float day=dayMix;
  float sunset=(1.-day)*(1.-night);
  vec3 rim=mix(vec3(.96,.65,.46),vec3(.74,.97,1.04),day);
  vec3 middle=mix(vec3(.39,.30,.54),vec3(.026,.337,.653),day);
  vec3 zenith=mix(vec3(.089,.086,.34),vec3(.011,.134,.46),day);
  vec3 air=mix(rim,middle,smoothstep(-.025,.41,h));
  air=mix(air,zenith,smoothstep(.27,1.06,h));
  air=mix(air,mix(rimC,topC,smoothstep(.0,.58,h)),night);
  air=mix(air,mix(rimC,topC,smoothstep(.0,.72,h)),storm*.94);
  vec3 glow=mix(vec3(1.,.47,.19),vec3(1.,.86,.62),day);
  air+=glow*pow(toward,8.)*(.17+.27*sunset)*(1.-night)*(1.-storm);

  // High veils slide more slowly than the low billows. A second scale
  // breaks up their edges without making every cloud equally busy.
  vec2 q=d.xz/(.52+h);
  vec2 p=q*.47+vec2(clock*.00087,.182);
  vec3 flow=texture2D(tex,p*.65).rgb;
  vec2 curl=texture2D(tex,p*1.7+flow.rr*.051).rg;
  float wisp=texture2D(tex,p*vec2(.72,3.8)+.046*flow.rr).r;
  float cotton=flow.r*.56+curl.x*.32+.12*flow.g;
  float wispy=smoothstep(.53,.72,wisp)*smoothstep(.33,.59,flow.r);
  float deck=smoothstep(.603,.669,cotton+.234*storm)*smoothstep(.14,.68,h);
  vec3 veil=mix(air,cloudC,.63+.24*smoothstep(.47,.61,curl.x));
  air=mix(air,veil,min(1.,.26*wispy+.62*deck));
  float longitude=atan(d.x,d.z+.000001)*.15915494+.5;
  vec2 uv=vec2(longitude+clock*.00069,h*1.26);
  vec2 warp=vec2(curl.x-.5,flow.g-.5)*vec2(.006,.013);
  warp+=vec2(flow.b-.5,curl.y-.5)*vec2(.0016,.005);
  vec4 low=cumulus(uv+warp);
  vec4 farBank=cumulus(vec2(uv.x+.266-clock*.00039,uv.y*1.94-.022)+warp*.92);
  float distant=farBank.r*smoothstep(.01,.14,h)*(1.-smoothstep(.29,.43,h));
  air=mix(air,mix(air,cloudC,.47+farBank.g*.41),distant*.8);
  float cover=low.r*(1.-smoothstep(.64,.81,h))*smoothstep(.048,.145,h);
  float side=clamp(dot(vec2(d.z,-d.x),keyRay.xz)*.68+.5,0.,1.);
  float volume=mix(low.g,low.b,side)+.16*(curl.x-.5)+.051*(flow.b-.5);
  float shade=smoothstep(.27,.40,volume);
  float sun=smoothstep(.563,.67,volume);
  vec3 base=mix(vec3(.245,.206,.335),vec3(.247,.429,.67),day);
  vec3 body=mix(base,mix(vec3(.76,.46,.47),vec3(.628,.792,.94),day),shade);
  body=mix(body,mix(vec3(1.52,.77,.44),vec3(1.61,1.55,1.34),day),sun);
  body=mix(body,vec3(.044,.067,.145)*(.58+volume),night);
  body=mix(body,cloudC*(.39+.58*volume),storm*.9);
  body+=glow*(1.-low.a)*(.14+.65*pow(toward,8.))*(1.-night)*(1.-storm);
  air=mix(air,body,cover*(.93+.07*sun));
  air=mix(air,mix(rimC,topC,.24+.57*h),storm*(.34+.16*flow.r));
  float disk=distance(d,keyRay),clear=(1.-storm)*(1.-cover*.98)*(1.-deck*.68);
  air+=glow*clear*(1.-night)*(.47*pow(toward,45.)+.68*exp(-disk*19.));
  air+=mix(vec3(4.,3.85,3.6),vec3(1.,1.22,1.62),night)*clear*(1.-smoothstep(.026,.03,disk));
  vec2 star=q*145.;
  float grain=fract(sin(dot(floor(star),vec2(32.23,52.03)))*2435.43);
  air+=vec3(night*clear*step(.982,grain)*(1.-smoothstep(.03,.24,length(fract(star)-.5))));
  return air;
 }
`
