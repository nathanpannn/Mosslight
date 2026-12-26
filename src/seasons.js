import * as T from 'three'
import {rng} from './land.js'

// World-space tiles wrap only beyond the visible radius. Turning or stopping
// the camera leaves the trajectories of individual flakes and petals intact.
export function seasonalAir(scene){
 const r=rng(98221),max=5100
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:3*max},()=>r()),3))
 const u={illustration:scene.userData.illustration||{value:0},calendar:scene.userData.calendar,clock:{value:0},drift:{value:0},viewport:{value:720},light:{value:new T.Color()}}
 const dust=new T.Points(geo,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float calendar,clock,drift,viewport,illustration;
   uniform vec3 light;
   varying vec4 pigment;
   varying vec2 spin;
   void main(){
    bool winter=calendar==2.,spring=calendar==3.;
    float j=position.z*31.+position.x*13.;
    float sway=clock*(.73+position.y*.23)+j;
    float drop=winter?1.47+.61*position.x:spring?.58+.31*position.y:-.14;
    vec3 shift=vec3(drift+.8*sin(sway),-drop*clock+.21*cos(1.3*sway),clock*.28+.49*sin(sway*.89));
    shift+=illustration*vec3(.55*sin(.92*clock+j),.19*sin(sway*1.64),.21*cos(sway*.61));
    vec3 span=vec3(46.,24.,46.);
    vec3 delta=mod(position*span+shift-cameraPosition+span*.5,span)-span*.5;
    float d=length(delta);
    float fade=smoothstep(1.8,4.8,d)*(1.-smoothstep(13.,22.,d))*(1.-smoothstep(9.,11.9,abs(delta.y)));
    vec4 v=viewMatrix*vec4(cameraPosition+delta,1.);
    gl_Position=projectionMatrix*v;
    float scale=(.55+.58*position.x)*(winter?.054:spring?.126:.039);
    gl_PointSize=clamp(scale*viewport*projectionMatrix[1][1]*.5/max(.4,-v.z),1.,21.);
    vec3 tint=winter?vec3(1.44,1.65,1.89):spring?mix(vec3(1.72,.34,.57),vec3(1.86,1.08,1.16),position.y):vec3(2.33,1.74,.51);
    pigment=vec4(tint*light,fade*(winter?.88:spring?.95:.39+.26*sin(2.*sway)));
    spin=vec2(cos(sway),sin(sway));
   }`,
  fragmentShader:`
   uniform float calendar;
   varying vec4 pigment;
   varying vec2 spin;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float a=1.-smoothstep(.17,1.,length(q));
    vec3 dye=pigment.rgb;
    if(calendar==3.){
     vec2 v=mat2(spin.x,spin.y,-spin.y,spin.x)*q;
     v.x/= .36+.43*abs(spin.y);
     v.y+=.23*abs(v.x);
     a=1.-smoothstep(.62,1.,length(v));
     dye*=.84+.22*v.x;
    }
    gl_FragColor=vec4(dye,a*pigment.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 const resolution=new T.Vector2()
 dust.onBeforeRender=renderer=>{u.viewport.value=renderer.getDrawingBufferSize(resolution).y}
 dust.name='Snow, blossom petals and pollen';dust.frustumCulled=false;dust.renderOrder=5
 scene.add(dust)
 return {update(g,dt){
  const s=g.options.season
  const count=s===2?(g.weather===2?0:1350+Math.floor(3750*g.rain)):s===3?640:s===1?380:0
  dust.visible=count>0;geo.setDrawRange(0,g.options.quality==='performance'?Math.floor(count*.5):count)
  u.clock.value=g.time
  u.drift.value=(u.drift.value+dt*(.63+.92*g.rain))%46
  u.light.value.setHex([0xffffff,0xffdad0,0x9faee4][g.mode]).multiplyScalar(1-.33*g.cloud)
 }}
}
