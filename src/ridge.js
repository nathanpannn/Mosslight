import * as T from 'three'
import {rng,noise,nest,ease,clamp,TAU} from './land.js'
import {plantGeometry,leafSpray,leafSprayMap} from './foliage.js'

const {sin,cos,min,max,hypot}=Math
const tint=(hex,f)=>new T.Color(hex).multiplyScalar(f)
const jade=[0x104b49,0x20905f,0xa9d949]
const alder=[0x245e45,0x5aab36,0xd2ed59]
const willow=[0x105044,0x329f6a,0x98dc64]

// Index each material in a single stream, including the small isolated shoots.
function stream(){
  const xyz=[],norm=[],colors=[],uv=[],idx=[]
  function vertex(x,y,z,nx,ny,nz,c){
    const inv=1/hypot(nx,ny,nz)
    xyz.push(x,y,z);norm.push(nx*inv,ny*inv,nz*inv)
    colors.push(c.r,c.g,c.b);uv.push((x+.67*z)*.25,(y-.37*z)*.29)
    return xyz.length/3-1
  }
  function connect(a,b){
    for(let i=0;i<a.length;i++){
      const k=(i+1)%a.length
      if(a[i]!==a[k])idx.push(a[i],b[k],a[k])
      if(b[i]!==b[k])idx.push(a[i],b[i],b[k])
    }
  }
  function submit(scene,name,material){
    if(!idx.length)return
    const g=new T.BufferGeometry()
    for(const [attr,data,size] of [['position',xyz,3],['normal',norm,3],['color',colors,3],['uv',uv,2]])
      g.setAttribute(attr,new T.Float32BufferAttribute(data,size))
    g.setIndex(idx);g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  return {vertex,connect,submit}
}

function stoneBrush(){
  const size=128,px=new Uint8Array(size*size*4).fill(255)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=(i+j*size)*4
    const brush=noise(i*.125,j*.125,15)*.39+noise(i*.25,j*.25,31)*.37+noise(i*.5,j*.5,63)*.24
    const d=clamp(191+(brush-.5)*256,70,255)
    px[k]=px[k+1]=px[k+2]=d
  }
  const map=new T.DataTexture(px,size,size,T.RGBAFormat)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.needsUpdate=true
  return map
}

function ridgeMaterial(scene,rock=false,sprays=false){
  const material=new T.MeshLambertMaterial({map:sprays?leafSprayMap(256,new Map()):stoneBrush(),vertexColors:true,
    flatShading:rock,color:tint(0xffffff,sprays?1.08:1.39)})
  if(sprays){
    material.side=T.DoubleSide;material.alphaTest=.41
  }
  // A camera orbit outside the trail can graze a crown. Leave the player
  // visible through it without fading the plants on the opposite cliff.
  material.onBeforeCompile=shader=>{
    shader.uniforms.autumn=scene.userData.autumn||{value:0}
    shader.vertexShader='uniform float autumn;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      float amber=smoothstep(-.7,1.12,sin(p.x*.31)+cos(p.z*.35)+sin(p.y*.66)*.56);
      float value=clamp(color.g*1.33,0.,1.);
      vec3 warm=mix(vec3(.89,.054,.018),vec3(1.04,.386,.018),amber)*(.07+.93*value);
      warm+=vec3(.25,.18,.045)*smoothstep(.58,.94,value);
      if(color.b<color.g*.84&&color.g>color.r*.81)vColor.rgb=mix(vColor.rgb,warm,autumn*${rock?'.74':'.96'});
    `)
    if(sprays)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(vViewPosition.z<11.6){
        float z=vViewPosition.z;
        float r=length(vViewPosition.xy*vec2(1.,.77));
        float hole=mix(3.3,1.15,smoothstep(1.,9.,z));
        float solid=max(smoothstep(9.,11.6,z),smoothstep(hole,hole+1.28,r));
        float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
        if(solid<threshold+.00001) discard;
      }
    `)
  }
  return material
}

