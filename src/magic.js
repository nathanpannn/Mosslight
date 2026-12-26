import * as T from 'three'
import {mergeAttributes,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,PI,TAU,clamp,mix,rng,noise,ease,beacons,lifts,distance,sites} from './land.js'
import {registerMaps,models} from './detail.js'
import {address,finishRows,paintedReliefRows} from './relief.js'
import {haloTexture} from './sky.js'

const colors={berry:[0xd73b43,0x95d957,0x318155],rock:[0x71868b,0xa5b4ae,0x788a72],crystal:[0x2195c6,0x36d2e3,0x91fbff],wood:[0x91582d,0xb3773e,0xdeae68],tree:[0x819d36,0x8ac441,0xb17d3e]}
const albedo=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
// Preserve the primitive indices of immutable scenery. Part offsets still
// count triangle corners, including seams and distinct normals at hard edges.
function mergeStatic(pieces){
 const geo=new T.BufferGeometry()
 let vertices=0,count=0
 for(const p of pieces){
  vertices+=p.attributes.position.count
  count+=p.index?.count??p.attributes.position.count
 }
 const index=vertices>65535?new Uint32Array(count):new Uint16Array(count)
 let at=0,offset=0
 for(const p of pieces){
  const n=p.attributes.position.count
  if(p.index)for(const k of p.index.array)index[at++]=offset+k
  else for(let i=0;i<n;i++)index[at++]=offset+i
  offset+=n
 }
 for(const key of Object.keys(pieces[0].attributes))geo.setAttribute(key,mergeAttributes(pieces.map(p=>p.attributes[key])))
 return geo.setIndex(new T.BufferAttribute(index,1))
}
export function assembly(material=albedo,defaultFinish,indexed=false){
 const pieces=[]
 // Encode the material and grain before rotating a part into a batch. Meshes
 // that do not use the joinery shader pay no extra vertex storage.
 const types=material.userData.finishes
 if(types && !defaultFinish)throw Error('Choose a default finish for this assembly')
 const parts=[]
 let base=defaultFinish,label=base,once,part,start=0
 function surface(name,group=name){base=name;label=group}
 function as(name,group=name){once=name;part=group;return this}
 function add(shape,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  let geo=shape.index&&!indexed?shape.toNonIndexed():shape
  geo.scale(w,h,d)
  if(material.userData.trims){
   const count=geo.attributes.position.count
   if(!geo.attributes.trim)geo.setAttribute('trim',new T.BufferAttribute(new Float32Array(count).fill(shape.userData.trim||0),1))
  }
  if(types){
   const finish=once||base,type=types[finish],p=geo.attributes.position
   const count=geo.index?.count??p.count
   parts.push({name:part||label,finish,start,count})
   start+=count
   if(type===undefined)throw Error('Unknown finish '+(once||base))
   const uv=new Float32Array(3*p.count)
   const axis=w>=h&&w>=d?0:h>=d?1:2
   for(let i=0,k=0;i<p.count;i++,k+=3){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
    uv[k]=(axis===0?X:axis===1?Y:Z)+x*.71+z*.61
    uv[k+1]=(axis===0?Z+.91*Y:axis===1?X+.87*Z:Y+.91*X)+y*.84+x*.46
    uv[k+2]=type
   }
   geo.setAttribute('stock',new T.BufferAttribute(uv,3))
  }
  once=part=null
  geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
  if(!material.map&&!material.userData.textured)geo.deleteAttribute('uv')
  const col=new T.Color(tint),n=geo.attributes.position.count,v=[],paint=geo.attributes.color
  for(let i=0;i<n;i++){
   const f=(.86+.14*geo.attributes.normal.getY(i))*(material.map||material.userData.textured?1.18:1)
   if(paint)v.push(col.r*f*paint.getX(i),col.g*f*paint.getY(i),col.b*f*paint.getZ(i))
   else v.push(col.r*f,col.g*f,col.b*f)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(v,3));pieces.push(geo)
  return geo
 }
 const box=(color,...a)=>add(new T.BoxGeometry(),color,...a)
 const ball=(color,...a)=>add(new T.SphereGeometry(1,13,9),color,...a)
 const cylinder=(color,...a)=>add(new T.CylinderGeometry(1,1,1,14),color,...a)
 function done(){
  const mesh=new T.Mesh(indexed?mergeStatic(pieces):mergeGeometries(pieces),material);if(types)mesh.geometry.userData.parts=parts
  mesh.castShadow=mesh.receiveShadow=true;return mesh
 }
 return {add,box,ball,cylinder,done,as,surface}
}

