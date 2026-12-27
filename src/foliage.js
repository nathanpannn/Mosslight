import {bridges,beacons} from './land.js'
import {inClearing,villageOrigin} from './villageMap.js'
import {registerMaps} from './detail.js'
import {address,finishRows} from './relief.js'
import {reliefNormal} from './finishes.js'
import * as T from 'three';

const TAU = Math.PI * 2, { sin, cos, sqrt, max, min } = Math;
const clamp = x => max(0, min(1, x));
const mix = (a,b,t) => a+(b-a)*t;
function smooth(x) { const t=clamp(x); return t*t*(3-2*t) }
function random(seed) {
  let n=seed|0;
  return () => ((n = (Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
const noiseTable = Float32Array.from({length:65536}, random(732717));
function noise(x,z){
  const i=Math.floor(x), j=Math.floor(z), a=smooth(x-i), b=smooth(z-j);
  const u=i&255, v=(i+1)&255, k=(j&255)<<8, l=((j+1)&255)<<8;
  return mix(mix(noiseTable[k+u],noiseTable[k+v],a),mix(noiseTable[l+u],noiseTable[l+v],a),b);
}
const rgb = c => new T.Color(c);
const tint = (c, f) => c.clone().multiplyScalar(f);

// One indexed vertex stream per plant. The two extra channels are branch flexibility
// and petal pigment. Normals follow the canopy volume, even at an individual leaf.
function builder(){
  const pos=[], normals=[], colors=[], controls=[], frond=[], wood=[], indices=[];
  function v(x,y,z,nx,ny,nz,c,bend=0,petal=0,u=0,w=0,along=0,arc=0,leafId=0) {
    const k=pos.length/3, n=1/sqrt(nx*nx+ny*ny+nz*nz);
    pos.push(x,y,z); normals.push(nx*n,ny*n,nz*n); colors.push(c.r,c.g,c.b);controls.push(bend,petal);
    frond.push(u,w);wood.push(along,arc,leafId);
    return k;
  }
  const triangle=(a,b,c)=>indices.push(a,b,c);
  function quad(a,b,c,d) { indices.push(a,b,c,a,c,d) }
  function finish(){
    const g=new T.BufferGeometry();
    for(const [key,arr,n] of [['position',pos,3],['normal',normals,3],['color',colors,3],['uv',controls,2]]){
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
    }
    if(frond.some(t=>t!==0))g.setAttribute('uv1',new T.Float32BufferAttribute(frond,2));
    else g.setAttribute('uv1',new T.BufferAttribute(new Uint8Array(frond.length),2,true));
    if(wood.some(t=>t!==0))g.setAttribute('branch',new T.Float32BufferAttribute(wood,3));
    g.setIndex(indices); g.computeBoundingSphere();
    return g;
  }
  return {v,triangle,quad,finish};
}
export {builder as plantGeometry};

// Small offshoots have holes between the leaves, a midrib and two planes of
// colour on each blade. Reserve the lower left texel for solid trunk surfaces.
const sprays=new Map()
export function leafSprayMap(n,cache){return finishRows(sprayRows(n,cache))}
function* sprayRows(n=256,cache=sprays){
  if(cache.has(n))return cache.get(n)
  const scale=n/256,px=new Uint8Array(n*n*4),r=random(1913);
  function stroke(x,z,dx,dz,width,value,leaf){
    x*=scale;z*=scale;dx*=scale;dz*=scale;width*=scale;
    const len=Math.hypot(dx,dz),c=dx/len,s=dz/len;
    const lo=Math.floor(min(x,x+dx)-width-2),hi=Math.ceil(max(x,x+dx)+width+2);
    const start=Math.floor(min(z,z+dz)-width-2),end=Math.ceil(max(z,z+dz)+width+2);
    for(let j=max(0,start);j<min(n,end);j++)for(let i=max(0,lo);i<min(n,hi);i++){
      const u=((i-x)*c+(j-z)*s)/len;
      if(u<0||u>1)continue;
      const v=((j-z)*c-(i-x)*s)/width+.16*sin(u*6.28);
      const edge=leaf?Math.pow(sin(u*Math.PI),.82)*(1.09-.21*u+.037*cos(u*39)):1-.58*u;
      if(Math.abs(v)>edge)continue;
      const k=4*(i+j*n);
      const vein=smooth(1-Math.abs(v)*17)*.19;
      const hue=leaf?(.73+.29*u+.073*(v>0?1:-1)+vein-.091*v*v):.69;
      px[k]=min(255,value*hue*(.91+.14*u));px[k+1]=min(255,value*hue);
      px[k+2]=min(255,value*hue*(1.16-.33*u));px[k+3]=255;
    }
  }
  stroke(128,0,3,214,3.2,195,false);
  for(let j=0;j<6;j++)for(let sign of [-1,1]){
    yield
    const x=128+j*.47,y=23+j*29+(sign>0?12:0);
    const extent=(.76+.23*r())*(1-j*.069),dx=(78+r()*26)*sign*extent,dz=23+r()*32;
    stroke(x,y,dx*.72,dz*.72,2,187,false);
    stroke(x+dx*.26,y+dz*.26,dx*.89,dz*.71,16*extent,189+69*r(),true);
    stroke(x+dx*.15,y+dz*.15,dx*.22,54,13*extent,188+63*r(),true);
  }
  stroke(129,177,7,76,18,247,true);
  // Give mipmaps the same colour at open edges, avoiding dark seams in backlight.
  for(let k=0;k<px.length;k+=4)if(px[k+3]===0){
    px[k]=176;px[k+1]=191;px[k+2]=169;
  }
  for(let j=0;j<2*scale;j++)for(let i=0;i<2*scale;i++)px.fill(255,(i+j*n)*4,(i+j*n)*4+4);
  const sprayMap=new T.DataTexture(px,n,n,T.RGBAFormat);
  sprayMap.magFilter=T.LinearFilter;sprayMap.minFilter=T.LinearMipmapLinearFilter;
  sprayMap.channel=1;sprayMap.generateMipmaps=true;sprayMap.needsUpdate=true;
  cache.set(n,sprayMap);sprayMap.addEventListener('dispose',()=>cache.delete(n));
  return sprayMap;
}

// Fold the springy shoot across two joints. Its normals blend with the
// supporting volume while each tip receives a separate sliver of light.
export function leafSpray(batch,x,y,z,a,length,rise,color,bend=0,lean=0){
  const ca=cos(a),sa=sin(a),w=length*.48;
  const cx=x-ca*length*.16,cz=z-sa*length*.16;
  let p,q;
  for(let i=0;i<3;i++){
    const t=i*.5,d=t*length;
    const dy=length*(rise*t+(i===1?.156:0));
    const side=k=>batch.v(cx+d*ca-sa*k*w,y+dy+k*w*lean,cz+d*sa+ca*k*w,
      ca*(.62-rise*.22)-sa*k*.44,.52+.48*t+rise*.23,sa*(.62-rise*.22)+ca*k*.44,
      tint(color,(.97+.57*t)*(.98+.097*k)),bend*(1+.088*t),1,k<0?.012:.988,t,0,0,.01+.98*Math.abs(sin(x*37+y*81+z*17)));
    const l=side(-1),r=side(1);
    if(i)batch.quad(p,q,r,l);
    p=l;q=r;
  }
}

// A wrapping, hand-dabbed pattern of overlapping leaf pairs. Both texture reads
// are object-space projections, so the paint follows a toppling canopy.
export function* foliageRows(n){
  const pattern=yield* patternRows(n)
  let complete=false
  try{
    const spray=yield* sprayRows(n)
    complete=true
    return {pattern,spray}
  }finally{if(!complete)pattern.dispose()}
}
export function leafPattern(side){return finishRows(patternRows(side))}
function* patternRows(side=256){
  const pix=new Uint8Array(side*side),r=random(773121);
  pix.fill(108);
  function dab(x,z,a,w,h,tone){
    const c=cos(a),s=sin(a),rad=Math.ceil(max(w,h)+1);
    for(let y=-rad;y<=rad;y++)for(let i=-rad;i<=rad;i++){
      const u=(i*c+y*s)/w,v=(y*c-i*s)/h;
      const q=u*u+v*v*(1+.66*Math.abs(u));
      if(q>=1)continue;
      const idx=address(x+i,z+y,side);
      pix[idx]=mix(pix[idx],tone+u*12-v*17,.88*smooth((1-q)*4));
    }
  }
  for(let i=0;i<780;i++){
    if(i%5===0)yield
    const x=r()*side,z=r()*side,a=r()*TAU;
    const light=53+r()*143,l=(i<320?2:1)*(.76+r()*.55)*side/256;
    for(let j=0;j<5;j++){
      const u=a+j*2.4;
      dab(Math.floor(x+cos(u)*l*5),Math.floor(z+sin(u)*l*5),u+.38,l*5.7,l*3.42,light+r()*27);
    }
  }
  const tex=new T.DataTexture(pix,side,side,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
function materials(autumn,calendar={value:1},illustration={value:0}){
  const time={value:0},foot={value:new T.Vector2()},tracks={value:new T.Vector4()};
  const grain={value:null},tier={value:0},target={value:new T.Vector3()},viewDepth={value:8};
  const beds=Array.from({length:14},()=>new T.Vector2(500,500))
  const lane={value:0,points:Array.from({length:13},()=>new T.Vector2(500,500))};
  const patch=(mat,grass,shadow,blooms=false)=>{
    mat.customProgramCacheKey=()=> 'meadow-4-'+grass+'-'+shadow+'-'+blooms;
    mat.onBeforeCompile=s=>{
      s.uniforms.autumn=autumn;
      s.uniforms.calendar=calendar;s.uniforms.illustration=illustration;
      s.vertexShader='uniform float calendar,illustration;\n'+s.vertexShader
      s.uniforms.beds={value:beds}
      s.vertexShader='uniform vec2 beds[14];\n'+s.vertexShader
      s.vertexShader='uniform float autumn;\n'+s.vertexShader
      if(grass){
        s.uniforms.trailOn=lane;s.uniforms.paws={value:lane.points}
        s.vertexShader='uniform float trailOn;uniform vec2 paws[13];\n'+s.vertexShader
      }
      s.uniforms.tracks=tracks;s.uniforms.windClock=time; s.uniforms.walker=foot;
      s.vertexShader='uniform vec4 tracks;uniform float windClock;uniform vec2 walker;\n'+s.vertexShader;
      // Rotate the breeze back to local space, keeping the same motion in the
      // depth pass. Plants also yield underfoot without changing the terrain.
      let wind=`
      mat4 baseMatrix = modelMatrix;
      #ifdef USE_INSTANCING
        baseMatrix = modelMatrix * instanceMatrix;
      #endif
      vec3 wpos = (baseMatrix * vec4(position,1.0)).xyz;
      vec2 offset = wpos.xz-walker;
      #ifdef USE_INSTANCING
       if((beds[0].x<450.||beds[12].x<450.)&&length(offset)<58.){
        float clearance=9.;
        for(int n=0;n<13;n++){
         vec2 gap=baseMatrix[3].xz-beds[n];
         clearance=min(clearance,dot(gap,gap));
        }
        if(clearance<4.84)transformed*=smoothstep(2.98,4.84,clearance);
       }
      #endif
      ${grass?'transformed *= .14+.86*smoothstep(1.95,3.3,length(wpos.xz-beds[13]));':''}
      ${grass&&!blooms?`
       // Wind-scoured grass on the walking house route. Keep flowers and
       // collectible silhouettes clear, and feather into the surrounding field.
       if(illustration>.5){
        vec2 patchPos=baseMatrix[3].xz;
        float mass=smoothstep(-.68,.19,sin(patchPos.x*1.62+patchPos.y*.86)+cos(patchPos.y*2.36));
        transformed.xz*=1.23;
        transformed.y*=.47+.56*mass;
       }
       vec2 pass=wpos.xz-vec2(-38.,74.);
       pass.y=max(0.,abs(pass.y)-13.);
       transformed.y*=.49+.51*smoothstep(3.9,13.2,length(pass));
      `:''}
      float windWave = sin(wpos.x*0.62 + wpos.z*0.39 - windClock*1.61);
      float windTip = sin(wpos.x*1.79 - wpos.z*0.91 - windClock*3.36);
      vec3 drift = vec3(0.081*windWave+0.021*windTip,0.003*windTip,0.032*windTip);
      if(illustration>.5 && dot(offset,offset)<2116.){
        // Shared wave fronts, with tree crowns and flowers catching different
        // eddies. The same displacement is applied to their shadow casters.
        float calm=1.-smoothstep(20.,46.,length(offset));
        float breeze=sin(dot(wpos.xz,vec2(.19,.11))-.92*windClock+.46*windTip);
        float flutter=sin(wpos.y*3.8+windClock*4.3+windWave+windTip);
        drift+=calm*vec3(.071*breeze+.017*flutter,.015*flutter,.038*breeze);
      }
      ${grass?`
      float press=1.0-smoothstep(0.34,1.19,length(offset));
      drift.xz += offset*(press*0.48);
      drift.y -= 0.29*press;
      vec2 toCamera=normalize(cameraPosition.xz-walker+vec2(.0001));
      vec2 a=baseMatrix[3].xz-tracks.xy,b=baseMatrix[3].xz-tracks.zw;
      float small=min(length(a-toCamera*clamp(dot(a,toCamera),0.,1.18)),length(b-toCamera*clamp(dot(b,toCamera),0.,1.34)));
      transformed *= .17+.83*smoothstep(.44,1.06,small);
      float fade = 1.0-smoothstep(35.0,53.0,length(baseMatrix[3].xz-walker));
      if(trailOn>.5 && length(offset)<19.){
        float gap=3.;
        for(int i=0;i<13;i++){
          vec2 nearest=baseMatrix[3].xz-paws[i];
          gap=min(gap,dot(nearest,nearest));
        }
        float cut=mix(.035,1.,smoothstep(.54,1.64,gap));
        transformed*=cut;
        drift*=cut;
      }
      transformed *= fade;
      drift *= fade;
      `:`
      // Lean exposed outer growth downwind, keeping the root and trunk fixed.
      float ridgeWind=smoothstep(6.,16.,baseMatrix[3].y)*smoothstep(2.4,6.8,position.y);
      transformed+=vec3(.32,.019,.079)*mat3(baseMatrix)*ridgeWind;
      float pressureWave=1.-smoothstep(.42,1.84,length(offset));
      drift.xz+=pressureWave*offset*(.56+.25*sin(17.*windClock+wpos.y*4.));
      drift.y-=pressureWave*.27;`}
      ${grass?(blooms?'transformed*=1.-autumn*.25;':'transformed.y*=1.+autumn*(.43+.24*windWave);transformed.xz+=vec2(.19,.09)*uv.x*autumn*(.6+.53*windWave);'):''}
      ${grass?'if(calendar==2.)transformed.y*=.37;':''}
      float scaleSq = dot(baseMatrix[1].xyz,baseMatrix[1].xyz);
      transformed += (drift * mat3(baseMatrix)) * (uv.x/max(0.001,scaleSq));
      `;
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+wind);
      if(!shadow){
        s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
        // Thin-sheet subsurface approximation. Model the optical thickness
        // of leafy tips separately from dense stems and opaque woody branches.
        const tissue='varying float leafTransmission;\n';
        s.vertexShader=tissue+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          leafTransmission=${grass?'mix(.13,1.,smoothstep(.01,.45,uv.x))*(.64+.36*uv.y)':'uv.y*(.46+.54*smoothstep(.01,.45,uv.x))'};
        `);
        s.fragmentShader=tissue+s.fragmentShader.replace('#include <opaque_fragment>',`
          #if NUM_DIR_LIGHTS > 0
           vec3 through=directionalLights[0].direction;
           vec3 eyeVector=normalize(vViewPosition);
           float wrap=clamp((.42-dot(normal,through))*.78,0.,1.);
           float forwardLobe=pow(max(0.,dot(-eyeVector,through)),4.);
           float thin=clamp(leafTransmission,0.,1.);
           vec3 transmission=exp(-vec3(.52,.77,1.38)*(1.43-thin));
           vec3 pigmentLight=sqrt(max(diffuseColor.rgb,vec3(0.)))*transmission;
           outgoingLight+=directionalLights[0].color*pigmentLight*thin*
             (.022*wrap+forwardLobe*(.039+.101*wrap));
           // Wax on rolled grass tips and leaf edges gives a narrow, coloured
           // reflection where the light skims the canopy.
           float glancing=pow(max(0.,1.-abs(dot(normal,eyeVector))),3.);
           float sheen=pow(max(0.,dot(normal,normalize(through+eyeVector+vec3(.0001)))),18.);
           outgoingLight+=thin*(.014+.046*glancing)*sheen*directionalLights[0].color;
          #endif
          #include <opaque_fragment>
        `);
        if(grass){
          s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
          #include <color_vertex>
          #ifdef USE_INSTANCING_COLOR
            vColor.rgb = color.rgb * mix(vec3(1.),instanceColor.rgb,uv.y);
            ${blooms?`
              vec3 wild=mix(vec3(.4,.155,.018),vec3(1.23,.47,.056),color.g);
              if(uv.y>.5)wild=mix(vec3(.82,.074,.015),vec3(1.18,.95,.58),smoothstep(.02,.8,instanceColor.g))*color.rgb;
              vColor.rgb=mix(vColor.rgb,wild,autumn*.82);
            `:`
              float patchTone=clamp(.63*(instanceColor.r-.56)+.32*abs(instanceMatrix[0].x),.0,1.);
              float v=clamp(color.g*1.12,0.,1.);
              vec3 straw=mix(vec3(.08,.026,.005),vec3(1.04,.467,.038),smoothstep(.10,.66,v));
              straw=mix(straw,vec3(1.62,1.14,.426),smoothstep(.58,1.,v));
              straw*=.69+.41*patchTone+.10*instanceColor.r;
              vColor.rgb=mix(vColor.rgb,straw,autumn);
            `}
            if(calendar==2.){
             float frost=smoothstep(.02,.38,uv.x);
             vColor.rgb=mix(vec3(.21,.254,.31),vec3(.82,.93,1.),.31+.65*frost);
            }else if(calendar==3.){
             vColor.rgb*=vec3(1.06,1.09,.94);
             ${blooms?'if(uv.y>.5&&instanceColor.g>.32)vColor.rgb=mix(vColor.rgb,vec3(1.25,.47,.66),.65);':''}
            }
          #endif
          `);
        }else{
          s.uniforms.leafGrain=grain;
          s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
            #include <color_vertex>
            #ifdef USE_INSTANCING
             vec2 grove=instanceMatrix[3].xz;
             float amount=autumn*.78;
            #else
             vec2 grove=modelMatrix[3].xz;
             float amount=autumn;
            #endif
            float seed=fract(sin(dot(grove,vec2(.517,7.72)))*1231.14);
            float y=clamp(dot(color.rgb,vec3(.34,.8,.22)),0.,1.);
            float gold=smoothstep(.34,.87,seed+.11*sin(dot(position,vec3(.9,1.,.36))));
            vec3 base=mix(vec3(.154,.008,.01),vec3(.273,.042,.009),gold);
            vec3 mid=mix(vec3(.9,.048,.009),vec3(1.32,.372,.015),gold);
            vec3 tip=mix(vec3(1.62,.324,.038),vec3(1.64,.978,.135),gold);
            vec3 pigment=mix(base,mid,smoothstep(.025,.46,y));
            pigment=mix(pigment,tip,smoothstep(.42,.88,y));
            pigment*=.8+.28*sin(position.y*4.8+position.x*3.7+position.z*1.2);
            if(seed<.128) pigment=vec3(.022,.12,.104)*(.63+3.25*y);
            vColor.rgb=mix(vColor.rgb,pigment,amount*uv.y);
            vColor.rgb*=1.-.39*amount*(1.-uv.y);
            if(calendar==2.){
             float mantle=smoothstep(-.03,.76,normal.y+.15*sin(position.x*1.6+position.z*2.7));
             vec3 spruce=vec3(.018,.094,.105)*(.62+1.27*y);
             vec3 snow=mix(vec3(.37,.52,.69),vec3(.89,.96,1.),smoothstep(.03,.66,y));
             vColor.rgb=mix(vColor.rgb,mix(spruce,snow,mantle),uv.y);
            }else if(calendar==3.){
             float petal=smoothstep(.03,.64,y+.087*sin(3.2*position.x+position.z*2.6));
             vec3 rose=mix(vec3(.39,.069,.129),vec3(1.26,.78,.86),petal);
             vec3 lily=mix(vec3(.09,.18,.021),vec3(.68,.97,.24),petal);
             float flowering=smoothstep(.37,.55,seed+.08*sin(position.z*4.+position.y));
             vColor.rgb=mix(vColor.rgb,mix(lily,rose,flowering),uv.y*.93);
            }
          `);
          // Keep fragments in front of the hero out of the sight line while
          // preserving the silhouette at the edges and the entire shadow.
          s.uniforms.viewDepth=viewDepth;s.uniforms.lookTarget=target;s.uniforms.canopyTier=tier;
          const prefix='varying vec4 brush;varying vec4 barkUV;varying vec4 sight;\n';
          s.vertexShader='attribute vec3 branch;uniform float viewDepth,canopyTier;uniform vec3 lookTarget;\n'+prefix+s.vertexShader.replace('#include <project_vertex>',`
            brush=vec4(position,uv.y);
            // Around the crown and each spray, use a soft weight measured
            // against the camera-to-player segment in world coordinates.
            barkUV=vec4(branch,0.);
            if(canopyTier<.5&&uv.y>.5&&branch.z==0.)
             barkUV.z=.01+.98*fract(dot(floor(position*1.35),vec3(.61,.39,.22)));
            sight=vec4(99.);
            if(viewDepth>0.){
              vec3 axis=lookTarget-cameraPosition;
              vec3 ray=(baseMatrix*vec4(transformed,1.)).xyz-cameraPosition;
              float t=dot(ray,axis)/max(.001,dot(axis,axis));
              // Interpolate the signed offset, not just a vertex visibility.
              // Wide triangles may straddle the lens with every corner outside.
              sight=vec4(ray-t*axis,t);
              if(uv.y>.5 && t>0. && t<1.){
                float r=length((ray-t*axis)*vec3(1.,.69,1.));
                barkUV.w=(1.-smoothstep(.64,3.46,r))*(1.-smoothstep(.91,1.,t));
              }
            }
            #include <project_vertex>
          `);
          s.fragmentShader=prefix+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
            #include <clipping_planes_fragment>
            if(sight.w<.95 && sight.w>-.04){
              float radius=mix(2.66,1.49,smoothstep(.32,.82,sight.w));
              // World-anchored stipple softens the boundary during fast turns.
              float dither=fract(dot(floor(brush.xyz*9.),vec3(.754877,.569841,.43829)));
              radius+=dither*.57*(1.-smoothstep(.65,.96,sight.w));
              if(dot(sight.xyz,sight.xyz)<radius*radius)discard;
            }
            if(barkUV.w>0.){
              float rank=barkUV.z>0.?barkUV.z:fract(dot(floor(brush.xyz*3.4),vec3(.373,.619,.217)));
              if(barkUV.w>rank)discard;
            }
          `);
          s.fragmentShader=reliefNormal+'uniform sampler2D leafGrain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 planeA=vec2(brush.x+.58*brush.z,brush.y+.28*brush.z);
            vec2 planeB=vec2(brush.z-.62*brush.x,brush.y-.43*brush.x);
            vec2 grainScale = mix(vec2(.76,.12),vec2(.293,.374),brush.w);
            float paint=texture2D(leafGrain,planeA*grainScale).r*.69+
              texture2D(leafGrain,planeB*grainScale*1.61).r*.31;
            float splotch=(paint-.535)*mix(.72,1.48,brush.w);
            float nearDetail=1.-smoothstep(9.,34.,vViewPosition.z);
            float chip=texture2D(leafGrain,planeB*vec2(.91,.7)+paint*.014).r;
            float bark=1.-smoothstep(.05,.41,brush.w);
            // Filter the fine fissures at a distance. Use the bark mask to
            // keep the same streaks off the lower half of each leaf spray.
            float grain=brush.x*39.+brush.z*26.+brush.y*1.86+paint*4.6;
            if(barkUV.x>0.)grain=barkUV.y*18.849556+barkUV.x*1.84+paint*3.2;
            float pixelWidth=fwidth(grain);
            if(bark*nearDetail>.001){
              float grooves=.5+.5*cos(grain+sin(grain*.54+brush.y*.73)*1.72+chip*.95);
              float cracks=grooves*grooves*grooves*(1.-smoothstep(1.1,3.1,pixelWidth));
              float flecks=smoothstep(.62,.79,chip)*smoothstep(.37,.67,paint);
              splotch+=bark*nearDetail*(.052-.31*cracks+.29*flecks);
            }
            float shelter=.24+.76*smoothstep(-.86,.55,-brush.x-.55*brush.z);
            float moss=shelter*bark*(1.-smoothstep(.11,1.28,brush.y))*smoothstep(.35,.64,.69*paint+.31*chip);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.103,.158,.036)*(.59+chip),moss*.79);
            splotch+=nearDetail*(chip-.43)*.43;
            diffuseColor.rgb*=max(vec3(.28),1.+splotch*vec3(1.13,.94,.73));
            float ridged=nearDetail*splotch*mix(.016,.04,bark);
          `).replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            normal=reliefNormal(vViewPosition,normal,ridged);
          `);
        }
      }
    };
    return mat;
  };
  const mask=ground=>ground?{}:{alphaTest:.41};
  const leaf=(ground,blooms=false)=>patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...mask(ground)}),ground,false,blooms);
  const depth=ground=>patch(new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking,...mask(ground)}),ground,true);
  return {grain,tier,target,time,foot,tracks,viewDepth,lane,beds,green:leaf(false),field:leaf(true),flowers:leaf(true,true),greenDepth:depth(false),fieldDepth:depth(true)};
}

