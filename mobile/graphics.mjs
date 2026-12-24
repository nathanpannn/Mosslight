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

const changes={
 'src/land.js':[
  ["const land=new T.Mesh(geom,m);land.name='Valley floor';land.receiveShadow=land.castShadow=true;scene.add(land)",sectors]
 ],
 'src/sky.js':[
  ['set(3072,3072)','set(1024,1024)'],
  ['sun.shadow.normalBias=.019','sun.shadow.normalBias=.041'],
  ['rings=30,w=536','rings=16,w=288']
 ],
 'src/houseLight.js':[
  ['set(2048,1536)','set(1024,768)']
 ],
 'src/distance.js':[
  ['2048,2048,{depthTexture:new T.DepthTexture(2048,2048)','1024,1024,{depthTexture:new T.DepthTexture(1024,1024)'],
  ['*.00056;','*.00112;']
 ],
 'src/light.js':[
  // Avoid multisampled HDR framebuffer allocations on tile-based GPUs.
  ['samples:Math.min(4,renderer.capabilities.maxSamples)','samples:0'],
  ['ds=reach/32.','ds=reach/12.'],['for(int i=0;i<32;i++)','for(int i=0;i<12;i++)']
 ],
 'src/reflection.js':[
  ['.5,1024/size.x,576/size.y','.36,512/size.x,512/size.y'],
  ['.43,896/size.x,540/size.y','.32,448/size.x,448/size.y']
 ],
 'src/rain.js':[
  // Match the outer ring of the rain volume to its shader fade.
  ['smoothstep(21.,28.,length(anchor.xz','smoothstep(15.,20.,length(anchor.xz'],
  ['z=-40;z<=40;z++)for(let x=-40;x<=40;x++)if(x*x+z*z<=40*40','z=-29;z<=29;z++)for(let x=-29;x<=29;x++)if(x*x+z*z<=29*29']
 ],
 'src/foliage.js':[
  // Taper individual stems before whole tiles disappear. Keep flower clusters
  // dense at the player's feet, and reserve folded geometry for nearby tiles.
  ['35.0,53.0,length(baseMatrix','19.0,31.0,length(baseMatrix'],
  ['maxDist=53+tileSize','maxDist=31+tileSize'],
  ['const n=22;','const n=17;'],
  ['for(let i=0;i<14;i++){','for(let i=0;i<10;i++){'],
  ['let w=.016+r()*.024','let w=.024+r()*.033'],
  ['d<(id===3?22:18)','d<(id===3?15:10)'],
  ['mesh.castShadow=d<30;','mesh.castShadow=id===3&&d<22;'],
  // Keep the original RNG sequence and highest leaf on each crown. The
  // camera's collision test uses the high-detail bounding box for each tree.
  ['const leaves=detail?(isBush?20:84):12;', 'const leaves=detail?(isBush?20:84):12;let highest=-Infinity;'],
  ['leafSpray(batch,px,py,pz,a+(rand()-.5)*1.26,size,rise,light,bend,(rand()-.5)*1.49);',`
    const angle=a+(rand()-.5)*1.26,lean=(rand()-.5)*1.49;
    const topY=py+size*max(0,rise*.5+.156,rise)+Math.abs(size*.48*lean);
    if(i%3===0||topY>highest)leafSpray(batch,px,py,pz,angle,size,rise,light,bend,lean);
    highest=max(highest,topY);`],
  ['mesh.geometry=dist<39?close:geo;','mesh.geometry=dist<24?close:geo;mesh.visible=dist<98;'],
  ['dist<33;','dist<26;'],
  ['tree.geometry[d<46?0:1]','tree.geometry[d<24?0:1]'],
  ['tree.mesh.castShadow=d<65','tree.mesh.castShadow=d<48']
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
  ['Math.abs(e.x-p.x)<110&&Math.abs(e.z-p.z)<110','distance(e,p)<76'],
  ['for(let i=0;i<12;i++){\n  let obj=new T.Group(),wings=[]','for(let i=0;i<6;i++){\n  let obj=new T.Group(),wings=[]']
 ],
 'src/places.js':[
  ['new T.SphereGeometry(1,12,8)','new T.SphereGeometry(1,8,5)'],
  ['new T.CylinderGeometry(ratio,1,1,n)','new T.CylinderGeometry(ratio,1,1,Math.max(5,Math.ceil(n*.7)))'],
  ['new T.TorusGeometry(r,width,6,24)','new T.TorusGeometry(r,width,5,16)'],
  ['map.anisotropy=4','map.anisotropy=2']
 ],
 'src/totoro.js':[
  ['w=body?1536:384,h=body?768:384','w=body?1024:256,h=body?512:256'],
  ['body?54200:7900','body?25000:3800'],
  ['t.anisotropy=4','t.anisotropy=2'],
  ['function plush(rows,N,M,tufts,seed,tint,tag){',
   'function plush(rows,N,M,tufts,seed,tint,tag){N=Math.ceil(N*.72);M=Math.ceil(M*.72);tufts=Math.ceil(tufts*.52)']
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
 return source
}
