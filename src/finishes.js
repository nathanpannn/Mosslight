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

// Shared by opaque and camera-faded batches. Colours remain free for dyes.
const finishes=Object.freeze({matte:0,wood:1,cloth:2,stone:3,brass:4,glass:5,glaze:6,paper:7,water:8,soil:9,unassigned:10})
export function joinery(grains,clear=false,interior=false){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,transparent:clear,opacity:clear?.032:1,depthWrite:!clear})
 mat.userData.finishes=finishes
 const finishMode={value:0},damp={value:0},night={value:0},snow={value:0}
 mat.userData.dusk=night
 if(interior)mat.defines.COTTAGE_ROOM=1
 mat.userData.update=g=>{
  finishMode.value=g.options.quality==='anime'?2:g.options.quality==='ultra'?1:0
  damp.value=Math.max(g.wet,g.rain*.6)
  night.value=g.twilight??[.065,.66,1][g.mode]
  snow.value=g.options.season===2?1:0
 }
 mat.customProgramCacheKey=()=> 'valley-joinery'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{finishMode,grainWood:{value:grains},rainCoat:damp,lamplight:night,frost:snow})
  const common='varying vec3 timber;\n'
  s.vertexShader='attribute vec3 stock;\n'+common+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    timber=stock;
  `)
  s.fragmentShader=common+reliefNormal+'uniform sampler2D grainWood; uniform float rainCoat,lamplight,frost,finishMode;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvWood=timber.xy;
    float kind=floor(timber.z+.5);
    float pane=float(kind==5.),metal=float(kind==4.),cloth=float(kind==2.);
    float luminous=pane+float(kind==7.);
    vec3 grain=texture2D(grainWood,uvWood*(kind==1.?vec2(.031,.135):vec2(.19))).rgb;
    #ifdef WALKING_HOUSE
     // Rain-washed highlights and oxide flecks only on the plate stock.
     if(metal>.5){
      vec3 wash=texture2D(grainWood,uvWood*vec2(.63,.071)+.14*grain.bg).rgb;
      float w=1.-smoothstep(17.,51.,vViewPosition.z);
      float oxide=smoothstep(.57,.81,.41*grain.r+.59*wash.g);
      diffuseColor.rgb*=1.+w*(.87*(wash.r-.5)+vec3(-.39,.093,.18)*oxide);
      grain.b=mix(grain.b,wash.b,.65*w);
     }
    #endif
    float slat=uvWood.y*63.+grain.r*23.+grain.g*4.;
    float cut=pow(.5+.5*cos(slat),5.)*(1.-smoothstep(1.35,3.1,fwidth(slat)));
    vec2 threads=uvWood*vec2(128.,143.);
    vec2 yarn=cos(threads)*(1.-smoothstep(vec2(1.),vec2(3.1),fwidth(threads)));
    float ridges=(grain.b-.5)*.18;
    if(kind==1.)ridges+=(grain.r-.5)*.58+.045-cut*.245;
    if(kind==2.)ridges+=.059*(yarn.x+yarn.y)+.043*yarn.x*yarn.y;
    if(kind==3.)ridges+=(grain.g-.5)*.62+(grain.b-.5)*.49-.12*smoothstep(.72,.87,grain.r);
    if(kind>=4.)ridges*=.36;
    if(kind==8.)ridges=.042*sin(uvWood.x*21.+grain.r*9.)+.045*(grain.g-.5);
    if(kind==9.)ridges=.42*(grain.b-.5)+.19*(grain.g-.5);
    float wear=1.-smoothstep(12.,34.,vViewPosition.z);
    if(finishMode>1.5){
     // Broad pigment bands follow the same local grain as the unpainted surface.
     float wash=smoothstep(.36,.62,grain.r*.58+grain.g*.42);
     vec3 hue=mix(vec3(.81,.87,1.06),vec3(1.09,1.02,.86),wash);
     diffuseColor.rgb*=mix(vec3(1.),hue,.85*(1.-luminous));
     ridges*=.34;
    }else if(finishMode>.5){
     float pit=smoothstep(.59,.79,grain.r+.27*(grain.b-.5));
     if(kind==3.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.27,.106),pit*wear*.39);
     if(kind==1.)ridges+=.086*(grain.b-.5)-.075*pit;
     if(kind==2.)ridges+=.05*yarn.y;
     ridges*=1.19;
    }
    diffuseColor.rgb*=1.+ridges*wear;
    float reliefHeight=ridges*(kind==3.?.031:cloth>.5?.005:.014)*wear;
    diffuseColor.rgb*=mix(1.,.49,luminous);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=reliefNormal(vViewPosition,normal,reliefHeight);
    float slope=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);
    float wetting=rainCoat*(.24+.76*slope);
    if(finishMode>.5)wetting*=mix(.57,1.,smoothstep(.18,.66,grain.r+.14*grain.b));
    if(metal>.5&&finishMode==1.)diffuseColor.rgb+=vec3(.059,.032,.011)*wear*(1.-grain.g);
    diffuseColor.rgb*=1.-wetting*.26;
    float pond=float(kind==8.);
    float polish=metal+pane+float(kind==6.)+pond;
    roughnessFactor=mix(.82+.15*cloth,.28-.12*pane,polish)+ridges*.29;
    metalnessFactor=.62*metal;
    #ifdef WALKING_HOUSE
      // Streaks in the plate grain break up broad copper highlights.
      float tarnish=smoothstep(.33,.69,.66*grain.r+.22*grain.b+.12*grain.g)*wear*metal;
      diffuseColor.rgb*=1.-tarnish*vec3(.27,.16,.083);
      roughnessFactor+=.144*tarnish;
      metalnessFactor*=1.-.19*tarnish;
    #endif
    roughnessFactor=mix(roughnessFactor,min(.24,roughnessFactor),wetting);
    if(kind==9.){
      diffuseColor.rgb*=1.-.32*rainCoat;
      roughnessFactor=.96-.13*rainCoat;
    }
    if(pond>.5)roughnessFactor=.22;
    float cap=(1.-pond)*frost*smoothstep(.57,.86,slope+.25*(grain.g-.5))*(1.-luminous);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.895,1.),cap);
   `).replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float rim=pow(1.-clamp(dot(normal,eyeDir),0.,1.),4.);
    vec3 reflection=(vec4(reflect(-eyeDir,normal),0.)*viewMatrix).xyz;
    float skyBand=smoothstep(-.13,.26,reflection.y+.08*reflection.x);
    vec3 softSky=mix(vec3(.12,.083,.05),vec3(.51,.76,1.),skyBand);
    outgoingLight+=softSky*(.12+rim*.64)*(.95-.69*lamplight)*(pane+.27*polish)+pond*vec3(.18,.52,.78)*(.12+rim);
    #ifdef WALKING_HOUSE
     // Skylight on battered metal, with a restrained warm bounce from the
     // meadow. Keep the underside legible even when the sun is behind it.
     vec3 reflectedSky=mix(vec3(.25,.165,.112),vec3(.39,.48,.57),slope);
     outgoingLight+=metal*(1.-.81*lamplight)*(.72+rim*.73)*
       (reflectedSky*diffuseColor.rgb*(.76+.37*grain.g)+vec3(.009,.006,.003)*slope);
    #endif
    #ifdef COTTAGE_ROOM
     // Project light from the two rear windows across the boards and bedding.
     vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     float depth=max(0.,at.z+5.31);
     vec2 windowUV=vec2(abs(at.x-depth*.19)-3.99,at.y+.565*depth-2.91);
     vec2 cell=abs(fract(windowUV/vec2(.85,.661)+.5)-.5);
     float softness=.023+.014*depth;
     vec2 frame=smoothstep(vec2(.018),vec2(.053+softness),cell);
     float lightPatch=(1.-smoothstep(1.07,1.38,abs(windowUV.x)))*(1.-smoothstep(1.1,1.33,abs(windowUV.y)));
     float lit=lightPatch*(.24+.76*frame.x*frame.y)*slope*smoothstep(.16,1.18,depth);
     outgoingLight+=mix(vec3(1.37,.94,.43),vec3(.103,.213,.56),lamplight)*lit*(diffuseColor.rgb+.047);
     vec3 outsideTint=mix(vec3(1.68,1.41,.91),vec3(.046,.139,.367),lamplight);
     float canopy=smoothstep(.21,.86,grain.r*.46+grain.g*.58+.33*(at.y-2.8));
     outgoingLight=mix(outgoingLight,outsideTint*(.47+.63*canopy)+.072*outgoingLight,pane);
     outgoingLight+=vec3(2.3,1.08,.21)*(luminous-pane)*lamplight;
    #else
     outgoingLight+=vec3(2.9,1.23,.245)*luminous*lamplight;
    #endif
    if(kind==10.)outgoingLight=vec3(3.,0.,3.);
    #include <opaque_fragment>
   `)
 }
 return mat
}
