import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,abs,min,max,sqrt,PI}=Math, TAU=2*PI
const clamp=x=>min(1,max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const azure=0x6197c6,snow=0xfffcf0
// Each section runs from one end of a form to the other. Fields are height,
// horizontal and forward radii, then optional forward and lateral shifts.
const blueCoat=[
 [.067,0,0,-.035],[.088,.148,.136,-.029],[.145,.267,.256,-.016],
 [.243,.357,.351,.002],[.382,.417,.407,.015],[.534,.428,.429,.018],
 [.68,.411,.42,.011],[.826,.372,.37,.002],[.941,.329,.323,.008],
 [1.03,.296,.291,.025],[1.082,.276,.266,.022],[1.142,.224,.213,.01],
 [1.185,.146,.142],[1.199,.087,.079],[1.206,0,0]
]
const whiteCoat=[
 [.015,0,0,-.055],[.028,.117,.123,-.056],[.069,.204,.192,-.041],
 [.133,.236,.226,-.027],[.221,.229,.229,-.012],[.351,.207,.202],
 [.467,.185,.179,.008],[.545,.171,.159,.002],[.597,.138,.121],
 [.62,.084,.084],[.625,0,0]
]
function section(rows,t){
 const f=clamp(t)*(rows.length-1),i=min(rows.length-2,Math.floor(f)),u=f-i
 const before=rows[max(0,i-1)],a=rows[i],b=rows[i+1],after=rows[min(rows.length-1,i+2)]
 const row=[]
 for(let j=0;j<5;j++){
  const x=a[j]||0,y=b[j]||0
  row.push(x+(y-x)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(y-(before[j]||0))-u*((after[j]||0)-x)))
 }
 return row
}

// Brushed color, the belly boundary and all three markings are on the same
// continuous UV surface. No extra shells or translucent cards for the fur.
function fibers(bib){
 const width=bib?768:192,height=bib?384:192,bytes=new Uint8ClampedArray(width*height*4)
 const roll=random(707),grain=Float32Array.from({length:width},roll)
 for(let y=0;y<height;y++){
  const [level,rx]=section(blueCoat,(y+.5)/height)
  for(let x=0;x<width;x++){
   const a=((x+.5)/width-.5)*TAU, offset=4*(y*width+x)
   grain[x]=.81*grain[x]+.19*roll()
   const brush=(grain[x]-.5)*58+(roll()-.5)*8
   let milk=0
   if(bib && level<.97){
    const uneven=brush*.0011
    milk=smooth(.5+42*(cos(a)-.29-.71*((level-.515)/.43)**2+uneven))
    if(milk && level>.64 && level<.91){
     const px=rx*sin(a),pos=Math.round(px/.216),q=abs((px-.216*pos)/.078)
     if(abs(pos)<=1 && q<1){
      const d=.858-.026*abs(pos)-.092*q**1.72-level+uneven*.6
      milk*=1-smooth(.5+157*min(d,.064*sqrt(1-q*q)-d))
     }
    }
   }
   bytes[offset]=(bib?97+158*milk:246)+brush
   bytes[offset+1]=(bib?151+101*milk:246)+brush
   bytes[offset+2]=(bib?198+44*milk:246)+brush
   bytes[offset+3]=255
  }
 }
 const tex=new T.DataTexture(new Uint8Array(bytes.buffer),width,height)
 tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.wrapS=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 return tex
}
const felt=bib=>new T.MeshStandardMaterial({map:fibers(bib),roughness:.98,vertexColors:true,emissive:0x101317})
const ink=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
let plain,marked

