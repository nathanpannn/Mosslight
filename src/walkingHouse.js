import * as T from 'three'
import {assembly} from './magic.js'
import {joinery} from './finishes.js'

const pi=Math.PI,tau=pi*2,sin=Math.sin,cos=Math.cos
const iron=0x35323b,black=0x241e27,steel=0x536072,rust=0x9d4835,copper=0xc46842,gold=0xe6ab55,
 brass=0xaf6936,sage=0x498782,oak=0x714336,oat=0xffdfa0,cream=0xedd0a2,red=0x9c3543,slate=0x475275

// Every fixed part shares one draw per detail tier. Use the same rain, frost,
// timber grain and glowing glass as the inhabited cottages.
function kit(mat){
 const a=assembly(mat,'brass')
 function tube(c,x,y,z,r,h,top=r,n=12,rx=0,ry=0,rz=0){
  return a.add(new T.CylinderGeometry(top,r,h,n),c,x,y,z,1,1,1,rx,ry,rz)
 }
 function rod(c,x,y,z,X,Y,Z,r,n=7){
  const axis=new T.Vector3(X-x,Y-y,Z-z),len=axis.length()
  const shape=new T.CylinderGeometry(r,r,len,n)
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
  a.add(shape,c,(x+X)/2,(y+Y)/2,(z+Z)/2,1,1,1)
 }
 function ring(c,x,y,z,r,b,angle=0){
  a.add(new T.TorusGeometry(r,b,6,20),c,x,y,z,1,1,1,0,angle)
 }
 function stud(c,x,y,z,r=.062){
  a.add(new T.IcosahedronGeometry(1),c,x,y,z,r,r,r)
 }
 return {...a,tube,rod,ring,stud}
}
function mount(parent,mesh,x=0,y=0,z=0,yaw=0){
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);return mesh
}
function windowBay(a,x,y,z,angle,w,h,shade){
 const block=(c,dx,dy,d,W,H,D,m='wood')=>a.as(m).box(c,x+dx*cos(angle)+d*sin(angle),y+dy,z-dx*sin(angle)+d*cos(angle),W,H,D,0,angle)
 block(black,0,0,0,w+.21,h+.22,.19)
 block(shade,0,0,.109,w,h,.056,'glass')
 for(const s of [-1,1]){
  block(oak,s*(w*.5+.035),0,.133,.08,h+.12,.106)
  block(s<0?brass:iron,0,s*(h*.5+.073),.16,w+.34,.104,.34)
 }
 block(iron,0,0,.16,.053,h,.063)
 block(oak,0,h*.14,.16,w,.053,.064)
}
function port(a,x,y,z,r,angle,shade){
 const dx=sin(angle),dz=cos(angle)
 a.tube(iron,x,y,z,r*1.26,.24,r*1.26,16,pi/2,angle)
 a.as('glass');a.tube(shade,x+.133*dx,y,z+.133*dz,r,.05,r,16,pi/2,angle)
 a.ring(gold,x+.168*dx,y,z+.168*dz,r,.071,angle)
 a.box(iron,x+.18*dx,y,z+.18*dz,.052,r*2,.06,0,angle)
 a.box(iron,x+.18*dx,y,z+.18*dz,r*2,.052,.06,0,angle)
}
function turret(a,d,x,z,b,h,r,wall,roof,n){
 a.as('stone');a.tube(wall,x,b+h/2,z,r,h,r*.96,16)
 for(const [offset,k,c] of [[0,1.12,iron],[.16,1.06,brass],[h-.19,1.04,oak],[h,1.22,iron]]){
  a.tube(c,x,b+offset,z,r*k,.152,r*k,16)
 }
 // Overlapping bell-shaped courses with an upturned lip.
 const rise=1.78*r
 for(let j=0;j<5;j++){
  const rad=t=>r*(.085+1.16*(1-t)**1.35)
  a.tube(j%2?new T.Color(roof).multiplyScalar(.83):roof,x,b+h+rise*(j+.5)/5+.065,z,rad(j/5)+.045,rise*.216,rad((j+1)/5),16)
 }
 a.tube(brass,x,b+h+rise+.26,z,.16,.48,.021,8)
 d.stud(gold,x,b+h+rise+.47,z,.113)
 for(let j=0;j<n;j++){
  const angle=j*tau/n
  windowBay(a,x+r*.967*sin(angle),b+h-.999,z+r*.967*cos(angle),angle,r*.444,.87,j%3?oat:0xadced1)
  const u=angle+pi/n
  d.box(oak,x+r*.97*sin(u),b+h*.5,z+r*.97*cos(u),.094,h-.22,.123,0,u)
  d.box(gold,x+r*1.065*sin(u),b+h-.29,z+r*1.065*cos(u),.124,.38,.26,0,u,.05)
 }
 if(h>3.46){
  a.tube(oak,x,b+h-1.86,z,r*1.052,.15,r*1.052,16)
  for(let j=0;j<5;j++){
   const u=j*tau/5
   port(d,x+r*sin(u),b+.93,z+r*cos(u),.238,u,oat)
  }
 }
}
function cottage(a,d,x,z,b,w,h,wall,roof){
 const depth=w*.91,rise=.49*w,y=b+h
 a.as('stone').box(wall,x,b+h/2,z,w,h,depth)
 for(const k of [b,b+.26,y-.06])a.as('wood').box(oak,x,k,z,w+.25,.165,depth+.23)
 for(const s of [-1,1]){
  const Z=z+s*depth/2
  a.as('wood').box(wall,x,y-.02,Z-s*.08,w*.691,w*.691,.14,0,0,pi/4)
  for(const j of [-1,0,1]){
   a.as('wood').box(oak,x+j*(w/2-.035),b+h/2,Z,.122,h,.147)
  }
  for(const j of [-1,1]){
   windowBay(a,x+j*w*.238,y-.98,Z,s>0?0:pi,.624,.89,oat)
   d.rod(oak,x+j*w*.46,b+.25,Z+s*.06,x+j*.06,y-1.56,Z+s*.06,.067)
  }
  port(d,x,y+.417,Z,.223,s>0?0:pi,0xffbd65)
  windowBay(a,x+s*w*.5,y-1,z,s*pi/2,.86,1.02,0xffc878)
  // Separate shingle courses and fascia, with straps along the verge.
  const end=.5*w+.29
  a.as('wood').box(iron,x+s*end*.5,y+rise-end*.5,z,end*1.45,.19,depth+.61,0,0,-s*pi/4)
  for(let i=0;i<6;i++){
   const u=end*(i+.5)/6
   a.box(i%2?new T.Color(roof).multiplyScalar(.84):roof,x+s*u,y+rise-u+.122,z,end*.273,.095,depth+.64,0,0,-s*.68)
  }
  for(const k of [-1,1]){
   a.as('wood').box(cream,x+s*end*.5,y+rise-end*.5,z+k*(depth*.5+.33),end*1.46,.163,.12,0,0,-s*pi/4)
  }
 }
 a.tube(brass,x,y+rise+.14,z,.121,depth+.92,.121,10,pi/2)
}