// Tileable end-to-end grain, and stone whose raised lichen follows the top
// of each UV sphere. The same relief is used for the close-up bump pass.
export function propMap(type,side){return finishRows(propRows(type,side))}
function* propRows(type,side=256){
 const timber=type==='wood',pixels=new Uint8ClampedArray(side*side*4)
 const rand=rng(timber?442:1044),cracks=rng(4763),scale=side/256
 for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++,k+=4){
  if(!i&&j%3===0)yield
  const u=i/side,v=j/side
  const band=n=>noise(u*n,v*n,n-1)
  const a=band(4),b=band(16),c=band(64),grain=rand()-.5
  if(timber){
   const knot=Math.hypot((u-.47)*.57,v-.52)
   const bend=.083*(a-.5)+.009*(b-.5)+.0025*(c-.5)
   const phase=TAU*(v+bend+.067*Math.exp(-knot*16))*20
   const vein=Math.pow(.5+.5*Math.sin(phase),7)
   const figure=Math.exp(-knot*21)*(66+58*Math.sin(knot*490))
   const fiber=noise(u*8,128*v+5*b,127)
   const tone=221+46*(fiber-.5)+26*(a-.5)-32*vein-figure+grain*22
   pixels[k]=tone;pixels[k+1]=tone-vein*11;pixels[k+2]=tone-vein*17
  }else{
   const moss=ease(.624,.663,v+.27*(a-.5)+.17*(b-.5)+.102*(c-.5)+grain*.017)
   const fleck=ease(.69,.76,.59*c+.41*b)
   const stone=211+55*(a-.5)+40*(b-.5)+55*(c-.5)+grain*46
   const leaf=203+33*(b-.5)+85*(c-.5)+grain*84
   pixels[k]=mix(stone,leaf,moss)+36*fleck
   pixels[k+1]=mix(stone,leaf*1.08,moss)+27*fleck
   pixels[k+2]=mix(stone-53*fleck,leaf*.19,moss)
  }
  pixels[k+3]=255
 }
 if(!timber){
  // Branching seams follow the grain of the rock. The lower lip catches light.
  function fissure(x,y,direction,length,width){
   let a=direction
   const radius=Math.ceil(2*scale)
   for(let j=0;j<length;j++){
    if(j===0||Math.floor(j/(4*scale))!==Math.floor((j-1)/(4*scale)))a=direction+(cracks()-.5)*1.44
    const w=width*(1-.79*j/length)
    for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
     const h=Math.floor(y)+dz
     if(h<0||h>=side)continue
     const d=Math.hypot(dx+Math.floor(x)-x,h-y)/scale
     const shade=1-.84*ease(w+.65,w-.38,d)+.16*ease(.62,0,Math.abs(d-w-.89))
     const k=4*address(Math.floor(x)+dx,h,side)
     for(let c=0;c<3;c++)pixels[k+c]*=shade
    }
    x+=Math.cos(a);y+=Math.sin(a)
    if(width>.86&&j===Math.floor(length*.43))fissure(x,y,direction+.97,length*.49,.51)
   }
  }
  for(let i=0;i<6;i++)fissure(i*42*scale,(95+cracks()*38)*scale,.8+1.5*cracks(),(32+cracks()*29)*scale,.92)
 }
 const tex=new T.DataTexture(new Uint8Array(pixels.buffer),side,side)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.anisotropy=4
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 tex.name=type
 return tex
}

export function* propMaps(type,n){
 const map=yield* propRows(type,n)
 let complete=false
 try{
  const relief=yield* paintedReliefRows(map,type==='wood')
  complete=true
  return {map,...relief}
 }finally{if(!complete)map.dispose()}
}

function finish(scene,type){
 const timber=type==='wood'
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:timber?.87:.96})
 material.userData.textured=true
 material.userData.trims=timber
 material.customProgramCacheKey=()=> 'harvest-'+type
 material.onBeforeCompile=s=>{
  const trim=timber?'varying float patchId;\n':''
  s.vertexShader=trim+(timber?'attribute float trim;\n':'')+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   // Move the entire relief together, keyed by the object's ground anchor.
   vec2 shift=fract(modelMatrix[3].xz*vec2(.123,.383));
   #ifdef MOSS_ANIME
    // Keep the relief registered. Timber grain follows world scale, but
    // lichen caps must stay on the top of a rock as its size changes.
    float size=clamp(length(modelMatrix[0].xyz),.54,1.6);
    ${timber?'shift+=(size-1.)*(uv-.5);':`
      shift.y=.065*(shift.y-.5)+(.5-uv.y)*.13;
      shift.x+=.028*position.y+.024*position.x;
    `}
   #endif
   vMapUv+=shift;vNormalMapUv+=shift;vRoughnessMapUv+=shift;vAoMapUv+=shift;
   ${timber?'patchId=trim;if(trim>.5)vMapUv=uv;':''}
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #ifdef MOSS_ANIME
    vec3 faceTone=normal;
   #endif
   #include <normal_fragment_maps>
   #ifdef MOSS_ANIME
    float closeView=1.-smoothstep(4.,21.,length(vViewPosition));
    normal=normalize(mix(faceTone,normal,.17+.67*closeView));
    roughnessFactor=mix(roughnessFactor,roughness,.61*(1.-closeView));
   #endif
  `)
  if(!timber)return
  s.uniforms.trimSheet=scene.userData.trimSheet||{value:null}
  s.fragmentShader=trim+'uniform sampler2D trimSheet;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
     vec2 tile=vec2(mod(patchId-1.,2.),step(2.5,patchId));
     vec2 local=clamp(vMapUv,.0,1.)*.88+.06;
     float wear=texture2D(trimSheet,(tile+local)*.5).a;
     vec3 woodTone=texture2D(map,vMapUv).rgb;
     diffuseColor.rgb*=patchId>.5?vec3(wear):woodTone;
   `).replace('#include <normal_fragment_maps>',`
     vec3 baseNormal=normal;
     #include <normal_fragment_maps>
     if(patchId>.5){
       normal=baseNormal;
       bool fixing=abs(patchId-2.)<.1;
       roughnessFactor=fixing?.39:.89;
       metalnessFactor=fixing?.48:0.;
     }
   `)
 }
 const rows=n=>propMaps(type,n)
 registerMaps(scene,timber?'crate':'stone',n=>finishRows(rows(n)),maps=>Object.assign(material,maps),rows)
 return material
}

// A small flat-shaded face builder for cut timber, lashing and gemstones.
function facets(){
 const pos=[],colors=[],uv=[]
 function tri(a,b,c){
  for(const p of [a,b,c]){
   pos.push(p[0],p[1],p[2]);uv.push(p[3]||0,p[4]||0)
   const col=p[5]
   if(col)colors.push(col.r,col.g,col.b)
  }
 }
 function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
 }
 return {tri,quad,geometry}
}

function boulder(seed){
 const geo=new T.IcosahedronGeometry(1,1)
 const {position:p,normal:n,uv}=geo.attributes
 // Preserve shared edges as each lump is squashed into weathered planes.
 const radial=n.clone(),q=new V(),soft=new V()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const mass=.957+.056*Math.sin(seed+x*4+z*3.3)*Math.cos(y*4.9)
  p.setXYZ(i,mass*x,(y*1.18-.22*y*y*y)*mass,mass*z)
  uv.setX(i,uv.getX(i)+seed*.19)
 }
 geo.computeVertexNormals()
 for(let i=0;i<n.count;i++){
  q.fromBufferAttribute(n,i).multiplyScalar(.67).addScaledVector(soft.fromBufferAttribute(radial,i),.33).normalize()
  n.setXYZ(i,q.x,q.y,q.z)
 }
 return geo
}