// The short and tall clumps share their roots and silhouettes at both detail levels.
function blades(simple){
  const {v,triangle,finish}=builder(),r=random(102);
  const base=rgb(0x32632c),mid=rgb(0x89be36),light=rgb(0xd6ed60);
  for(let i=0;i<14;i++){
    let a=i*2.39996, ce=cos(a), se=sin(a), radial=.29*sqrt(r());
    let x=ce*radial,z=se*radial,h=.18+r()*.31,dx=ce*(.05+r()*.17),dz=se*(.05+r()*.17);
    let w=.016+r()*.024,wx=se*w,wz=-ce*w,f=.6+r()*.54;
    const p=v(x-wx,-.06,z-wz,ce-se*.61,1,se+ce*.61,tint(base,f),0,1);
    const q=v(x+wx,-.06,z+wz,ce+se*.61,1,se-ce*.61,tint(base,f),0,1);
    const t=v(x+dx,h,z+dz,ce*.38,1,se*.38,tint(light,f),h*1.72,1);
    if(simple) triangle(p,q,t);
    else{
      const yc=h*.61,mx=x+dx*.24,mz=z+dz*.24;
      const k=v(mx-wx*.69,yc,mz-wz*.69,ce*.76-se*.77,1,se*.76+ce*.77,tint(mid,f*.86),h*.67,1);
      const l=v(mx+wx*.69,yc,mz+wz*.69,ce*.76+se*.74,1,se*.76-ce*.74,tint(mid,f),h*.67,1);
      // Raised midrib and a curved, tapering blade. Sun catches the rolled edges.
      const m=v(mx-ce*w*.47,yc+w*.27,mz-se*w*.47,ce*.71,1.27,se*.71,tint(mid,f*1.24),h*.67,1);
      triangle(p,q,m);triangle(p,m,k);triangle(q,l,m);triangle(k,m,t);triangle(m,l,t);
    }
  }
  return finish();
}

