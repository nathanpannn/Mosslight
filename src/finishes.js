import * as T from 'three'

// Derive a small surface gradient from the same ridges that colour the material.
// The determinant accounts for mirrored faces and grazing views.
export const reliefNormal=`
 vec3 reliefNormal(vec3 viewPos,vec3 n,float height){
   vec3 px=dFdx(-viewPos),py=dFdy(-viewPos);
   vec3 a=cross(py,n),b=cross(n,px);
   float det=dot(px,a);
   vec3 offset=(a*dFdx(height)+b*dFdy(height))*sign(det)/max(abs(det),1.e-8);
   return normalize(n-offset/(1.+length(offset)));
 }
`

// Painted timbers, hammered metal and plaster share a single material in the
// village. Only the panes and lantern paper have overbright vertex colours.
export function joinery(grains,clear=false){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,transparent:clear,opacity:clear?.032:1,depthWrite:!clear})
 const damp={value:0},night={value:0},snow={value:0}
 mat.userData.update=g=>{
  damp.value=Math.max(g.wet,g.rain*.6)
  night.value=[.065,.66,1][g.mode]
  snow.value=g.options.season===2?1:0
 }
 mat.customProgramCacheKey=()=> 'valley-joinery'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grainWood:{value:grains},rainCoat:damp,lamplight:night,frost:snow})
  const common='varying vec3 woodPos; varying float luminous;\n'
  s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    woodPos=position;
    luminous=step(1.35,color.r);
  `)
  s.fragmentShader=common+reliefNormal+'uniform sampler2D grainWood; uniform float rainCoat,lamplight,frost;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 P=woodPos;
    vec2 uvWood=vec2(P.x+.823*P.z,P.y-.22*P.z);
    vec3 grain=texture2D(grainWood,uvWood*vec2(.079,.027)).rgb;
    float slat=uvWood.x*86.+P.y*1.25+grain.r*45.+grain.g*6.1;
    float wood=step(diffuseColor.g*1.24,diffuseColor.r)*(1.-luminous);
    float cut=pow(.5+.5*cos(slat),5.)*(1.-smoothstep(1.35,3.1,fwidth(slat)));
    float ridges=mix((grain.b-.5)*.32,(grain.r-.5)*.52+(grain.b-.5)*.09+.041-cut*.19,wood);
    float wear=1.-smoothstep(12.,34.,vViewPosition.z);
    diffuseColor.rgb*=1.+ridges*wear;
    float reliefHeight=ridges*.018*wear;
    diffuseColor.rgb*=mix(1.,.49,luminous);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=reliefNormal(vViewPosition,normal,reliefHeight);
    float slope=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);
    float wetting=rainCoat*(.24+.76*slope);
    diffuseColor.rgb*=1.-wetting*.26;
    roughnessFactor=mix(roughnessFactor,.27,max(wetting,luminous));
    float cap=frost*smoothstep(.57,.86,slope+.25*(grain.g-.5))*(1.-luminous);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.895,1.),cap);
   `).replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(2.9,1.23,.245)*luminous*lamplight;
    #include <opaque_fragment>
   `)
 }
 return mat
}
