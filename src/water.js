import * as T from 'three'
import {bridges,river,PI,TAU,V,rng} from './land.js'
import {reliefNormal} from './finishes.js'
import {makeReflection} from './reflection.js'
import {villageOrigin} from './villageMap.js'
import {caustics,waterLight} from './waterLight.js'

// Stream, lake and cascade share the same palette, wind noise and waterline.
const vshader=`
 varying vec3 world;
 varying vec2 flow;
 void main(){
   world=position;
   flow=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const shared=`
 varying vec3 world;
 varying vec2 flow;
 uniform float tick,illustration;
 uniform sampler2D field;
 uniform vec3 deep,shallow,foam,sky,solar,player;
 uniform float night;
 float band(float d, float w){return 1.-smoothstep(.0,w,abs(d));}
`
const lakeShader=shared+caustics+`
 uniform float shower,inWater;
 uniform sampler2D mirrorMap;
 uniform mat4 mirrorVP;
 uniform vec2 mirrorPixel;
 uniform float mirrorOn;
 void main(){
   vec2 p=world.xz;
   vec3 viewDir=normalize(cameraPosition-world);
   vec3 n=texture2D(field,p*vec2(.014,.036)-vec2(.002,.013)*tick).rgb;
   vec3 m=texture2D(field,p*vec2(.019,.053)+vec2(.007,-.022)*tick).rgb;
   float depth=flow.x;
   vec3 water=mix(shallow,deep,smoothstep(-.02,1.78,depth)*(.83+.18*m.r));
   float footprint=length(fwidth(p));
   float detail=1.-smoothstep(.045,.45,footprint);
   vec2 swell=texture2D(field,p*vec2(.0052,.0129)+vec2(-.004,.0058)*tick).gb-.5;
   vec2 gradient=vec2(m.g+n.b-1.,m.b-n.g)*(.36+.49*detail)+swell*.42;
   // Follow the tangent of Willow Brook. The village channel flows east.
   float grade=.31*cos(p.y*.062)+.29*step(36.,p.y)+.272*cos(p.y*.17);
   vec2 along=world.y>1.?vec2(1.,0.):normalize(vec2(grade,1.));
   float river=world.y>1.?1.:smoothstep(10.,27.,p.y);
   float current=river*detail*smoothstep(.025,.61,depth);
   float centre=26.3+5.*sin(p.y*.062)+max(0.,p.y-36.)*.29+1.6*sin(p.y*.17);
   vec2 drift=world.y>1.?p.yx:vec2(p.x-centre,p.y);
   drift.y-=tick*1.08;
   float ribbons=texture2D(field,drift*vec2(.184,.023)+.016*swell).r;
   gradient+=vec2(-along.y,along.x)*current*(ribbons-.5)*.46;
   // Local runoff and wind roughen the mirror. The drop phase is continuous
   // across the bank and fades before reaching the next cell.
   float ringRain=0.;
   if(shower>.001){
     vec2 rainCell=p*1.57;
     float seed=fract(dot(floor(rainCell),vec2(.754877,.569841)));
     float age=fract(tick*1.37+seed);
     vec2 drop=fract(rainCell)-.5+vec2(seed-.5,fract(seed*23.)-.5)*.25;
     float pulse=(length(drop)-age*.366)*28.;
     ringRain=shower*detail*(1.-age)*smoothstep(.0,.1,age)*band(pulse,3.);
     gradient+=drop*ringRain*4.*sin(pulse);
   }
   vec3 normal=normalize(vec3(gradient.x*.168,1.,gradient.y*.186));
   float fresnel=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
   float scan=texture2D(field,vec2(.012,.11)*p+gradient*.009-vec2(.0,.015)*tick).r;
   water=mix(water,sky,(.051+fresnel*(.24+.478*scan))*(1.-.77*mirrorOn));
   // A shaded basin and a fallback silver column in performance mode.
   vec2 reflected=p+gradient*vec2(.6,1.03)+vec2((scan-.5)*2.33,0.);
   float basin=1.-smoothstep(7.,15.7,abs(reflected.x-35.7));
   float shadow=basin*(1.-smoothstep(-21.,-7.,reflected.y));
   water=mix(water,deep*.47,shadow*.52);
   float plume=(1.-smoothstep(.0,5.2,abs(reflected.x-35.47)))*shadow;
   water=mix(water,foam,plume*(.16+.29*n.g)*(1.-mirrorOn));
   float wake=distance(player.xz,p);
   float nearWake=inWater*(1.-smoothstep(.78,2.9,wake))*(1.-smoothstep(.5,1.91,abs(player.y-world.y)));
   float ring=fract(wake*.915-tick*.85+.05*n.b)-.45;
   float sunVisible=1.;
   if(mirrorOn>.5){
     vec4 projected=mirrorVP*vec4(world,1.);
     vec2 uv=.5+.5*projected.xy/max(.001,projected.w);
     // Orient the wave slopes in screen space, including when the camera
     // circles the swimmer. Keep the reflection attached at the shoreline.
     vec2 right=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));
     vec2 slope=.63*swell+.25*gradient;
     slope+=.096*nearWake*sin(ring*6.283185)*(p-player.xz)/max(.01,wake);
     vec2 offset=vec2(dot(slope,right),dot(slope,vec2(-right.y,right.x)));
     float amplitude=(.38+.62*detail)*(.34+.66*smoothstep(.02,.71,depth));
     uv+=offset*vec2(.012,.024)*amplitude;
     vec2 margin=min(uv,1.-uv);
     float border=smoothstep(.0,.034,min(margin.x,margin.y));
     // A short filter softens half-resolution pixel edges without smearing
     // silhouettes or losing the moving sun's high-range radiance.
     vec2 tap=mirrorPixel*vec2(.41,.79)*(1.+shower*.81+current*.31);
     vec3 light=.52*texture2D(mirrorMap,uv).rgb+
       .24*(texture2D(mirrorMap,uv-tap).rgb+texture2D(mirrorMap,uv+tap).rgb);
     float lum=dot(light,vec3(.2126,.7152,.0722));
     float visibility=(.414+.483*fresnel+.074*(1.-smoothstep(.08,.53,lum)))*border;
     float shelf=smoothstep(.015,.58,depth);
     water=mix(water,light*vec3(.866,.968,.989),visibility*(1.-.31*illustration)*mix(.48,1.,max(shelf,fresnel)));
     sunVisible=.23+.77*smoothstep(.47,1.38,lum);
   }
   vec2 bend=texture2D(field,p*.026+tick*vec2(-.003,.008)).rg-.5;
   float focus=focusLight(p,depth,bend)*(1.-fresnel)*(1.-.89*flow.y);
   water+=vec3(.21,.42,.33)*focus*(1.-.74*shadow)*detail;
   float glint=pow(max(0.,dot(reflect(-viewDir,normal),solar)),96.);
   float spark=smoothstep(.77,.96,(m.b+n.g)*.5)*smoothstep(.43,.68,n.r);
   float sunPath=waterPower*sunVisible*(1.-.83*flow.y);
   water+=foam*((.53*glint+2.07*glint*glint)*sunPath+spark*(.12+.76*sunPath)*detail);
   // Fine broken highlights and two rippling foam bands at the sand line.
   float shimmer=band(scan+.094*n.b-.697,.051)*smoothstep(.46,.82,n.g);
   water+=foam*shimmer*(.065+.21*sunPath)*detail;
   float crest=depth+.11*gradient.y+.067*sin(tick*1.76+p.x);
   float shore=band(crest-.09,.124)+.6*band(crest-.316,.052)*n.g;
   float wash=band(crest-.21,.29)*(1.-fresnel);
   water=mix(water,shallow*(.86+.36*scan),wash*.35);
   shore+=.32*ringRain+.24*current*smoothstep(.64,.86,ribbons)*smoothstep(.32,.69,m.g);
   float splash=length((p-vec2(35.6,-20.7))*vec2(.54,1.));
   float ripples=band(fract(splash*.58-.248*tick+.13*n.g)-.45,.096);
   shore+=smoothstep(.0,.4,n.g)*ripples*(1.-smoothstep(2.,5.,splash));
   shore+=(1.-smoothstep(1.,3.3,splash))*(.26+n.g*.7);
   float foamEdge=smoothstep(1.45,4.65,splash+.67*(m.g-.5));
   float arc=mix(.12,1.,foamEdge)*(1.-smoothstep(.45,1.17,shore));
   shore+=band(ring,.097)*nearWake*arc;
   water=mix(water,foam,clamp(shore*(.57+.22*n.r),.0,1.));
   if(illustration>.5){
     // Watercolour ribbons are anchored to the river, never to the screen.
     float stripe=p.y*7.6+2.1*swell.x+1.6*sin(p.x*1.95+tick*.92)-tick*1.82+3.*scan;
     float fleck=band(fract(stripe*.159155)-.5,.089)*smoothstep(.47,.69,scan+.16*n.g);
     float pool=smoothstep(.28,1.3,depth+.39*(m.r-.5));
     water=mix(water,mix(shallow,deep,pool),.18*(1.-clamp(shore+nearWake,0.,1.)));
     water*=mix(vec3(.92,1.07,1.02),vec3(.83,.96,1.13),pool);
     water+=foam*fleck*detail*(.13+.34*sunPath)*(1.-shower*.53);
   }
   // Short bridge shadows are embedded into the water for stability at distance.
   water*=1.-(.31-.103*mirrorOn)*flow.y;
   float haze=smoothstep(43.,209.,distance(cameraPosition,world));
   water=mix(water,sky,haze*(.72-.33*mirrorOn));
   float alpha=clamp(.41+.52*smoothstep(-.23,1.21,depth)+.44*shore+.28*fresnel,.36,.98);
   gl_FragColor=vec4(water,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
const fallsShader=shared+`
 void main(){
   vec2 p=vec2(flow.x,flow.y-.66*tick);
   vec3 a=texture2D(field,p*vec2(.34,.083)).rgb;
   vec3 b=texture2D(field,vec2(flow.x*.113,p.y*.11-tick*.021)).rgb;
   float curtain=.14+.49*a.r+.29*b.g;
   float streak=smoothstep(.55,.89,a.b*.69+b.b*.31);
   float edges=1.-smoothstep(.0,.079,min(flow.x,1.-flow.x));
   float boiling=1.-smoothstep(.0,.223,min(flow.y,1.-flow.y));
   vec3 water=mix(deep,shallow,curtain);
   float stripe=sin(flow.x*67.+a.r*2.)*.09+.075*sin(flow.x*17.+.47);
   water=mix(water,foam*1.24,clamp(.107+stripe+.61*streak+.74*edges+.74*boiling+.223*b.b,.01,1.));
   water=mix(water,foam,.24*illustration*smoothstep(.37,.67,streak+.24*b.g));
   gl_FragColor=vec4(water,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

export function makeWater(scene,terrain,tex){
  const rng01=rng(9762),rnd=(a,b)=>a+(b-a)*rng01(),pick=a=>a[Math.floor(rng01()*a.length)];
  const solids=[],rails=[], u={illustration:scene.userData.illustration||{value:0},tick:{value:0},field:{value:tex},player:{value:new V()},night:{value:0},solar:{value:new V()},shower:{value:0},inWater:{value:0}};
  let lake,renderMirror,brook,upper,reflectBrook;
  Object.assign(u,waterLight(scene))
  u.mirrorMap={value:null};u.mirrorOn={value:0};
  u.mirrorVP={value:new T.Matrix4()};u.mirrorPixel={value:new T.Vector2()};
  for(const key of ['deep','shallow','foam','sky'])u[key]={value:new T.Color()};
  function surface(points,uv,indices,frag,water,name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
    const m=new T.ShaderMaterial({vertexShader:vshader,fragmentShader:frag,uniforms:u,
      side:water?T.FrontSide:T.DoubleSide,transparent:water,depthWrite:!water});
    const mesh=new T.Mesh(g,m);mesh.name=name;scene.add(mesh);return mesh
  }
  {
    if(terrain.woodland){
      // A narrow channel one plateau above the lake. Use the actual bank
      // profile to place the breaking crests, including the stone ford.
      const y=villageOrigin.y-.124,p=[],uv=[],idx=[]
      for(let j=0;j<=12;j++)for(let i=0;i<=108;i++){
        const x=villageOrigin.x-27+i*.5,z=villageOrigin.z+7+(j-6)*.3125
        const k=p.length/3
        p.push(x,y,z)
        uv.push(Math.min(1.1,(y-terrain.height(x,z))*2.53),1.-Math.min(1,Math.abs(i-54)*.26))
        if(i&&j)idx.push(k-110,k-1,k,k-110,k,k-109)
      }
      upper={...u,planeY:{value:y},mirrorOn:{value:0},mirrorMap:{value:null},
        mirrorVP:{value:new T.Matrix4()},mirrorPixel:{value:new T.Vector2()}}
      brook=surface(p,uv,idx,lakeShader,true,'Woodland brook')
      brook.material.uniforms=upper
    }
    // Coincident horizontal grid with the land mesh, including its diagonals.
    const p=[],uv=[],id=[],stride=94;
    for(let j=-36;j<=174;j++)for(let i=0;i<stride;i++){
      const k=p.length/3,d=-terrain.height(i,j);
      p.push(i,0,j);
      let shadow=0;
      for(const b of bridges)if(Math.abs(i-b.x)<8)shadow=Math.max(shadow,Math.max(0,Math.min(1,3.1-Math.abs(j-b.z-.36))));
      uv.push(d,shadow);
      if(j>-36&&i>0&&Math.max(d,uv[(k-1)*2],uv[(k-stride)*2],uv[(k-stride-1)*2])>-.01){
        id.push(k-stride-1,k-1,k-stride,k-1,k,k-stride);
      }
    }
    lake=surface(p,uv,id,lakeShader,true,'Jade water');
  }

  // Batch opaque geometry by site. The shader on the water is independent of it.
  const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry();
  const bud=new T.IcosahedronGeometry(),post=new T.CylinderGeometry(1,1,1,8);
  const pad=new T.CylinderGeometry(1,1,.035,13,1,false,.17,TAU-.33);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
  const batch={p:[],n:[],c:[],i:[],finish:[]};
  const cedar=material.clone()
  cedar.onBeforeCompile=s=>{
    s.uniforms.cedarField={value:tex}
    const header='varying vec3 timberP;varying float hardware;\n'
    s.vertexShader=header+'attribute float fitting;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      timberP=position;hardware=fitting;
    `)
    s.fragmentShader=header+reliefNormal+'uniform sampler2D cedarField;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Knots displace the long fibres on each board. Filter rings at grazing angles.
      vec2 board=timberP.xz+vec2(.14,.22)*timberP.y;
      vec3 growth=texture2D(cedarField,board*vec2(.29,.047)).rgb;
      float warp=board.x+.082*growth.r+.012*growth.g;
      vec3 pores=texture2D(cedarField,vec2(warp*.86,board.y*.048)).rgb;
      vec2 cell=vec2(board.x*2.25,board.y*.48);
      vec2 centre=texture2D(cedarField,(floor(cell)*37.+.5)/512.,-12.).gb;
      vec2 q=fract(cell)-.22-.56*centre;
      float knot=smoothstep(.35,.64,centre.y)*(1.-smoothstep(.017,.23,length(q*vec2(1.,2.2))));
      float rings=warp*87.+6.2*knot+3.4*pores.r;
      float line=sin(rings)*(1.-smoothstep(1.,3.,fwidth(rings)));
      float split=smoothstep(.67,.83,pores.g)*smoothstep(.43,.69,growth.r);
      float deckOffset=min(abs(timberP.z-30.),abs(timberP.z-92.));
      float traffic=1.-smoothstep(.26,1.64,deckOffset+.36*growth.g);
      float wood=.77+.39*growth.r+.12*line+.2*(pores.b-.5)-.41*split-.48*knot*knot+.115*traffic;
      diffuseColor.rgb*=mix(vec3(.91,.94,.99)*max(.26,wood),vec3(.81+.35*growth.g),hardware);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      roughnessFactor*=mix(.82+.17*pores.r,.39+.28*growth.g,hardware);
      metalnessFactor=.72*hardware;
      normal=reliefNormal(vViewPosition,normal,mix(.009*wood,.001*growth.g,hardware));
    `)
  }
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),angle=new T.Euler(),normal=new T.Matrix3();
  const col=new T.Color(),v=new V(),w=new V(),scale=new V();
  function piece(g,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const offset=batch.p.length/3;
    matrix.compose(v.set(x,y,z),rot.setFromEuler(angle.set(rx,ry,rz,'YXZ')),scale.set(sx,sy,sz));normal.getNormalMatrix(matrix);
    const p=g.attributes.position,n=g.attributes.normal;col.setHex(c);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(matrix);
      w.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();
      batch.finish.push(c===0x674738||c===0xd3a660?1:0);
      batch.p.push(v.x,v.y,v.z);batch.n.push(w.x,w.y,w.z);
      const s=.91+.15*w.y;batch.c.push(col.r*s,col.g*s,col.b*s)
    }
    if(g.index)for(let i of g.index.array)batch.i.push(i+offset);
    else for(let i=0;i<p.count;i++)batch.i.push(i+offset)
  }
  function flush(name){
    const g=new T.BufferGeometry();
    for(const [key,array] of [['position',batch.p],['normal',batch.n],['color',batch.c]])g.setAttribute(key,new T.Float32BufferAttribute(array,3));
    const deck=name==='Cambered cedar bridge'
    if(deck)g.setAttribute('fitting',new T.Float32BufferAttribute(batch.finish,1))
    batch.finish=[]
    g.setIndex(batch.i);const mesh=new T.Mesh(g,deck?cedar:material);mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
    batch.p=[];batch.c=[];batch.n=[];batch.i=[];
  }
  const browns=[0xb97543,0xc68950,0xca8f57,0xba7741,0xd59655];
  const gray=[0x78858a,0x6c8288,0x93a097,0x718786,0x50717e,0x79858b];
  const greens=[0x5fa550,0x679942,0x8fb647,0x679e35];
  for(const b of bridges){
    const x=b.x,z=b.z,deck=d=>.69+.67*(1-(d/8)**2),tilt=d=>Math.atan(-1.34*d/64);
    for(let j=0;j<36;j++){
      const d=(j+.5)/36*16-8,y=deck(d),a=tilt(d);
      piece(cube,pick(browns),x+d,y-.106,z,.429/Math.cos(a),.21,4.66,0,0,a);
      for(let s of [-1,1]){
        const nz=z+s*2.024;
        piece(post,0x674738,x+d,y+.012,nz,.038,.032,.038,0,0,a);
        if(j%3===0)piece(cube,0xa25c33,x+d-.12,y+.004,z,.018,.013,2.076,0,0,a);
      }
    }
    for(let s of [-1,1]){
      const nz=z+s*2.186;
      // A continuous edge for the player capsule stops swimmers from stepping
      // directly onto the raised deck. Its ends stay open for normal traversal.
      for(let i=0;i<=36;i++){
        const d=i*16/36-8;
        rails.push({x:x+d,z:nz,r:.18,h:deck(d)+.86-terrain.height(x+d,nz)});
      }
      for(let i=0;i<=8;i++){
        const d=i*2-8,y=deck(d);
        piece(post,0x835136,x+d,y+.222,nz,.127,1.355,.127);
        piece(post,0x5a4536,x+d,y+.84,nz,.168,.154,.168);
        piece(post,0xd3a660,x+d,y+.631,nz,.133,.11,.133);
        if(i%2===1)piece(post,0x614934,x+d,(y-2.662)/2,nz,.215,y+2.59,.215);
        if(i<8){
          const m=d+1,a=tilt(m);
          for(let [h,k] of [[-.295,.236],[.794,.129],[.414,.06]]){
            piece(cube,h<0?0x67422e:0x9a5833,x+m,deck(m)+h-.009,nz,2.027/Math.cos(a),k,k,0,0,a);
          }
        }
      }
    }
    flush('Cambered cedar bridge');
  }

  // Lilies cluster in small sheltered eddies. Avoid walkable bridge surfaces.
  for(let j=0;j<38;j++){
    let angle=rng01()*TAU,z=j<16?-7+19*Math.cos(angle):rnd(17,145);
    let x=j<16?29+18*Math.sin(angle):river(z)+(j%2?-1.9:1.9);
    for(let i=0;i<5;i++){
      const xx=x+rnd(-1.03,1.03),zz=z+rnd(-1.15,1.15),r=rnd(.19,.46);
      if(terrain.height(xx,zz)>-.29||terrain.deck(xx,zz)>-1||zz<-19&&Math.abs(xx-35)<9)continue;
      piece(pad,pick([0x32885d,0x4db863,0x91c63a]),xx,.043+rng01()*.026,zz,r,1,r,0,rnd(0,TAU));
      if(i===0||rng01()<.09){
        for(let q=0;q<7;q++){
          const a=q*TAU/7;
          piece(bud,q%2?0xffbcce:0xfff4e2,xx+.125*Math.sin(a),.15,zz+.125*Math.cos(a),.083,.064,.156,-.56,a);
        }
        piece(bud,0xffbe48,xx,.19,zz,.106,.109,.106);
      }
    }
  }
  flush('Water lilies');

  for(let j=0;j<107;j++){
    const a=rng01()*TAU, z=j<47?-7+24*Math.cos(a):rnd(15,148);
    const x=j<47?29+23*Math.sin(a):river(z)+(j%2?-3.71:3.71);
    if(bridges.some(b=>Math.abs(z-b.z)<5.1)||terrain.path(x,z)>.1) continue;
    const r=rnd(.21,1.03),y=terrain.height(x,z);
    piece(rock,pick(gray),x,y-.071,z,r,r*.88,r*.824,rnd(-.44,.44),a);
    if(r>.71)solids.push({x,z,r:r*.74,h:r*.82});
    if(y>-.37)piece(rock,pick(greens),x,y+r*.53,z,r*.672,r*.221,r*.66,.028,a);
  }
  flush('River cobbles');

  // Faceted stone made from irregular rings. Independent seeds keep the playable
  // shoreline constant when changing the amount of rock or botanical detail.
  const rr=rng(99323),dr=(a,b)=>a+(b-a)*rr(),sample=a=>a[Math.floor(rr()*a.length)];
  const basalt=[0x385965,0x587786,0x4c7374,0x6c7f7b,0x6c807c,0x728990,0x6e7879];
  const lush=[0x2c7358,0x428d4d,0x8ab442,0x5cac4b,0x399657,0x85b542,0x92b541];
  const tangent=new V(),dir=new V();
  function face(a,b,c,tint,luminance) {
    const off=batch.p.length/3;
    tangent.subVectors(b,a).cross(dir.subVectors(c,a)).normalize();
    col.setHex(tint).multiplyScalar(luminance);
    for(const point of [a,b,c]){
      batch.p.push(point.x,point.y,point.z);
      batch.n.push(tangent.x,tangent.y,tangent.z);
      batch.c.push(col.r,col.g,col.b);
    }
    batch.i.push(off,off+1,off+2);
  }
  function crag(x,z,r,base,top,angle,tint,moss){
    const n=11,h=top-base,tilt=dr(-.154,.156),slant=dr(-.091,.124);
    const wave=Array.from({length:n},()=>dr(-.082,.058));
    const rings=[[-.04,1.09],[.25,1.02],[.49,.98],[.596,1.021],[.766,.949],[.893,.907],[.96,.811],[.997,.654],[1.03,.372]];
    let prev;
    for(let j=0;j<rings.length;j++){
      const [u,t]=rings[j],curr=[];
      for(let i=0;i<n;i++){
        const a=angle+TAU*i/n+dr(-.067,.067);
        const d=r*(t+wave[i]+dr(-.068,.058));
        const y=base+h*u+r*(dr(-.032,.032)+Math.sin(a*2+.4)*.183);
        const X=x+Math.sin(a)*d+r*tilt*u,Z=z+Math.cos(a)*d+r*slant*u;
        curr.push(new V(X,y,Z));
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n,wet=u<.5;
        const c=u>.96?rr()<.4?moss:sample(lush):rr()<.44?sample(basalt):tint;
        const brightness=dr(.81,1.147)*(wet?.72:1);
        face(prev[i],prev[k],curr[i],c,brightness);
        face(curr[i],prev[k],curr[k],c,brightness*dr(.81,1.15));
      }
      prev=curr;
    }
    const center=new V(x+tilt*r,top+r*.102,z+slant*r);
    for(let i=0;i<n;i++)face(prev[i],prev[(i+1)%n],center,sample(lush),1);
  }
  function fern(x,y,z,s){
    for(let j=0;j<7;j++){
      const a=j*TAU/7,r=dr(.19,.45)*s;
      piece(bud,sample(lush),x+r*Math.sin(a),y+.23*s,z+r*Math.cos(a),.115*s,.062*s,.54*s,dr(-1.06,-.23),a);
    }
    if(rr()>.46)piece(bud,sample([0xffca35,0xffedc5,0xff9b86]),x,y+s*.657,z,.115*s,.157*s,.115*s);
  }
  function column(x,z,r,top){
    const base=Math.min(-2,terrain.height(x,z)-.45),angle=rng01()*PI;
    crag(x,z,r,base,top,angle,pick(gray),pick(greens));
    // Talus, fractured shelves and pockets of scrub interrupt the vertical faces.
    for(let i=0;i<12;i++){
      const a=dr(-2.57,1.75),k=i<5?dr(.034,.163):dr(.17,.912);
      const y=terrain.height(x,z)+(top-terrain.height(x,z))*k;
      const d=r*(1.006-.186*k),u=x+Math.sin(a)*d,v=z+Math.cos(a)*d;
      const q=r*dr(.166,.425),h=q*dr(.681,1.89);
      piece(rock,sample(basalt),u,y,v,q*1.366,h,q*.771,dr(-.56,.39),a,dr(-.65,.66));
      if(rr()>.37){
        const height=y+.658*h;
        piece(bud,sample(lush),u,height,v,q*1.069,q*.484,q*.824,dr(-.15,.3),a,.26);
        if(i<5)fern(u,height+.174*q,v,q*.79);
      }
    }
    for(let i=0;i<9;i++){
      const a=i*TAU/9,d=dr(.49,.746)*r,xx=x+d*Math.sin(a),zz=z+d*Math.cos(a);
      const height=top+r*dr(-.078,.176);
      piece(rock,pick(greens),xx,height,zz,dr(.22,.476)*r,r*dr(.164,.33),dr(.2,.469)*r,.26,a,.27);
      if(i%4===0)fern(xx,height+.12*r,zz,.97);
      if(i%2===0)continue;
      const length=Math.min(1+rng01()*3.747,top-.23);
      for(let j=0;j<7;j++){
        const f=j/7,spread=.856+.192*f;
        const px=x+spread*r*Math.sin(a)+.171*Math.cos(j*.85),py=top-f*length,pz=z+spread*r*Math.cos(a)+.1;
        const l=.404*(1-.534*f);
        piece(bud,pick(greens),px,py,pz,l,Math.max(.35,length*.132),l,.13,a,j%2?.39:-.39);
        if(j%3===0)piece(bud,sample(lush),px-l*.78,py-.022,pz+.046,l*.891,l*.335,l*.264,.34,a,.69);
      }
    }
    solids.push({x,z,r:r*.94,h:Math.max(.36,top+.42-terrain.height(x,z))});
  }
  // Pale caprock on the existing waterfall spine, visible from the
  // valley approach even with distant ground detail disabled.
  for(let i=0;i<4;i++)piece(rock,i%2?0xddcfad:0xb7c9c4,
   43.7-i*.53,9.21+i*.79,-24.24-i*.33,3.96-i*.48,.86,2.64-i*.26,.08,i*.47,-.09);
  for(let i=0;i<7;i++)column(24+4.19*i,-33.41+rnd(-1.1,1.1),rnd(3.36,4.22),[9,13,15.21,15.42,17.64,15.49,10.41][i]);
  for(let [x,z,r,h] of [[24,-29,3.3,6.8],[27,-26,3.63,8.7],[29.6,-27.66,3.09,11.72],
    [41.54,-27.74,3.63,12.45],[45,-25.72,4.14,9.03],[48.76,-22.67,2.76,6.33],
    [31.56,-26.82,3.74,6.42],[36.72,-26.72,3.76,6.42],[40.449,-24.24,2.9,7.61],
    [30,-21.65,2.133,4.26],[41.44,-21,2.146,3.91],[44.85,-20.47,2.4,2.17]])column(x,z,r,h);

  flush('Moss and basalt');

  const impacts=[];
  function cascade(x,y,z,endY,fallZ,width,spread){
    const p=[],uv=[],id=[],cols=width<2?14:42,rows=25;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const v=j/rows,s=i/cols,k=p.length/3,a=s*TAU;
      const wobble=.127*Math.sin(a*8)+.112*Math.cos(a*16);
      const xx=x+(s-.5)*(width+v*spread)+.159*v*Math.cos(a*4)+.21*Math.sin(v*7+s);
      const yy=y+(endY-y)*v*v+wobble*(1-v);
      const zz=z+v*(fallZ-z)+wobble+.44*Math.sin(a*3)*v*v;
      if(j===rows)impacts.push(xx,Math.max(.026,yy+.23),zz);
      p.push(xx,yy,zz);uv.push(s,v);
      if(i>0&&j>0)id.push(k-cols-2,k-1,k-cols-1,k-1,k,k-cols-1);
    }
    surface(p,uv,id,fallsShader,false,'Water veil');
  }
  cascade(35.05,16.41,-32.41,6.54,-24.53,5.71,1.91);
  cascade(35.54,7.363,-25.62,-.67,-20.03,7.02,1.31);
  cascade(28.29,9.11,-26.14,-.64,-19.987,1.24,.67);
  cascade(42.023,12.57,-27.457,6.94,-24.134,1.21,.164);
  cascade(43.673,9.212,-25.811,-.43,-18.952,.782,.334);
  cascade(31.251,11.776,-27.941,5.56,-23.429,.688,.215);
  const spray=[],origins=[];
  for(let i=0;i<469;i++){
    const anchor=(i*67%(impacts.length/3))*3;
    origins.push(impacts[anchor],impacts[anchor+1],impacts[anchor+2]);
    spray.push(rnd(-1,1),rng01(),rng01(),0);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(origins,3));
  g.setAttribute('seed',new T.Float32BufferAttribute(spray,4));
  const drops=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`
      attribute vec4 seed;uniform float tick;varying float fade;
      void main(){
        float mist=1.-step(.145,seed.z);
        float t=fract(seed.y+tick*(.79+seed.z*.42-.498*mist));
        vec3 p=position;
        p.x+=seed.x*(.12+t*.66);
        p.y+=4.*t*(1.-t)*(.12+1.136*seed.z)+mist*t*1.6;
        p.z+=sin(seed.x*23.)*.13+t*(.27+seed.z*1.89);
        fade=(.85-.6*t)*smoothstep(0.,.3,1.-t)*(1.-.802*mist);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((971.-903.*seed.z+mist*1886.)/max(1.,-mv.z),1.,285.);
      }`,
    fragmentShader:`
      varying float fade;uniform vec3 foam;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(foam*1.43,(1.-smoothstep(.041,.49,d))*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  drops.name='Pearl spray';g.boundingSphere=new T.Sphere(new V(35.55,4,-22),14);scene.add(drops);

  let current=-1,lastTime=0,sunStrength=1
  const swatches=['deep','shallow','foam','sky'].map(k=>u[k].value)
  const targets=swatches.map(()=>new T.Color())
  const palettes=[
    [0x096a7e,0x4cb9a5,0xedfffa,0x79d5f3,-.405,.345,-1],
    [0x205c8d,0x56bcae,0xffedd5,0xf8b99e,-.55,.167,-1],
    [0x062657,0x0b7796,0x83ccef,0x3d679a,.52,.39,-1]
  ];
  function update(time,playerPos,mode=0,solar,cloud=0,shower=0,inWater=true){
    u.shower.value=shower;u.inWater.value=Number(inWater);
    const blend=current<0?1:1-Math.exp(-4*Math.max(0,time-lastTime))
    lastTime=time
    if(mode!==current){
      const [a,b,c,d,x,y,z]=palettes[mode];
      targets[0].set(a);targets[1].set(b);targets[2].set(c);targets[3].set(d);
      u.solar.value.set(x,y,z).normalize();u.night.value=Number(mode===2);current=mode;
    }
    if(solar)u.solar.value.copy(solar).normalize();
    u.waterSun.value.copy(u.solar.value);u.waterTime.value=time;
    for(let i=0;i<4;i++)swatches[i].lerp(targets[i],blend)
    sunStrength+=([1,.52,.015][mode]-sunStrength)*blend
    u.waterPower.value=sunStrength*(1-.9*cloud);
    u.tick.value=time;u.player.value.copy(playerPos);
  }
  function reflect(renderer,world,camera,enabled,profile=false){
    u.mirrorOn.value=0;
    if(upper)upper.mirrorOn.value=0
    if(!enabled||typeof window==='undefined'||!renderer?.isWebGLRenderer||!camera?.isPerspectiveCamera)return;
    // Share the reflection budget. Only render the nearer visible surface.
    if(brook&&Math.abs(camera.position.z-villageOrigin.z-7)<30&&Math.abs(camera.position.x-villageOrigin.x)<42){
      reflectBrook??=makeReflection(brook,upper)
      reflectBrook(renderer,world,camera,profile)
      if(upper.mirrorOn.value)return
    }
    if(!renderMirror)renderMirror=makeReflection(lake,u);
    renderMirror(renderer,world,camera,profile);
  }
  update(0,new V(0,0,0),0);
  return {solids:solids.concat(rails),update,reflect};
}