function flower(simple,lupine=false){
  const {v,triangle,quad,finish}=builder(),r=random(lupine?9378:9111);
  const stem=rgb(0x60862e), leaves=rgb(0x85bd38);
  const h=lupine?.89:.59;
  const put=(x,y,z,nx,ny,nz,c,pigment=0)=>v(x,y,z,nx,ny,nz,c,max(0,y)*1.08,pigment);
  const start=put(-.011,-.049,0,0,1,0,stem),base=put(.011,-.049,0,0,1,0,stem);
  const head=put(.09,h,.025,0,1,0,stem);
  if(simple)triangle(start,base,head);
  else{
    const root=[],tip=[];
    for(let j=0;j<3;j++){
      const a=j*TAU/3,s=sin(a),c=cos(a);
      root.push(put(.01*s,-.05,.01*c,s,.56,c,stem));
      tip.push(put(.09+.006*s,h,.025+.006*c,s,.68,c,leaves));
    }
    for(let j=0;j<3;j++)quad(root[j],root[(j+1)%3],tip[(j+1)%3],tip[j]);
    for(let i=0;i<5;i++){
      const a=i*2.4,s=sin(a),c=cos(a),y=h*(.14+i*.096),x=.09*y/h;
      const z=.025*y/h;
      const bottom=put(x,y,z,s,2,c,stem);
      const far=put(x+s*.193,y+.124,z+c*.193,s,2,c,leaves);
      const l=put(x+s*.084-c*.042,y+.095,z+c*.084+s*.042,s-c,1.36,c+s,leaves);
      const q=put(x+s*.084+c*.042,y+.095,z+c*.084-s*.042,s+c,1.36,c-s,tint(leaves,.83));
      const rib=put(x+s*.084,y+.116,z+c*.084,s,2,c,tint(leaves,1.23));
      triangle(bottom,l,rib);triangle(bottom,rib,q);triangle(l,far,rib);triangle(q,rib,far);
    }
  }
  const white=rgb(0xffffff);
  if(lupine){
    for(let i=0;i<21;i++){
      const u=i/20,y=h*(.52+u*.49),x=.09*y/h;
      const width=.054*(1-u*.65),a=i*2.4,c=cos(a),s=sin(a);
      const side=(v,dy,z,shade)=>put(x+(s*z+c*v)*width,y+dy*width,.025*y/h+(c*z-s*v)*width,
        s*.7+c*v,.91+dy*.19,c*.7-s*v,tint(white,shade),1);
      const l=side(-.91,.56,1.26,1+u*.34),m=side(.91,.61,1.26,.91+u*.23),tip=side(0,-.94,0,.51+u*.36);
      if(simple)triangle(l,m,tip);
      else{
        const lip=side(0,.09,1.61,.76+u*.34),high=side(0,1.57,.77,1.86);
        triangle(tip,l,lip);triangle(tip,lip,m);triangle(l,high,lip);triangle(m,lip,high);
        triangle(l,tip,high);triangle(m,high,tip);
      }
    }
  } else {
    // A cupped bloom with a raised saffron disk and upturned petals.
    const axis=(x,z,u,c,p=0)=>put(.09+x,h+.52*z+u,.025+z-.52*u,-x*3.64,1,-.43-z*3.64,c,p);
    const center=axis(0,0,.045,rgb(0xffec66));
    const inside=axis(0,0,0,tint(white,.64),1), gold=rgb(0xf89319);
    for(let i=0;i<9;i++){
      const a=i*TAU/9, b=(i+1)*TAU/9;
      const s=sin(a),c=cos(a),f=.88+r()*.24;
      const side=(u,t,h,shade)=>axis((s*u+c*t)*f,(c*u-s*t)*f,h,tint(white,shade),1);
      if(simple){
        triangle(inside,side(.123,-.043,.027,1.13),side(.123,.043,.027,1.13));
      }else{
        const stamen=axis(.028*s,.028*c,.039,rgb(0xffdb27));
        const next=axis(.028*sin(b),.028*cos(b),.039,rgb(0xffdb27));
        const baseA=axis(.044*s,.044*c,.004,gold),baseB=axis(.044*sin(b),.044*cos(b),.004,gold);
        triangle(center,stamen,next);quad(stamen,baseA,baseB,next);
        const left=side(.087,-.042,.021,.83),right=side(.087,.042,.021,1.08);
        const rib=side(.089,0,.011,1.17),end=side(.147,0,.041,1.36);
        const a1=side(.135,-.029,.049,1.38),a2=side(.135,.029,.049,1.23);
        triangle(inside,left,rib);triangle(inside,rib,right);
        quad(left,a1,end,rib);quad(rib,end,a2,right);
      }
    }
  }
  return finish();
}

