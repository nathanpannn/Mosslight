import * as T from 'three'
import {TAU,rng,noise,foothill} from './land.js'

// Tapering branchlets give distant trees a broken skyline. The mip chain
// keeps the fine needles from sparkling when the camera pans across a ridge.
function cedarTexture(){
 const w=256,h=512,px=new Uint8Array(w*h*4),random=rng(7123)
 function blade(x,y,u,v,r,tone){
  const n=Math.ceil(Math.hypot(u,v))
  for(let i=0;i<=n;i++){
   const t=i/n,dx=Math.round(x+u*t),dy=Math.round(y+v*t),size=r*(1-.89*t)
   for(let j=-Math.floor(size);j<=size;j++)for(let k=-Math.floor(size);k<=size;k++){
    if(k*k+j*j>size*size||dx+j<1||dx+j>=w-1||dy+k<1||dy+k>=h-1)continue
    const o=4*((dy+k)*w+dx+j)
    const value=Math.min(255,tone*(.83+.34*t))
    px[o]=value;px[o+1]=value;px[o+2]=value;px[o+3]=255
   }
  }
 }
 blade(128,0,0,506,7.5,128)
 for(let j=0;j<46;j++)for(const side of [-1,1]){
  const v=j/46,y=71+432*v+random()*8,r=(.9-v*.83)*(.82+random()*.21)*(.72+.28*Math.cos(v*TAU*7))
  const len=side*121*r,dy=-r*72+v*12
  const tone=111+70*v+random()*57
  blade(128,y,len,dy,6.7,tone)
  for(let k=0;k<20;k++){
   const t=k*.049,x=128+t*len,z=y+dy*t
   const spread=r*(1.13-.68*t)+.18
   blade(x,z,side*(11+random()*16)*spread,(34+random()*15)*spread,4.1+spread*3,tone+17)
   blade(x,z,side*(4+random()*14)*spread,-26*spread,3+spread*4,tone-21)
  }
 }
 const tex=new T.DataTexture(px,w,h)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
export function woods(scene,t){
 const random=rng(88202),p=[],c=[],uv=[],normals=[],ix=[]
 // Tiered cedar silhouettes cover the outer rim. A few scattered stands
 // reach down to the brook. All trunks lie beyond the playable radius.
 for(let i=0;i<4300;i++){
  const a=random()*TAU,r=157+random()*36,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(noise(x*.084,z*.079)<.35||Math.abs(x)>174||Math.abs(z)>174)continue
  const y=foothill(t,x,z)-1.25,h=4.1+random()*10.8,w=h*(.13+random()*.175)
  const col=new T.Color(0x122932).lerp(new T.Color(0x486652),random()*.97)
  if(random()<.18)col.lerp(new T.Color(0x906035),.64)
  for(let k=0;k<3;k++){
   const th=a+i*1.123+k*TAU/6,dx=Math.cos(th),dz=Math.sin(th)
   const rad=w*(1.47+random()*.37),height=h*(1.03-.032*k)
   const start=p.length/3
   for(let j=0;j<3;j++)for(let side=-1;side<=1;side++){
    const t=j*.5,dist=side*rad*(1-.21*t),fold=Math.abs(side)*rad*.26
    p.push(x+dx*dist-dz*fold,y+t*height-Math.abs(side)*rad*.32,z+dz*dist+dx*fold)
    const brightness=.83+1.78*t
    c.push(col.r*brightness,col.g*brightness,col.b*brightness)
    normals.push(dx*side,.83,dz*side);uv.push(.5+.5*side,t)
    const v=start+3*j+side+1
    if(j&&side>=0)ix.push(v-4,v-1,v,v-4,v,v-3)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(ix)
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const m=new T.MeshLambertMaterial({vertexColors:true,map:cedarTexture(),alphaTest:.37,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.calendar=scene.userData.calendar||{value:1}
  s.fragmentShader='uniform float calendar;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      if(calendar==2.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.736,.87),smoothstep(.52,.91,sampledDiffuseColor.r)*smoothstep(.11,.84,vMapUv.y));
    `)
 }
 const belt=new T.Mesh(geo,m)
 belt.castShadow=true;belt.name='Boundary cedars';scene.add(belt)
}

// Folded and curled leaves sit just above the real path triangles. Small
// batches allow culling without drawing every path on the opposite slope.
export function fallenLeaves(scene,t){
 const r=rng(9525),group=new T.Group()
 const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const palette=[0xcb3b0a,0xf49c15,0xc41b0d,0x94270b,0xe06c12,0xf4ab46].map(x=>new T.Color(x))
 const shape=[[0,1],[.17,.3],[.77,.62],[.42,.07],[1,-.09],[.37,-.32],[.51,-.68],[.05,-.42],[0,-1],[-.05,-.42],[-.51,-.68],[-.37,-.32],[-1,-.09],[-.42,.07],[-.77,.62],[-.17,.3]]
 for(const path of t.routes){
  const pos=[],col=[],index=[]
  for(let i=0;i<path.length-1;i+=2){
   const p=path[i],q=path[i+1],angle=Math.atan2(q.z-p.z,q.x-p.x),side=r()<.5?-1:1
   const d=side*(r()<.68?.9+.83*r():1.7*r()),pile=r()<.17?12:3
   for(let j=0;j<pile;j++){
    const x=p.x-Math.sin(angle)*d+(r()-.5)*1.4,z=p.z+Math.cos(angle)*d+(r()-.5)*1.4
    if(t.shore(x,z)<1||t.deck(x,z)>0||t.slope(x,z)>1.2)continue
    const k=pos.length/3,color=palette[Math.floor(r()*palette.length)],a=r()*TAU
    const size=.056+.104*r(),s=Math.sin(a)*size,b=Math.cos(a)*size
    pos.push(x,t.height(x,z)+.014,z);col.push(color.r*.74,color.g*.51,color.b*.57)
    for(let l=0;l<shape.length;l++){
     const [u,v]=shape[l],xx=x+b*u-s*v,zz=z+s*u+b*v,h=t.height(xx,zz)
     pos.push(xx,h+.013+Math.abs(u)*size*.14+size*.1*r(),zz)
     const f=.86+u*.25+r()*.22
     col.push(color.r*f,color.g*f,color.b*f)
     index.push(k,k+1+l,k+1+(l+1)%shape.length)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(index);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,leaf);mesh.receiveShadow=true;group.add(mesh)
 }
 group.name='Fallen maple leaves';scene.add(group)
 return group
}
