import * as T from 'three'

// The moving 72 m shadow box resolves individual leaves. A second, cached
// orthographic light view keeps terrain and tree shadows on distant slopes.
export function horizon(scene){
 const world=new T.Scene(),sunCam=new T.OrthographicCamera(-214,214,214,-214,1,520)
 const atlas=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048)})
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
 const uniforms={wideDepth:{value:atlas.depthTexture},wideMatrix:{value:new T.Matrix4()},wideOn:{value:0}}
 scene.userData.horizon=uniforms
 const linked=[]
 let cached='',ready=false,nextRefresh=0
 const axis=new T.Vector3(),printed=new T.Vector3()
 function proxy(source,geo=source.geometry,tree=null){
  const shadow=new T.Mesh(geo,depth);shadow.matrixAutoUpdate=false
  world.add(shadow)
  source.updateWorldMatrix(true,false);shadow.matrix.copy(source.matrixWorld)
  if(tree)linked.push({tree,shadow})
 }
 function build(trees){
  // Skip the moving actors, blades and foliage tiles. Low detail canopies
  // have the same anchors as their close-up counterparts.
  for(const child of scene.children){
   if(child.name==='Valley floor'||child.name==='Boundary cedars'||child.name.startsWith('Acorn Pass •')||
      ['Clover Mill','Orchard House','Moss Circle','Blossom Gate','Sky Observatory','Trail lanterns'].includes(child.name))
    child.traverse(o=>{if(o.isMesh&&o.castShadow&&!o.isInstancedMesh)proxy(o)})
  }
  for(const tree of trees)proxy(tree.mesh,tree.geometry[1],tree)
  ready=true
 }
 function update(renderer,light,g,trees){
  uniforms.wideOn.value=g.options.quality==='performance'?0:1
  if(!uniforms.wideOn.value)return
  if(!ready)build(trees)
  const key=[g.mode,g.options.season,...trees.filter(t=>t.felled).map(t=>t.id)].join('/')
  // The first tick after a time switch still uses the previous sun angle.
  // Refresh after it moves, with a short cooldown during the transition.
  axis.subVectors(light.position,light.target.position).normalize()
  const now=g.time||0
  if(cached===key&&(axis.distanceToSquared(printed)<.000004||now<nextRefresh))return
  const center=new T.Vector3(0,16,0)
  sunCam.position.subVectors(light.position,light.target.position).normalize().multiplyScalar(256).add(center)
  sunCam.lookAt(center);sunCam.updateMatrixWorld()
  uniforms.wideMatrix.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)
  for(const {shadow,tree} of linked)shadow.visible=!tree.felled
  const target=renderer.getRenderTarget()
  renderer.setRenderTarget(atlas);renderer.render(world,sunCam);renderer.setRenderTarget(target)
  cached=key;printed.copy(axis);nextRefresh=now+.53
 }
 update.invalidate=()=>{cached=''}
 return update
}
export const longShadows=`
 uniform mat4 wideMatrix;
 uniform sampler2D wideDepth;
 uniform float wideOn;
 float wideShadow(vec3 point){
  vec3 p=(wideMatrix*vec4(point,1.)).xyz*.5+.5;
  float lit=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 uv=p.xy+vec2(float(i),float(j))*.00056;
   lit+=step(texture2D(wideDepth,uv).x,p.z-.00131);
  }
  return lit/9.;
 }
`