const palettes={
  maple:[0x286e4c,0x64ae41,0xb5d546],
  birch:[0x237557,0x57ba69,0xbddf63],
  cherry:[0xb74c78,0xfb88ad,0xffdcdf],
  honey:[0xb54f1b,0xf59822,0xffdc4d],
  cedar:[0x145650,0x268762,0x8fc64c],
  bush:[0x226f51,0x53ac43,0xaacf34]
};

// Folded crowns with curved sprays of leaves attached along the rim.
function crown(batch,rand,detail,kind,x,y,z,rx,ry,rz,shade=1,flex=1) {
  const {v,quad,triangle}=batch, [base,middle,top]=palettes[kind].map(rgb);
  const isBush=kind==='bush', am=detail?(isBush?8:12):isBush?5:6, lm=detail?(isBush?5:7):isBush?3:4;
  const phase=x*2.14+y*.87-z*3.12, f=.94+.11*sin(phase);
  const bend=flex*(isBush?.23:1.09);
  function pigment(v){
    return v<.5?base.clone().lerp(middle,clamp(v*2)):middle.clone().lerp(top,clamp(v*2-1));
  }
  const shape=(a,s)=>.96+.094*sin(4*a+s*2)+.122*cos(3*a-1.4*s+phase)+.077*sin(7*a+s*1.7);
  const ring=[];
  for(let j=0;j<=lm;j++){
    let layer=[];
    const angle=Math.PI*(j/lm-.5),s=sin(angle),c=cos(angle);
    for(let i=0;i<am;i++){
      let a=TAU*i/am+phase+j*.23, dx=cos(a)*c,dz=sin(a)*c;
      let scale=shape(a,s);
      let dy=s+.21*c*sin(3*a+phase)+.087*c*sin(7*a-1.51);
      const ridge=cos(4*a+s*2)*.079+sin(3*a-1.4*s+phase)*.065;
      const tone=(.74+rand()*.33)*shade*(.76+.24*smooth((s+.71)*.88));
      const col=tint(pigment(s*.45+.43+sin(5*a+j)*.12),tone*f);
      layer.push(v(x+rx*dx*scale,y+dy*ry,z+rz*dz*scale,
        dx+dz*ridge,s*.92+.38+ridge,dz-dx*ridge,col,bend,1));
    }
    ring.push(layer);
  }
  for(let j=0;j<lm;j++)for(let i=0;i<am;i++){
    const next=(i+1)%am;
    let a=ring[j][i],b=ring[j+1][i],c=ring[j+1][next],d=ring[j][next];
    if(j===0)triangle(a,b,c);
    else if(j===lm-1)triangle(a,b,d);
    else quad(a,b,c,d);
  }
  if(!detail&&isBush)return;
  const leaves=detail?(isBush?20:84):12;
  for(let i=0;i<leaves;i++){
    const j=1+(i*5+Math.floor(i/am))%(lm-1),k=(i*7+Math.floor(i/(lm-1)))%am;
    const dy=sin(Math.PI*(j/lm-.5)),u=sqrt(max(0,1-dy*dy)),a=TAU*k/am+phase+j*.23;
    const dx=cos(a),dz=sin(a),radius=shape(a,dy)*u;
    const px=x+dx*rx*radius,py=y+(dy+.21*u*sin(3*a+phase)+.087*u*sin(7*a-1.51))*ry,pz=z+dz*rz*radius;
    const size=min(rx,rz)*(isBush?.48+rand()*.31:detail?.32+rand()*.30:.42+rand()*.26);
    const light=tint(pigment(.52+dy*.44+(rand()-.5)*.256),shade*(.88+rand()*.34));
    const rise=.47*dy+(rand()-.55)*.94;
    leafSpray(batch,px,py,pz,a+(rand()-.5)*1.26,size,rise,light,bend,(rand()-.5)*1.49);
  }
}

