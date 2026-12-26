// Work in linear light, after each surface's own weather, fabric or leaf code.
// Shape the direct light only. A shadow, a lantern and a blue skylight should
// still have different colours even on the same piece of cloth.
const wash=`
 {
  vec3 weights=vec3(.2126,.7152,.0722);
  vec3 direct=reflectedLight.directDiffuse;
  vec3 ambient=reflectedLight.indirectDiffuse;
  vec3 shine=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
  float albedo=max(.024,dot(diffuseColor.rgb,weights));
  float key=dot(direct,weights)/albedo;
  float spread=min(.11,.55*fwidth(key));
  float light=smoothstep(.105-spread,.37+spread,key);
  float sun=smoothstep(.65-spread,1.01+spread,key);
  float brush=.42*light+.45*sun+.18*min(key,1.8);
  vec3 paint=direct*mix(1.,brush/max(.07,key),.79);
  paint*=mix(vec3(.86,.99,1.16),vec3(1.13,1.045,.88),light);
  vec3 shadow=mix(vec3(.83,1.01,1.23),vec3(1.03,1.,.94),light);
  vec3 pigment=ambient*shadow+paint;
  float value=dot(pigment,weights);
  // Fill the unlit side with a little reflected sky, retaining pupils and seams.
  pigment+=sqrt(max(ambient,vec3(0.)))*vec3(.042,.055,.067)*(1.-light);
  pigment=mix(vec3(value),pigment,1.11);
  outgoingLight=max(vec3(0.),outgoingLight-direct-ambient-.54*shine+pigment);
`
const leaves=`
  float chlorophyll=smoothstep(.0,.085,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
  outgoingLight*=mix(vec3(1.),mix(vec3(.64,.98,1.28),vec3(1.18,1.065,.79),light),chlorophyll);
  outgoingLight*=1.-.13*smoothstep(.75,2.1,value);
`
const landscape=`
  if(landSeason!=2.){
   float stroke=smoothstep(.37,.63,.64*large.g+.27*soil.r+.09*grit.b);
   vec3 pigmentPatch=mix(vec3(.73,.98,1.21),vec3(1.17,1.09,.89),stroke);
   outgoingLight*=mix(pigmentPatch,vec3(1.13,1.035,.91),road);
  }
`
// Broader masses of light on the coat, including backlit poses where the
// direct contribution alone is almost zero. The existing painted markings,
// dye choice and the unlit eye details are left in their own material layers.
const coat=`
  vec3 skyNormal=vec3(vec4(normal,0.)*viewMatrix);
  float plane=skyNormal.y*.81+skyNormal.x*.41+skyNormal.z*.17;
  float softnessCoat=min(.09,.5*fwidth(plane));
  float top=smoothstep(.23-softnessCoat,.36+softnessCoat,plane);
  float fold=smoothstep(-.36-softnessCoat,-.21+softnessCoat,plane);
  vec3 fill=mix(vec3(.73,.77,.86),vec3(1.08,1.02,.95),fold);
  fill=mix(fill,vec3(1.38,1.23,1.04),top);
  vec3 fibre=max(vec3(0.),outgoingLight-pigment);
  outgoingLight=max(vec3(0.),outgoingLight-.64*fibre)*fill;
`
const contour=`
  // Fine, coloured grazing edges on solid forms. Never trace every leaf,
  // cutout, hair or blade of grass. Pixel derivatives soften moving edges.
  float facing=abs(dot(normal,normalize(vViewPosition)));
  float softness=min(.18,fwidth(facing)*.67);
  float edge=1.-smoothstep(.085-softness,.305+softness,facing);
  edge*=1.-smoothstep(8.,29.,length(vViewPosition));
  vec3 ink=vec3(.009,.014,.026)+outgoingLight*vec3(.13,.12,.14);
  outgoingLight=mix(outgoingLight,ink,edge*INK_STRENGTH);
`
function shade(shader,actor,solid){
 const foliage=shader.fragmentShader.includes('varying float leafTransmission')
 const extra=foliage?leaves:shader.uniforms.landSeason?landscape:
  solid?(actor&&shader.uniforms.furDye?coat:'')+contour.replace('INK_STRENGTH',actor?'1.':'.49'):''
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
  wash+extra+'\n }\n #include <opaque_fragment>')
}

// Borrow maps, uniforms and animated colours. Only the program and material
// shell are ours. Swapping for the duration of a draw also covers reflections,
// direct-to-screen rooms and non-HDR devices without touching UI previews.
export function makePainter(actors){
 const bodies=new WeakSet(),cache=new WeakMap(),nodes=[],originals=[]
 for(const root of actors)root.traverse(node=>bodies.add(node))
 const skip=new Set(['id','uuid','_listeners','version','onBeforeCompile','customProgramCacheKey'])
 let frame=0
 function variant(source,actor){
  if(!(source.isMeshStandardMaterial||source.isMeshLambertMaterial||source.isMeshPhongMaterial)
    ||source.transparent&&!source.alphaTest)return source
  let pair=cache.get(source)
  if(!pair){pair=[];cache.set(source,pair)}
  let record=pair[+actor]
  if(!record){
   const mat=new source.constructor()
   const keys=Object.keys(source).filter(k=>!skip.has(k))
   const solid=!source.alphaTest&&!source.transparent&&!source.flatShading
   mat.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    shade(shader,actor,solid)
   }
   mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-wash-'+actor+'-'+solid
   function release(){
    source.removeEventListener('dispose',release)
    pair[+actor]=null
    mat.dispose()
   }
   source.addEventListener('dispose',release)
   record=pair[+actor]={mat,keys,frame:-1,version:-1}
  }
  const {mat,keys}=record
  if(record.frame!==frame){
   record.frame=frame
   for(const key of keys)mat[key]=source[key]
   if(mat.bumpMap)mat.bumpScale*=actor?.095:.38
   if(source.version!==record.version){
    record.version=source.version
    mat.needsUpdate=true
   }
  }
  return mat
 }
 function apply(node){
  if(!node.isMesh||!node.material)return
  const src=node.material,actor=bodies.has(node)
  const next=Array.isArray(src)?src.map(m=>variant(m,actor)):variant(src,actor)
  if(next===src)return
  nodes.push(node);originals.push(src);node.material=next
 }
 return function paint(world,draw){
  frame++
  try{
   world.traverseVisible(apply)
   draw()
  }finally{
   for(let i=0;i<nodes.length;i++)nodes[i].material=originals[i]
   nodes.length=originals.length=0
  }
 }
}
