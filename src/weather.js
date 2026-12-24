import {clamp,ease} from './land.js'

export function cycle(g){
 g.weather=(g.weather+1)%3
 if(!g.weather)g.weatherTime=0
 g.message(['Weather   ·   Automatic','Weather   ·   Rain','Weather   ·   Clear skies'][g.weather])
}
export function evolve(g,dt){
 g.weatherTime=(g.weatherTime+dt)%188
 const t=g.weatherTime,forced=g.weather===1,auto=g.weather===0
 const rain=forced?1:auto?ease(54,66,t)*ease(110,101,t)*(.85+.15*Math.sin(t*.492)):0
 const shade=forced?1:auto?ease(43,61,t)*ease(124,98,t):0
 const step=(v,target,rate)=>v+clamp(target-v,-dt*rate,dt*rate)
 g.cloud=step(g.cloud,shade,auto?.12:.45)
 g.rain=step(g.rain,rain,auto?.19:.61)
 // Water accumulates gradually, then evaporates even after the rain has stopped.
 g.wet=clamp(g.wet+dt*(g.rain*(forced?.25:.089)-(1-g.rain)*(auto?.033:.082)),0,1)
}

// A rain film darkens the ground and tightens the highlight on exposed
// timber and stone. Keep material-specific shaders and cache keys intact.
export function wetSurfaces(scene){
 const damp={value:0},seen=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m))return
  seen.add(m)
  const before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-weather-v2'
  m.onBeforeCompile=function(s,r){
   before.call(this,s,r)
   s.uniforms.rainFilm=damp
   s.fragmentShader='uniform float rainFilm;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float film=rainFilm;
    #ifndef FLAT_SHADED
      film*=.22+.78*max(0.,(vec4(normalize(vNormal),0.)*viewMatrix).y);
    #endif
    roughnessFactor=mix(roughnessFactor,min(.235,roughnessFactor),film);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.71,.77),film);
   `)
  }
 })
 return g=>{damp.value=Math.max(g.wet,g.rain*.65)}
}