function limb(batch,points,radii,sides,seed,bark,light=.95){
  const {v,quad}=batch;
  let prev=null,along=.001;
  let cross=new T.Vector3(1,0,0);
  for(let j=0;j<points.length;j++){
    if(j)along+=points[j].distanceTo(points[j-1]);
    const ring=[],q=points[j],ax=points[min(j+1,points.length-1)].clone().sub(points[max(0,j-1)]).normalize();
    if(Math.abs(ax.dot(cross))>.96)cross.set(0,0,1);
    const side=new T.Vector3().crossVectors(ax,cross).normalize();
    cross=new T.Vector3().crossVectors(side,ax).normalize();
    for(let i=0;i<=sides;i++){
      const angle=(i%sides)*TAU/sides+.087*j, dir=cross.clone().multiplyScalar(cos(angle)).addScaledVector(side,sin(angle));
      const ridge=.72*sin(angle*5+seed+.39*j)+.28*cos(angle*9-.42*j);
      // Offset the shading normal across the flutes, keeping rings continuous.
      const groove=angle*11+.22*sin(q.y*2.9+seed)-j*.79
      const relief=sides>16?.048:0
      const r=radii[j]*(1+.056*sin(angle*3+j*.69+.34*seed)+ridge*(q.y<1.5?.13:.068)+relief*cos(groove));
      const value=(.94+.17*sin(angle*3+seed)+.24*ridge+relief*3.1*cos(groove))*light;
      const wood=tint(bark,value*(.56+.52*smooth(q.y*1.24)));
      if(q.y<.75&&dir.y>-.11)wood.lerp(rgb(0x73963d),clamp((.73-q.y)*(dir.y+.22)));
      const flute=relief*9*sin(groove)
      ring.push(v(q.x+r*dir.x,q.y+r*dir.y,q.z+r*dir.z,dir.x+dir.z*flute,dir.y+.11,dir.z-dir.x*flute,wood,.024*max(0,q.y),0,0,0,along,i*TAU/sides));
    }
    if(prev)for(let i=0;i<sides;i++)quad(prev[i],prev[i+1],ring[i+1],ring[i]);
    prev=ring;
  }
}

