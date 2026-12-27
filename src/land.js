import * as T from 'three'
import {landscape,villageFloor,villageLane,villageOrigin} from './villageMap.js'
import {longShadows} from './distance.js'
import {registerMaps} from './detail.js'
import {groundRelief,gravel,groundRows,gravelRows} from './relief.js'
import {reliefNormal} from './finishes.js'
import {caustics,waterLight} from './waterLight.js'
export const PI=Math.PI, TAU=2*PI, V=T.Vector3, clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t
export function ease(a,b,x){let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const lut=Float32Array.from({length:65536},rng(729))
export function noise(x,z,mask=255){
 const i=Math.floor(x),j=Math.floor(z),u=ease(0,1,x-i),v=ease(0,1,z-j)
 const a=(i&mask),b=((i+1)&mask),c=(j&mask)*256,d=((j+1)&mask)*256
 return mix(mix(lut[a+c],lut[b+c],u),mix(lut[a+d],lut[b+d],u),v)
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const sites=[
 {x:-34,z:-7,y:6.6,name:'Clover Mill',label:'Clover Hill',color:'#ffad63'},
 {x:73,z:22,y:6.1,name:'Orchard House',label:'Honey Orchard',color:'#ffc453'},
 {x:-86,z:-70,y:14.7,name:'Blossom Gate',label:'Petal Grove',color:'#ff8db8'},
 {x:62,z:-90,y:21.4,name:'Sky Observatory',label:'Cloudrest Peak',color:'#7cd4fc'},
 {x:-80,z:85,y:10.6,name:'Moss Circle',label:'Fernwood',color:'#8fefb1'}
]
export const river=z=>26.3+Math.sin(z*.062)*5+Math.max(0,z-36)*.29+Math.sin(z*.17)*1.6
export const bridges=[30,92].map(z=>({x:river(z),z}))
export const beacons=sites.map(s=>({...s,z:s.z+12}))
export const shrineSolids=beacons.map(({x,z})=>({x,z,r:.85,h:.56}))
export const summit={x:-10,z:-101.2,name:'Dreaming Peak',label:'Dreaming Peak'}
export const nest={x:-10,z:-112,y:58}
export const destinations=[...beacons,summit]
export const sleeperSolids=[
 [-10,-112.1,4.55,8.98],[-10,-114.6,2.94,10.87],[-10,-109.91,3.38,6.33],
 [-11.78,-108.71,1.22,2.31],[-8.22,-108.71,1.22,2.31]
].map(([x,z,r,h])=>({x,z,r,h,sleeper:true}))
export const lifts=[{x:0,z:4},{x:62,z:-47},{x:-58,z:-43},{x:4,z:86},{x:-63,z:34},{x:-1,z:-60}]
export const falls={x:39,z:-31,r:14}
export const mountainPath=[[0,-63],[-9,-67],[-26,-71],[-32,-77],[-28,-82],[-16,-86],[1,-88],[7,-92],[2,-97],[-10,-101]]
const roads=[
 [[-12,80],[-8,60],[-5,48],[-2,42],[1,36],[-2,30],[-20,20],[-31,12],[-34,5]],
 [[-31,12],[-60,15],[-71,-14],[-68,-31],[-86,-58]],
 [[-86,-58],[-50,-76],[-22,-61],[0,-63],[31,-80],[62,-78]],
 [[62,-78],[83,-54],[83,-26],[72,-2],[60,14],[64,31],[73,34]],
 [[-2,30],[15,28],[30,30],[46,32],[64,31]],
 [[-80,97],[-51,92],[-34,68],[-8,60]],
 [[-80,97],[-104,60],[-90,31],[-60,15]],
 [[-80,97],[-38,120],[-8,116],[31,93],[53,92],[73,65],[73,34]],
 [[-2,30],[-9,0],[-4,-15],[-13,-38],[0,-63]],mountainPath
]
const extent=176,n=2*extent+1
export function makeTerrain(){
 const a=new Float32Array(n*n),roadsGrid=new Float32Array(n*n),edge=new Float32Array(n*n)
 const idx=(x,z)=>x+extent+n*(z+extent)
 const routes=roads.map(arr=>new T.CatmullRomCurve3(arr.map(([x,z])=>new V(x,0,z))).getSpacedPoints(260))
 for(const route of routes)for(const v of route){
  const h=1.31+.65*noise(v.x*.04,v.z*.04)
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
   let x=Math.floor(v.x)+i,z=Math.floor(v.z)+j
   const k=idx(x,z),r=Math.hypot(x-v.x,z-v.z)
   roadsGrid[k]=Math.max(roadsGrid[k],1-ease(h*.47,h+.38,r))
  }
 }
 // Cut a gently graded trail into the mountain instead of painting a path on the cliff.
 const terrace=new Float32Array(n*n),roadDistance=new Float32Array(n*n).fill(12)
 routes.at(-1).forEach((v,i)=>{
  for(let z=Math.floor(v.z)-7;z<=v.z+7;z++)for(let x=Math.floor(v.x)-7;x<=v.x+7;x++){
   const k=idx(x,z),r=Math.hypot(v.x-x,v.z-z)
   if(r>=roadDistance[k])continue
   terrace[k]=mix(14.75,58,ease(-.05,.94,i/260))
   roadDistance[k]=r
  }
 })
 function field(x,z){
  let xx=(x-29)/23,zz=(z+7)/24
  const lake=(Math.sqrt(xx*xx+zz*zz)-1)*23
  const creek=z>0?Math.abs(x-river(z))-3.47-.81*Math.sin(z*.12):500
  let d=Math.min(lake,creek)+(noise(x*.12,z*.12)-.5)*1.65
  for(let b of bridges)if(Math.abs(z-b.z)<6)d=mix(d,Math.abs(x-b.x)-3.65,1-ease(1.9,6,Math.abs(z-b.z)))
  edge[idx(x,z)]=d
  let h=4+5.4*(noise(x*.028+1,z*.028+3)-.36)+2.2*(noise(x*.069,z*.069)-.5)+.28*(noise(x*.22,z*.22)-.5)
  h+=ease(-12,-103,z)*(3+21*noise(x*.014,z*.014))+ease(64,123,Math.abs(x))*(2+13*noise(x*.02,z*.023))+ease(67,160,z)*14*noise(x*.03,z*.02)
  h+=ease(116,169,Math.hypot(x,z))*(9+28*noise(x*.024,z*.024))
  h=mix(h,7.0+.024*(z-48)-.0055*(z-48)**2+.016*x+.14*Math.cos(x*.34),1-ease(7,24,Math.hypot(x,z-48)))
  for(let i=0;i<sites.length;i++){
   let s=sites[i],l=Math.hypot(x-s.x,z-s.z)
   h=mix(h,s.y,1-ease(i===0?12.3:i===1?15.5:10.2,i===0?22:34,l))
  }
  const mt=Math.hypot(x-nest.x,z-nest.z),saddle=ease(16,52,mt)
  const ridge=(noise(x*.084,z*.084)-.5)*3.6*(1-roadsGrid[idx(x,z)])
  h=mix(nest.y,h,saddle)+ridge*4*saddle*(1-saddle)
  if(mt>16){const i=idx(x,z);h=mix(h,terrace[i],(1-ease(1.65,6.9,roadDistance[i]))*ease(16,20,mt))}
  h=mix(-1.85+1.86*ease(-3.3,0,d),h,ease(-.4,19,d))
  h+=ease(.05,1.3,d)*(1-ease(1.3,17,d))*.56
  for(let b of bridges)h=mix(h,.69, (1-ease(2.4,7,Math.abs(z-b.z)))*(1-ease(8.1,13,Math.abs(x-b.x)))*ease(0,2,d))
  return h
 }
 for(let z=-extent,k=0;z<=extent;z++)for(let x=-extent;x<=extent;x++,k++){
  a[k]=field(x,z);roadsGrid[k]*=ease(0,2.3,edge[k])
 }
 // Soften the exposed cuts below the bends while keeping the walking surface fixed.
 for(let pass=0;pass<13;pass++){
  const prior=a.slice()
  for(let z=-165;z<-51;z++)for(let x=-67;x<=46;x++){
   const k=idx(x,z),d=Math.hypot(x-nest.x,z-nest.z)
   if(d<=16||d>55||roadDistance[k]<1.43)continue
   const average=(prior[k-1]+prior[k+1]+prior[k-n]+prior[k+n])*.25
   a[k]=mix(prior[k],average,.78*ease(1.43,3.5,roadDistance[k])*(1-ease(49,55,d)))
  }
 }
 function get(A,x,z){
  x=clamp(x,1-extent,extent-1);z=clamp(z,1-extent,extent-1)
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,k=idx(i,j)
  return u+v<=1?A[k]*(1-u-v)+u*A[k+1]+v*A[k+n]:A[k+n+1]*(u+v-1)+(1-u)*A[k+n]+(1-v)*A[k+1]
 }
 function surface(a,roadsGrid){
 const height=(x,z)=>get(a,x,z),slope=(x,z)=>Math.hypot(height(x-.5,z)-height(x+.5,z),height(x,z-.5)-height(x,z+.5))
 const shore=(x,z)=>get(edge,x,z),wet=(x,z)=>height(x,z)<.18,path=(x,z)=>get(roadsGrid,x,z)
 function deck(x,z){
  for(const b of bridges){const dx=Math.abs(x-b.x)
   if(dx<=8&&Math.abs(z-b.z)<=2.33)return .69+.67*(1-(dx/8)**2)
  }
  return -100
 }
 const floor=(x,z)=>Math.max(height(x,z),deck(x,z))
 function room(x,z){
  let d=Math.min(155-Math.hypot(x,z),Math.hypot(x,z-48)-8,Math.hypot(x-falls.x,z-falls.z)-16,shore(x,z)-1.5)
  d=Math.min(d,Math.hypot(x-nest.x,z-nest.z)-19)
  for(const s of sites)d=Math.min(d,Math.hypot(x-s.x,z-s.z)-(s===sites[1]?18:14))
  for(const q of bridges.concat(lifts))d=Math.min(d,Math.hypot(x-q.x,z-q.z)-6)
  if(z<54&&z>-38)d=Math.min(d,Math.abs(x)-Math.min(49,5+(52-z)*.71))
  if(path(x,z)>.09)d=-2
  return d
 }
 return {height,wet,path,slope,shore,floor,deck,room,routes}
 }
 const original=surface(a.slice(),roadsGrid.slice())
 for(let z=56;z<=155;z++)for(let x=-56;x<=30;x++){
  const i=idx(x,z),[ground,path]=landscape(x,z,a[i],roadsGrid[i])
  a[i]=ground;roadsGrid[i]=path
 }
 const terrain=surface(a,roadsGrid),base=terrain.floor
 terrain.floor=(x,z)=>villageFloor(x,z,base(x,z),terrain.bridge)
 return Object.assign(terrain,{original,woodland:true})
}
export function colourAt(t,x,z,c=new T.Color()){
 const k=t.shore(x,z),h=t.height(x,z),s=t.slope(x,z)
 const v=noise(.041*x,.041*z)*.66+noise(x*.124,z*.124)*.24+noise(x*.34,z*.34)*.1
 c.setHex(0x4caa68).lerp(new T.Color(0xc7df54),ease(.2,.79,v))
 if(x<0)c.lerp(new T.Color(0x378b6b),.55*ease(-33,-112,x)*ease(0,68,z))
 if(x>0)c.lerp(new T.Color(0xffc254),.52*ease(24,110,x)*ease(-32,58,z))
 c.lerp(new T.Color(0x7b897c),ease(.46,1.6,s)*.72)
 c.lerp(new T.Color(0x4d8868),.68*ease(35,58,h))
 c.lerp(new T.Color(0xf1d89a),1-ease(-.4,1.64,k))
 c.lerp(new T.Color(0x168891),1-ease(-1.6,0,h))
 c.lerp(new T.Color(0xf7d38f),t.path(x,z)*.91)
 return c
}
// Ease the distant ground into forested foothills beyond the walking limit.
export function foothill(t,x,z){
 const r=Math.hypot(x,z),u=ease(155,175,r),v=ease(176,209,r)
 const crest=18+20*noise(x*.023,z*.023)+14*noise(x*.052,z*.052)
 const h=mix(t.height(x,z),crest,u)
 return (h-v*52)*(1-ease(175,205,r)*.6)
}
export function drawLand(scene,t,tex,trees=[],items=[]){
 const geom=new T.PlaneGeometry(extent*2,extent*2,n-1,n-1),p=geom.attributes.position,c=new T.Color(),colors=[],zones=[]
 for(let z=-extent,k=0;z<=extent;z++)for(let x=-extent;x<=extent;x++,k++){
  const r=Math.hypot(x,z),h=r>155?foothill(t,x,z):t.height(x,z)
  p.setXYZ(k,x,h,z);colourAt(t,x,z,c);colors.push(c.r,c.g,c.b)
  zones.push(t.path(x,z),ease(.2,2.75,t.shore(x,z)),ease(.47,1.27,t.slope(x,z)))
 }
 // World-space understory colour and dampness. Use the original tree
 // and resource locations, independent of camera, current LOD or harvest.
 const cover=new Float32Array(2*p.count)
 function stamp(x,z,r,channel){
  for(let i=Math.floor(z-r);i<=z+r;i++)for(let j=Math.floor(x-r);j<=x+r;j++){
   if(Math.abs(i)>extent||Math.abs(j)>extent)continue
   const k=2*((i+extent)*n+j+extent)+channel
   cover[k]=Math.max(cover[k],1-ease(.36,1,Math.hypot(j-x,i-z)/r))
  }
 }
 for(const tree of trees)stamp(tree.x,tree.z,tree.crownRadius*1.22,0)
 for(const item of items)if(item.kind==='crystal')stamp(item.x,item.z,2.27,1)
 for(const b of beacons)stamp(b.x,b.z,2.41,1)
 geom.setAttribute('cover',new T.BufferAttribute(cover,2))
 geom.setAttribute('zone',new T.Float32BufferAttribute(zones,3))
 // Bake the lantern pools onto terrain vertices so even the performance
 // preset has warm falloff on the path without ten extra dynamic lights.
 const lightPool=new Float32Array(p.count)
 for(const side of [-1,1])for(const z of [62,72,82,92,villageOrigin.z-18.7]){
  const x=villageLane(z)+side*(z>96?2.82:2.618)
  for(let b=Math.floor(z)-4;b<=z+4;b++)for(let a=Math.floor(x)-4;a<=x+4;a++){
   const r=(a-x)**2+(b-z)**2
   const index=(b+extent)*n+a+extent
   lightPool[index]+=Math.max(0,1-r/18)**3/(1+r*.17)
  }
 }
 geom.setAttribute('lantern',new T.BufferAttribute(lightPool,1))
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals()
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.98})
 const gravelMap={value:null}
 registerMaps(scene,'ground',n=>groundRelief(noise,n),maps=>Object.assign(m,maps),n=>groundRows(noise,n))
 registerMaps(scene,'gravel',n=>({map:gravel(n)}),maps=>gravelMap.value=maps.map,function*(n){return {map:yield* gravelRows(n)}})
 const player=new V(0,0,48)
 const waterUniforms=waterLight(scene)
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,scene.userData.horizon,waterUniforms)
  s.uniforms.gravelMap=gravelMap;s.uniforms.groundPaint=scene.userData.illustration||{value:0}
  s.fragmentShader='uniform sampler2D gravelMap;\n'+s.fragmentShader
  s.uniforms.landSeason=scene.userData.calendar||{value:0}
  s.uniforms.autumn=scene.userData.autumn||{value:0};s.uniforms.player={value:player};s.uniforms.grains={value:tex}
  s.vertexShader='attribute vec2 cover;varying vec2 undergrowth;attribute vec3 zone;attribute float lantern;varying float lamplight;varying vec3 landPos,fields;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nundergrowth=cover;landPos=position;fields=zone;lamplight=lantern;')
  s.fragmentShader=reliefNormal+'varying float lamplight;\n'+s.fragmentShader
  s.fragmentShader=caustics+longShadows+'varying vec2 undergrowth;uniform float groundPaint,autumn,landSeason;uniform vec3 player;uniform sampler2D grains;varying vec3 landPos,fields;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 d=landPos.xz-player.xz;
   float contact=1.-smoothstep(0.,1.3+abs(player.y-landPos.y)*.3,length(d));
   float flecks=fract(52.982*fract(dot(floor(landPos.xz*17.),vec2(.06711,.00584))));
   vec3 soil=texture2D(grains,landPos.xz*.056).rgb;
   vec3 grit=texture2D(grains,landPos.xz*.144+soil.rg*.004).rgb;
   // Break up the terrain tiles with rotated sediment and vertical cliff strata.
   vec2 sedimentUV=mat2(.8,.6,-.6,.8)*landPos.xz*.042+soil.rr*.051;
   vec3 sediment=texture2D(grains,sedimentUV+vec2(.007,.12)*landPos.y*fields.z).rgb;
   float bands=sediment.r*2.-1.;
   float pigment=(soil.r-.54)*.5+(grit.g-.5)*.14+(soil.b-.5)*.09;
   float pebbles=smoothstep(.717,.9,grit.b);
   vec3 large=texture2D(grains,landPos.xz*.0068+soil.rg*.011).rgb;
   float flax=smoothstep(.22,.79,.61*large.r+.27*soil.r+.12*large.g);
   vec3 straw=mix(vec3(.31,.115,.018),vec3(1.04,.644,.127),flax);
   straw=mix(straw,vec3(.17,.208,.063),1.-smoothstep(.09,.34,large.r));
   vec3 shale=mix(vec3(.065,.09,.122),vec3(.32,.285,.236),smoothstep(.21,.71,soil.r));
   vec3 hill=mix(straw,shale,fields.z);
   float road=smoothstep(.05,.94,fields.x+.24*(soil.g-.5)+.14*(grit.b-.5));
   float rut=.5+.5*cos(fields.x*12.+grit.g*.84+bands*1.3);
   vec3 dirt=mix(vec3(.31,.147,.058),vec3(.52,.311,.14),.62*soil.r+.33*rut);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(hill,dirt,road),autumn*fields.y);
   diffuseColor.rgb*=vec3(.94+pigment*1.35+.21*pebbles)*(1.-.23*smoothstep(.55,.76,large.r));
   float crag=fields.z*smoothstep(.22,.78,sediment.r+.18*soil.b);
   vec3 mineral=mix(vec3(.49,.58,.66),vec3(1.27,1.18,1.09),sediment.r+.15*grit.r);
   diffuseColor.rgb*=mix(vec3(1.),mineral,fields.z);
   // Thin iron-rich seams follow elevation and erode at the trail edge.
   // Warp the coordinates in metres to break up repeated noise on long slopes.
   float seam=landPos.y*4.3+landPos.x*.41-landPos.z*.18+5.*large.g+sediment.g;
   float cut=(1.-smoothstep(.08,.32,abs(sin(seam))))*(1.-smoothstep(.28,1.3,fwidth(seam)));
   float shelf=fields.z*(1.-road)*(.45+.55*soil.g);
   diffuseColor.rgb*=1.-shelf*cut*vec3(.27,.32,.36);
   float meadow=(1.-road)*(1.-fields.z)*fields.y;
   diffuseColor.rgb*=1.+meadow*(smoothstep(.29,.7,large.b+.19*sediment.r)-.56)*vec3(.28,.14,-.15);
   float lichens=crag*smoothstep(.41,.77,large.r+.22*grit.r);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.158,.226,.085)*(.54+soil.g),lichens*.51);
   float edge=smoothstep(150.,167.,length(landPos.xz));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.119,.078)*(.52+soil.r),edge);
   float fading=smoothstep(31.,43.,length(landPos-player));
   if(fading>.001&&wideOn>.5){
    float shadow=wideShadow(landPos);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.22,.27,.42),shadow*fading);
   }
   diffuseColor.rgb+=vec3(.026,.021,.016)*pebbles;
   if(landSeason==2.){
    float pack=smoothstep(.025,.45,landPos.y+.14*grit.r)*(1.-.82*fields.z);
    float tread=smoothstep(.53,.94,road+.27*(grit.r-.5));
    vec3 ice=mix(vec3(.42,.59,.78),vec3(.95,.988,1.),soil.r+.19*grit.g);
    ice=mix(ice,vec3(.265,.204,.151)*(.68+.54*soil.g),tread*.76);
    diffuseColor.rgb=mix(diffuseColor.rgb,ice,pack);
   }else if(landSeason==3.){
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.47,.088)*(.72+.48*large.r),fields.y*(1.-road)*(1.-fields.z)*.6);
   }
   diffuseColor.rgb*=vec3(1.+.16*bands+.046*(flecks-.5)-.11*road*(1.-rut))*(1.-.64*contact/(1.+abs(player.y-landPos.y)));
   vec4 aggregate=texture2D(gravelMap,landPos.xz*.243+soil.rg*.022+sediment.rr*.079);
   float tread=smoothstep(.72,.99,road+.16*(soil.g-.5));
   float verge=smoothstep(.11,.58,road+.27*(grit.b-.5))*(1.-tread);
   float scallop=smoothstep(.42,.82,sediment.b+.37*grit.b);
   float stain=1.-smoothstep(.043,.21,abs(landPos.y-.116-.17*(soil.b-.5)));
   float shallow=1.-smoothstep(.08,.84,abs(landPos.y+.21));
   diffuseColor.rgb*=1.+.081*tread-.24*verge*scallop;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.317,.215,.126),stain*(.36+.19*soil.g));
   float canopy=smoothstep(.14,.67,undergrowth.x+.24*(soil.r-.5))*(1.-road);
   if(groundPaint>.5){
    float patchWash=smoothstep(.32,.55,large.g*.7+soil.r*.3);
    float brush=smoothstep(.34,.58,grit.b*.35+.65*soil.g);
    vec3 shadowTone=landSeason==2.?vec3(.70,.75,.995):vec3(.75,.86,.86);
    diffuseColor.rgb*=mix(shadowTone,vec3(1.14,1.09,.95),patchWash*.62+.38*brush);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.13,1.05,.89),road*.53);
   }
   diffuseColor.rgb*=mix(vec3(1.),vec3(.53,.68,.86),canopy*groundPaint);
   diffuseColor.rgb*=1.-.43*undergrowth.y;
   float loose=aggregate.a*max(shallow,max(.22*tread+verge,fields.z*.62))*(1.-smoothstep(6.,22.,length(landPos-player)));
   loose*=smoothstep(.23,.61,grit.r+.19*soil.g)*(landSeason==2.?.47:.81);
   vec3 grainColour=mix(diffuseColor.rgb,vec3(.51,.409,.321),.45);
   diffuseColor.rgb=mix(diffuseColor.rgb,grainColour*(.21+1.39*aggregate.b),loose);
  `).replace('#include <normal_fragment_maps>',`
   vec3 smoothGround=normal;
   #include <normal_fragment_maps>
   float reliefDetail=(1.-smoothstep(13.,39.,length(landPos-player)))*(.44+.34*road+.25*fields.z);
   if(landSeason==2.)reliefDetail*=.45;
   normal=normalize(mix(smoothGround,normal,reliefDetail));
   roughnessFactor*=1.-.15*crag-.12*road*sediment.r;
   vec2 slope=(aggregate.rg-.502)*loose;
   normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,.0,slope.y));
   normal=reliefNormal(vViewPosition,normal,(shelf*(.054*sediment.r-.033*cut)-.023*verge*scallop)*reliefDetail);
  `).replace('#include <opaque_fragment>',`
   if(landPos.y<0. && landPos.x>0. && landPos.x<93. && landPos.z> -36. && landPos.z<174.){
    vec2 waterWave=texture2D(grains,landPos.xz*.026+waterTime*vec2(-.003,.008)).rg-.5;
    float refracted=focusLight(landPos.xz,-landPos.y,waterWave);
    outgoingLight+=vec3(.63,1.07,.85)*refracted*min(1.,.12+length(reflectedLight.directDiffuse)*3.);
   }
   outgoingLight+=lamplight*vec3(.88,.386,.091)*(.76+.47*grit.r)*sqrt(max(diffuseColor.rgb,vec3(0.)))*(1.-smoothstep(.02,.85,waterPower));
   #include <opaque_fragment>
  `)
 }
 // Each sector references the original land attributes, including the normals
 // computed across its boundary. Only its indices and culling volume are local.
 // This also keeps the shadow pass from redrawing all 248k ground triangles.
 const tileSize=64, point=new T.Vector3()
 for(let row=0;row<n-1;row+=tileSize)for(let col=0;col<n-1;col+=tileSize){
  const tile=new T.BufferGeometry(), bounds=new T.Box3(), indices=[]
  for(const [name,attr] of Object.entries(geom.attributes))tile.setAttribute(name,attr)
  const end=Math.min(col+tileSize,n-1),bottom=Math.min(row+tileSize,n-1)
  for(let z=row;z<=bottom;z++){
   for(let x=col;x<=end;x++)bounds.expandByPoint(point.fromBufferAttribute(p,z*n+x))
   if(z===bottom)break
   const first=(z*(n-1)+col)*6
   indices.push(...geom.index.array.subarray(first,first+(end-col)*6))
  }
  tile.setIndex(indices)
  tile.boundingBox=bounds
  tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const land=new T.Mesh(tile,m)
  land.name='Valley floor'
  land.receiveShadow=land.castShadow=true
  scene.add(land)
 }
 return player
}
