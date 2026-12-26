import * as T from 'three'
import {beacons,distance} from './land.js'

// Draw only the task silhouette to a small offscreen mask. The outline is
// composited after the scene, so it doesn't tint reflections, photos or shadows.
export function makeTaskGlow(renderer,g,party,magic,garden,hero){
 const mask=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const stage=new T.Scene(),solid=new T.MeshBasicMaterial({color:0xff0000,side:T.DoubleSide,depthTest:false,depthWrite:false})
 stage.background=new T.Color(0)
 // The second mask channel protects the player's silhouette when the
 // highlighted object sits directly behind their coat.
 const cover=new T.MeshBasicMaterial({color:0x00ff00,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false})
 const coat=[]
 hero.root.traverse(o=>{
  if(!o.isMesh||!o.material.map)return
  const proxy=new T.Mesh(o.geometry,cover)
  proxy.matrixAutoUpdate=false;stage.add(proxy);coat.push({o,proxy})
 })
 const panel=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={maskTex:{value:mask.texture},stride:{value:new T.Vector2()},strength:{value:1}}
 const glow=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 tc;
   void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D maskTex;
   uniform vec2 stride;
   uniform float strength;
   varying vec2 tc;
   void main(){
    vec2 marks=texture2D(maskTex,tc).rg;
    float fill=marks.r;
    if(marks.g>.05)discard;
    float line=0.,nearGlow=0.,farGlow=0.;
    for(int i=0;i<8;i++){
     float theta=0.78539816*float(i);
     vec2 delta=vec2(cos(theta),sin(theta))*stride;
     line=max(line,texture2D(maskTex,tc+delta*2.05).r);
     nearGlow+=texture2D(maskTex,tc+delta*4.2).r;
     farGlow+=texture2D(maskTex,tc+delta*8.).r;
    }
    float edge=clamp(line-fill,0.,1.);
    float halo=(nearGlow*.098+farGlow*.052)*(1.-fill);
    float a=clamp(edge+halo+fill*.058,0.,1.)*strength;
    gl_FragColor=vec4(mix(vec3(1.,.62,.035),vec3(1.,.96,.55),edge),a);
   }`
 })
 panel.add(new T.Mesh(new T.PlaneGeometry(2,2),glow))
 const doorway=new T.Mesh(new T.BoxGeometry(4.25,3.68,.06),solid)
 doorway.position.set(73,g.terrain.height(73,22)+2.14,26.93)
 const exit=new T.Mesh(new T.BoxGeometry(3,3.25,.05),solid)
 exit.position.set(0,1.62,11.65)
 const plot=new T.Mesh(new T.CylinderGeometry(1.62,1.62,.07,40),solid)
 const proxies=[]
 function targetObject(){
  if(g.free||g.rest||g.panel||g.greeting||g.groupPhoto>0||g.farm.placing||
    (!g.journal.enabled&&!g.farm.pin&&!g.journal.override))return
  const q=g.journal.destination()
  if(!q||distance(g.p,q)>45)return
  if(g.inside){
   const game=g.home.game
   if(game.state==='seek'){
    if(game.clue<=0||q.level!==g.home.level)return
    return party.friends[game.targets.indexOf(q)]?.root
   }
   if(q.z===11.55&&g.home.level===0)return exit
   return
  }
  if(q.tree&&q.felled)return q.stump
  if(q.root)return q.root
  if(garden.models.has(q))return garden.models.get(q).group
  const spirit=beacons.indexOf(q)
  if(spirit!==-1)return magic.shrine[spirit].g
  const acorn=g.acorns.indexOf(q)
  if(acorn!==-1)return party.fruit[acorn]
  for(const friend of party.friends)if(q===friend.root.position)return friend.root
  if(q.x===73&&q.z===29.6)return doorway
  if(q.x===-10&&q.z<-100)return party.giant.root
  if(g.farm.task==='plot'&&!g.farm.blocked(q)){
   plot.position.set(q.x,g.terrain.floor(q.x,q.z)+.095,q.z)
   return plot
  }
 }
 let last=null
 function draw(camera,w,h){
  const root=targetObject()
  last=root||null
  if(!root||root.visible===false)return
  root.updateWorldMatrix(true,true)
  let n=0
  root.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh)return
   if(!proxies[n]){
    const proxy=new T.Mesh(o.geometry,solid)
    proxy.matrixAutoUpdate=false
    stage.add(proxy);proxies.push(proxy)
   }
   const proxy=proxies[n++]
   proxy.visible=true;proxy.geometry=o.geometry
   proxy.matrix.copy(o.matrixWorld);proxy.matrixWorldNeedsUpdate=true
  })
  for(let j=n;j<proxies.length;j++)proxies[j].visible=false
  if(!n)return
  const q=g.journal.destination()
  const behind=(q.x-g.p.x)*(camera.position.x-g.p.x)+(q.z-g.p.z)*(camera.position.z-g.p.z)<0
  for(const {o,proxy} of coat){
   proxy.visible=behind&&g.arm>3.1&&!(g.inside&&g.home.first)
   if(proxy.visible){proxy.matrix.copy(o.matrixWorld);proxy.matrixWorldNeedsUpdate=true}
  }
  const res=Math.min(1,960/w,680/h)
  mask.setSize(Math.ceil(w*res),Math.ceil(h*res))
  const px=Math.max(1.3,Math.min(w/1100,h/600))
  uniforms.stride.value.set(px/w,px/h)
  uniforms.strength.value=.89+.105*Math.sin(g.time*3.1)
  if(g.valley?.peopleKeys?.includes(q.key))uniforms.strength.value*=.29+.71*T.MathUtils.smoothstep(distance(g.p,q),2,6)
  const clear=renderer.autoClear
  renderer.setRenderTarget(mask);renderer.render(stage,camera)
  renderer.setRenderTarget(null);renderer.autoClear=false
  renderer.render(panel,ortho);renderer.autoClear=clear
 }
 return {draw,get target(){return last}}
}
