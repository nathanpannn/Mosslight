import * as T from 'three'
import {furnish} from './furniture.js'

const pi=Math.PI, tau=2*pi, V=T.Vector3
const timber=0x79472e, cedar=0xa86136, oak=0xc3874a, walnut=0x4a302b
const brass=0xd4a04e, linen=0xffe7bf, plaster=0xf3e4c4, sage=0x527368
const cube=new T.BoxGeometry(),panel=new T.PlaneGeometry()
const sphere=new T.SphereGeometry(1,10,7),petal=new T.IcosahedronGeometry(1)
const cylinders=new Map()
function cylinder(r,n){
 const key=r+':'+n
 if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(r,1,1,n))
 return cylinders.get(key)
}
function seed(n){return ()=>((n=(1664525*n+1013904223)>>>0)/4294967296)}
function texture(width,height,pixels,repeat=false){
 const t=new T.DataTexture(pixels,width,height)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4;t.needsUpdate=true
 return t
}

// The distant landscape is painted into the glass. Its layered fields, clouds,
// cedar groves and flowering branches also work without a browser canvas.
function view(seedValue){
 const w=768,h=384,buf=new Uint8Array(w*h*4),rand=seed(seedValue)
 const put=(x,y,r,g,b)=>{
  const i=(y*w+x)*4
  buf[i]=Math.min(255,r);buf[i+1]=Math.min(255,g);buf[i+2]=Math.min(255,b);buf[i+3]=255
 }
 function dab(x,y,rx,ry,c){
  for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(h-1,Math.floor(y+ry));j++){
   const a=rx*Math.sqrt(Math.max(0,1-((y-j)/ry)**2))
   for(let i=Math.max(0,Math.ceil(x-a));i<=Math.min(w-1,Math.floor(x+a));i++)put(i,j,...c)
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=Math.max(0,(y-120)/264)
  put(x,y,233-120*k,248-42*k,238+6*k)
 }
 for(let i=0;i<14;i++){
  const x=rand()*w,y=169+rand()*173
  for(let j=0;j<20;j++)dab(x+rand()*113,y+rand()*11,rand()*41+8,rand()*20+2,[255,253,229])
 }
 const colors=[[146,196,199],[116,181,168],[103,156,122],[117,167,88],[189,201,94]]
 colors.forEach((color,i)=>{
  const a=rand()*7
  for(let x=0;x<w;x++){
   const y0=202-i*30+(53-i*9)*(.71*Math.sin(x*.012+a)+.28*Math.cos(x*.028)+.12*Math.sin(x*.088))+rand()*4
   for(let y=0;y<y0;y++){
    const b=rand()*9-y*.057
    put(x,y,color[0]+b,color[1]+b,color[2]+b)
   }
  }
 })
 for(let i=0;i<85;i++){
  const x=rand()*w,y=59+rand()*33,s=rand()*43+15
  for(let j=0;j<8;j++)dab(x,y+j*s*.114,s*(8-j)*.031,s*.128,[61+j*3,118+j*2,87+j*3])
 }
 for(const s of [-1,1]){
  const origin=s===1?0:w
  for(let j=0;j<5;j++){
   const ax=origin+s*rand()*251,ay=275+rand()*153
   for(let k=0;k<134;k++){
    const f=k/134
    dab(origin*(1-f)+f*ax,135+(ay-135)*f,9-f*7,9,[68,102,66])
   }
   for(let k=0;k<178;k++){
    const x=ax+rand()*115-57,y=ay+rand()*126-63
    dab(x,y,rand()*17+3,rand()*11+2,[[78,142,66],[123,169,65],[165,194,63],[209,215,89]][k%4])
   }
   for(let k=0;k<89;k++)dab(ax+rand()*145-74,ay+rand()*171-94,rand()*6,rand()*4,[255,224,182])
  }
 }
 for(let k=0;k<1143;k++)dab(rand()*w,rand()*65,rand()*5+1,rand()*4+1,k%3?[130,177,60]:[246,225,107])
 const t=texture(w,h,buf);t.colorSpace=T.SRGBColorSpace;return t
}