const mineral=new T.MeshStandardMaterial({vertexColors:true,roughness:.23,metalness:.12,emissive:0x03202c})
function quartz(h,r,tone,tip,phase,level=0){
 const {quad,tri,geometry}=facets()
 const body=new T.Color(tone),cap=new T.Color(tip)
 function point(i,y,s,c){
  const a=i*PI/3
  return [r*s*Math.sin(a),y-h*.5,r*s*Math.cos(a),0,0,c]
 }
 const cuts=[]
 for(let i=0;i<6;i++){
  const k=.84+.23*Math.sin(phase+i*4.2)
  const y=h+.035*Math.cos(i*2.1+phase)
  cuts.push([
   point(i,0,.81,new T.Color(0x145785)),
   point(i,h*(.36+.17*Math.sin(i*3.3)),.91,body.clone().multiplyScalar(.63*k)),
   point(i,y-(level>=2&&i===2?.093:.029),1,level===3&&i%3===0?new T.Color(0x89e2fa):body.clone().multiplyScalar(1.25*k)),
   point(i,y,.967,cap.clone().multiplyScalar(1.05*k))
  ])
 }
 const apex=[.105*r,h*.5+.426,-.082*r,0,0,new T.Color(0xeaffff)]
 for(let i=0;i<6;i++){
  const a=cuts[i],b=cuts[(i+1)%6]
  for(let j=0;j<3;j++)quad(a[j],b[j],b[j+1],a[j+1])
  tri(a[3],b[3],apex)
 }
 return geometry()
}

// Longitudinal grain stays aligned with the cut on all four faces of a beam.
function beam(length,width,depth,offset,panel=false){
 const {quad,tri,geometry}=facets()
 const x=length*.5,y=width*.5,z=depth*.5,b=Math.min(.018,y*.25,z*.4)
 const profile=[[y,z-b],[y-b,z],[-y+b,z],[-y,z-b],[-y,-z+b],[-y+b,-z],[y-b,-z],[y,-z+b]]
 const section=side=>profile.map(([a,d])=>[x*side,a,d,x*side*.59+offset,a*.84+d*.86+offset])
 const left=section(-1),right=section(1)
 for(let i=0;i<(panel?3:8);i++){
  const j=(i+1)%8
  quad(left[i],left[j],right[j],right[i])
 }
 if(!panel)for(let i=1;i<7;i++){
  tri(left[0],left[i+1],left[i]);tri(right[0],right[i],right[i+1])
 }
 const geo=geometry(),uv=geo.attributes.uv,p=geo.attributes.position
 const tags=new Float32Array(p.count)
 if(!panel)for(let i=8*6;i<p.count;i++){
  tags[i]=1;uv.setXY(i,.5+p.getY(i)/width,.5+p.getZ(i)/depth)
 }
 geo.setAttribute('trim',new T.BufferAttribute(tags,1))
 return geo
}

function binding(){
 const {quad,geometry}=facets()
 const knots=[[.06,-.645],[.06,.645],[.113,.705],[1.255,.705],[1.318,.644],
  [1.318,.529],[1.224,.463],[1.224,-.463],[1.318,-.529],[1.318,-.644],[1.255,-.705],[.113,-.705]]
 const rings=knots.map(([y,z],i)=>{
  const a=knots[(i+knots.length-1)%knots.length],b=knots[(i+1)%knots.length]
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  return [0,1,2,3,4].map(j=>{
   const cross=j*TAU/5,dh=.023*Math.sin(cross)
   return [.025*Math.cos(cross),y+dh*Math.sin(angle),z-dh*Math.cos(angle),i/12,j/4]
  })
 })
 for(let i=0;i<rings.length;i++){
  const a=rings[i],b=rings[(i+1)%rings.length]
  for(let j=0;j<5;j++)quad(a[j],a[(j+1)%5],b[(j+1)%5],b[j])
 }
 return geometry()
}

function trimmed(geo,slot){geo.userData.trim=slot;return geo}
// A woven grip and a little stamped leaf tag make the supply boxes legible
// among flowers. Use the same silhouette at both illustrated distances.
function parcel(add,close){
 const curve=new T.CatmullRomCurve3([[-.21,1.216],[-.15,1.343],[.014,1.37],[.166,1.337],[.21,1.216]].map(([x,y])=>new V(x,y,0)))
 add(trimmed(new T.TubeGeometry(curve,close?12:6,.024,close?7:4),3),0xe0ac65,0,0,0,1,1,1)
 for(const k of [-1,1])
  add(trimmed(new T.CylinderGeometry(.05,.069,.033,8),2),0xaa6835,k*.21,1.226,0,1,1,1)
 const angle=.19
 function label(geo,color,x,y,z,tilt=0,kind=4){
  add(trimmed(geo,kind),color,-.385+x*Math.cos(angle)-y*Math.sin(angle),
   1.147+x*Math.sin(angle)+y*Math.cos(angle),z,1,1,1,0,0,angle+tilt)
 }
 label(new T.BoxGeometry(.164,.244,.014),0xffdf96,0,-.092,.744)
 label(new T.BoxGeometry(.144,.222,.006),0x31624f,0,-.092,.754)
 label(new T.CylinderGeometry(.019,.022,.019,8).rotateX(PI/2),0xd7983a,0,0,.761,0,2)
 const leaf=()=>new T.OctahedronGeometry().scale(.019,.044,.008)
 label(leaf(),0xffedac,-.017,-.103,.76,.65)
 label(leaf(),0xffedac,.023,-.091,.76,-.64)
 if(close){
  label(new T.BoxGeometry(.007,.072,.006),0xffedac,0,-.143,.761,-.09)
  label(new T.TorusGeometry(.021,.004,4,10),0xffd572,0,0,.771,0,2)
  for(let i=-3;i<=3;i++)add(trimmed(new T.TorusGeometry(.025,.004,4,8),3),
   0xf7d694,i*.029,1.37-i*i*.001,0,1,1,1,.14,PI*.5)
 }
}