function coat(rows,around,steps,tint,tufts=0,finish=''){
 const pts=[],colors=[],uv=[],normals=[],faces=[],dye=new T.Color(tint),roll=random(294+tufts)
 const height=rows.at(-1)[0]-rows[0][0]
 const pos=new T.Vector3(),normal=new T.Vector3(),dx=new T.Vector3(),dy=new T.Vector3()
 function surface(row,a,t,out){
  const rib=finish==='linen'?.1*Math.exp(-t*4)*(sin(a*10+t)+.33*cos(a*7-t)):0
  return out.set(row[4]+sin(a)*row[1]*(1+rib),row[0],row[3]+cos(a)*row[2]*(1+rib))
 }
 function vertex(t,a,lift=0){
  const row=section(rows,t)
  surface(row,a,t,pos)
  if(t===0||t===1)normal.set(0,t===1?1:-1,0)
  else{
   surface(row,a+.002,t,dx).sub(pos)
   surface(section(rows,t+.001),a,t+.001,dy).sub(pos)
   normal.crossVectors(dx,dy).normalize()
  }
  pos.addScaledVector(normal,lift)
  let shade=.76+.24*smooth(t*2.9)
  if(finish==='ear')shade=.965+.035*t-.1*smooth((cos(a)-.6)*3)*sin(t*PI)
  if(finish==='linen')shade*=.96+.039*cos(a*10+t)
  if(lift>0)shade*=1.07
  pts.push(pos.x,pos.y,pos.z);normals.push(normal.x,normal.y,normal.z)
  colors.push(dye.r*shade,dye.g*shade,dye.b*shade)
  uv.push(.5+a/TAU,t)
  return pts.length/3-1
 }
 for(let j=0;j<=steps;j++)for(let i=0;i<=around;i++){
  const q=vertex(j/steps,(i/around-.5)*TAU)
  if(i&&j){
   const k=q-around-2
   if(j>1)faces.push(k,k+1,q)
   if(j<steps)faces.push(k,q,q-1)
  }
 }
 for(let i=0;i<tufts;i++){
  const t=.14+roll()*.685,a=(roll()-.5)*TAU
  if(finish==='body' && t>.58 && abs(a)<1.1)continue
  const w=(.002+roll()*.005)*min(1,.4+height)/max(.041,section(rows,t)[1])
  const dir=finish==='ear'||(t>.72&&finish==='body')?1:-1
  const k=vertex(t,a-w,-.0017)
  vertex(t,a+w,-.0017)
  vertex(t+dir*(.018+.023*roll()),a+(roll()-.5)*w,.004+roll()*.009)
  if(dir>0)faces.push(k,k+1,k+2)
  else faces.push(k,k+2,k+1)
 }
 const geo=new T.BufferGeometry()
 for(const [key,values,size] of [['position',pts,3],['color',colors,3],['normal',normals,3],['uv',uv,2]])
  geo.setAttribute(key,new T.Float32BufferAttribute(values,size))
 geo.setIndex(faces)
 return geo
}
function oval(color,x,y,z,rx,ry,rz,n=12){
 const geo=new T.SphereGeometry(1,n,8),vertices=geo.attributes.position.count
 geo.scale(rx,ry,rz).translate(x,y,z)
 const dye=new T.Color(color),arr=new Float32Array(3*vertices)
 for(let k=0;k<vertices;k++)dye.toArray(arr,3*k)
 geo.setAttribute('color',new T.BufferAttribute(arr,3))
 return geo
}
function mesh(parent,name,geometry,material=plain){
 const node=new T.Mesh(geometry,material)
 node.name=name;node.castShadow=node.receiveShadow=material!==ink
 parent.add(node)
 return node
}
function pivot(parent,name,x=0,y=0,z=0){
 const node=new T.Group()
 node.name=name;node.position.set(x,y,z);parent.add(node)
 return node
}

function face(parent,blue){
 const parts=[]
 const eyes=pivot(parent,'Blink',0,blue?1.061:.45,blue?.278:.163)
 for(const s of [-1,1]){
  const r=blue?.049:.047
  const layers=[
   oval(0x30303a,0,0,0,r,r*1.024,.021,18),
   oval(0xfffdf5,0,0,.004,r*.875,r*.914,.021,18),
   oval(0x171827,-s*.009,.001,.024,blue?.013:.015,blue?.014:.016,.005),
   oval(0xffffff,-s*.009-.004,.006,.029,.0038,.004,.0016,8)
  ]
  for(const layer of layers){
   layer.rotateX(blue?-.245:-.117).rotateY(s*.442)
   layer.translate((blue?.142:.087)*s,0,0)
   parts.push(layer)
  }
 }
 mesh(eyes,'Soot-dark pupils',mergeGeometries(parts),ink)
 if(blue)mesh(parent,'Nose',oval(0x202236,0,1.045,.316,.021,.012,.012),ink)
}

