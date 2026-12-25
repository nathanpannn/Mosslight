import * as T from 'three'
// Keep a small pool of rings in world space so ripples stay behind a moving hull.
export function wake(scene,color,size=1,y=.048){
 const shape=new T.RingGeometry(.94,1,34),pool=Array.from({length:10},()=>{
  const ring=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}))
  ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring)
  return {ring,life:0}
 })
 let clock=0,n=0,lastX,lastZ
 return (dt,p,moving=true,active=true)=>{
  if(!active){for(const q of pool){q.life=0;q.ring.visible=false}return}
  if(lastX===undefined||Math.hypot(p.x-lastX,p.z-lastZ)>4)for(const q of pool)q.life=0
  lastX=p.x;lastZ=p.z;clock-=dt
  if(clock<=0){
   const q=pool[n++%pool.length];q.life=1;q.ring.position.set(p.x,y,p.z);clock=moving?.14:.72
  }
  for(const q of pool){
   q.life-=dt*.78;q.ring.visible=q.life>0
   if(q.life>0){q.ring.scale.setScalar(size*(2.23-1.43*q.life));q.ring.material.opacity=q.life*.8}
  }
 }
}

// Flat water with moving light bands and small view-dependent glints. Keep it
// separate from the valley's outdoor snow shader and the expensive brook mirror.
export function shallows(world,color,marsh){
 const time={value:0}
 const mat=new T.MeshStandardMaterial({color,roughness:marsh?.33:.23,metalness:.08})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.waterClock=time
  shader.vertexShader='varying vec2 surfacePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   surfacePos=position.xy;
  `)
  shader.fragmentShader='varying vec2 surfacePos; uniform float waterClock;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 s=surfacePos;
   float t=waterClock*.52;
   float a=sin(s.x*1.71+s.y*.73+t)+.78*cos(s.y*2.76-t*1.6);
   float b=sin(4.*s.y+a*1.4+t)+.64*cos(s.x*3.2+s.y*1.27+t*.73);
   normal=normalize(normal+vec3(.038*a,.047*b,0.));
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   diffuseColor.rgb*=.94+.079*b+.044*a;
   diffuseColor.rgb+=vec3(.32,.78,.84)*(.15*smoothstep(1.32,1.64,b)+.36*edge*edge);
  `)
 }
 const plane=new T.Mesh(new T.PlaneGeometry(82,82),mat)
 plane.position.y=-.024;plane.rotation.x=-Math.PI/2;world.add(plane)
 return u=>time.value=u
}