function finishes(){
 const n=256,grain=new Uint8Array(n*n*4),cloth=grain.slice(),shade=grain.slice(),rand=seed(7781)
 for(let i=0;i<n*n;i++){
  const x=i%n,y=Math.floor(i/n),u=x*tau/n,v=y*tau/n
  const q=28*v+1.54*Math.sin(u+Math.sin(v*7))+.53*Math.sin(3*u+v*4)
  const tone=224+16*Math.sin(q)+10*Math.sin(q*3)+rand()*12-17*Math.sin(5*v)**6
  const weave=210+13*(x%2)+12*(y%2)+rand()*19
  for(let k=0;k<3;k++){
   grain[4*i+k]=tone;cloth[4*i+k]=weave;shade[4*i+k]=255
  }
  grain[4*i+3]=cloth[4*i+3]=255
  shade[4*i+3]=113*Math.max(0,1-((x-128)**2+(y-128)**2)/16384)**2
 }
 const paint=(map,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({vertexColors:true,map,roughness,metalness})
 return {
  wood:paint(texture(n,n,grain,true)),cloth:paint(texture(n,n,cloth,true)),
  clay:paint(null,.42),metal:paint(null,.31,.46),
  glow:new T.MeshBasicMaterial({vertexColors:true}),
  glass:new T.MeshBasicMaterial({map:view(74),vertexColors:true}),
  blossom:new T.MeshBasicMaterial({map:view(193),vertexColors:true}),
  shade:new T.MeshBasicMaterial({map:texture(n,n,shade),vertexColors:true,transparent:true,depthWrite:false})
 }
}

export function makeHouse(scene){
 const rooms=[],blocks=[],hides=[],lights=[],groups={},animated=[]
 const stairs={x:0,z0:2.6,z1:-7,w:4},start={x:0,z:8.18}
 const mats=finishes(),rand=seed(165511)
 const pick=choices=>choices[Math.floor(rand()*choices.length)]
 const color=new T.Color(),mat=new T.Matrix4(),nor=new T.Matrix3(),rot=new T.Quaternion()
 const p=new V(),v=new V(),size=new V(),Y=new V(0,1,0),euler=new T.Euler()
 let frame=new T.Matrix4(),group,level
 const batch=new Map()
 function flush(){
  for(const [key,b] of batch){
   const g=new T.BufferGeometry()
   for(const [k,a,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
   g.setIndex(b.i);g.computeBoundingSphere()
   const obj=new T.Mesh(g,mats[key].clone())
   obj.name=group.name+' / '+key;obj.userData={...group.userData,finish:key}
   obj.castShadow=obj.receiveShadow=!mats[key].isMeshBasicMaterial
   group.add(obj)
  }
  batch.clear()
 }
 function use(kind,floor){
  flush();level=floor
  const name=kind==='stairs'?kind:kind+'-'+floor
  group=new T.Group();group.name=name;group.userData={kind,level}
  group.position.y=level*4.8;scene.add(group);groups[name]=group
 }
 function local(x,z,yaw,fn,y=0){
  const save=frame
  frame=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).premultiply(save)
  fn();frame=save
 }
 function block(x,z,w,d,h){
  p.set(x,0,z).applyMatrix4(frame)
  const c=Math.abs(frame.elements[0]),s=Math.abs(frame.elements[2])
  blocks.push({x:p.x,z:p.z,w:w*c+d*s,d:w*s+d*c,level,h})
 }
 function part(geo,x,y,z,a,b,d,tint,key,ry=0,rx=0,rz=0){
  if(!batch.has(key))batch.set(key,{p:[],n:[],c:[],i:[],uv:[]})
  const out=batch.get(key),off=out.p.length/3
  if(ry!==null)rot.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  mat.compose(p.set(x,y,z),rot,size.set(a,b,d)).premultiply(frame)
  nor.getNormalMatrix(mat)
  color.setHex(tint)
  const {position:P,normal:N,uv:UV}=geo.attributes
  const basic=mats[key].isMeshBasicMaterial
  const tintScale=key==='glow'?2.16:key==='glass'||key==='blossom'?1.74:basic?1:.943+.098*rand()
  for(let i=0;i<P.count;i++){
   p.fromBufferAttribute(P,i).applyMatrix4(mat)
   v.fromBufferAttribute(N,i).applyMatrix3(nor).normalize()
   out.p.push(p.x,p.y,p.z);out.n.push(v.x,v.y,v.z)
   const ao=basic?1:(.91+.09*v.y)*(.88+.12*Math.min(1,Math.max(0,p.y)*1.95))
   const k=ao*tintScale
   out.c.push(k*color.r,k*color.g,k*color.b)
   let u=UV.getX(i),t=UV.getY(i)
   if(geo===cube){
    const w=i<8?d:a,h=i>=8&&i<16?d:b
    u*=w*.51;t*=h*.51
    if(w<h&&key==='wood')[u,t]=[t,u]
    u+=x*.4;t+=(z+y)*.51
   }
   out.uv.push(u,t)
  }
  if(geo.index)for(const i of geo.index.array)out.i.push(i+off)
  else for(let i=0;i<P.count;i++)out.i.push(i+off)
 }
 const box=(x,y,z,w,h,d,c,k='wood',ry=0,rx=0,rz=0)=>part(cube,x,y,z,w,h,d,c,k,ry,rx,rz)
 const round=(x,y,z,r,h,c,k='clay',ratio=1,n=12,rz=0,rx=0)=>part(cylinder(ratio,n),x,y,z,r,h,r,c,k,0,rx,rz)
 const ball=(x,y,z,w,h,d,c,k='clay',ry=0,rx=0,rz=0)=>part(sphere,x,y,z,w,h,d,c,k,ry,rx,rz)
 const leaf=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>part(petal,x,y,z,w,h,d,c,'cloth',ry,rx,rz)
 const plane=(x,y,z,w,h,c,k,rx=0)=>part(panel,x,y,z,w,h,1,c,k,0,rx)
 const shade=(x,z,w,d,y=.032)=>plane(x,y,z,w,d,0x402515,'shade',-pi/2)
 function beam(a,b,w,c,k='wood',d=w){
  v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=v.length()
  rot.setFromUnitVectors(Y,v.normalize())
  part(cube,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,len,d,c,k,null)
 }
 function lantern(x,z,y=3.59,r=.397){
  round(x,(4.66+y)*.5,z,.033,4.66-y,walnut,'wood',1,6)
  round(x,4.495,z,.179,.112,walnut,'wood',1,8)
  ball(x,y,z,r,r*1.04,r,0xffc871,'glow')
  for(let i=-3;i<=3;i++){
   const rad=r*Math.sqrt(1-(i*.245)**2)
   round(x,y+r*i*.251,z,rad+.012,r*.053,i%3?0xc68f48:timber,'wood')
  }
  for(const s of [-1,1])round(x,y+r*.952*s,z,r*.47,.07,walnut,'wood')
 }
 function windowPanel(x,w,door=false,blossom=false){
  const bottom=door?.22:1.064,top=door?3.833:3.684,h=top-bottom,y=bottom+h/2
  box(x,y,.14,w+.206,h+.25,.133,walnut)
  plane(x,y,.211,w,h,0xffffff,blossom?'blossom':'glass')
  const n=2*Math.max(2,Math.round(w/.96)),rows=door?6:4
  for(let i=0;i<=n;i++){
   const u=x+(i/n-.5)*w
   const thick=i===0||i===n||i===n/2
   box(u,y,.26,thick?.114:.051,h+.11,.116,door?linen:thick?timber:cedar)
  }
  for(let i=0;i<=rows;i++)box(x,bottom+i*h/rows,.261,w+.189,i%rows===0?.106:.049,.124,door?linen:timber)
  box(x,bottom-.107,.25,w+.42,.174,.44,door?sage:cedar)
  box(x,top+.127,.26,w+.48,.137,.35,timber)
  if(door){
   for(const s of [-1,1]){
    box(x+s*.163,1.625,.373,.055,.472,.091,brass,'metal')
    for(const a of [-1,1])box(x+s*.163,1.625+.19*a,.327,.103,.082,.113,brass,'metal')
   }
  }
 }
 function wall(x,z,angle,w,inside=false){
  local(x,z,angle,()=>{
   block(0,0,w,.348,4.69)
   box(0,2.327,0,w,4.678,.216,inside?0xf6e5c6:plaster,'cloth')
   for(const sign of inside?[1,-1]:[1])local(0,0,sign<0?pi:0,()=>{
    box(0,.424,.115,w,.814,.056,inside?0xb27b4a:0x9c663d)
    box(0,.139,.154,w,.22,.097,walnut)
    box(0,.833,.154,w,.108,.106,timber)
    box(0,3.969,.136,w,.18,.117,timber)
    box(0,4.483,.129,w,.281,.17,walnut)
    const count=Math.ceil(w/.386)
    for(let i=1;i<count;i++)box(w*(i/count-.5),.467,.145,.022,.623,.025,timber)
   })
   for(const s of [-1,1])box((w/2-.102)*s,2.342,0,.218,4.704,.374,timber)
  })
 }
 function portal(x,z,angle,w=3.91){
  local(x,z,angle,()=>{
   box(0,4.221,0,w,.862,.208,linen,'cloth')
   box(0,3.791,0,w+.234,.259,.411,walnut)
   box(0,4.412,0,w+.154,.166,.327,timber)
   box(0,3.944,0,w+.171,.075,.347,cedar)
   for(let i=0;i<15;i++)box(w*(i/14-.5),4.155,0,.062,.407,.276,timber)
   for(const s of [-1,1]){
    box(s*w/2,1.92,0,.164,3.837,.394,walnut)
    box(s*w/2,.229,0,.236,.428,.412,cedar)
   }
   box(0,.012,0,w,.026,.338,oak)
   for(const s of [-1,1]){
    box(0,.027,s*.149,w-.12,.011,.033,walnut)
    for(let j=0;j<4;j++)box(s*(.16+j*.22),.027,.074*s-.025*j,.45-.06*j,.006,.013,0xe4b67e,'wood',.027*j)
   }
  })
 }
 function partition(x,z,angle,length,doors){
  local(x,z,angle,()=>{
   let left=-length/2
   for(const mid of doors){
    const right=mid-1.94
    wall((right+left)/2,0,0,right-left,true);portal(mid,0,0,3.88);left=mid+1.94
   }
   wall((length/2+left)/2,0,0,length/2-left,true)
  })
 }

 for(let floor=0;floor<=1;floor++){
  const upstairs=floor===1
  const names=upstairs?[['Main Bedroom','Children’s Room'],['Sewing Room','Attic']]
    :[['Kitchen','Tea Room','Library'],['Bath Room','Hearth Room','Garden Room']]
  const rowEdges=upstairs?[-13,0,13]:[-13,-4.4,4,13]
  for(const s of [-1,1]){
   names[s<0?0:1].forEach((name,i)=>{
    const z=(rowEdges[i]+rowEdges[i+1])*.5
    rooms.push({name,x:s*11.75,z,w:12.5,d:rowEdges[i+1]-rowEdges[i],level:floor})
   })
  }
  if(upstairs)rooms.push({name:'Upper Landing',x:0,z:0,w:11,d:26,level:1})
  else rooms.push({name:'Stair Hall',x:0,z:-4.5,w:11,d:17,level:0},{name:'Entry Hall',x:0,z:8.5,w:11,d:9,level:0})

  use('floor',floor)
  function flooring(x,z,w,d){
   box(x,-.062,z,w,.076,d,walnut)
   const rows=Math.ceil(d/.51),step=d/rows
   for(let i=0;i<rows;i++){
    let a=-w/2
    while(a<w/2-.001){
     let b=a+3.6+rand()*4.5
     if(b>w/2-2)b=w/2
     box(x+(b+a)/2,-.015,z+(i+.5)*step-d/2,b-a-.014,.03,step-.01,
       pick([0xdb9857,0xc27f45,0xc6854f,0xd99450,0xd49359,0xb97749]))
     a=b
    }
   }
  }
  if(upstairs){
   flooring(-10,0,16,26);flooring(10,0,16,26)
   flooring(0,-10,4,6);flooring(0,7.8,4,10.4)
   for(let j=-6;j<=6;j++){
    const z=j*2
    if(z>-7&&z<2.64)for(let s of [-1,1])box(s*10,-.181,z,16,.205,.201,timber)
    else box(0,-.181,z,36,.205,.201,timber)
   }
  }else flooring(0,0,36,26)

  use('walls',floor)
  for(const s of [-1,1]){
   wall(0,s*13,s===1?pi:0,36.25)
   wall(s*18,0,s===1?-pi/2:pi/2,26)
   local(0,s*13,s===1?pi:0,()=>{
    for(let i of [-1,1]){
     windowPanel(i*11.67,5.661,false,s===i)
     for(let j of [5.5,8.25,15.092])box(i*j,2.341,.129,.212,4.686,.205,timber)
    }
    windowPanel(0,s===1&&!upstairs?4.92:5.896,s===1&&!upstairs,s===1)
   })
   local(s*18,0,s===1?-pi/2:pi/2,()=>{
    const windows=upstairs?[-6.5,6.5]:[-8.62,-.19,8.484]
    for(let i=0;i<windows.length;i++){
     const x=s*windows[i]
     windowPanel(x,upstairs?6.245:4.351,false,i%2===0)
     for(let j of [-1,1])box(x+j*(upstairs?3.58:2.554),2.29,.185,.217,4.621,.209,timber)
    }
   })
   partition(s*5.5,0,-pi/2,26,upstairs?[-7.64,6.16]:[-8.675,-.2,8.5])
   for(const z of rowEdges.slice(1,-1))partition(s*11.75,z,0,12.5,[-s*1.46])
  }
  if(!upstairs){
   portal(0,4,0,10.92)
  }

  use('decor',floor)
  for(const room of rooms.filter(r=>r.level===floor)){
   if(room.name==='Stair Hall'||room.name==='Upper Landing'){
    lantern(0,-10.22,3.647,.446)
    if(upstairs)lantern(0,7.01,3.605,.505)
   }else if(room.name==='Entry Hall'){
    for(const s of [-1,1])lantern(s*3.632,9.916,3.73,.403)
   }else lantern(room.x,room.z,3.713,.51)
  }
  const points=upstairs?[[-11.75,-6.5],[11.75,-6.5],[-11.75,6.5],[11.75,6.5],[0,-10],[0,7]]
   :[[-11.75,-8.7],[11.75,-8.7],[-11.75,-.2],[11.75,-.2],[-11.75,8.5],[11.75,8.5]]
  for(const [x,z] of points)lights.push({x,y:floor*4.8+3.207,z,color:0xffca87,power:24})

  // Inlaid border on the landing and the recessed entry mat.
  const carpetZ=upstairs?7.215:8.195
  box(0,.009,carpetZ,4.526,.018,upstairs?6.616:5.943,0x264f56,'cloth')
  for(const s of [-1,1]){
   box(s*2.096,.021,carpetZ,.077,.008,upstairs?6.54:5.879,0xe3ad6e,'cloth')
   for(let j=0;j<18;j++)box(s*1.897,.024,carpetZ+(j-8.5)*.296,.125,.009,.125,0x97bc9c,'cloth',pi/4)
   for(let x=-1;x<=1;x+=.5)box(x,.023,carpetZ+s*2.327,.306,.008,.306,0xce8352,'cloth',pi/4)
  }
  furnish({floor,box,ball,round,leaf,beam,shade,local,block,rand,pick,animated,group,
   hide:(name,x,z)=>hides.push({name,x,z,level:floor})})
 }

 use('ceiling',1)
 box(0,4.782,0,36.29,.164,26.29,0xd2ab78)
 for(let j=-6;j<=6;j++)box(0,4.61,2*j,36,.219,.224,timber)

 use('stairs',0)
 const {z0,z1,w}=stairs,mid=(z0+z1)/2,run=z0-z1
 // The risers enclose the underside. Treads end exactly flush with each
 // landing. Guard blocks follow the clear width on both floors.
 for(let i=0;i<24;i++){
  const z=z0-(i+.5)*.4,y=(i+1)*.2
  box(0,(y-.074)/2,z,w+.218,y-.074,.4,timber)
  box(0,y-.044,z,w+.238,.088,.437,i%2?0xd39151:0xd79456)
  box(0,y-.041,z+.206,w+.263,.065,.048,0xf3b569)
  for(let s of [-1,1])box(s*2.092,y-.113,z,.196,.323,.421,walnut)
 }
 for(let s of [-1,1]){
  const x=s*2.108
  for(let k of [0,1]){
   level=k;block(x,mid,.216,run+.154,k?1.183:4.7)
   for(let i=0;i<=24;i++){
    const z=z0-i*.4,base=k?4.8:i*.2,bold=i%6===0
    const width=bold?.178:.074
    if(!k&&i===24)continue
    box(x,base+.54,z,width,1.126,width,bold?timber:cedar)
    if(bold){
     box(x,base+1.092,z,.253,.116,.253,walnut)
     box(x,base+.958,z,.194,.062,.194,brass,'metal')
     if(i===0||i===24)ball(x,base+1.218,z,.124,.139,.124,brass,'metal')
    }
   }
   beam([x,k?5.883:1.117,z0],[x,5.883,z1],.151,walnut)
   if(k)box(x,4.931,mid,.161,.17,run,cedar)
  }
  // Small shoji panels inset in the wood beneath the stairs.
  local(s*2.058,mid,s*pi/2,()=>{
   for(let i=0;i<6;i++){
    const u=s*(i-2.5)*1.542,h=.469+.725*i
    box(u,h*.5,.005,1.469,h,.055,walnut)
    box(u,h*.5,.045,1.341,h-.125,.041,0x985d39)
    if(i>1)for(let j of [-1,1]){
     box(u+j*.353,h*.5,.076,.57,h-.286,.051,0xdaa15e)
     round(u+j*.126,h*.5,.112,.056,.063,brass,'metal',1,8,0,pi/2)
    }
   }
  })
 }
 level=0;block(0,z1-.079,w+.297,.158,4.7)
 box(0,2.364,z1-.039,4.281,4.702,.146,timber)
 level=1;block(0,z0+.084,w+.285,.168,1.19)
 for(let i=-5;i<=5;i++)box(i*.364,5.334,z0+.061,.093,1.073,.093,cedar)
 for(let y of [4.928,5.879])box(0,y,z0+.061,4.346,.152,.179,walnut)
 flush()
 function update(dt,g){
  for(const tick of animated)tick(dt,g)
 }
 return {rooms,blocks,start,stairs,hides,lights,groups,update}
}