function crate(a,level,painted){
 const {add,box}=a
 // A shadowed interior shows between the thin slats. The corner posts and
 // rails carry the lid above it, with two continuous hemp lashings.
 box(0x6f3b21,0,.62,0,1.157,1.132,1.157)
 for(let i=-2;i<=2;i++)
  add(beam(1.17,.229,.037,i*.154,true).rotateX(-PI/2),i%2?0xd88e44:0xe5a452,0,1.193,i*.235,1,1,1)
 for(let face=0;face<4;face++){
  const turn=face*PI*.5
  function piece(g,color,u,y,d){
   add(g,color,u*Math.cos(turn)+d*Math.sin(turn),y,d*Math.cos(turn)-u*Math.sin(turn),1,1,1,0,turn)
  }
  piece(trimmed(new T.BoxGeometry(1.09,.022,.012),4),0x68351f,0,1.119,.646)
  if(level){
   piece(trimmed(new T.BoxGeometry(.37,.042,.007),4),0xeab773,0,1.221,.686)
   piece(beam(.175,.009,.006,face*.08).rotateZ(.19),0x673818,-.38,1.202,.686)
  }
  if(level>=2)for(const x of [-.493,.493])for(const y of [.08,1.22]){
   piece(trimmed(new T.TorusGeometry(.04,.009,5,12),2),0x69402c,x,y,.688)
   if(level===3)piece(trimmed(new T.BoxGeometry(.039,.008,.003).rotateZ(face+.32),2),0x271d1a,x,y,.699)
  }
  if(level>=2&&!painted){
   for(const s of [-1,1])piece(trimmed(new T.BoxGeometry(.066,1.139,.011),4),0x9c592a,s*.385,.629,.688)
   if(face===0){
    piece(beam(.213,.073,.019,.61).rotateZ(.105),0x9e5b31,.122,.289,.624)
    piece(beam(.151,.044,.018,.27).rotateZ(.105),0xf3be76,.123,.292,.638)
    if(level===3)for(const u of [.068,.18])piece(trimmed(new T.CylinderGeometry(.011,.013,.015,7).rotateX(PI/2),2),0x503721,u,.292,.653)
   }
  }
  if(level===3)for(let i=0;i<4;i++)
   piece(trimmed(new T.ConeGeometry(.009,.058,4).rotateZ(i*.18),4),0xeac292,.58+i*.013,1.322,.638)
  for(let i=-2;i<=2;i++)
   piece(beam(1.16,.223,.048,face*.569+i*.189,true).rotateZ(PI/2),i%2?0xb97431:0xd88e44,i*.229,.626,.589)
  piece(beam(1.34,.14,.15,.313*face).rotateZ(PI/2),0xf0b35f,.604,.65,.604)
  for(let i of [-1,1]){
   piece(beam(1.12,.167,.125,.246*face+i*.043),0xb67537,0,.65+.57*i,.62)
   for(let j of [-1,1])
    piece(trimmed(new T.CylinderGeometry(.033,.037,.014,9).rotateX(PI/2),2),0x634831,j*.493,.65+i*.57,.69)
  }
  piece(beam(1.42,.15,.097,.125*face).rotateZ(face%2?-.745:.745),face%2?0xf5c670:0xf1b45c,0,.65,.636)
  for(const s of [-1,1]){
   piece(beam(.139,.14,.026,.12),0x76503b,.604,.65+s*.465,.686)
   piece(trimmed(new T.CylinderGeometry(.032,.041,.02,8).rotateX(PI/2),2),0xd8a34b,.604,.65+s*.465,.703)
  }
 }
 for(let side of [-1,1]){
  if(level===3||painted&&level===2)for(let i=0;i<6;i++)add(trimmed(new T.TorusGeometry(.024,.005,4,9),3),0xf7dd98,side*.385,1.053+i*.026,.705,1,1,1,PI/2,0,.32)
  add(trimmed(binding(),3),0xeac47d,side*.385,0,0,1,1,1)
  add(trimmed(new T.IcosahedronGeometry(),3),0xc89253,side*.385,1.19,.701,.05,.037,.039)
 }
 if(painted&&level)parcel(add,level===2)
 else if(painted){
  // The green label and bright leaf persist past the woven grip's fine LOD.
  add(trimmed(new T.BoxGeometry(.164,.237,.016),4),0x31624f,-.367,1.056,.749,1,1,1,0,0,.19)
  add(trimmed(new T.OctahedronGeometry(),4),0xffedac,-.37,1.045,.762,.034,.073,.012,0,0,.67)
  const loop=new T.CatmullRomCurve3([new V(-.21,1.216,0),new V(0,1.37,0),new V(.21,1.216,0)])
  add(trimmed(new T.TubeGeometry(loop,5,.026,3),3),0xe0ac65,0,0,0,1,1,1)
 }
}