// Tapered strips follow an elliptical boiler. Each plate is a separate
// curved surface, with exposed bands, butt joints and domed rivets.
function boiler(a,d){
 a.ball(iron,0,5.3,0,4.725,3.78,3.68)
 const levels=[[1.57,1.15],[2.17,2.88],[3.29,4.24],[4.48,4.905],[4.98,4.96],[6.34,4.81],[7.55,4.04],[8.62,2.86],[9.1,1.03]]
 const plates=[0x974937,0xb55a3d,0x9f4733,0x893835,0xa05341,0x79423b,0xb26146]
 const band=(c,y,r,h)=>a.add(new T.CylinderGeometry(1,1,1,48),c,0,y,0,r,h,r*.795)
 for(let j=0;j<levels.length-1;j++){
  const [y,r]=levels[j],[Y,R]=levels[j+1],N=j===0?12:20
  for(let i=0;i<N;i++){
   const u=(i+(j%2)*.5)*tau/N,k=i*5+j*3
   a.add(new T.CylinderGeometry(R,r,Y-y,3,1,true,u+.003,tau/N-.006),j===3?iron:j===0?steel:plates[k%7],0,(y+Y)/2,0,1,1,.795)
   const p=(u,y,r)=>[sin(u)*r,y,cos(u)*r*.795]
   if(j>0&&j<6){
    d.rod(j===3?gold:brass,...p(u,y,r),...p(u,Y,R),.043,5)
    for(const fraction of [.13,.85])d.stud(j===3?gold:0xdca769,...p(u,y+(Y-y)*fraction,r+(R-r)*fraction+.035),.074)
   }
  }
  if(j)band(j===3||j===4?gold:iron,y,r+.067,j===3?.13:.10)
 }
 band(iron,2.16,3.05,.215)
 band(brass,1.72,2.11,.21)
 band(black,1.53,1.39,.26)
 for(let i=0;i<14;i++){
  const u=tau*(i+.5)/14
  if(Math.abs(cos(u))<.34||cos(u)>.68)continue
  port(a,sin(u)*4.9,5.59,cos(u)*3.89,.345,Math.atan2(.795*sin(u),cos(u)),i%2?0xffbe60:0xb9dfdc)
 }
 // A sweeping service gallery with handrails and knee braces on the back.
 for(let i=-5;i<=5;i++){
  const u=pi+i*.221,X=sin(u),Z=cos(u)
  a.as('wood').box(i%2?oak:0x96533d,5*X,6.38,4.03*Z,1.24,.19,1.01,0,u)
  const x=5.4*X,z=4.45*Z
  a.rod(iron,x,6.35,z,x,7.15,z,.05)
  d.stud(gold,x,7.17,z,.09)
  a.rod(brass,x,6.29,z,4.77*X,5.76,3.78*Z,.085)
  if(i<5)for(const y of [6.78,7.1])a.rod(y<7?iron:gold,x,y,z,5.4*sin(u+.221),y,4.45*cos(u+.221),.042,6)
 }
 for(const side of [-1,1]){
  // Two dark eyepieces above the riveted jaw.
  const x=1.66*side
  a.ball(brass,x,5.62,3.52,.9,.9,.57)
  a.ring(gold,x,5.62,3.97,.61,.126)
  a.ball(black,x,5.62,4.03,.559,.57,.308)
  a.as('glass').ball(oat,x-.104,5.7,4.286,.248,.26,.113)
  for(let i=0;i<10;i++)d.stud(iron,x+.75*sin(i*tau/10),5.62+.75*cos(i*tau/10),3.87)
 }
 a.box(iron,0,4.08,3.77,4.61,.91,.94)
 for(const s of [-1,1])a.box(rust,0,4.12+s*.41,3.81,4.84,.231,1.17)
 for(let i=-4;i<=4;i++){
  a.box(cream,i*.476,4.12,4.263,.382,.5,.205,0,0,i*.012)
  d.stud(gold,i*.491,3.72,4.41)
 }
}
function exhaust(a,d,s,x,z,b,h,r){
 // Flared, open stacks, each with its own angled axis and sooty lining.
 const angle=-s*.179,X=t=>x-t*sin(angle),Y=t=>b+t*cos(angle)
 const course=(c,t,r,l,top=r)=>a.tube(c,X(t),Y(t),z,r,l,top,14,0,0,angle)
 course(steel,h*.5,r,h,r*.91)
 for(const k of [.05,.322,.63,.92]){
  course(iron,k*h,r*1.14,.215)
  course(k<.5?rust:brass,k*h+.07,r*1.19,.084)
 }
 course(rust,h-.11,r,.38,r*1.243)
 course(gold,h+.086,r*1.278,.087)
 course(black,h+.136,r*1.07,.026)
 const mouth=new T.CylinderGeometry(r*1.19,r*1.19,.235,14,1,true)
 mouth.rotateZ(angle)
 a.add(mouth,iron,X(h+.245),Y(h+.245),z,1,1,1)
 const lining=new T.CylinderGeometry(r*1.19,r*1.19,.235,14,1,true)
 lining.rotateZ(angle)
 // Reverse the inner faces so the stack stays hollow when viewed overhead.
 const idx=lining.index.array
 for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+2]]=[idx[i+2],idx[i]]
 a.add(lining,black,X(h+.245),Y(h+.245),z,1,1,1)
 d.rod(copper,X(0),b,z-r,X(h*.81),Y(h*.81),z-r,.062)
 return [X(h+.33),Y(h+.33),z]
}
function wheel(mat){
 const a=kit(mat)
 a.ring(iron,0,0,0,.96,.153);a.ring(gold,0,0,.111,.92,.078)
 for(let j=0;j<16;j++){
  const u=tau*j/16
  a.box(brass,1.111*cos(u),1.111*sin(u),0,.286,.181,.26,0,0,u)
  if(j%2===0){
   a.box(copper,.474*cos(u),.474*sin(u),0,.956,.156,.18,0,0,u)
   a.stud(oat,.934*cos(u),.934*sin(u),.181,.063)
  }
 }
 a.tube(gold,0,0,.091,.34,.36,.34,12,pi/2)
 a.tube(iron,0,0,.29,.193,.211,.193,6,pi/2)
 return a.done()
}