function bundle(body){
 // A single shoulder pivot connects the grip to the tie and the hanging bag.
 const grip=pivot(body,'Carrier',-.374,.823,.183)
 const hand=coat([
  [-.246,0,0,.097,.115],[-.189,.069,.077,.113,.074],
  [-.087,.096,.105,.101,.008],[.008,.089,.116,.058,-.007],
  [.069,.069,.092,.045],[.094,0,0,.039]
 ],18,13,azure,68).rotateX(PI/2)
 const tie=coat([
  [-.163,0,0,-.065],[-.147,.082,.082,-.059],[-.125,.09,.084,-.04],
  [-.055,.062,.064,.001],[.006,.031,.037],[.04,0,0]
 ],24,9,0xf1d9b2,0,'linen').rotateX(-PI/2)
 const knots=[oval(0x9e7149,0,0,0,.057,.051,.036),oval(0xba8559,-.004,.006,-.026,.056,.049,.03)]
 mesh(grip,'Gathered tie and paw',mergeGeometries([hand,tie,...knots]))
 const pouch=coat([
  [0,.028,.033],[.062,.068,.077,.001,-.026],[.16,.128,.144,.013,-.052],
  [.284,.179,.206,.011,-.069],[.429,.222,.236,.008,-.078],
  [.553,.212,.222,.01,-.068],[.646,.152,.158,.017,-.055],
  [.69,.088,.089,.019,-.049],[.704,0,0,.019,-.049]
 ],32,21,0xedd3a7,0,'linen').rotateX(-PI/2)
 mesh(grip,'Acorn sack',pouch)
}

const templates=new Map()
function model(blue){
 if(templates.has(blue))return templates.get(blue).clone()
 plain??=felt(false)
 if(blue)marked??=felt(true)
 const root=new T.Group()
 root.name=blue?'Blue Totoro':'White Totoro'
 const balance=pivot(root,'Balance',0,blue?.497:.209)
 const body=pivot(balance,'Coat',0,-balance.position.y)
 mesh(body,'Brushed fur',blue?coat(blueCoat,42,32,0xffffff,1380,'body'):
  coat(whiteCoat,36,24,snow,777,'body'),blue?marked:plain)
 face(body,blue)
 for(const s of [-1,1]){
  const ear=mesh(body,'Ear '+s,coat(blue?[
   [-.071,0,0],[-.017,.082,.072],[.052,.087,.078,-.004,.007*s],
   [.174,.071,.064,-.006,.015*s],[.297,.041,.048,-.004,.023*s],
   [.367,.017,.022,.004,.03*s],[.388,0,0,.006,.032*s]
  ]:[
   [-.059,0,0],[-.013,.079,.076],[.061,.069,.067,0,.008*s],
   [.16,.045,.047,0,.019*s],[.267,.018,.023,.007,.029*s],[.303,0,0,.011,.032*s]
  ],16,14,blue?azure:snow,74,'ear'))
  ear.position.set((blue?.118:.089)*s,blue?1.161:.602,-.012)
  const foot=mesh(root,'Step '+s,oval(blue?0x5689b7:0xe9e7df,0,0,0,
   blue?.126:.061,blue?.084:.037,blue?.179:.083,16))
  foot.position.x=(blue?.154:.084)*s
 }
 if(blue){
  const tail=mesh(body,'Tail',coat([
   [0,0,0],[.076,.104,.108],[.172,.133,.123,.036],
   [.279,.108,.096,.067],[.358,.061,.058,.096],[.398,0,0,.11]
  ],18,14,azure,126).rotateX(-PI/2))
  tail.position.set(0,.314,-.305)
  const paw=mesh(body,'Free paw',coat([
   [-.04,0,0],[.024,.081,.093],[.112,.094,.101],
   [.217,.078,.088],[.293,.054,.063],[.337,0,0]
  ],18,14,azure,112))
  paw.position.set(.311,.759,.028)
  paw.rotation.order='ZXY'
  bundle(body)
 }
 templates.set(blue,root)
 return root.clone()
}

