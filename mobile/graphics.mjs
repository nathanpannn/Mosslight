// Build-time substitutions for the phone edition. Keep the alpha's world seed,
// colliders, quests, and stored object IDs independent of render detail.
//
// Each sector references the original land attributes, including the normals
// computed across its boundary. Only its indices and culling volume are local.
// This also keeps the shadow pass from redrawing all 248k ground triangles.
const sectors = `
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
 }`

// Reuse the HDR finish pass for edge smoothing. Filter along high-contrast
// edges only and recover a little local contrast when upscaling the scene.
const resolveEdges=`vec3 c=texture2D(frame,uv0).rgb;
 if(mobileAA>0.0){
  vec2 off=pixel*.65;
  vec3 a=texture2D(frame,uv0-off).rgb;
  vec3 b=texture2D(frame,uv0+vec2(off.x,-off.y)).rgb;
  vec3 d=texture2D(frame,uv0+vec2(-off.x,off.y)).rgb;
  vec3 e=texture2D(frame,uv0+off).rgb;
  vec3 Y=vec3(.299,.587,.114);
  vec2 grad=vec2(dot(b+e-a-d,Y),dot(d+e-a-b,Y));
  float delta=length(grad);
  float edge=smoothstep(.08,.42,delta/(.14+dot(c,Y)));
  if(edge>0.){
   vec2 stepUV=vec2(-grad.y,grad.x)/max(.001,delta)*pixel*.65;
   vec3 pair=(texture2D(frame,uv0+stepUV).rgb+texture2D(frame,uv0-stepUV).rgb)*.5;
   c=mix(c,pair,edge*.48);
  }
  vec3 contrast=clamp(c-(a+b+d+e)*.25,vec3(-.12),vec3(.12));
  c=max(vec3(0.),c+contrast*(1.-edge)*(.08+.58*(1.-mobileAA)));
 }`

