import * as T from 'three'
import {mirrorScale} from './renderProfile.js'

// Conservative 6 m patches of the *indexed* surface. The lake geometry's
// original vertex grid also spans dry land, so its bounding box is too broad.
function waterPatches(geometry,y) {
  const pos=geometry.attributes.position, patches=new Map();
  for(const i of geometry.index.array){
    const x=6*Math.floor(pos.getX(i)/6),z=6*Math.floor(pos.getZ(i)/6);
    const key=x*512+z;
    if(!patches.has(key)){
      // Each vertex belongs to cells reaching one metre on either side.
      patches.set(key,new T.Box3(new T.Vector3(x-1,y,z-1),new T.Vector3(x+6,y,z+6)));
    }
  }
  return [...patches.values()];
}

// Separate horizontal planes for the valley lake and the elevated village brook.
// The camera and HDR target are only created on the first high-quality draw.
export function makeReflection(lake,u,pool=false) {
  const patches=pool?null:waterPatches(lake.geometry,u.planeY?.value??0);
  const mirror=new T.PerspectiveCamera(),size=new T.Vector2(),normal=new T.Vector3(0,1,0);
  const look=new T.Vector3(),worldToClip=new T.Matrix4(),frustum=new T.Frustum();
  const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType, colorSpace:T.LinearSRGBColorSpace, depthBuffer:true,
    generateMipmaps:false, minFilter:T.LinearFilter,magFilter:T.LinearFilter
  });
  target.texture.name='Mirror Lake / reflected radiance';
  target.scissorTest=!pool;
  if(pool)target.texture.name='Shower / reflected radiance';
  mirror.name='Mirror Lake / reflected camera';
  lake.geometry?.addEventListener('dispose',()=>target.dispose());

  // Crop the frustum to visible water, preserving an integer pixel grid on the
  // full texture. This avoids drawing most foliage and sky outside the mirror.
  function crop(width,height) {
    let left=1,right=0,bottom=1,top=0;
    const vp=u.mirrorVP.value;
    visible: for(const box of patches){
      if(!frustum.intersectsBox(box))continue;
      for(let i=0;i<4;i++){
        corner.set(i&1?box.min.x:box.max.x,box.min.y,i&2?box.min.z:box.max.z,1).applyMatrix4(vp);
        if(corner.w<.01){
          left=bottom=0;right=top=1;break visible;
        }
        const x=corner.x*.5/corner.w+.5,y=corner.y*.5/corner.w+.5;
        left=Math.min(left,x);right=Math.max(right,x);
        bottom=Math.min(bottom,y);top=Math.max(top,y);
      }
    }
    if(left>=right||bottom>=top)return false;
    // Guard pixels for ripple offsets, the reconstruction filter and rounding.
    const low=(p,n)=>Math.max(0,Math.floor((p*n-.034*n-3)/8)*8);
    const high=(p,n)=>Math.min(n,Math.ceil((p*n+.034*n+3)/8)*8);
    const x0=low(left,width),y0=low(bottom,height),x1=high(right,width),y1=high(top,height);
    const w=x1-x0,h=y1-y0;
    if(w<=0||h<=0)return false;
    const p=mirror.projectionMatrix.elements;
    p[0]*=width/w;p[8]=(p[8]*width+x0+x1-width)/w;
    p[5]*=height/h;p[9]=(p[9]*height+y0+y1-height)/h;
    target.setSize(width,height);
    target.viewport.set(x0,y0,w,h);target.scissor.copy(target.viewport);
    return true;
  }

  function prepare(renderer,camera,profile) {
    camera.updateWorldMatrix(true,false);
    mirror.position.setFromMatrixPosition(camera.matrixWorld);
    const y=u.planeY?.value??0;
    if(mirror.position.y<y+.045)return false;
    mirror.position.y=2*y-mirror.position.y;
    mirror.up.setFromMatrixColumn(camera.matrixWorld,1).reflect(normal);
    look.setFromMatrixColumn(camera.matrixWorld,2).reflect(normal).negate().add(mirror.position);
    mirror.lookAt(look);
    mirror.near=camera.near;mirror.far=camera.far;mirror.layers.mask=camera.layers.mask;
    mirror.updateMatrixWorld();
    const projection=mirror.projectionMatrix.copy(camera.projectionMatrix);
    u.mirrorVP.value.multiplyMatrices(projection,mirror.matrixWorldInverse);
    worldToClip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(worldToClip);
    renderer.getDrawingBufferSize(size);
    const scale=mirrorScale(profile,pool,size.x,size.y);
    if(!scale)return false;
    if(pool){
      const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
      target.setSize(w,h);
      // Only the measurement route supplies a test window. Leave the
      // full pass intact on devices without a repeatable timing gain.
      target.scissorTest=!!u.testWindow;
      if(u.testWindow&&!u.testWindow(frustum,u.mirrorVP.value,y,w,h,target.scissor,corner))return false;
    }else if(!crop(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale))))return false;

    // Oblique near plane just under the surface. The opposite far corner
    // stays fixed, so neither submerged objects nor the lake bed reflect.
    plane.set(normal,.017-y).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const inv=mirror.projectionMatrixInverse.copy(projection).invert();
    corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(inv);
    const factor=clip.dot(corner);
    if(factor<1e-5)return false;
    clip.multiplyScalar(2/factor);
    const p=projection.elements;
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
    inv.copy(projection).invert();
    u.mirrorPixel.value.set(1/target.width,1/target.height);
    return true;
  }

  let drawing=false;
  return function renderMirror(renderer,scene,camera,profile=false) {
    if(drawing||!lake.visible||!prepare(renderer,camera,profile))return;
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    const shadows=renderer.shadowMap,auto=shadows.autoUpdate,dirty=shadows.needsUpdate,xr=renderer.xr.enabled;
    drawing=true;lake.visible=false;
    try{
      shadows.autoUpdate=false;shadows.needsUpdate=false;renderer.xr.enabled=false;
      renderer.setRenderTarget(target);
      renderer.state.buffers.depth.setMask(true);
      if(!renderer.autoClear)renderer.clear();
      scene.userData.mirrorMeadow?.(true)
      renderer.render(scene,mirror);
      u.mirrorMap.value=target.texture;u.mirrorOn.value=1;
    }finally{
      scene.userData.mirrorMeadow?.(false)
      renderer.xr.enabled=xr;shadows.autoUpdate=auto;shadows.needsUpdate=dirty;
      lake.visible=true;drawing=false;
      renderer.setRenderTarget(previous,face,level);
    }
  }
}