function treeGeometry(kind,seed,detail){
  const b=builder(),r=random(seed),fol=random(seed+9723);
  const pine=kind==='cedar';
  const bark=rgb(pine?0x85513d:kind==='birch'?0xc6ab76:kind==='cherry'?0x77403c:0x895235);
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const lean=(r()-.5)*1.54,angle=r()*TAU;
  const trunk=[V(0,-.71,0),V(0,.11,0),V(.092,.82,.05),V(lean*.39,1.94,.134),V(lean*.47,3.16,.35),V(lean,4.38,.21),V(lean+.24,6.89,.13)];
  if(pine)trunk.push(V(lean+.31,8.8,.05));
  const girth=[.85,.66,.446,.37,.304,.237,.14,.048];
  if(detail){
    const path=new T.CatmullRomCurve3(trunk).getPoints((trunk.length-1)*3);
    const radii=path.map((q,i)=>mix(girth[Math.floor(i/3)],girth[Math.ceil(i/3)],i%3/3));
    limb(b,path,radii,37,seed,bark);
    // Old limb scars and raised lips grow out of the curved trunk. Keep the
    // canopy generator untouched so that replanting restores the same tree.
    for(let j=0;j<2;j++){
      const i=7+j*3,a=angle+j*2.4+seed*.42,p=path[i],r=radii[i]
      const q=(f,h)=>V(p.x+cos(a)*r*f,p.y+h,p.z+sin(a)*r*f)
      const rim=q(1.24,.084)
      limb(b,[q(.51,-.16),q(.97,.023),rim],[.204,.148,.095],9,j+4,bark)
      limb(b,[rim,q(1.26,.093),q(1.28,.099)],[.089,.063,.001],9,j,rgb(0xbf8653))
    }
  }else limb(b,trunk,girth,8,seed,bark);
  if(detail){
    for(let i=0;i<8;i++){
      let a=TAU*i/8+.41*fol(),cx=cos(a),sz=sin(a),l=.93+fol()*.66;
      const root=[V(cx*.24,1.13+.33*sin(i*4),sz*.24),V(cx*.4,.63,sz*.46),
        V(cx*.62-sz*.083,.29,sz*.63+cx*.083),V(cx*.87,.11,sz*.81),V(cx*l,-.46,sz*l)];
      const flare=1+.18*cos(i*3.24+seed)
      limb(b,root,[.152,.204*flare,.241*flare,.168,.039],9,i,bark);
      if(i%3===1)limb(b,[root[1],V(.69*cx+.21*sz,.23,.69*sz-.21*cx),V(1.27*cx+.34*sz,-.2,1.27*sz-.34*cx)],[.121,.129,.027],6,i+17,bark)
      // Short split roots and fern fans are part of the same mesh, including
      // when a tree falls. Keep the random stream for the canopy unchanged.
      const split=V(cx*1.24-sz*.49,-.35,sz*1.24+cx*.49)
      limb(b,[root[2],V(cx*.85-sz*.33,.07,sz*.85+cx*.33),split],[.142,.096,.019],6,i+5,bark)
      if(i%2)for(let j=-2;j<=2;j++)
       leafSpray(b,cx*.63,.27,sz*.63,a+j*.53,.44+.15*cos(j),.45+.4*cos(j),rgb(j%2?0x9aa944:0x50823b),.19,j*.26)
    }
  }
  if(pine){
    // Drooping tiered cedar boughs. Keep visible trunk at the base.
    for(let j=0;j<8;j++){
      const y=2.5+j*.82,w=.43+2.08*(1-j/8),h=2.2-j*.081;
      const x=lean*(y/8),z=.16;
      const {v,quad,triangle}=b;
      const count=detail?24:10;
      const rings=[];
      const [dim,leaf,tip]=palettes.cedar.map(rgb);
      for(let k=0;k<4;k++){
        const ring=[];
        for(let i=0;i<count;i++){
          let a=i*TAU/count+angle+j*.7,c=cos(a),s=sin(a);
          let q=[.13,.98,.75,.05][k]*(1+(i%2?.052:-.08)+sin(5*a)*.075);
          let d=[-.028,.028,.395,1][k]-(k===1&&i%2?.115:0);
          const color=[dim,leaf,leaf,tip][k].clone().multiplyScalar((i%2?.86:1.08)*(.66+j*.073));
          ring.push(v(x+c*w*q,y+h*d,z+s*w*q,c,k===0?-.21:.89,s,color,.23+.34*q,1));
        }
        rings.push(ring);
      }
      for(let j=0;j<3;j++)for(let i=0;i<count;i++){
        const n=(i+1)%count;
        quad(rings[j][i],rings[j+1][i],rings[j+1][n],rings[j][n]);
      }
      if(detail)for(let i=0;i<45;i++){
        const a=fol()*TAU,c=cos(a),s=sin(a),rad=w*(.73+fol()*.16),py=y+h*(.08+fol()*.22);
        const color=leaf.clone().lerp(tip,fol()*.58).multiplyScalar(.66+j*.067);
        leafSpray(b,x+c*rad,py,z+s*rad,a,.29+w*.26,-.82+fol()*.6,color,.53,(fol()-.5)*.78);
      }
    }
  } else {
    const round=(x,y,z,rx,ry,rz,shade)=>crown(b,fol,detail,kind,x,y,z,rx,ry,rz,shade);
    const spread=kind==='cherry'?1.18:1;
    for(let i=0;i<9;i++){
      const a=i*2.39996+angle,c=cos(a),s=sin(a);
      const y=3.34+i*.399+1.12*r(),length=(2.43+r()*1.08-i*.14)*spread;
      const end=V(c*length+lean*.67,y,s*length+.16);
      const fork=trunk[i<3?3:i<6?4:5];
      const knot=fork.clone().lerp(end,.56).add(V(c*.31-s*.21,-.34,s*.28+c*.21));
      if(detail){
        const path=new T.CatmullRomCurve3([fork,knot,end]).getPoints(6);
        limb(b,path,[.326,.258,.182,.166,.134,.096,.051],10,i,bark);
      }else limb(b,[fork,knot,end],[.232,.17,.051],5,i,bark);
      if(detail){
        const small=knot.clone().lerp(end,.8).add(V(-s*.86,.45,c*.79));
        limb(b,[knot,small],[.108,.036],6,i+53,bark);
        if(i<5){
          const tip=small.clone().add(V(-s*.67,-.56,c*.67))
          limb(b,[small,tip],[.048,.017],5,i+29,bark)
          crown(b,random(seed+i),false,kind,tip.x,tip.y,tip.z,.83,.41,.81,.76)
        }
      }
      const w=1.67+r()*.64;
      round(end.x,end.y+.38,end.z,w*1.06,w*(.57+.09*sin(a*5)),w,.86+.037*i);
      if(i%2===0){
        round(end.x-s*1.43,end.y+.19,end.z+c*1.43,w*.76,w*.52,w*.71,.85+.022*i);
      }
      if(i%2===1){
        round(end.x+c*.88+s*.91,end.y-.07,end.z+s*.88-c*.91,w*.62,w*.41,w*.66,.84);
      }
      if(i<5){
        const rise=sin(a*3)*.42;
        crown(b,fol,false,kind,end.x+c*1.26,end.y-.14+rise,end.z+s*1.26,w*.39,w*.41,w*.49,.81);
      }
    }
    round(lean+.25,7.48,.11,2.37,1.57,2.12,1.12);
  }
  const geo=b.finish(); geo.computeBoundingBox();
  return geo;
}

function shrubGeometry(simple) {
  const b=builder(),r=random(792);
  for(let i=0;i<4;i++){
    const a=i*2.4,t=i===0?0:.43;
    crown(b,r,!simple,'bush',t*cos(a),i===0?.48:.31,t*sin(a),i===0?.59:.41,i===0?.51:.35,i===0?.59:.43,i===0?1:.77);
  }
  return b.finish();
}

function orchard(scene,t,m){
  const trees=[],shapes=new Map(),r=random(52779);
  function plant(x,z,kind,f){
    if(t.wet(x,z)||t.room(x,z)<.14||t.path(x,z)>.08||t.slope(x,z)>.83)return false;
    if(trees.some(tr=>Math.hypot(tr.x-x,tr.z-z)<5.5*(tr.scale+f)*.5))return false;
    const variant=Math.floor(r()*3),key=kind+variant;
    if(!shapes.has(key)){
      let seed=994783+variant*877+kind.charCodeAt(0)*759;
      shapes.set(key,[treeGeometry(kind,seed,true),treeGeometry(kind,seed,false)]);
    }
    const geometry=shapes.get(key),root=new T.Group();
    const mesh=new T.Mesh(geometry[1],m.green);
    mesh.castShadow=mesh.receiveShadow=true; mesh.customDepthMaterial=m.greenDepth;
    mesh.rotation.y=r()*TAU;mesh.scale.setScalar(f);
    // Prune the near left boughs to keep the sails visible from the meadow.
    if(x===-11.4)mesh.scale.set(.61*f,1.13*f,.61*f);
    if(x===10.26)mesh.scale.set(.82*f,1.05*f,.82*f);
    root.name='Grove / '+kind;
    root.add(mesh);root.position.set(x,t.height(x,z),z);scene.add(root);
    const h=geometry[0].boundingBox.max.y*mesh.scale.y;
    trees.push({x,z,root,mesh,geometry,h,r:.5*f,scale:f,kind,felled:false,
      crownRadius:mesh.scale.x*(kind==='cedar'?2.54:4.57),crownBottom:mesh.scale.y*(kind==='cedar'?2.16:2.64)});
    return true;
  }
  // This pair frames the high meadow, outside the path from the mill to the falls.
  for(const [x,z,k,f] of [
    [-11.4,44.1,'cherry',1.03],[10.26,45.4,'maple',1.16],[-18,35,'birch',.94],
    [17.7,37.8,'honey',.83],[-30.6,24.2,'maple',1.23],[11.9,54.8,'birch',1.08],
    [-62,-51,'cherry',1.12],[-65,-68,'cherry',1.07],[-99,-55,'cherry',.84],
    [-90,65,'cedar',1.28],[58,46,'honey',1.07],[85,42,'honey',.88]
  ])plant(x,z,k,f);
  for(let i=0;i<3900&&trees.length<204;i++){
    let a=r()*TAU,d=sqrt(r())*152,x=cos(a)*d,z=sin(a)*d;
    let grove=noise(x*.039,z*.039);
    if(grove<.41&&r()>.16)continue;
    if(z>37&&z<72&&Math.abs(x)<13)continue;
    let k=r()<.65?'maple':'birch';
    if(x<-41&&z<0&&r()<.78)k='cherry';
    if(x>28&&z>5&&r()<.67)k='honey';
    if((x<-48&&z>29||z<-69)&&r()<.72)k='cedar';
    const scale=.67+r()*.64;
    plant(x,z,k,scale);
  }
  return trees;
}