const changes={
 'src/land.js':[
  ["const land=new T.Mesh(geom,m);land.name='Valley floor';land.receiveShadow=land.castShadow=true;scene.add(land)",sectors]
 ],
 'src/distance.js':[
  ['2048,2048,{depthTexture:new T.DepthTexture(2048,2048)','1024,1024,{depthTexture:new T.DepthTexture(1024,1024)'],
  ['if(!ready)build(trees)','const side=phoneTier.ultra?2048:1024;atlas.setSize(side,side);if(!ready)build(trees)'],
  ['shadow.visible=!tree.felled','{shadow.geometry=tree.geometry[1];shadow.visible=!tree.felled}'],
  ['*.00056;','*1.147/float(textureSize(wideDepth,0).x);']
 ],
 'src/light.js':[
  // Avoid multisampled HDR framebuffer allocations on tile-based GPUs.
  ["const ok=renderer.extensions.has('EXT_color_buffer_float')",'const ok=phoneTier.hdr'],
  ['samples:Math.min(4,renderer.capabilities.maxSamples)','samples:0'],
  ['uniform mat4 worldFromView','uniform float mobileAA,shaftSteps;uniform mat4 worldFromView'],
  ['Object.assign(u,{','Object.assign(u,{mobileAA:phoneTier.aa,shaftSteps:phoneTier.shadeSteps,'],
  ['ds=reach/32.','ds=reach/shaftSteps'],
  ['for(int i=0;i<32;i++){','for(int i=0;i<32;i++){if(float(i)>=shaftSteps)break;'],
  ['vec3 c=texture2D(frame,uv0).rgb;',resolveEdges]
 ],
 'src/reflection.js':[
  ['Math.min(.5,1024/size.x,576/size.y)','phoneTier.ultra&&!phoneTier.pressure?Math.min(.5,1024/Math.max(size.x,size.y),576/Math.min(size.x,size.y)):Math.min(.36,512/size.x,512/size.y)'],
  ['Math.min(.43,896/size.x,540/size.y)','phoneTier.ultra&&!phoneTier.pressure?Math.min(.43,896/Math.max(size.x,size.y),540/Math.min(size.x,size.y)):Math.min(.32,448/size.x,448/size.y)']
 ],
 'src/rain.js':[
  // Place the inner ring first so switching presets never moves nearby drops.
  ['attribute vec2 lane;', 'uniform float rainRange;attribute vec2 lane;'],
  ['smoothstep(21.,28.,length(anchor.xz','smoothstep(.75*rainRange,rainRange,length(anchor.xz'],
  ['for(let z=-40;z<=40;z++)for(let x=-40;x<=40;x++)if(x*x+z*z<=40*40)lanes.push(x,z)',`
    uniforms.rainRange=phoneTier.rainRange
    const fill=(lo,hi)=>{
     for(let z=-hi;z<=hi;z++)for(let x=-hi;x<=hi;x++){
      const d=x*x+z*z
      if(d>lo&&d<=hi*hi)lanes.push(x,z)
     }
    }
    fill(-1,29)
    const innerCount=lanes.length/2
    fill(29*29,40)`],
  ['geo.instanceCount=lanes.length/2',`
    const density=()=>{geo.instanceCount=phoneTier.ultra?lanes.length/2:innerCount}
    density();phoneTier.onSwitch(density)`]
 ],
 'src/foliage.js':[
  // Taper individual stems before whole tiles disappear. Keep flower clusters
  // dense at the player's feet, and reserve folded geometry for nearby tiles.
  ['s.uniforms.trailOn=lane;', 's.uniforms.grassLimit=phoneTier.grass;s.uniforms.trailOn=lane;'],
  ['uniform float trailOn;', 'uniform float grassLimit;uniform float trailOn;'],
  ['35.0,53.0,length(baseMatrix','grassLimit*.65,grassLimit,length(baseMatrix'],
  ['const maxDist=53+tileSize*.72;','let lastLimit=0;'],
  ['let lastX=500,lastZ=500;',`let lastX=500,lastZ=500;
   phoneTier.onSwitch(()=>{
    for(const tile of planted.values())for(const {mesh} of tile.meshes){scene.remove(mesh);mesh.dispose()}
    planted.clear();lastX=500;
    for(const geo of sets[0])geo.dispose()
    sets[0]=[blades(false),blades(true)]
   })`],
  ['if((lastX-pos.x)**2+(lastZ-pos.z)**2<.24)return;',`const maxDist=phoneTier.grass.value+tileSize*.72;
   if(lastLimit===maxDist&&(lastX-pos.x)**2+(lastZ-pos.z)**2<.24)return;
   lastLimit=maxDist;`],
  ['const n=22;','const n=phoneTier.ultra?22:17;'],
  ['for(let i=0;i<14;i++){','for(let i=0;i<(phoneTier.ultra?14:10);i++){'],
  ['let w=.016+r()*.024','let w=phoneTier.ultra?.016+r()*.024:.024+r()*.033'],
  ['d<(id===3?22:18)','d<(phoneTier.ultra&&!phoneTier.pressure?(id===3?22:18):(id===3?15:10))'],
  ['mesh.castShadow=d<30;','mesh.castShadow=phoneTier.ultra?d<(phoneTier.pressure?10:30):id===3&&d<22;'],
  // Keep the original RNG sequence and highest leaf on each crown. The
  // camera's collision test uses the high-detail bounding box for each tree.
  ['const leaves=detail?(isBush?20:84):12;', 'const leaves=detail?(isBush?20:84):12;let highest=-Infinity;'],
  ['leafSpray(batch,px,py,pz,a+(rand()-.5)*1.26,size,rise,light,bend,(rand()-.5)*1.49);',`
    const angle=a+(rand()-.5)*1.26,lean=(rand()-.5)*1.49;
    const topY=py+size*max(0,rise*.5+.156,rise)+Math.abs(size*.48*lean);
    if(phoneTier.ultra||i%3===0||topY>highest)leafSpray(batch,px,py,pz,angle,size,rise,light,bend,lean);
    highest=max(highest,topY);`],
  ['shapes.set(key,[treeGeometry(kind,seed,true),treeGeometry(kind,seed,false)]);',`
    const pair=[treeGeometry(kind,seed,true),treeGeometry(kind,seed,false)]
    shapes.set(key,pair)
    phoneTier.onSwitch(()=>{
      for(let i=0;i<2;i++){pair[i].dispose();pair[i]=treeGeometry(kind,seed,i===0)}
    })`],
  ['mesh.geometry=dist<39?close:geo;','mesh.geometry=dist<(phoneTier.ultra&&!phoneTier.pressure?39:24)?close:geo;mesh.visible=phoneTier.ultra||dist<98;'],
  ['dist<33;','dist<(phoneTier.ultra&&!phoneTier.pressure?33:26);'],
  ['tree.geometry[d<46?0:1]','tree.geometry[d<(phoneTier.ultra?(phoneTier.pressure?31:46):24)?0:1]'],
  ['tree.mesh.castShadow=d<65','tree.mesh.castShadow=d<(phoneTier.ultra&&!phoneTier.pressure?65:48)']
 ],
 'src/woods.js':[
  ['i<4300;i++','i<2600;i++'],
  ['belt.castShadow=true','belt.castShadow=false'],
  ['pile=r()<.17?12:3','pile=r()<.17?6:1']
 ],
 'src/ridge.js':[
  ['large?9:7,rows=large?5:4','large?7:5,rows=large?4:3'],
  ['detail()<.71','detail()<.42']
 ],
 'src/breeze.js':[
  ['new T.PlaneGeometry(1,1,4,4)','new T.PlaneGeometry(1,1,2,2)'],
  ['k<154;k++','k<115;k++']
 ],
 'src/magic.js':[
  ['Math.abs(e.x-p.x)<110&&Math.abs(e.z-p.z)<110','distance(e,p)<(phoneTier.ultra?110:76)'],
  ['for(let i=0;i<12;i++){\n  let obj=new T.Group(),wings=[]','for(let i=0;i<6;i++){\n  let obj=new T.Group(),wings=[]']
 ],
 'src/places.js':[
  ['map.anisotropy=4',`const filter=()=>{map.anisotropy=phoneTier.ultra?4:2;map.needsUpdate=true}
    filter();phoneTier.onSwitch(filter)`]
 ],
 'src/barber.js':[
  // Dye materials are shallow copies. Bind the new coat when tiers change.
  ['copies.set(src,m)','copies.set(src,m);phoneTier.onSwitch(()=>{m.map=src.map;m.needsUpdate=true})'],
  ['const model=hero.root.clone(true)',`const model=hero.root.clone(true)
   const live=[],preview=[]
   hero.root.traverse(o=>{if(o.isMesh)live.push(o)})
   model.traverse(o=>{if(o.isMesh)preview.push(o)})
   phoneTier.onSwitch(()=>preview.forEach((mesh,i)=>mesh.geometry=live[i].geometry))`]
 ],
 'src/totoro.js':[
  ['if(!mats.has(o.material))mats.set(o.material,o.material.clone())',`if(!mats.has(o.material)){
   const base=o.material,copy=base.clone()
   mats.set(base,copy)
   if(base.map)phoneTier.onSwitch(()=>{copy.map=base.map;copy.needsUpdate=true})
  }`],
  ['w=body?1536:384,h=body?768:384','w=phoneTier.ultra?(body?1536:384):(body?1024:256),h=body?w/2:w'],
  ['body?54200:7900','phoneTier.ultra?(body?54200:7900):(body?25000:3800)'],
  ['t.anisotropy=4','t.anisotropy=phoneTier.ultra?4:2'],
  [' return shared\n}',` phoneTier.onSwitch(()=>{
   for(const [mat,body] of [[shared.coat,true],[shared.arm,false]]){
    mat.map.dispose();mat.map=furTexture(body);mat.needsUpdate=true
   }
  })
  return shared
}`],
  ['const node=new T.Mesh(geo,mat)',`const node=new T.Mesh(geo,mat)
  if(geo.remake){
   const remake=geo.remake
   phoneTier.onSwitch(()=>{node.geometry.dispose();node.geometry=remake()})
  }`],
  ['function plush(rows,N,M,tufts,seed,tint,tag){',
   `function plush(...args){
    const geo=buildPlush(...args)
    geo.remake=()=>buildPlush(...args)
    return geo
   }
   function buildPlush(rows,N,M,tufts,seed,tint,tag){
    if(!phoneTier.ultra){N=Math.ceil(N*.72);M=Math.ceil(M*.72);tufts=Math.ceil(tufts*.52)}`]
 ]
}

export function optimize(path,source){
 const edits=changes[path]
 if(!edits)return source
 source=source.replaceAll('\r\n','\n')
 for(const [before,after] of edits){
  const at=source.indexOf(before)
  if(at<0||at!==source.lastIndexOf(before))throw new Error('Check mobile graphics change in '+path+' for '+before)
  source=source.replace(before,()=>after)
 }
 return "import {detail as phoneTier} from '../mobile/quality.js'\n"+source
}