function fence({add},level,painted){
 for(const s of [-1,1]){
  add(new T.CylinderGeometry(.95,1,1,9),0x95502a,s*.97,.47,0,.137,1.31,.14)
  if(level)add(trimmed(new T.CylinderGeometry(1,1,1,11),1),0xe9aa5d,s*.97,1.135,0,.12,.021,.12,0,0,level===3?s*.045:0)
  if(painted){
   add(trimmed(new T.TorusGeometry(.143,.018,5,10),3),0xf1c580,s*.97,1.131,0,1,1,1,PI/2,0,s*.057)
   if(level===2)for(const y of [.33,.47,.83,.964])
    add(trimmed(new T.TorusGeometry(.161,.018,5,11),3),0xb8834a,s*.97,y,.021,1,1,1,PI/2,0,s*.033)
  }
  add(new T.CylinderGeometry(.85,1,1,9),0x774322,s*.97,1.035,0,.16,.16,.166)
  for(const y of [.246,1.063])
   add(new T.CylinderGeometry(1,1,1,9,1,true),0xe0b06a,s*.97,y,0,.161,.045,.166)
  add(beam(2.22,.17,.163,s*.298),s<0?0xdfa252:0xce8d46,0,.65+s*.24,.075,1,1,1,0,0,.036*s)
  for(const x of [-.97,.97])
   add(trimmed(new T.ConeGeometry(.04,.022,7,1,true),2),0x634831,x,.65+s*.24+.036*x*s,.164,1,1,1,PI/2)
 }
}

function shape(kind,material,chipped,level,painted){
 const a=assembly(material)
 const {add,done}=a
 if(kind==='rock'){
  for(let [x,y,z,s,c] of [[0,.39,0,1,0x789395],[.63,.15,.26,.58,0x809598],[-.54,.25,.09,.64,0x9da49f],[-.2,.91,0,.69,0x91a896]]){
   if(chipped&&x!==0&&y<.4)continue
   const stone=add(boulder(x*17+y*2),c,x,y,z,s,s*.875,s*.85,.17,x*2,-.14)
   if(level>=2&&y>.9)add(new T.DodecahedronGeometry(),0x95a3a2,.214,1.24,.434,.148,.143,.093,.28,1,.34)
   if(y>.9){
    const p=stone.attributes.position
    let peak=0
    for(let i=1;i<p.count;i++)if(p.getY(i)>p.getY(peak))peak=i
    if(painted){
     const x=p.getX(peak),y=p.getY(peak),z=p.getZ(peak)
     for(let j=0;j<3;j++){
      const side=j-1,h=j===1?.23:.16
      add(new T.ConeGeometry(.023,h,5),0x769347,x+side*.042,y+h*.37,z,.61,1,.62,0,0,-.55*side)
      add(new T.IcosahedronGeometry(),j===1?0xffbf45:0xf2e3ae,x+side*.083,y+h*.8,z,.037,.043,.034)
      if(level===2)for(const k of [-1,1])add(new T.OctahedronGeometry(),0xb6cc52,
       x+side*.051+k*.024,y+h*.49,z,.021,.054,.018,.26,0,-k*.73)
     }
    }
    for(let i=0;i<4;i++){
     const u=i*2.4
     add(new T.OctahedronGeometry(),i%2?0x8daa42:0xabc950,p.getX(peak)+Math.sin(u)*.038,
      p.getY(peak)+.019,p.getZ(peak)+Math.cos(u)*.038,.034,.084,.022,.86,u)
    }
   }
  }
 }else if(kind==='crystal'){
  add(new T.DodecahedronGeometry(),0x345268,0,.24,0,1,.5,.83)
  if(level)for(let i=0;i<(chipped?4:9);i++){
   const a=i*2.39
   add(new T.IcosahedronGeometry(),i%2?0x30546c:0x668883,.72*Math.cos(a),.432,.61*Math.sin(a),.16,.124,.147,0,a,.13)
  }
  for(let j=0;j<(chipped?3:8);j++){
   const a=j*2.4
   add(quartz(.28+.14*Math.cos(a),.085,0x519dba,0xe3fff2,a),0xffffff,.77*Math.cos(a),.603,.69*Math.sin(a),1,1,1,.48*Math.sin(a),a,-.48*Math.cos(a))
  }
  for(let i=0;i<(chipped?3:5);i++){
   let a=i*2.38,s=i===0?0:.53,h=i===0?1.56:.84+i*.072,r=i===0?.34:.23,x=Math.cos(a)*s,z=Math.sin(a)*s,b=i%2
   add(quartz(h,r,b?0x469fd5:0x4fd1cd,b?0x98e8f7:0xaffffa,a,level),0xffffff,x,h*.5+.27,z,1,1,1,.18*z,.51,-.41*x)
  }
 }else if(kind==='wood')crate(a,level,painted)
 else fence(a,level,painted)
 return done()
}