// Give the open slopes an understory. Dense foliage hugs the trunk line, then
// thins to groups of knee-high scrub by the mill and along the edge of the pond.
function hedges(scene,t,m,trees){
  const r=random(18319),clumps=[];
  const b=builder(),near=builder(),detailSeed=random(11475),hedges=[];
  for(let i=0;i<2;i++){
    const a=i*2.39,sz=i?.38:.62;
    crown(b,r,false,'bush',i?.49*cos(a):0,sz*.71,i?.49*sin(a):0,sz,sz*.85,sz,.89-.05*i);
    crown(near,detailSeed,true,'bush',i?.49*cos(a):0,sz*.71,i?.49*sin(a):0,sz,sz*.85,sz,.89-.05*i);
  }
  function band(x,z,len,heading,size,n){
    for(let i=0;i<n;i++){
      const q=(i/(n-1)-.5)*len;
      const u=x+cos(heading)*q+r()*.72-.36,v=z+sin(heading)*q+r()*.72-.36;
      if(inClearing(u,v)||Math.hypot(u,v-48)<10||t.wet(u,v)||t.path(u,v)>.035||t.slope(u,v)>.89)continue;
      if(t.shore&&t.shore(u,v)<1)continue;
      if(t.deck&&t.deck(u,v)>-99)continue;
      let f=size*(.57+.67*r())*(1-.55*Math.abs(i/(n-1)-.5));
      const tone=r(),green=rgb(0x7bb69b).lerp(rgb(0xe3ef87),tone);
      clumps.push({x:u,z:v,y:t.height(u,v),f,color:green.multiplyScalar(1.37),angle:r()*TAU});
    }
  }
  for(let i=0;i<trees.length;i++){
    const tree=trees[i],a=r()*TAU;
    band(tree.x+.71*cos(a),tree.z+.71*sin(a),3.9+r()*3.2,a+1.57,1.43+r()*.75,6);
    if(i%4===0)band(tree.x+cos(a)*4,tree.z+sin(a)*4,3.5,a,1.12,4);
  }
  for(const [x,z] of [[-22,-6],[-25,5],[-17,-4],[-14,-12],[-19,-18],[-8,-22],[1,-33],[11,-32],[2,-7],
     [2,5],[6,8],[9,14],[16,17],[54,-12],[52,2],[56,5],[-10,24],[-16,29],[-17,33],[17,36],[21,20],[14,11]]){
    band(x,z,5+r()*7,(r()-.5)*1.6,1.03+r()*.86,8);
  }
  const groups=new Map(),brush=new Map();
  for(const q of clumps){
    const key=32*Math.floor(q.x/31)+Math.floor(q.z/31);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(q);
  }
  const geo=b.finish(),close=near.finish(),mat=new T.Matrix4();
  for(const group of groups.values()){
    const mesh=new T.InstancedMesh(geo,m.green,group.length);
    group.forEach((q,i)=>{
      const c=cos(q.angle)*q.f,s=sin(q.angle)*q.f;
      mat.set(c,0,s,q.x, 0,q.f,0,q.y-.12*q.f, -s,0,c,q.z, 0,0,0,1);
      mesh.setMatrixAt(i,mat);mesh.setColorAt(i,q.color);
      // Lower only shrubs that would bury a cut stump. Preserve the same
      // instances and restore the original height when the tree grows back.
      for(const tree of trees){
        const radius=tree.r+q.f*.8;
        if(Math.abs(tree.x-q.x)>radius||Math.hypot(tree.x-q.x,tree.z-q.z)>radius)continue;
        if(!brush.has(tree))brush.set(tree,[]);
        brush.get(tree).push({mesh,i,q});
      }
    });
    mesh.receiveShadow=true;mesh.name='Hazel hedge';mesh.customDepthMaterial=m.greenDepth;
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1.43;
    scene.add(mesh);hedges.push(mesh);
  }

  // Subtle painted shade outside the radius of the dynamic shadow camera.
  // Ground triangles share the heightfield's exact diagonals to follow steep hills.
  const vertices=[],rgba=[],ix=[],roots=[];
  const shadow=(x,z,radius,tree)=>{
    const at=vertices.length/3,n=Math.ceil(radius),w=2*n+1;
    for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){
      const u=Math.round(x)+a,v=Math.round(z)+b;
      const d=Math.hypot(u-x,v-z)/radius;
      const amount=(tree?.36:.27)*(1-smooth(d));
      const bright=tree?(1-smooth(d*2.7))*.33:0;
      vertices.push(u,t.height(u,v)+.01,v);
      rgba.push(.035,.168,.106,amount+bright);
      if(a<n&&b<n&&d<1+1.42/radius){
        const k=vertices.length/3-1;
        ix.push(k,k+w,k+1,k+1,k+w,k+w+1);
      }
    }
    if(tree)roots.push({tree,at,to:vertices.length/3,done:false});
  };
  for(const tree of trees)shadow(tree.x,tree.z,3.53*tree.scale,tree);
  clumps.forEach((q,i)=>{if(i%4===0)shadow(q.x,q.z,1.42*q.f)});
  const shade=new T.BufferGeometry();
  const tintAttr=new T.Float32BufferAttribute(rgba,4);
  shade.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shade.setAttribute('color',tintAttr);shade.setIndex(ix);
  const paint=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const plane=new T.Mesh(shade,paint);plane.name='Grove shade';plane.renderOrder=-1;scene.add(plane);
  return pos=>{
    for(const mesh of hedges){
      const q=mesh.boundingSphere.center,dist=Math.hypot(pos.x-q.x,pos.z-q.z);
      mesh.geometry=dist<39?close:geo;
      mesh.castShadow=dist<33;
    }
    for(const slot of roots){
      if(slot.done===slot.tree.felled)continue;
      slot.done=slot.tree.felled;
      for(const {mesh,i,q} of brush.get(slot.tree)||[]){
        q.stumps=(q.stumps||0)+(slot.done?1:-1);
        mesh.instanceMatrix.array[i*16+5]=q.stumps?q.f*.14:q.f;
        mesh.instanceMatrix.needsUpdate=true;
      }
      for(let i=slot.at;i<slot.to;i++)tintAttr.setW(i,slot.done?0:rgba[i*4+3]);
      tintAttr.needsUpdate=true;
    }
  }
}

const flowerColors=[
  0xff5578,0xff8faa,0xff658b,0xffebdd,
  0xfffef0,0xfff9e7,0xfff6cd,0xffede6,
  0xffac09,0xffd61b,0xffc20b,0xffbb18,
  0xff5e28,0xff9966,0x61a8fc,0xffdf45
].map(rgb);
const spireColors=[0xb877ff,0x7869ed,0x4ca9ff,0xff5699,0xff71b8,0xff96a8].map(rgb);