function strut(mat){
 const a=kit(mat)
 a.tube(iron,0,-.74,0,.278,1.67,.419)
 a.tube(copper,0,-.68,0,.356,.79,.442)
 for(const y of [-1.19,-.382])a.tube(gold,0,y,0,.459,.14)
 for(const s of [-1,1]){
  a.rod(steel,.31*s,-.17,.216,.31*s,-1.51,.216,.089)
  a.tube(iron,.356*s,0,0,.452,.39,.452,12,0,0,pi/2)
  a.tube(brass,.549*s,0,0,.31,.127,.31,8,0,0,pi/2)
  a.tube(gold,.631*s,0,0,.148,.131,.148,6,0,0,pi/2)
 }
 a.ball(rust,0,0,0,.521,.469,.463)
 return a.done()
}
function boot(mat){
 const a=kit(mat)
 a.tube(iron,0,0,0,.688,.51,.422)
 a.tube(brass,0,.19,0,.547,.109)
 for(const i of [-1,0,1]){
  a.box(steel,.392*i,-.14,.42,.365,.265,1.31,0,.28*i)
  a.box(gold,.523*i,-.19,1.006,.32,.219,.46,.21,.28*i)
  a.stud(copper,.461*i,.022,.624,.109)
 }
 a.box(black,0,-.185,-.58,.562,.231,.746)
 return a.done()
}
export function walker(grains){
 const mat=joinery(grains),a=kit(mat),d=kit(mat),root=new T.Group(),body=mount(root,new T.Group())
 mat.defines.WALKING_HOUSE=1
 root.name='The moving house'
 boiler(a,d)
 // The lower cottages hang over the boiler. The upper storeys are an
 // uneven little skyline, visible from the mountain as well as the meadow.
 cottage(a,d,.19,-2.832,6.38,2.86,2.63,cream,red)
 cottage(a,d,-1.38,1.992,6.72,2.578,2.82,0xe3a56c,slate)
 cottage(a,d,.462,.036,8.02,3.241,3.08,0xeab576,0x824054)
 turret(a,d,-2.48,-2.214,6.28,3.45,1.21,0xde934c,slate,7)
 turret(a,d,2.585,-2.16,6.309,2.629,1.07,0xcb6842,sage,6)
 turret(a,d,1.604,2.276,6.06,3.81,1.28,cream,red,8)
 turret(a,d,-3.44,.667,5.947,2.322,1.166,0xc4774b,red,7)
 turret(a,d,3.7,.77,6.159,2.96,.989,0xb48060,slate,6)
 turret(a,d,-1.682,-.473,8.34,3.81,.944,cream,sage,6)
 const mouths=[],gears=[],rotor=wheel(mat)
 function drive(x,y,z,yaw,r,speed){
  const axle=mount(body,new T.Group(),x,y,z,yaw)
  const cog=mount(axle,rotor.clone())
  cog.scale.setScalar(r);gears.push({cog,speed})
 }
 drive(0,7.32,3.665,0,.767,.56)
 drive(-.05,4.242,-4.213,pi,.862,.68)
 drive(1.331,3.94,-3.951,pi-.27,.42,-1.36)
 drive(-1.38,4.126,-3.934,pi+.27,.416,-1.36)
 for(const s of [-1,1]){
  const X=x=>s*x
  drive(X(5.014),5.067,.127,s*pi*.5,.79,-s*.71)
  a.tube(black,X(4.8),5.067,.127,1.054,.329,1.054,18,0,0,pi/2)
  for(const [x,z,h,r] of [[3.56,-1.14,s===1?5.622:4.315,.512],[3.99,-.132,3.326,.361],[2.77,-.055,s===1?4.436:6.725,.42]]){
   mouths.push(exhaust(a,d,s,X(x),z,6.362,h,r))
  }
  // Manifolds returning into the underside and smaller pressure lines.
  for(const [dx,dz,r,c] of [[0,0,.145,copper],[.38,.194,.083,gold]]){
   const path=[[3.81,7.95,-1.22],[4.38,7.31,-1.55],[4.42,5.36,-1.839],[4.001,4.496,-2.611],[2.96,4.06,-3.532],[2.33,3.53,-3.532],[2.033,2.902,-3.15],[1.461,2.563,-2.16]]
   const points=path.map(([x,y,z])=>new T.Vector3(X(x+dx),y,z+dz))
   a.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),30,r,8,false),c,0,0,0,1,1,1)
   for(let i=1;i<points.length-1;i++){
    const p=points[i],offset=points[i+1].clone().sub(points[i-1]).setLength(.095)
    a.rod(iron,...p.clone().sub(offset).toArray(),...p.clone().add(offset).toArray(),r*1.324,9)
   }
  }
  // Small cantilevered sail fins, stitched panels between the wooden spars.
  for(let j=0;j<5;j++){
   const x=4.563+j*.565
   a.as('cloth').box(j%2?0xb64233:0xe16f45,X(x),6.371+.279*j,1.431,.667,.105,2.152-j*.296,0,0,s*.452)
   d.rod(gold,X(x-.22),6.35+.279*j,.414+j*.149,X(x-.22),6.35+.279*j,2.48-j*.149,.057)
  }
  for(const k of [-1,1])a.rod(oak,X(4.116),6.161,1.42+k*1.123,X(7.238),7.74,1.42+k*.357,.115)
  a.rod(iron,X(4.361),5.317,1.369,X(6.57),7.336,1.42,.102)
  // Hanging work lights and the window boxes of the aft cabin.
  a.rod(iron,X(2.65),6.329,-3.81,X(2.65),5.63,-3.81,.044)
  d.as('paper').box(oat,X(2.65),5.585,-3.81,.24,.41,.235)
  for(const y of [5.36,5.802])d.tube(brass,X(2.65),y,-3.81,.212,.086)
  const bx=.19+s*.693
  d.as('wood').box(rust,bx,7.313,-4.29,.967,.235,.304)
  d.box(brass,bx,7.421,-4.29,1.02,.059,.365)
  for(let j=-3;j<=3;j++){
   d.stud(j%2?0x406847:0x82a849,bx+.128*j,7.452+.064*cos(j*2),-4.34,.153)
   d.stud(j%3?0xeb6263:oat,bx+.128*j,7.511+.064*cos(j*2),-4.434,.076)
  }
 }
 // Louvered furnace vents under the main gear.
 for(let j=-4;j<=4;j++){
  const x=j*.194,y=2.804-.064*Math.abs(j),z=-3.041+.066*Math.abs(j)
  a.box(iron,x,y,z,.216,.59,.152,-.735)
  d.box(brass,x,y,z-.087,.066,.608,.081,-.735)
 }
 // Lookout, copper aerial and a split-tail pennant.
 a.tube(iron,.43,13.088,0,.055,2.613,.038)
 a.stud(gold,.43,14.414,0,.129)
 for(let j=0;j<6;j++)d.as('cloth').box(j===1?gold:red,.579+j*.263,14.063-.021*j,.112*sin(j*1.24),.307,.549-.064*j,.043,0,-.38*cos(j*1.24))
 mount(body,a.done()).name='Boiler, rooftops and gallery'
 const fine=mount(body,d.done());fine.name='Trim, rivets and lamps'
 const legs=[],bone=strut(mat),foot=boot(mat)
 for(let j=0;j<4;j++){
  const hip=mount(root,bone.clone(),j%2?2.814:-2.814,3.181,j<2?-1.861:1.861)
  const knee=mount(hip,bone.clone(),0,-1.746)
  const toe=mount(knee,foot.clone(),0,-1.746)
  legs.push({hip,knee,toe})
 }
 const vapor=new T.MeshStandardMaterial({color:0xb7b2ad,transparent:true,opacity:.46,depthWrite:false})
 vapor.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=pow(max(dot(normal,normalize(vViewPosition)),0.),2.6);
    #include <opaque_fragment>
  `)
 }
 const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),vapor,24)
 smoke.frustumCulled=false;body.add(smoke)
 const puff=new T.Object3D(),soot=new T.Color()
 function walk(t,g,distance){
  mat.userData.update(g)
  fine.visible=distance<=(g.options.quality==='performance'?31:58)
  body.position.y=.078*Math.sin(t*4);body.rotation.z=.019*Math.sin(t*2)
  for(const {cog,speed} of gears)cog.rotation.z=t*speed
  for(const [i,{hip,knee,toe}] of legs.entries()){
   // Two-link solve leaves each boot level through the whole stride.
   const phase=2*t+(i===1||i===2?pi:0)
   const stride=.706*cos(phase)
   const yaw=root.rotation.y,dx=hip.position.x,dz=hip.position.z-stride
   const ground=g.terrain.floor(root.position.x+cos(yaw)*dx+sin(yaw)*dz,root.position.z+cos(yaw)*dz-sin(yaw)*dx)
   hip.position.y=3.181+Math.max(-.8,Math.min(.8,ground-g.valley.castle.base))
   const drop=3.201-.689*Math.max(0,sin(phase))
   const bend=Math.acos(Math.hypot(stride,drop)/3.492)*(i<2?1:-1)
   hip.rotation.x=bend+Math.atan2(stride,drop)
   knee.rotation.x=-2*bend
   toe.rotation.x=-hip.rotation.x-knee.rotation.x
  }
  for(let i=0;i<smoke.count;i++){
   const u=(t*.31+Math.floor(i/6)*.25+(i%6)*.171)%1,[x,y,z]=mouths[i%6]
   puff.position.set(x+u*u*4+u*.373*sin(i),y+u*5.55,z+sin(u*5+i)*.54*u)
   puff.scale.setScalar(.027+(.393+u*.94)*sin(u*pi)**.47)
   smoke.setColorAt(i,soot.setScalar(.31+.92*u))
   puff.updateMatrix();smoke.setMatrixAt(i,puff.matrix)
  }
  smoke.instanceMatrix.needsUpdate=true;smoke.instanceColor.needsUpdate=true
 }
 return {root,walk}
}