function tuft(b,r,x,y,z,w,h,d,palette,light,large=false){
  const [base,mid,top]=palette.map(c=>tint(c,light))
  const sides=large?9:7,rows=large?5:4,phase=TAU*r()
  const trailSide=z>-104&&z<-60&&x>-51&&x<24
  const detail=trailSide?rng(Math.floor((x+62)*12672+z*8528)):null
  let prev=Array(sides).fill(b.vertex(x,y-h,z,0,-1,0,base))
  for(let j=1;j<rows;j++){
    const theta=(j/rows-.5)*Math.PI,u=sin(theta),v=cos(theta),row=[]
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides+phase+.25*j
      const f=(1+.15*sin(3*a+u*3)+.11*cos(4*a-u+phase))*v
      const nx=cos(a)*f,nz=sin(a)*f
      const ny=u+.18*v*sin(3*a+phase)+.068*cos(j+a*4)
      const c=ny<0?mid.clone().lerp(base,-ny):mid.clone().lerp(top,ny)
      const px=x+w*nx,py=y+h*ny,pz=z+d*nz
      row.push(b.vertex(px,py,pz,nx,ny+.34,nz,c.multiplyScalar((.79+r()*.33)*(.82+.21*ease(-.65,.34,ny)))))
      if(detail&&detail()<.71){
        const len=min(1,w*(.48+.3*detail()))
        if(!b.clear(px,pz,3+len))continue
        const tip=c.clone().lerp(top,.09+detail()*.22)
        leafSpray(b.sprays,px,py,pz,a+detail()-.5,len,ny*.41+detail()-.56,tip,0,(detail()-.5)*1.58)
      }
    }
    b.connect(prev,row);prev=row
  }
  b.connect(prev,Array(sides).fill(b.vertex(x,y+h,z,0,1,0,top)))
}

function stem(b,sections,sides){
  let prev
  for(const [x,y,z,w] of sections){
    const row=[]
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides,c=cos(a),s=sin(a),ridge=sin(3*a+y*.59)*.12
      row.push(b.vertex(x+c*w*(1+ridge),y,z+s*w*(1+ridge),c,.09,s,tint(0x805034,.92+2.25*ridge)))
    }
    if(prev)b.connect(prev,row)
    prev=row
  }
}

function tree(b,r,terrain,x,z,h,down,palette){
  // Several slender stems emerge from a low thicket on the downhill side.
  const y=terrain.height(x,z),dx=cos(down),dz=sin(down)
  const slim=palette===jade,spread=h*(slim?.207:.281)
  const ax=x+dx*h*.109,az=z+dz*h*.109
  const mx=x+dx*h*.056,mz=z+dz*h*.056
  const s=terrain.slope(x,z)
  stem(b,[[x,y-.56-h*.06*s,z,h*.047],[x,y+.11,z,h*.037],
    [mx,y+h*.39,mz,h*.022],[ax,y+h*.76,az,h*.009]],6)
  const phase=r()*TAU
  tuft(b,r,ax,y+h*.77,az,spread,h*(slim?.34:.26),spread*.95,palette,1.08,true)
  for(let i=0;i<4;i++){
    const a=phase+i*2.4,dist=(.63+.34*r())*spread
    const qx=ax+cos(a)*dist,qz=az+sin(a)*dist,qy=y+h*(.44+i*.063+r()*.062)
    const f=.56+.23*r()
    if(i<3)stem(b,[[mx,y+h*.35,mz,h*.014],[qx,qy,qz,h*.006]],4)
    tuft(b,r,qx,qy,qz,spread*f,h*f*(slim?.38:.26),spread*f,palette,.8+r()*.27)
  }
  tuft(b,r,x,y+h*.083,z,h*.22,h*.19,h*.18,willow,.79)
}