// A deterministic tile stores only instance transforms and pigment. Dormant tiles
// are generated when first approached, so a fresh game only pays for nearby grass.
const tileSize=12;
function meadowTiles(scene,t,m) {
  const sets=[[blades(false),blades(true)],[flower(false),flower(true)],
              [flower(false,true),flower(true,true)],[shrubGeometry(false),shrubGeometry(true)]];
  const planted=new Map(),matrix=new T.Matrix4(),green=rgb(0xffffff),c=new T.Color();
  // A mirror sees subpixel blades and blossoms at a fraction of screen
  // resolution. Keep the same roots, colours and wind with the lighter mesh.
  const detailed=[]
  scene.userData.mirrorMeadow=active=>{
    for(const slot of detailed)slot.mesh.geometry=sets[slot.id][active?1:0]
  }
  const maxDist=53+tileSize*.72;
  function grow(i,j){
    const seed=(Math.imul(i+111,223309)^Math.imul(j-58,13675439))>>>0;
    const r=random(seed),edge=random(seed+3471),x0=i*tileSize,z0=j*tileSize;
    const crops=[[],[],[],[]];
    function add(idx,x,y,z,angle,scale,color){
      crops[idx].push(x,y,z,angle,scale,color.r,color.g,color.b);
    }
    const n=22;
    for(let id=0;id<n*n;id++){
      const x=x0+((id%n)+r())*tileSize/n,z=z0+(Math.floor(id/n)+r())*tileSize/n;
      if(inClearing(x,z)){
        // Keep the central walk, ford, bridge sockets, plots and festival
        // corners clear. Use the meadow batches for the unmown verges.
        const u=x-villageOrigin.x,w=z-villageOrigin.z;
        const dx=Math.abs(u-7*Math.round(u/7)),dz=Math.abs(w-7*Math.round(w/7));
        if(Math.abs(u)<1.73||Math.abs(w-7)<1.81||Math.abs(u)>23.4&&Math.abs(w)>16.4)continue;
        const bank=Math.abs(w-7)<2.68&&dx>1.82;
        if(!bank&&dx<2.76&&dz<2.46)continue;
        const patch=noise(x*.43,z*.43),tall=bank||patch>.58;
        const scale=(bank?.86:tall?.56:.29)*(.71+edge()*.56);
        const y=t.height(x,z);
        add(0,x,y-.011,z,edge()*TAU,scale,c.setRGB(.78,.94,.72));
        if(tall&&edge()<.27){
          const colour=flowerColors[(Math.floor(patch*13)+Math.floor(edge()*3))%flowerColors.length];
          add(bank?2:1,x,y-.015,z,edge()*TAU,.46+edge()*.35,colour);
        }
        continue;
      }
      if(x*x+z*z>159*159||t.wet(x,z)||Math.hypot(x+10,z+112)<6.8)continue;
      const trail=t.path(x,z);
      if(trail>.04&&trail<.41&&edge()<.62&&(!t.shore||t.shore(x,z)>1.4)&&(!t.deck||t.deck(x,z)<-99)){
        const colour=c.setRGB(.95+edge()*.31,.81+edge()*.23,.61);
        add(0,x,t.height(x,z)-.019,z,edge()*TAU,(.28+edge()*.5)*(1-trail),colour);
      }
      if(trail>.035&&r()<(trail*.96+.12))continue;
      const y=t.height(x,z),shore=t.shore?t.shore(x,z):3;
      if(shore<.68||Math.abs(z-30)<2.41&&x>22&&x<39||Math.abs(z-92)<2.41&&x>30&&x<57)continue;
      const field=noise(x*.174,z*.174);
      const shelter=noise(x*.074+field*.58,z*.081+field*.45)
      const size=(.46+field*.61+r()*.44+shelter*.24)*(1-.73*trail)*min(1,shore*.6);
      const cool=noise(x*.056,z*.056),autumn=smooth((x-6)/62)*smooth(z/48);
      green.setRGB(.51+1.06*cool+autumn*.46+.14*field,.73+r()*.33+.19*shelter-.17*autumn,1.19-.47*cool-.15*field);
      const hero=Math.hypot(x,z-48);
      // Thin only the last few paces. Keep every random draw in the
      // original order so nearby tiles and the far meadow stay intact.
      let taper=1;
      for(const b of bridges)if(Math.abs(z-b.z)<5&&Math.abs(x-b.x)<14){
        taper=min(taper,.34+.66*smooth(Math.max((Math.abs(z-b.z)-1)/3.8,(Math.abs(x-b.x)-7)/7)));
      }
      for(const b of beacons)if(Math.abs(x-b.x)<6&&Math.abs(z-b.z)<9){
        taper=min(taper,.28+.72*smooth((Math.hypot(x-b.x,(z-b.z)*.7)-1.35)/4.2));
      }
      const clear=(.51+.49*smooth((hero-.21)/1.26))*taper;
      add(0,x,y-.026,z,r()*TAU,size*clear,green);
      if(trail>.29||shore<1.35)continue;
      // Flowers grow in interleaved bands, with a scatter of white daisies.
      const bloom=noise(x*.231+66,z*.217);
      const meadow=1-smooth((hero-12)/19);
      const flowerbed=meadow*(1-smooth((Math.abs(z-49)-1)/4))*smooth((Math.abs(x)-.67)/1.13);
      const surround=.26+.29*meadow+.61*flowerbed;
      const prob=smooth((bloom-.28)/.41)*surround+.022+.19*flowerbed+.043*meadow;
      if(hero>1.02&&r()<prob){
        const cluster=noise(x*.183+95,z*.191-31);
        let v=cluster<.39?0:cluster<.55?1:cluster<.852?2:3;
        if(r()<.19)v=Math.floor(r()*4);
        const spike=r()<(bloom>.73?.36:.12);
        let color=spike?spireColors[Math.floor(r()*spireColors.length)]:
          flowerColors[v*4+Math.floor(r()*4)];
        const clusterScale=.32+.76*smooth((bloom+.23*cluster-.42)/.29);
        const scale=(.59+r()*.75+.21*flowerbed)*(1-.56*trail)*taper*
          (1-(1-clusterScale)*Math.max(meadow,smooth(trail*6),1-taper));
        add(spike?2:1,x,y-.008,z,r()*TAU,scale,color);
        if(r()<.27+.41*flowerbed){
          let dx=x+r()*.43-.22,dz=z+r()*.43-.22;
          add(spike?2:1,dx,t.height(dx,dz)-.01,dz,r()*TAU,scale*(.59+.25*r()),color);
        }
      }
      if(r()<.005&&field>.47&&hero>8&&t.room(x,z)>1){
        add(3,x,y-.083,z,r()*TAU,.55+r()*.8,c.setRGB(.65+r()*.46,.8+r()*.31,.71+r()*.57));
      }
    }
    const meshes=[];
    for(let id=0;id<crops.length;id++){
      const data=crops[id],count=data.length/8;
      if(!count)continue;
      const shrub=id===3;
      const mesh=new T.InstancedMesh(sets[id][0],shrub?m.green:id?m.flowers:m.field,count);
      mesh.name=['Wild grasses','Meadow cosmos','Lupines','Hazel'][id];
      mesh.castShadow=mesh.receiveShadow=true;mesh.customDepthMaterial=shrub?m.greenDepth:m.fieldDepth;
      let yMin=Infinity,yMax=-Infinity;
      for(let offset=0,k=0;k<count;k++,offset+=8){
        const x=data[offset],y=data[offset+1],z=data[offset+2],a=data[offset+3],f=data[offset+4];
        const ca=f*cos(a),sa=f*sin(a);
        // Clump roots follow the local tangent plane, even on hillsides. Fit a
        // three-point contact area so the downhill blades do not float.
        let sx=0,sz=0;
        if(id===0){
          const dx=(t.height(x+.28,z)-t.height(x-.28,z))/.56;
          const dz=(t.height(x,z+.28)-t.height(x,z-.28))/.56;
          sx=ca*dx-sa*dz;sz=sa*dx+ca*dz;
        }
        matrix.set(ca,0,sa,x, sx,f,sz,y, -sa,0,ca,z, 0,0,0,1);
        mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,c.fromArray(data,offset+5));
        yMin=min(yMin,y);yMax=max(yMax,y+1.6);
      }
      let midY=(yMin+yMax)*.5;
      mesh.boundingSphere=new T.Sphere(new T.Vector3(x0+tileSize*.5,midY,z0+tileSize*.5),
        Math.hypot(.71*tileSize+(shrub?1.4:.55),midY-yMin+.2));
      meshes.push({id,mesh});scene.add(mesh);
    }
    return meshes;
  }
  let lastX=500,lastZ=500;
  return pos=>{
    if((lastX-pos.x)**2+(lastZ-pos.z)**2<.24)return;
    lastX=pos.x;lastZ=pos.z;
    const lo=Math.floor((lastX-maxDist)/tileSize),hi=Math.floor((lastX+maxDist)/tileSize);
    const front=Math.floor((lastZ-maxDist)/tileSize),back=Math.floor((lastZ+maxDist)/tileSize);
    for(let i=lo;i<=hi;i++)for(let j=front;j<=back;j++){
      const key=(i+32)*128+j;
      if(planted.has(key))continue;
      const x=(i+.5)*tileSize,z=(j+.5)*tileSize;
      if(Math.hypot(x-lastX,z-lastZ)>maxDist)continue;
      planted.set(key,{x,z,meshes:grow(i,j)});
    }
    detailed.length=0
    for(const tile of planted.values()){
      const d=Math.hypot(tile.x-lastX,tile.z-lastZ);
      for(const slot of tile.meshes){
        const {id,mesh}=slot
        mesh.visible=d<(id===3?maxDist+8:maxDist);
        if(!mesh.visible)continue;
        mesh.geometry=sets[id][d<(id===3?22:18)?0:1];
        if(id!==3&&mesh.geometry===sets[id][0])detailed.push(slot)
        mesh.castShadow=d<30;
      }
    }
  };
}

export function makeFoliage(scene,terrain){
  const m=materials(scene.userData.autumn||{value:0},scene.userData.calendar,scene.userData.illustration),trees=orchard(scene,terrain.original||terrain,m),cover=meadowTiles(scene,terrain,m);
  const undergrowth=hedges(scene,terrain,m,trees);
  registerMaps(scene,'foliage',n=>({pattern:leafPattern(n),spray:leafSprayMap(n)}),maps=>{
    m.grain.value=maps.pattern;m.green.map=m.greenDepth.map=maps.spray
  },foliageRows)
  m.green.defaultAttributeValues={branch:[0,0,0]};
  const update=(dt,time,playerPos,quality)=>{
    m.tier.value=quality==='performance'?0:quality==='balanced'?1:2;
    m.target.value.copy(playerPos);m.target.value.y+=1.36;
    m.foot.value.set(playerPos.x,playerPos.z);m.time.value=time;cover(playerPos);undergrowth(playerPos);
    for(const tree of trees){
      if(tree.felled)continue;
      const d=Math.hypot(playerPos.x-tree.x,playerPos.z-tree.z);
      tree.root.visible=true;
      tree.mesh.geometry=tree.geometry[d<46?0:1];
      tree.mesh.castShadow=d<65;
    }
  };
  return {trees,update,beds:m.beds,viewDepth:m.viewDepth,tracks:m.tracks,lane:m.lane};
}
