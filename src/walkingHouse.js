import * as T from 'three'
import {assembly} from './magic.js'
import {joinery} from './finishes.js'

const pi=Math.PI,tau=pi*2,sin=Math.sin,cos=Math.cos
const iron=0x35323b,black=0x241e27,steel=0x536072,rust=0x9d4835,copper=0xc46842,gold=0xe6ab55,
 brass=0xaf6936,sage=0x498782,oak=0x714336,oat=0xffdfa0,cream=0xedd0a2,red=0x9c3543,slate=0x475275

// Every fixed part shares one draw per detail tier. Use the same rain, frost,
// timber grain and glowing glass as the inhabited cottages.
function kit(mat){
 const a=assembly(mat,'brass',true)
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
// Stepped furnace drums, each with its own sight tubes, patch plates and
// a darker skirt. Keep cutouts, silhouette and glazing in the distant mesh.
function drum(a,d,x,y,z,r,yaw,paint){
 const point=(u,h,R)=>[x+r*R*sin(u),y+r*h,z+r*R*cos(u)]
 const tones=[0x82726a,0xb29273,0x8a8776,0x9e8175,0x89786a]
 a.add(new T.SphereGeometry(1,32,18),paint,x,y,z,r,r*.957,r)
 a.tube(iron,x,y-.23*r,z,r*.81,.59*r,r*.98,32)
 a.tube(black,x,y-.07*r,z,r*1.062,r*.338,r*1.043,32)
 for(let i=0;i<16;i++){
  const u=yaw+(i-.5)*pi/8,lip=i%3===0?.24:.18
  const panel=new T.CylinderGeometry(1.065,1.083,lip+.21,4,1,true,u+.008,pi/8-.016)
  a.add(panel,tones[(i*3)%5],x,y+r*(lip-.21)/2,z,r,r,r)
  for(const h of [-.14,.125])d.stud(iron,...point(u+.054,h,1.075),.027*r)
  if(i%2===0){
   a.box(iron,...point(u,.161,1.061),r*.043,r*.23,r*.065,0,u)
   d.stud(brass,...point(u,.201,1.102),.03*r)
  }
  if(i%3===1)d.box(steel,...point(u+.16,-.075,1.075),.18*r,.1*r,.05*r,0,u+.16)
  // Curved seams on the domes and little drain streaks below the bands.
  const arc=[]
  for(let j=0;j<=8;j++){
   const t=.175+j*.161
   arc.push(new T.Vector3(...point(u,.958*sin(t),cos(t))))
  }
  d.add(new T.TubeGeometry(new T.CatmullRomCurve3(arc),9,r*.007,4),i%3?0x4c3832:brass,0,0,0,1,1,1)
 }
 for(const s of [-1,1]){
  const u=yaw+s*.252
  const axis=(h,R)=>point(u,h,R)
  a.rod(iron,...axis(.38,.72),...axis(.505,1.026),r*.144,16)
  a.rod(s<0?0xaa8b62:0x889386,...axis(.478,.974),...axis(.51,1.046),r*.155,18)
  a.rod(0x15161a,...axis(.495,1.013),...axis(.516,1.058),r*.103,16)
  d.rod(0x546c60,...axis(.316,.951),...axis(.21,.991),r*.018)
 }
 a.tube(iron,x,y+.94*r,z,.135*r,.109*r,.14*r)
}
// Tiny overhanging homes fitted between the heavier castings. Flat-backed
// rafters and a ridge piece read clearly from above and under the eaves.
function dormer(a,d,x,y,z,w,u,roof,wall=cream){
 const block=(m,c,dx,dy,dz,W,H,D,rx=0)=>a.as(m).box(c,x+w*(dx*cos(u)+dz*sin(u)),y+w*dy,z+w*(dz*cos(u)-dx*sin(u)),w*W,w*H,w*D,rx,u)
 block('stone',wall,0,0,0,1,.49,.53)
 block('wood',oak,0,-.265,0,1.07,.077,.64)
 block('wood',iron,0,.25,0,1.19,.047,.86)
 for(const s of [-1,1]){
  block('wood',roof,0,.35,s*.214,1.19,.084,.538,s*.52)
  block('wood',oak,s*.476,-.015,.277,.037,.465,.035)
  block('wood',iron,s*.33,-.339,.11,.081,.173,.371)
  for(let i=-4;i<=4;i++){
   const t=i*.123
   d.as('wood').box(i%3?0x633d31:brass,x+w*(t*cos(u)+s*.22*sin(u)),y+w*.399,z+w*(s*.22*cos(u)-t*sin(u)),w*.016,w*.023,w*.5,s*.52,u)
  }
 }
 for(const s of [-1,1]){
  block('wood',oak,.49*s,0,.08,.051,.302,.206)
  block('glass',0x93b0b7,.522*s,0,.08,.016,.219,.145)
  block('wood',oak,.535*s,0,.08,.023,.025,.179)
  block('wood',oak,s*.492,.284,0,.043,.165,.399)
 }
 block('wood',brass,0,.497,0,1.24,.074,.089)
 const door=w>1.28
 if(door){
  block('wood',oak,0,-.052,.286,.198,.411,.045)
  block('wood',black,0,-.052,.317,.146,.356,.026)
  block('glass',oat,0,.027,.336,.121,.113,.022)
  block('wood',brass,0,-.242,.357,.254,.039,.159)
 }
 for(const dx of door||w<1.1?[-.29,.29]:[-.308,0,.308]){
  block('wood',black,dx,.02,.28,.164,.244,.053)
  block('glass',(dx>0&&u>0)||w<.99?0x72949b:0xffc781,dx,.02,.313,.119,.202,.022)
  block('wood',oak,dx,.02,.331,.023,.209,.022)
  block('wood',oak,dx,.058,.333,.147,.024,.026)
 }
}
function manifold(a,points,r,paint){
 const path=points.map(p=>new T.Vector3(...p))
 a.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),points.length*5,r,10),paint,0,0,0,1,1,1)
 for(let i=1;i<path.length-1;i++){
  const v=path[i+1].clone().sub(path[i-1]).setLength(r*.31),p=path[i]
  a.rod(iron,...p.clone().sub(v).toArray(),...p.clone().add(v).toArray(),r*1.29,12)
  v.multiplyScalar(.35)
  a.rod(brass,...p.clone().sub(v).toArray(),...p.clone().add(v).toArray(),r*1.31,12)
 }
}
function sail(a,d,s){
 // Double-sided, bowed linen gores with scalloped trailing edges.
 const pt=(i,t)=>[s*(4.03+(1.26+.375*i)*t),2.53+.58*i+(.02+.49*i)*t,-.49-1.69*t+.11*i]
 for(let i=0;i<=4;i++){
  const p=pt(i,0),q=pt(i,1)
  a.rod(iron,...p,...q,.084)
  d.stud(brass,...q,.111)
  if(i===4)break
  const cloth=new T.PlaneGeometry(1,1,6,6),pos=cloth.attributes.position
  for(let j=0;j<=6;j++)for(let k=0;k<=6;k++){
   const t=k/6,v=j/6,[x,y,z]=pt(i+v,t)
   pos.setXYZ(j*7+k,x-s*.145*t*t*sin(v*pi),y,z+.278*sin(t*pi*.87)*sin(v*pi))
  }
  cloth.computeVertexNormals()
  for(let side=0;side<2;side++){
   const sheet=cloth.clone()
   if(side){sheet.index.array.reverse();sheet.computeVertexNormals()}
   a.as('cloth').add(sheet,i%2?0x915849:0xa76b55,0,0,0,1,1,1)
  }
  for(let k=0;k<6;k++){
   const edge=t=>[pos.getX(t*7+6),pos.getY(t*7+6),pos.getZ(t*7+6)]
   a.rod(oak,...edge(k),...edge(k+1),.057)
  }
  for(let k=1;k<6;k++)d.rod(brass,...pt(i,k/6),...pt(i+1,k/6),.016)
 }
}
function lookout(a,d){
 a.rod(steel,-1.36,11.18,-.44,-2.19,13.65,-.44,.14)
 a.rod(iron,-3.37,12.04,-.42,.16,13.61,-.42,.131)
 a.rod(iron,-3.32,12.64,-.42,.16,14.21,-.42,.041)
 for(let i=0;i<=10;i++){
  const x=-3.34+i*.348,y=12.04+.157*i
  d.rod(iron,x,y,-.42,x,y+.6,-.42,.031)
 }
 a.tube(iron,-2.19,13.52,-.44,.31,.42,.71,9)
 a.tube(0xc09263,-2.19,14.071,-.44,.644,.805,.71,9)
 for(let i=0;i<9;i++){
  const u=i*tau/9
  a.box(black,-2.19+.661*sin(u),14.18,-.44+.661*cos(u),.328,.334,.082,0,u)
  d.as('glass').box(i%3?0x779892:oat,-2.19+.712*sin(u),14.181,-.44+.712*cos(u),.261,.226,.023,0,u)
 }
 a.tube(0x544338,-2.19,14.677,-.44,.858,.443,.241,9)
 a.tube(brass,-2.19,14.999,-.44,.13,.27,.077)
 for(let i=0;i<2;i++){
  const s=i?1:-1
  const tip=[s*6.36,9.52,-.93],hub=[s*2.05,9.13,-.93]
  a.rod(iron,...hub,...tip,.055)
  a.rod(iron,hub[0],hub[1]-.43,-.93,tip[0],tip[1]-.26,-.93,.049)
  for(let k=0;k<12;k++){
   const p=t=>[s*(2.05+t*4.31/12),9.13+.39*t/12-(t%2?(.43-.17*t/12):0),-.93]
   d.rod(steel,...p(k),...p(k+1),.03)
  }
  a.stud(brass,...tip,.166)
  for(let j=0;j<3;j++){
   const u=j*tau/3+.57
   a.box(iron,tip[0]+.412*sin(u),tip[1]+.412*cos(u),-.905,.152,.799,.079,0,0,-u)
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
 const plates=[0x87564a,0x955f4d,0x78524b,0x704740,0x945d49,0x6a4945,0x80554a]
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
 // Hinge wheels, a curved overbite and two return lines below the firebox.
 a.ball(black,0,4.233,3.76,2.69,.713,.921)
 for(let i=-6;i<=6;i++){
  const u=i*.145,x=3.18*sin(u),z=2.21+2.44*cos(u)
  a.box(i%3?0x93705a:0xa08464,x,4.486+.28*u*u,z,.491,.597,.36,.13,u)
  a.box(i%2?0x8d653c:0xaf834d,x,4.119+.29*u*u,z-.036,.371,.298,.204,0,u)
  d.stud(iron,x+.196*sin(u),4.566+.28*u*u,z+.192*cos(u),.051)
 }
 for(let j=0;j<2;j++){
  const line=[]
  for(let k=-4;k<=4;k++){
   const u=k*.308
   line.push([3.46*sin(u),3.738-j*.308+u*u*(.417+.135*j),2.096+(2.58-.237*j)*cos(u)])
  }
  manifold(a,line,j?.172:.195,j?0x664841:0x84564a)
 }
 for(const s of [-1,1]){
  const points=[[3.11,7.07,2.64],[3.64,6.12,3.16],[3.78,5.73,3.28],[3.74,4.71,3.31],[3.17,4.11,3.66],[2.55,4.282,3.54]]
  manifold(a,points.map(([x,y,z])=>[x*s,y,z]),.224,s<0?0x776055:steel)
  a.ball(iron,s*3.73,4.63,3.278,.334,.321,.338)
  a.ring(brass,s*3.73,4.63,3.521,.208,.047)
 }
}
function exhaust(a,d,s,x,z,b,h,r){
 // Flared, open stacks, each with its own angled axis and sooty lining.
 const angle=-s*.224,X=t=>x-t*sin(angle),Y=t=>b+t*cos(angle)
 const course=(c,t,r,l,top=r)=>a.tube(c,X(t),Y(t),z,r,l,top,14,0,0,angle)
 course(s>.9?0x875342:0x645655,h*.5,r,h,r*.91)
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
 // The oldest drum leans towards the ridge. The boarding path looks up
 // between two smaller drums with their own workshops and flue pipes.
 cottage(a,d,.19,-2.832,6.38,2.86,2.63,cream,red)
 drum(a,d,-1.37,9.744,-.42,2.643,-.22,0x825e55)
 drum(a,d,-2.62,7.275,1.86,1.933,-.59,0x774f49)
 drum(a,d,1.277,7.986,2.578,2.101,.13,0x86544a)
 drum(a,d,2.16,8.08,-1.137,1.774,2.89,0x6a4943)
 lookout(a,d)
 dormer(a,d,.828,10.752,.666,2.025,.232,0xb37937,0xe7c993)
 dormer(a,d,-1.79,11.94,-1.508,1.37,2.764,0x965137,0xb79759)
 dormer(a,d,-3.385,8.899,1.107,1.155,-1.059,0xb37e3d)
 dormer(a,d,1.694,7.265,4.633,1.496,.183,0x983529)
 dormer(a,d,.476,7.101,4.477,.976,-.36,0xb34f35,0xb9a572)
 dormer(a,d,2.531,6.759,4.154,.654,.624,0xb0743c,0xe7b064)
 dormer(a,d,-1.928,6.687,3.938,1.359,.11,0xa57433)
 dormer(a,d,-3.831,6.639,3.41,1.232,-.76,0x86403a,0xe6bf7e)
 dormer(a,d,3.773,6.984,1.991,1.659,1.206,0x88372c,0xd9bc8c)
 dormer(a,d,2.268,8.634,-2.733,1.574,2.868,0x934739)
 dormer(a,d,-2.617,8.378,-2.625,1.642,-2.629,0x99713b)
 dormer(a,d,.666,5.732,4.039,1.257,-.129,0x933b33)
 dormer(a,d,-2.062,5.625,3.62,.863,-.47,0x9a422c)
 a.tube(0x9c7746,2.331,9.824,-.65,.781,2.029,.835,9)
 a.tube(iron,2.331,10.826,-.65,.898,.14,.976,9)
 a.tube(0xab7137,2.331,11.281,-.65,1.061,.881,.068,9)
 a.rod(iron,2.331,11.64,-.65,2.331,12.071,-.65,.042)
 for(let j=0;j<9;j++){
  const u=tau*j/9
  windowBay(d,2.331+.78*sin(u),10.26,-.65+.78*cos(u),u,.226,.423,j%3?0x99b6b8:oat)
 }
 a.tube(0x86523f,1.278,6.275,2.585,1.39,1.875,1.986,24)
 a.tube(iron,1.278,5.41,2.585,1.42,.222,1.459,24)
 manifold(a,[[1.811,6.287,3.86],[2.001,5.921,4.492],[2.59,5.363,4.518],[2.702,4.931,4.364],[2.856,4.412,3.575]],.202,0x845844)
 manifold(a,[[-3.29,5.77,2.13],[-4.092,5.38,2.696],[-4.57,4.198,2.436],[-4.294,3.09,1.86],[-2.8,2.357,1.078]],.182,steel)
 const mouths=[],gears=[],rotor=wheel(mat)
 function drive(x,y,z,yaw,r,speed){
  const axle=mount(body,new T.Group(),x,y,z,yaw)
  const cog=mount(axle,rotor.clone())
  cog.scale.setScalar(r);gears.push({cog,speed})
 }
 drive(-.635,5.811,4.056,0,.495,.56)
 drive(-.05,4.242,-4.213,pi,.862,.68)
 drive(1.331,3.94,-3.951,pi-.27,.42,-1.36)
 drive(-1.38,4.126,-3.934,pi+.27,.416,-1.36)
 for(const s of [-1,1]){
  const X=x=>s*x
  drive(X(5.014),5.067,.127,s*pi*.5,.79,-s*.71)
  a.tube(black,X(4.8),5.067,.127,1.054,.329,1.054,18,0,0,pi/2)
  // A fan of tall chimneys on the starboard side and three lower vents.
  const pipes=s>0?[[3.281,-1.2,7.644,.396,1.29],[3.776,-.206,6.368,.423,1.78],[2.576,.446,7.984,.362,.588]]:
   [[3.323,-1.49,4.062,.302,.73],[2.683,-.5,5.381,.278,1.42],[1.825,-1.36,6.331,.226,.652]]
  for(const [x,z,h,r,lean] of pipes)mouths.push(exhaust(a,d,s*lean,X(x),z,6.362,h,r))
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
  sail(a,d,s)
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
 mount(body,a.done()).name='Boiler, rooftops and gallery'
 const fine=mount(body,d.done());fine.name='Trim, rivets and lamps'
 const legs=[],bone=strut(mat),foot=boot(mat)
 for(let j=0;j<4;j++){
  const hip=mount(root,bone.clone(),j%2?2.814:-2.814,3.181,j<2?-1.861:1.861)
  const knee=mount(hip,bone.clone(),0,-1.746)
  const toe=mount(knee,foot.clone(),0,-1.746)
  legs.push({hip,knee,toe})
 }
 const vapor=new T.MeshStandardMaterial({color:0xa7a39e,transparent:true,opacity:.72,depthWrite:false})
 vapor.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=pow(max(dot(normal,normalize(vViewPosition)),0.),2.6);
    #include <opaque_fragment>
  `)
 }
 const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),vapor,48)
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
   const u=(t*.31+Math.floor(i/6)/8+(i%6)*.171)%1,[x,y,z]=mouths[i%6]
   puff.position.set(x+u*u*8.9+u*.51*sin(i),y+u*4.45+.29*sin(t+u*4)*u,z+sin(u*5+i)*.763*u)
   puff.scale.setScalar(.11+(.489+u*1.74)*sin(u*pi)**.51)
   smoke.setColorAt(i,soot.setScalar((i%6<3?.49:.069)+.427*u))
   puff.updateMatrix();smoke.setMatrixAt(i,puff.matrix)
  }
  smoke.instanceMatrix.needsUpdate=true;smoke.instanceColor.needsUpdate=true
 }
 return {root,walk}
}