// Low relief on the plinth stays below the floating seed and reads from
// above when the player lands. All beacons share one carved stone mesh.
function beaconBase(){
 const {add,done}=assembly(),{tri,quad,geometry}=facets()
 const profile=[
  [.874,-.036,0x485e5c],[.9,.058,0x5e776b],[.9,.096,0x8a9d80],
  [.843,.135,0x455955],[.843,.172,0xc68d3a],[.843,.194,0x51665f],
  [.843,.338,0x5e776b],[.876,.371,0x849771],[.876,.417,0xa5bb77],
  [.824,.463,0xc2d18a],[.679,.463,0x627b5c],[.643,.5,0xc68d3a],
  [.643,.542,0xd6a552],[.611,.559,0xf5d681],[.547,.559,0x596e5c]
 ]
 const ring=(r,h,a,dye)=>[r*Math.sin(a),h,r*Math.cos(a),0,0,dye]
 for(let j=0;j<24;j++){
  const a=j*TAU/24,b=(j+1)*TAU/24
  for(let i=1;i<profile.length;i++){
   const [rr,lo]=profile[i-1],[r,hi,tint]=profile[i]
   const col=new T.Color(tint).multiplyScalar(.96+.04*Math.sin(j*2.3+i*.39))
   quad(ring(rr,lo,a,col),ring(rr,lo,b,col),ring(r,hi,b,col),ring(r,hi,a,col))
  }
  const jade=new T.Color(0x5d795f)
  tri(ring(.547,.559,a,jade),ring(.547,.559,b,jade),ring(0,.559,0,jade))
 }
 for(let i=0;i<8;i++){
  const a=i*TAU/8,left=new T.Color(0xf2cb6d),right=new T.Color(0xc68d3a)
  const tip=i%2?.403:.517
  tri(ring(.066,.561,a,left),ring(.239,.565,a-.23,left),ring(tip,.562,a,left))
  tri(ring(.066,.561,a,right),ring(tip,.562,a,right),ring(.239,.565,a+.23,right))
  add(new T.OctahedronGeometry(),0xe1b354,.844*Math.sin(a),.266,.844*Math.cos(a),.089,.076,.035,0,a)
 }
 add(geometry(),0xffffff,0,0,0,1,1,1)
 return done()
}
export function seedShape(){
 const {ball,cylinder,done}=assembly()
 ball(0xffa737,0,0,0,.35,.49,.35);ball(0x743f25,0,.225,0,.42,.26,.42)
 cylinder(0x754021,.04,.48,0,.05,.26,.05,0,0,-.31)
 ball(0x8ad441,.22,.59,0,.24,.07,.13,0,0,.47);ball(0xb2da51,-.096,.59,0,.2,.07,.122,0,0,-.51)
 return done()
}
export function scenery(scene,t,trees,solids){
 const rand=rng(2933),items=trees.map(e=>Object.assign(e,{tree:true,max:3,respawn:e.root.position.clone()})),pool={}
 const wood=finish(scene,'wood'),rock=finish(scene,'rock')
 function design(kind,chipped=false){
  const mat=kind==='rock'?rock:kind==='crystal'?mineral:wood
  return models(kind==='wood'?1.4:2,(level,painted)=>shape(kind,mat,chipped,level,painted),kind!=='crystal',kind==='wood')
 }
 function place(x,z,kind,sz,rot=0){
  const h=t.height(x,z),r=sz*({crystal:.86,rock:1.01,wood:.79,fence:1.04})[kind]
  if(Math.hypot(x+10,z+112)<19||h<.45||t.slope(x,z)>.55||Math.hypot(x,z)>150||Math.hypot(x,z-48)<3.65)return false
  const p={x,z}
  if(solids.some(o=>distance(o,p)<r+o.r+.22)||items.some(o=>distance(o,p)<o.r+r+.11)||beacons.concat(lifts).some(o=>distance(o,p)<r+3.4))return false
  const source=pool[kind]??=design(kind),root=source.clone()
  root.position.set(x,h-.07,z);root.scale.setScalar(sz);root.rotation.y=rot;scene.add(root)
  let fracture=null
  if(kind==='rock'||kind==='crystal')fracture=pool[kind+'-chipped']??=design(kind,true).geometry
  items.push({root,x,z,r,kind,original:root.geometry,fracture,scale:sz,h:sz*({rock:1.43,wood:1.24,crystal:2,fence:1.1})[kind],max:kind==='crystal'||kind==='rock'?2:1,respawn:root.position.clone()})
  return true
 }
 for(let a of [[-4.27,45.7,'rock',.84],[5.52,43.25,'crystal',.84],[7.7,41.59,'rock',.76],[-6.56,43.42,'rock',.64],[-4.07,38.26,'wood',.85],[2.96,36.31,'wood',1.09],[-14.95,20.1,'crystal',1.02]])place(...a,.37)
 for(let s of sites){
  place(s.x-6.75,s.z+10.65,'wood',.85,.24);place(s.x+6,s.z+10.26,'crystal',.93,-.5)
  for(let side of [-1,1])for(let j=0;j<3;j++)place(s.x+side*(5.4+2.28*j),s.z+14.3-j*.18,'fence',.99,side*.087)
 }
 for(let j=0;j<4;j++)place(-8.8-j*2.27,36+j*.1,'fence',.96,-.04)
 for(let i=0;i<625&&items.length<trees.length+249;i++){
  let x=rand()*294-147,z=rand()*294-147
  if(t.path(x,z)>.07||Math.hypot(x,z-48)<15)continue
  place(x,z,['rock','rock','rock','crystal','wood'][i%5],.63+rand()*.81,rand()*TAU)
 }
 return items
}
// Share a single geometry for the bark, cut rings and new shoots.
function cutStump(){
 const a=assembly()
 a.add(new T.CylinderGeometry(.75,1,1,15),0x75412c,0,-.02,0,1,.8,1)
 for(const [i,r] of [.69,.55,.49,.31,.26,.11].entries())
  a.cylinder(i%2?0xb37440:0xf0bb75,.018,.386+i*.004,0,r,.018,r*.93)
 for(let i=0;i<6;i++){
  const angle=i*TAU/6,x=Math.cos(angle),z=Math.sin(angle)
  a.ball(i%2?0x845235:0x623821,.79*x,-.01,.79*z,.52,.26,.22,0,-angle,-.48)
 }
 a.cylinder(0x73a42c,.33,.57,-.18,.04,.4,.04,0,0,-.16)
 a.ball(0xbde958,.57,.8,-.18,.32,.069,.17,0,0,.48)
 a.ball(0x7bc33c,.12,.72,-.18,.31,.067,.16,0,0,-.42)
 const m=a.done();m.name='Sprouting stump'
 return m
}
export function magic(scene,t,items,halo){
 let stumpModel
 const rand=rng(6293),debris=[],rings=[],fall=[],butterflies=[]
 const rock=new T.DodecahedronGeometry(1),stick=new T.BoxGeometry(),mats=new Map()
 const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
 const seed=seedShape(),base=beaconBase()
 const shrine=beacons.map((site,i)=>{
  const g=new T.Group()
  const plinth=base.clone(),gift=seed.clone(),arc=new T.Mesh(new T.TorusGeometry(1.02,.035,7,54),new T.MeshBasicMaterial({color:0xffeeb0}))
  arc.position.y=1.72;gift.position.y=1.71;gift.scale.setScalar(1.31)
  const light=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,color:site.color,depthWrite:false,transparent:true,opacity:.82}))
  light.position.y=1.8;light.scale.setScalar(5.42)
  g.add(plinth,arc,gift,light);g.position.set(site.x,t.height(site.x,site.z),site.z);scene.add(g)
  return {g,gift,arc,light}
 })
 const vortex=lifts.map(o=>{
  let g=new T.Group(),s=assembly()
  for(let i=0;i<13;i++){
   let a=i*2.4
   s.ball(i%3===0?0x99ec69:0x37ab78,Math.sin(a)*1.48,.06,Math.cos(a)*1.48,.33,.24,.96,-.27,a)
  }
  const mesh=s.done();mesh.rotation.y=.4;g.add(mesh)
  for(let j=0;j<3;j++){
   const swirl=new T.Mesh(new T.TorusGeometry(1.27,.042,5,56,PI*1.54),new T.MeshBasicMaterial({color:0xa8fff0,transparent:true,opacity:.6,depthWrite:false}))
   swirl.rotation.x=-PI/2;g.add(swirl)
  }
  g.position.set(o.x,t.floor(o.x,o.z),o.z);scene.add(g);return g
 })
 for(let i=0;i<12;i++){
  let obj=new T.Group(),wings=[]
  const hue=[0xffb131,0xffedbc,0x65d4ff,0xff88b1][i%4]
  obj.name='Meadow butterfly'
  for(let s of [-1,1]){
   const a=assembly()
   for(let j=0;j<2;j++){
    const x=s*(j?.092:.135),z=j?.076:-.06,w=j?.098:.15,h=j?.084:.107
    for(const [color,scale,y]of [[0x2a2440,1,.014],[hue,.86,.019]])
     a.add(new T.SphereGeometry(1,9,5),color,x,z*.01,z,w*scale,y,h*scale,0,-s*.24)
    for(let k=0;k<3;k++)
     a.add(new T.OctahedronGeometry(),0xffffcb,x+s*w*(.53-.12*k),.015,z+h*(.34*k-.29),.015,.009,.015)
   }
   a.add(new T.SphereGeometry(1,6,4),0x382330,0,0,0,.019,.016,.12)
   const wing=a.done();wing.castShadow=false
   obj.add(wing);wings.push(wing)
  }
  scene.add(obj);butterflies.push({obj,wings})
 }
 const dust=new Float32Array(3*440),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(dust,3))
 let motes=new T.Points(geo,new T.PointsMaterial({map:halo,color:0xfff3ab,transparent:true,opacity:.94,size:.18,depthWrite:false,blending:T.AdditiveBlending}))
 motes.frustumCulled=false;scene.add(motes)
 const cloud=Array.from({length:dust.length/3},()=>[rand()*56,rand()*21,rand()*56])
 const ringGeo=new T.RingGeometry(.957,1,60)
 function addRing(o,r,c=0xfffaad){
  let m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.87,side:T.DoubleSide,depthWrite:false}))
  m.position.copy(o);m.position.y+=.17;m.rotation.x=-PI/2;scene.add(m);rings.push({m,r,age:0})
 }
 function scatter(o,kind,count){
  const gold=kind==='spark',wood=kind==='wood'||kind==='tree'||kind==='fence',palette=gold?[0xfaf672,0xffce35,0xffec97]:colors[kind]||colors.wood
  for(let j=0;j<count;j++){
   if(debris.length>=125){let old=debris.shift();scene.remove(old.m)}
   const m=new T.Mesh(wood?stick:rock,mat(palette[j%3])),s=gold?.048+rand()*.056:.071+rand()*.14
   m.castShadow=!gold;m.scale.set(s,wood?2.72*s:s,wood?.5*s:s);m.position.copy(o);m.position.y+=rand()*1.22;scene.add(m)
   let a=rand()*TAU,speed=rand()*4+1
   debris.push({m,v:new V(Math.cos(a)*speed,2+7*rand(),Math.sin(a)*speed),age:0,gold})
  }
 }
 function notify(type,data){
  if(type==='chip'){
   if(data.fracture&&data.hp>0)data.root.geometry=data.fracture
   scatter(data.root.position,data.tree?'tree':data.kind,data.hp>0?12:5)
  }
  if(type==='smash'){
   let e=data,position=e.root.position.clone()
   scatter(position,e.tree?'tree':e.kind,15)
   if(e.tree){e.growth=0;e.root.scale.setScalar(1);fall.push({e,t:0,dir:rand()>.5?-1:1})}
   else scene.remove(e.root)
  }
  if(type==='restore'){
   let e=data,index=fall.findIndex(f=>f.e===e);if(index>=0)fall.splice(index,1)
   if(e.tree){
    if(e.stump){scene.remove(e.stump);e.stump=null}
    e.growth=.7;e.root.scale.setScalar(.1)
   }
   if(e.original)e.root.geometry=e.original
   e.root.rotation.x=e.root.rotation.z=0;e.root.position.copy(e.respawn);scene.add(e.root);e.root.visible=true;scatter(e.respawn,'spark',8)
  }
  if(type==='pulse'||type==='lift'||type==='warp'||type==='wave'||type==='dream'||type==='find'){
   addRing(data,type==='pulse'?5.5:2.25,type==='lift'?0xaaffff:0xffedb1);scatter(data,'spark',type==='pulse'?27:9)
  }
  if(type==='splash')addRing(new V(data.x,-.14,data.z),1.77,0xe4ffff)
  if(type==='awaken'){
   const pos=shrine[data].g.position.clone()
   scatter(pos,'spark',42);addRing(pos,5)
  }
 }
 // A tapered arc sweeps from the paws to the chosen object during the swing.
 const slash=new T.Group()
 for(let j=0;j<2;j++){
  const geo=new T.RingGeometry(1-.055/(j+1),1,38,1,PI*.28,PI*.44)
  const strip=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false,color:j?0xffcc58:0xfff7cf,blending:T.AdditiveBlending}))
  strip.rotation.x=PI*.5;strip.position.y=j*.15;strip.scale.setScalar(1-j*.09)
  slash.add(strip)
 }
 scene.add(slash)
 function update(dt,g){
  let time=g.time,p=g.p
  const swing=clamp((g.swing-.12)/.5,0,1)
  slash.visible=swing>0&&swing<1
  if(slash.visible){
   slash.position.copy(p);slash.position.y+=.95
   let range=g.strike?clamp(distance(g.strike,p)-g.strike.r*.6,1.48,3.92):2.25
   slash.scale.setScalar(mix(.65,range*1.24,1-(1-swing)**2));slash.rotation.set(.08,g.heading+.53-swing*.93,-.27,'YXZ')
   slash.children.forEach((edge,i)=>edge.material.opacity=Math.sin(swing*PI)*(.86-i*.4))
  }
  for(let i=0;i<items.length;i++){
   let e=items[i]
   if(e.felled){
    if(e.tree){
     const close=Math.abs(e.x-p.x)<60&&Math.abs(e.z-p.z)<60
     if(!e.stump&&close){
      e.stump=(stumpModel??=cutStump()).clone()
      e.stump.position.set(e.x,e.base,e.z);e.stump.rotation.y=e.id*2.4
      e.stump.scale.set(e.r,Math.max(1,e.r*2),e.r);scene.add(e.stump)
     }
     if(e.stump)e.stump.visible=close
    }
    continue
   }
   if(e.growth>0){
    e.growth=Math.max(0,e.growth-dt)
    const k=1-e.growth/.7
    e.root.scale.setScalar(.1+.9*k*k*(3-2*k))
   }
   if(!e.tree)e.root.visible=Math.abs(e.x-p.x)<110&&Math.abs(e.z-p.z)<110
   if(e.recoil>0){e.recoil=Math.max(0,e.recoil-dt);e.root.rotation.z=Math.sin(e.recoil*34)*e.recoil*.49}
  }
  for(let i=fall.length-1;i>=0;i--){
   let f=fall[i],k=Math.min(1,(f.t+=dt)/.83),o=f.e.root
   o.rotation.z=f.dir*k*k*1.53;o.position.y=f.e.base-k*k*k*1.1
   if(k>.85)o.position.y-=Math.pow((k-.85)/.15,2)*3
   if(k>=1){scene.remove(o);fall.splice(i,1)}
  }
  for(let i=rings.length-1;i>=0;i--){
   let f=rings[i],k=(f.age+=dt)/.54;f.m.scale.setScalar(f.r*(1-(1-k)**2));f.m.material.opacity=.83*(1-k)
   if(k>=1){scene.remove(f.m);f.m.material.dispose();rings.splice(i,1)}
  }
  for(let i=debris.length-1;i>=0;i--){
   let f=debris[i],q=f.m.position
   f.age+=dt;f.v.y-=dt*(f.gold?8:24);q.addScaledVector(f.v,dt)
   f.m.rotation.x+=dt*5;f.m.rotation.z+=dt*6
   let h=Math.max(0,t.floor(q.x,q.z))
   if(q.y<h+.05){q.y=h+.055;f.v.y=Math.abs(f.v.y)*.43;f.v.multiplyScalar(.72)}
   if(f.age>1)f.m.scale.multiplyScalar(Math.exp(-dt*4))
   if(f.age>1.9){scene.remove(f.m);debris.splice(i,1)}
  }
  shrine.forEach(({g:root,gift,arc,light},i)=>{
   const awake=g.activated.has(i)
   let near=1-clamp((distance(root.position,p)-3.7)/8,0,1)
   let height=1.81+near*near*(3-2*near)*1.68
   light.position.y=arc.position.y=height
   gift.position.y=height+.15*Math.sin(time*1.8);gift.rotation.y=time;arc.rotation.y=time*.7;light.material.opacity=(.69+.13*Math.sin(time*3+i))*(awake?.62-.38*near:1-.33*near)
   arc.scale.setScalar(awake?.77-.34*near:1)
   gift.visible=!awake;arc.material.color.set(awake?0x84ffe1:0xffe587);light.material.color.set(awake?0x2dffee:0xffb52c)
   root.visible=distance(root.position,p)<144
  })
  for(let o of vortex){
   o.visible=distance(o.position,p)<125
   for(let i=1;i<4;i++){
    const m=o.children[i],k=(time*.47+i/3)%1
    m.position.y=k*3.66+.34;m.rotation.z=2*i+time*3.17;m.scale.setScalar(.59+.54*k);m.material.opacity=.72*Math.sin(k*PI)
   }
  }
  butterflies.forEach(({obj,wings},i)=>{
   let a=i*13.27+time*(.28+i*.011)
   const winter=g.options?.season===2
   const spot=i===0?[2.64,43.4]:i===1?[69.6,32.3]:i===2?[-82,-52]:null
   let x=spot?spot[0]+Math.sin(a)*1.3:p.x+Math.sin(a)*(5.05+i*1.32)
   let z=spot?spot[1]+Math.cos(a*.88)*1.42:p.z-Math.cos(a*.78+i)*(5+i*1.38)
   obj.visible=!winter&&g.rain<.58&&g.mode!==2&&Math.hypot(x-p.x,z-p.z)<30
   if(!obj.visible)return
   obj.position.set(x,Math.max(0,t.height(x,z))+1.17+.64*Math.sin(4*a)+.2*Math.sin(time*2.3),z)
   obj.rotation.set(.43*Math.sin(a*2),-a,.31*Math.cos(a))
   wings[0].rotation.z=.79*Math.sin(time*19+i)-.47;wings[1].rotation.z=-wings[0].rotation.z
  })
  motes.material.size=g.mode===2?.38:.18
  for(let i=0;i<cloud.length;i++){
   let [x,y,z]=cloud[i]
   dust[i*3]=x+Math.round((p.x-x)/56)*56+Math.sin(time*.39+i)*1.52
   dust[i*3+1]=y+Math.round((p.y+3-y)/21)*21+Math.sin(time*.73+i)
   dust[i*3+2]=z+Math.round((p.z-z)/56)*56+.61*Math.cos(time*.55+i)
  }
  geo.attributes.position.needsUpdate=true
 }
 return {notify,update,shrine,butterflies}
}