// Geometry and pigment are shared. Every companion has its own gait and gaze.
let serial=0
export function makeFriend(kind){
 const blue=kind==='blue',root=model(blue)
 const get=name=>root.getObjectByName(name)
 const balance=get('Balance'),eyes=get('Blink'),arm=get('Free paw'),tail=get('Tail'),bag=get('Carrier')
 const ears=[get('Ear -1'),get('Ear 1')],feet=[get('Step -1'),get('Step 1')]
 const origin=balance.position.y,phase=(serial++*2.39996)%TAU
 const roll=random(51521+serial)
 let gait=phase,pace=0,cheer=0,blink=1.25+roll()*2,clock=0
 function update(dt,{time=clock+dt,speed=0,happy=0}={}){
  const delta=min(.1,max(0,dt))
  clock=time
  const t=time+phase,rate=clamp(speed/6)
  pace+=(smooth(speed/.96)-pace)*(1-Math.exp(-delta*17))
  cheer+=(clamp(happy)-cheer)*(1-Math.exp(-delta*12))
  gait=(gait+delta*pace*((blue?5.4:7.6)+rate*(blue?9.3:10.1)))%TAU
  const rest=(1-pace)*(1-cheer),swing=sin(gait),stride=cos(gait)
  const peek=smooth((sin(t*1.11)-.53)/.47)*rest
  const breath=sin(t*3.18),bounce=abs(swing)*pace
  const leap=max(0,sin(t*8.9))*cheer
  const raise=leap*(blue?.154:.123)+(blue?0:bounce*.084)
  const squash=(blue?.009:.015)*breath+.029*bounce+.045*leap-.06*peek
  balance.position.set((blue?.026:.013)*pace*stride,
   origin+raise+(blue?.058*bounce:.01*bounce+.008*peek)+origin*squash,0)
  balance.scale.set(1-squash*.46,1+squash,1-squash*.46)
  balance.rotation.set(.102*pace+.018*breath-.088*peek-.09*cheer,
   .12*pace*swing+.31*peek*sin(t*.58)+.039*rest*sin(t*1.76),
   .078*stride*pace+.124*peek*cos(t*.58)+.087*cheer*sin(t*8.9),'YXZ')
  if(time>blink+.12)blink=time+2.16+roll()*3.31
  const shut=smooth((time-blink+.081)/.081)*smooth((blink+.097-time)/.079)
  eyes.scale.y=(1-.942*shut)*(1+.09*cheer)
  for(let i=0;i<2;i++){
   const s=i?1:-1
   ears[i].rotation.set(-.159*pace+.067*bounce+.078*leap+.034*sin(2.98*t+s),
    0,-s*(.03+.038*sin(t*3.1+s)+.091*peek+.135*cheer)+.052*pace*swing)
   const foot=feet[i],up=max(0,s*swing)*pace
   foot.position.y=(blue?.084:.037)+raise+(blue?.109:.02)*up
   foot.position.z=(blue?.086:.015)-s*stride*pace*(blue?.185:.057)
   foot.rotation.x=up*stride*s*.39
   foot.rotation.y=s*.143
  }
  if(blue){
   arm.rotation.z=-PI+.496+.039*breath+pace*(.57+.13*stride)+cheer*(1.85+.36*sin(t*11.7)-.48*pace)
   arm.rotation.x=.184+.46*pace*stride+.11*cheer
   tail.rotation.x=.066*breath+.24*bounce+.27*leap
   tail.rotation.y=.156*sin(2.04*t)+.31*swing*pace+.43*cheer*sin(t*14)
   bag.rotation.x=.035*breath-.131*bounce-.096*leap
   bag.rotation.y=.057*stride*pace
  }
 }
 update(0)
 return {root,update}
}