// Each exposed shelf is narrow in the direction of the slope and long along
// the contour. Its bottom edge is buried individually at every sample.
function shelf(b,r,t,x,z,w,a){
  const dx=cos(a),dz=sin(a),s=t.slope(x,z)
  const depth=min(.63*w,1.45/s),y=t.height(x,z)+.22+w*.16
  const sides=8,facets=[]
  for(let i=0;i<sides;i++){
    const v=i*TAU/sides+.21,f=.8+.23*r()
    const u=depth*cos(v)*f,off=w*sin(v)*f
    const rx=dx*u-dz*off,rz=dz*u+dx*off
    const cap=y+w*(.082*cos(v*2.73)+.05*r())
    const floor=min(cap-.48,t.height(x+rx,z+rz)-.85)
    facets.push({rx,rz,cap,floor,value:.82+r()*.27})
  }
  let prev
  const variation=.88+r()*.21
  for(const [scale,k,c] of [[1,0,0x2d4846],[1.02,.64,0x5d7276],[.89,.86,0x879083],[.84,.92,0x547c43],[.74,1,0x95b849]]){
    const row=facets.map(({rx,rz,cap,floor,value})=>
      b.vertex(x+rx*scale,floor+(cap-floor)*k,z+rz*scale,rx,k,rz,tint(c,value*variation)))
    if(prev)b.connect(prev,row)
    prev=row
  }
  b.connect(prev,Array(sides).fill(b.vertex(x,y+.023,z,0,1,0,tint(0xb1cc57,variation))))
}

export function makeRidge(scene,terrain){
  const r=rng(872421),leaves=stream(),stone=stream(),trees=[]
  const {slope,height,path}=terrain
  const distance=(x,z)=>hypot(x-nest.x,z-nest.z)
  const routes=terrain.routes.flat().filter(p=>distance(p.x,p.z)<62)
  function clear(x,z,radius){
    const d=distance(x,z)
    if(d<20||d>49||path(x,z)>.004||terrain.room(x,z)<.42)return false
    for(const p of routes)if((p.x-x)**2+(p.z-z)**2<radius*radius)return false
    return true
  }
  function downhill(x,z){
    return Math.atan2(height(x,z-.5)-height(x,z+.5),height(x-.5,z)-height(x+.5,z))
  }
  function sample(){
    const a=r()*(r()<.64?Math.PI:TAU),d=21+r()*27
    return [nest.x+cos(a)*d,nest.z+sin(a)*d]
  }
  leaves.sprays=plantGeometry();leaves.clear=clear
  // Narrow, broken runs of rock mark out the steepest parts of the pass.
  for(let i=0,count=0;i<470&&count<118;i++){
    const [cx,cz]=sample(),a=downhill(cx,cz)
    if(slope(cx,cz)<1.42||!clear(cx,cz,4.13))continue
    const span=1.05+r()*1.21
    for(let j=-2;j<=2;j++){
      const k=span*j*.97,x=cx-sin(a)*k+.76*r(),z=cz+cos(a)*k+.76*r()
      const w=span*(1-.16*Math.abs(j))*(.84+.36*r())
      if(slope(x,z)<1.21||!clear(x,z,3.25+w))continue
      shelf(stone,r,terrain,x,z,w,a);count++
    }
  }
  // Varying height and tree species within each copse keeps the ridge ragged.
  for(let i=0;i<750&&trees.length<116;i++){
    const [cx,cz]=sample(),angle=downhill(cx,cz)
    if(!clear(cx,cz,5.45)||slope(cx,cz)<.84)continue
    const f=noise(cx*.087,cz*.087),kind=r()<.44?jade:r()<.5?alder:willow
    if(f<.32)continue
    for(let j=0;j<5;j++){
      const side=j?((j%2?1:-1)*Math.ceil(j/2)*(3.44+r()*1.74)):0
      const tilt=angle+.54*(r()-.5)
      const x=cx-side*sin(tilt),z=cz+side*cos(tilt)
      const h=min(4.5+4.37*r(),5.2+.39*(distance(x,z)-20))
      if(!clear(x,z,h*.54+3.71)||slope(x,z)<.89)continue
      if(trees.some(p=>(p.x-x)**2+(p.z-z)**2<(.31*(p.h+h))**2))continue
      trees.push({x,z,h})
      tree(leaves,r,terrain,x,z,h,downhill(x,z),r()<.76?kind:alder)
    }
  }
  // Low banks of fern and hazel tuck into the spaces between the alders.
  for(let i=0,count=0;i<1600&&count<665;i++){
    const [cx,cz]=sample(),angle=downhill(cx,cz)
    if(!clear(cx,cz,3.54)||slope(cx,cz)<.72)continue
    const n=3+Math.floor(r()*5),size=.69+r()*.97
    const tint=r()*.28+.83,palette=r()<.5?willow:alder
    for(let j=0;j<n;j++){
      const k=(j-n*.5)*size*.87,a=angle+.59*(r()-.5)
      const x=cx-sin(a)*k,z=cz+cos(a)*k
      const w=size*(.66+.52*r())*(1-.38*Math.abs(j/n-.5))
      if(!clear(x,z,w*1.22+2.93)||slope(x,z)<.66)continue
      tuft(leaves,r,x,height(x,z)+.14,z,w,w*(.6+.4*r()),.92*w,palette,tint)
      count++
    }
  }
  // Wind-pruned saplings fill the narrow strips between switchbacks. Keep the
  // uppermost ones short so the old camphor still has a clear silhouette.
  for(const [x,z,h] of [[-22,-92,4.6],[-17,-93.5,3.5],[-12,-92.3,2.9],[-6,-92.5,3.4],
    [-2,-94,3.1],[-22,-77,4.7],[-18,-78,4],[-13,-77,4.6],[-7,-79,4.1],[-7,-74,4.1],
    [1,-73,4.1],[4,-75,4.9],[8,-80,5.3],[13,-89,4.2],[-36,-87,5.2],[-40,-80,4.1]]){
    if(!clear(x,z,3.3+.49*h)||slope(x,z)<.71||trees.some(p=>hypot(x-p.x,z-p.z)<2.8))continue
    tree(leaves,r,terrain,x,z,h,downhill(x,z),r()<.54?alder:jade)
  }
  const pass=terrain.routes.at(-1)
  let scrub=0,rocks=0
  for(let i=3;i<pass.length-2&&scrub<336;i+=2){
    const p=pass[i],q=pass[i+1],angle=Math.atan2(q.z-p.z,q.x-p.x)
    for(const sign of [-1,1]){
      if(noise(i*.034,sign*6.3)<.32)continue
      for(let j=0;j<4;j++){
        const d=sign*(3.78+r()*2.08),u=r()*2.6-1.3
        const x=p.x-sin(angle)*d+cos(angle)*u,z=p.z+cos(angle)*d+sin(angle)*u
        const w=min(.68+.76*r(),Math.abs(d)-2.85)
        if(!clear(x,z,2.87+1.23*w)||slope(x,z)<.76)continue
        if(rocks<29&&j===0&&slope(x,z)>1.76&&r()<.57){
          shelf(stone,r,terrain,x,z,w,downhill(x,z))
          rocks++
        }else{
          tuft(leaves,r,x,height(x,z)+.09,z,w,w*(.6+.41*r()),w,r()<.52?willow:alder,.89+r()*.29)
          scrub++
        }
      }
    }
  }
  leaves.submit(scene,'Acorn Pass • alder groves',ridgeMaterial(scene))
  stone.submit(scene,'Acorn Pass • mossy shelves',ridgeMaterial(scene,true))
  // Individual tips and twigs on the pass are only resolved from the trail.
  const lod=new T.LOD(),detail=leaves.sprays.finish()
  lod.position.set(nest.x,35,nest.z+32)
  detail.translate(-lod.position.x,-lod.position.y,-lod.position.z)
  const mesh=new T.Mesh(detail,ridgeMaterial(scene,false,true))
  mesh.receiveShadow=mesh.castShadow=true;mesh.name='Acorn Pass • alder sprays'
  lod.addLevel(mesh,0);lod.addLevel(new T.Group(),72,.12)
  scene.add(lod)
}
