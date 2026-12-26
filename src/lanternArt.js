import * as T from 'three'
import {assembly} from './magic.js'
import {rng} from './land.js'
import {lift,crouch,laneWidth,obstacleOffset,impactTime} from './lanternRun.js'

const {sin,cos,PI}=Math
function paintTexture(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}

// Painted distance layers stay behind the true 3D course. The moon is
// circular at any aspect and stays clear of the score strip.
function skyline(aspect,horizon,anime){
 const width=Math.round(1024*Math.min(2.5,aspect))
 return paintTexture(width,1024,(c,w,h)=>{
  const rand=rng(4392),y=horizon*h
  const gradient=c.createLinearGradient(0,0,0,y+70)
  ;['#172049',anime?'#564694':'#384881','#bb7089','#ffb477','#ffe5b1'].forEach((col,i)=>gradient.addColorStop(i/4,col))
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){
   c.fillStyle='rgba(255,249,204,'+rand()+')'
   c.fillRect(w*rand(),y*.79*rand(),rand()*2+1,1.8)
  }
  const mx=w*.51,my=y*.57,r=Math.min(53,y*.207)
  const aura=c.createRadialGradient(mx,my,0,mx,my,r*3.8)
  aura.addColorStop(0,'#ffe695de');aura.addColorStop(.38,'#ffe5984c');aura.addColorStop(1,'#ffb58400')
  c.fillStyle=aura;c.fillRect(0,0,w,h)
  c.fillStyle='#fff5c6';c.beginPath();c.arc(mx,my,r,0,2*PI);c.fill()
  for(let i=0;i<30;i++){
   c.fillStyle=i%2?'#ffe5c63b':'#ffd1bd38'
   c.beginPath();c.ellipse(rand()*w,y*(.34+rand()*.57),rand()*145+18,rand()*4+.4,-.02,0,PI*2);c.fill()
  }
  for(let j=0;j<3;j++){
   c.fillStyle=['#86638b','#514776','#323861'][j];c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+5;x+=5){
    const v=x-w*.5,t=v*.016+j*4
    c.lineTo(x,y-24+j*39+sin(t)*26+sin(t*2.43)*12+rand()*7-Math.min(85,Math.abs(v)*.14))
   }
   c.lineTo(w,h);c.fill()
  }
  const x=w*.5-91
  for(let k=0;k<4;k++){
   const z=y-7-16*k,a=30-4*k
   c.fillStyle='#433051';c.fillRect(x-a*.6,z,a*1.2,19)
   c.beginPath();c.moveTo(x-a,z-3);c.quadraticCurveTo(x-a*.54,z+1,x,z-11)
   c.quadraticCurveTo(x+a*.54,z+1,x+a,z-3);c.lineTo(x+a*.59,z+4);c.lineTo(x-a*.6,z+4);c.fill()
   c.fillStyle='#ffd788'
   for(let m=-1;m<=1;m++)c.fillRect(x+6*m-1,z+5,3,5)
  }
  c.fillStyle='#403052';c.fillRect(x-1,y-84,2,30)
 })
}

function paving(tier,anime){
 const side=tier===0?384:tier===1?512:768
 const map=paintTexture(side,side*2,(c,w,h)=>{
  const rand=rng(3945)
  c.scale(w/768,h/1536)
  c.fillStyle='#433649';c.fillRect(0,0,768,1536)
  for(let i=0;i<24;i++){
   let x=i%2?-70:0
   while(x<768){
    const n=85+Math.floor(rand()*79),y=i*64
    c.fillStyle=anime?['#95676a','#946566','#966970'][Math.floor(rand()*3)]:
     ['#946963','#956e68','#795362','#8f615e','#886069'][Math.floor(rand()*5)]
    c.beginPath();c.roundRect(x+1,y+1,n-2,62,4+rand()*9);c.fill()
    c.fillStyle='#ffcb9b55';c.fillRect(x+11,y+3,n*.71,2)
    if(tier>0)for(let k=0;k<11;k++){
     c.fillStyle=k%2?'#3f224819':'#ffe4bd1a';c.fillRect(x+rand()*n,y+rand()*61,rand()*27,1+rand()*4)
    }
    x+=n
   }
  }
  for(const x of [0,768]){
   const g=c.createRadialGradient(x,768,0,x,768,370)
   g.addColorStop(0,'#ffae43bd');g.addColorStop(1,'#ffa54a00')
   c.fillStyle=g;c.fillRect(0,0,768,1536)
  }
  const g=c.createLinearGradient(0,0,768,0)
  ;['#1a2139d9','#582f4911','#ffe4a32b','#582f4911','#1a2139d9'].forEach((col,i)=>g.addColorStop(i/4,col))
  c.fillStyle=g;c.fillRect(0,0,768,1536)
  for(const x of [128,640]){
   c.fillStyle='#ffdc9da4'
   for(let i=0;i<8;i++){
    const y=i*192
    c.fillRect(x-2,y+30,4,132)
    c.save();c.translate(x,y);c.rotate(.785);c.fillRect(-7,-7,14,14);c.restore()
   }
  }
  for(let i=0;i<156;i++){
   const x=rand()*768,y=rand()*1536
   c.save();c.translate(x,y);c.rotate(rand()*PI)
   c.fillStyle=i%4?'#fac37699':'#e46f4a'
   c.beginPath();c.ellipse(0,0,2,5,0,0,PI*2);c.fill();c.restore()
  }
 })
 map.wrapT=T.RepeatWrapping;map.repeat.y=6;map.anisotropy=tier>1?4:1
 return map
}

function grove(tier,anime,mat){
 const a=assembly(mat),rand=rng(947),scatter=rng(1428)
 const stone=(col,x,y,z,w,h,d)=>a.add(new T.DodecahedronGeometry(1,0),col,x,y,z,w,h,d,rand()*.25,rand(),rand()*.12)
 const ink=0x34253c,gold=0xffba52
 const leaf=(col,x,y,z,w,h,angle)=>a.add(new T.OctahedronGeometry(),col,x,y,z,w,h,w*.4,.18,0,angle)
 for(const side of [-1,1]){
  const X=x=>side*x
  a.box(0x203545,X(10),-.27,0,13,.51,24)
  for(let j=0;j<24;j++){
   const z=j-11.5
   a.box(j%3?0x514257:0x645366,X(3.48),.049,z,.32,.22,.98)
   a.box(0xffc074,X(3.34),.164,z,.038,.018,.93)
   if(j%2===0)stone(0x293947,X(4.37),.13,z,.75,.48+rand()*.6,1.04)
   if(j%3===0){
    const x=X(5+rand()*1.5)
    a.add(new T.CylinderGeometry(.55,1,1,8),ink,x,3.8,z,.63,9,.64,0,0,side*(rand()-.5)*.32)
    if(tier){
     for(let j=0;j<3;j++)a.add(new T.CylinderGeometry(.018,.116,4.6,4),j%2?0x583046:0x754051,x-side*(.52-j*.03),1.9,z+.16*j,.87,1,.61,0,0,side*.037)
     for(let j=0;j<6+tier*3;j++){
      const u=scatter()*PI*2
      leaf(anime?[0x267366,0x338874,0x87bc68][j%3]:[0x224d4c,0x31695e,0x537852][j%3],
       x+sin(u)*2.22,5+scatter()*1.04,z+cos(u)*1.78,.11+scatter()*.19,.38,1.24+u)
     }
    }
    a.cylinder(ink,x-side*.73,4.8,z,.21,3.7,.23,0,0,.81*side)
    for(let k=0;k<3+tier;k++){
     const u=rand()*6.28,c=rand()
     stone(c<.32?0x162e41:c<.61?0x185152:anime?0x387054:0x28615b,
      x+2.2*sin(u),6.6+rand()*2.2,z+cos(u)*2.5,2.43,1.76,2.6)
    }
    if(tier>0){
     const x=X(9+rand()*2)
     a.cylinder(0x29223e,x,4,z,.46,12,.54,0,0,-.13*side)
     stone(j%2?0x783849:0xab4941,x,5,z,4,2.5,4)
    }
   }
   // Cool ferns, copper tips and pools of warm light by each post.
   const light=1-Math.abs(Math.abs(z)-6)/6
   for(let j=0;j<=tier;j++){
    const u=X(4.05+scatter()*1.32),v=z+.79*scatter()
    const h=.32+scatter()*.521
    for(const dir of [-1,0,1]){
     leaf(light>.74?(dir?0x879343:0xc5b651):dir?0x206356:0x37836a,u+dir*.14,h*.45,v,.124,h*.71,dir*-.64)
    }
    if(tier>=2&&j%2===0)leaf(0xff8a57,u,.49,v,.094,.157,.6)
   }
   for(let k=0;k<=tier;k++){
    const x=X(3.82+rand()*.93),h=.33+rand()*.78
    a.add(new T.ConeGeometry(1,1,4),k%2?0x37765a:0x68a456,x,h/2,z+rand()-.5,.11,h,.11,.3,0,side*(rand()-.5)*1.1)
    if(k>=2)stone(k===2?0xffab94:0xffd270,x,.32,z,.105,.12,.105)
   }
  }
  // The crest and panels sit outside all three hazard lanes.
  for(const z of [-10,2]){
   const x=X(4.52)
   a.box(ink,x,1.825,z,.086,3.67,.084)
   a.box(gold,x,3.613,z,.17,.171,.17,0,0,.78)
   a.box(ink,x+.48*side,3.46,z,1.4,.062,.091)
   a.box(anime?0xbf3e62:0xb63439,x+.53*side,2.46,z,.86,1.97,.045)
   for(const y of [1.59,3.33])a.box(gold,x+.53*side,y,z+.03,.86,.041,.019)
   a.box(0xffce69,x+.53*side,2.61,z+.04,.443,.443,.02,0,0,.785)
   a.box(0xab2733,x+.53*side,2.61,z+.063,.31,.31,.017,0,0,.785)
   if(tier>0){
    for(let j=0;j<5;j++){
     const u=PI*2*j/5
     leaf(0xffe6a2,x+.53*side+.098*sin(u),2.61+.098*cos(u),z+.091,.043,.081,-u)
    }
    for(let j=0;j<3;j++)a.box(gold,x+.53*side,1.87+j*.119,z+.046,.093+j*.11,.043,.022)
   }
  }
  for(const z of [-6,6]){
   const x=X(4)
   a.box(ink,x,1.94,z,.19,4.3,.2)
   a.box(0xcf503a,x,1.8,z,.22,2.8,.22)
   a.box(ink,x,3.78,z,1.3,.14,.28)
   a.box(gold,x,3.92,z,1.48,.08,.27)
   for(const y of [.49,.7,3.1,3.65])a.box(gold,x,y,z,.251,.066,.251)
   a.box(ink,x,.26,z,.42,.52,.42)
   const u=X(3.57)
   a.cylinder(ink,u,3.52,z,.023,.46,.023)
   a.ball(0xff7036,u,2.95,z,.306,.446,.306)
   a.ball(0xffc052,u,2.95,z,.31,.33,.31)
   for(const y of [2.55,3.35])a.cylinder(ink,u,y,z,.2,.073,.2)
   if(tier>1)for(const d of [-1,1]){
    a.box(ink,x+side*.32,3.55,z,.07,.61,.077,0,0,d*.91)
    a.box(0xe69639,x+d*.079,1.88,z+.115,.017,2.17,.021)
   }
   a.cylinder(gold,u,2.37,z,.038,.31,.038)
   if(tier>0)for(let k=-2;k<=2;k++)a.cylinder(0xff8641,u,2.95+k*.102,z,.315-k*k*.011,.014,.315-k*k*.011)
  }
 }
 // High festoon, well above the silhouette of the low teal slide gates.
 for(let i=-9;i<=9;i++){
  const x=i*.42,y=4.8+.044*x*x
  a.box(ink,x,y,-6,.46,.032,.044,0,0,.088*x)
  if(i%2===0){
   a.cylinder(ink,x,y-.12,-6,.014,.24,.014)
   a.ball(i%4?0xff6340:0xffde85,x,y-.34,-6,.145,.21,.145)
   a.box(ink,x,y-.54,-6,.13,.047,.13)
  }
 }
 return a.done()
}

function obstacle(kind,mat){
 const a=assembly(mat),ink=0x351f34,gold=0xffc655
 if(kind==='cart'){
  a.box(ink,0,.8,0,1.75,.96,1.18)
  for(let j=0;j<4;j++)a.box(j%2?0xba3f2e:0xd95131,0,.48+.22*j,0,1.81,.19,1.22)
  for(const d of [-1,1]){
   a.box(gold,d*.794,.89,0,.09,1.25,1.26)
   for(const z of [-.39,.39]){
    a.cylinder(ink,d*.86,.316,z,.32,.2,.32,0,0,PI/2)
    a.cylinder(gold,d*.972,.316,z,.13,.029,.13,0,0,PI/2)
   }
   a.box(0xffedb0,0,.87,.65,.131,1.03,.095,0,0,d*.88)
  }
  a.box(ink,0,1.33,0,1.98,.11,1.37)
  for(let i=-2;i<=2;i++)a.ball(i%2?0xde592b:0xef8f26,i*.33,1.38,.24,.204,.23,.24)
 }else if(kind==='log'){
  a.cylinder(0x6b372c,0,.25,0,.25,1.94,.25,0,0,PI/2)
  for(const d of [-1,1]){
   a.cylinder(0xe69348,d*.976,.25,0,.221,.04,.221,0,0,PI/2)
   a.cylinder(0xe0974b,d*.704,.25,0,.259,.092,.259,0,0,PI/2)
   a.box(0xffef93,d*.14,.29,.254,.366,.09,.048,0,0,-d*.66)
   a.ball(0x77a84a,d*.616,.468,0,.372,.082,.18)
  }
 }else if(kind==='arch'){
  for(const d of [-1,1]){
   a.box(0x123441,d*.966,1.31,0,.111,2.62,.21)
   a.box(gold,d*.966,1.06,0,.134,.13,.23)
  }
  a.box(ink,0,2.49,0,2.17,.197,.56)
  a.box(0x159494,0,1.739,0,1.92,1.32,.168)
  a.box(0x0f485b,0,1.75,.09,1.52,1.26,.025)
  a.box(gold,0,1.096,0,1.98,.061,.196)
  for(const d of [-1,1])for(let i=0;i<2;i++)a.box(0xffed9c,d*.184,1.52+i*.41,.136,.507,.107,.057,0,0,d*.69)
 }else{
  a.ball(0xff9819,0,0,0,.262,.338,.262)
  a.ball(0xffee78,0,0,0,.268,.267,.268)
  for(const d of [-1,1]){
   a.cylinder(0xb03b19,0,d*.31,0,.164,.073,.164)
   a.cylinder(0xffad27,0,d*.14,0,.244,.021,.244)
  }
  a.box(0xff6634,0,-.43,0,.056,.175,.056)
  a.box(0xfffcca,0,.008,.268,.16,.16,.025,0,0,.785)
 }
 return a.done()
}

export function lanternScene(renderer,hero,quality,halo){
 const anime=quality==='anime',tier=anime?3:['performance','balanced','high','ultra'].indexOf(quality)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.08,64)
 scene.fog=new T.Fog(anime?0xa26383:0x74577d,8,53)
 const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const road=paving(tier,anime)
 const lane=new T.Mesh(new T.PlaneGeometry(6.65,79.2),new T.MeshBasicMaterial({map:road,toneMapped:false}))
 lane.rotation.x=-PI/2;lane.position.set(0,0,-28);scene.add(lane)
 const groveModel=grove(tier,anime,mat)
 const woods=Array.from({length:4},()=>groveModel.clone())
 scene.add(...woods)
 const batches={},dummy=new T.Object3D()
 function batch(name,model,count){
  const m=batches[name]=new T.InstancedMesh(model.geometry,model.material,count)
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
 }
 for(const key of ['cart','log','arch','light'])batch(key,obstacle(key,mat),24)
 const haloMat=new T.MeshBasicMaterial({map:halo,color:0xff922e,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 batch('glow',new T.Mesh(new T.PlaneGeometry(1,1),haloMat),64)
 function place(key,x,y,z,size=1,tilt=0){
  const b=batches[key]
  dummy.rotation.x=tilt
  dummy.position.set(x,y,z);dummy.scale.setScalar(size);dummy.updateMatrix()
  b.setMatrixAt(b.count++,dummy.matrix)
 }
 const stars=new T.BufferGeometry(),rand=rng(393)
 const pts=[]
 for(let i=0;i<[34,96,190,325][tier];i++)pts.push((rand()<.5?-1:1)*(2.9+rand()*5),rand()*5,rand()*-24)
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const dust=new T.Points(stars,new T.PointsMaterial({color:0xffdf72,size:.068,toneMapped:false}))
 const motes=[dust,dust.clone(),dust.clone()];scene.add(...motes)
 const shade=paintTexture(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,31)
  g.addColorStop(0,'#140e26d9');g.addColorStop(1,'#160c2b00')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(2.26,1.61),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
 batch('contact',new T.Mesh(new T.PlaneGeometry(3.08,2.2).rotateX(-PI/2),shadow.material.clone()),24)
 batch('spark',new T.Mesh(new T.OctahedronGeometry(.042),new T.MeshBasicMaterial({color:0xffe491,toneMapped:false})),12)

 // One reusable, camera-facing impact. The hollow centre keeps the
 // character visible and the warm double outline reads against the road.
 const burst=paintTexture(256,256,c=>{
  c.translate(128,128)
  const glow=c.createRadialGradient(0,0,19,0,0,120)
  glow.addColorStop(0,'#ff683200');glow.addColorStop(.46,'#ff401963');glow.addColorStop(1,'#ff401900')
  c.fillStyle=glow;c.fillRect(-128,-128,256,256)
  for(let i=0;i<14;i++){
   c.rotate(PI/7)
   c.beginPath();c.moveTo(48,-3);c.lineTo(i%2?92:121,-10)
   c.lineTo(72,5);c.lineTo(48,3);c.closePath()
   c.lineWidth=5;c.strokeStyle='#bf3224';c.stroke()
   c.fillStyle=i%2?'#ffae42':'#fff3a4';c.fill()
  }
  c.beginPath();c.arc(0,0,42,0,PI*2)
  c.lineWidth=8;c.strokeStyle='#eb5c22';c.stroke()
  c.lineWidth=3;c.strokeStyle='#ffffdc';c.stroke()
 })
 const impact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  map:burst,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
 }))
 impact.renderOrder=10;scene.add(impact)
 const all=Object.values(batches)
 const rim=new T.DirectionalLight(0xffbc71,3.45),sky=new T.HemisphereLight(0xc5d5ff,0xa6aad9,1.98)
 rim.position.set(-3,5,-5);scene.add(rim,sky)
 // Share the supplied character's buffers and materials, never its live
 // transforms. The world simulation and camera remain untouched.
 const body=hero.root.clone(),get=name=>body.getObjectByName(name)
 body.visible=true;get('Leaf sail').visible=false
 const limbs=[-1,1].map(d=>({d,foot:get('Step '+d),ear:get('Ear '+d),arm:get('Arm '+d)}))
 const balance=get('Balance'),tail=get('Tail')
 body.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
 scene.add(body)
 let height,back,tilt
 function resize(aspect){
  if(camera.aspect===aspect&&scene.background)return
  const phone=Math.max(0,Math.min(1,(1.11-aspect)/.65))
  height=3.58+phone*1.12;back=5.65+phone*3.85
  const f=Math.max(.52+.20*phone,3.75/(aspect*Math.hypot(height,back)))
  tilt=Math.atan2(height,back)-Math.atan(.53*f)
  camera.aspect=aspect;camera.fov=Math.atan(f)*360/PI;camera.updateProjectionMatrix()
  scene.background?.dispose()
  scene.background=skyline(aspect,.5-.5*Math.tan(tilt)/f,anime)
 }
 function draw(s,reduced){
  const canvas=renderer.domElement
  resize(canvas.width/canvas.height)
  const {p,time:t,metres:m}=s,h=lift(p),duck=crouch(p),phase=m*1.46,step=sin(phase)
  const bank=reduced?0:(p.lane*laneWidth-p.x)*.033
  camera.position.set(reduced?0:p.x*.13,height+(reduced?0:h*.105),back)
  camera.rotation.set(-tilt,0,bank*.19)
  impact.visible=!!s.impact&&s.flash>0
  if(impact.visible){
   const life=s.flash/impactTime
   impact.position.set(s.impact.x,s.impact.y,.15)
   impact.quaternion.copy(camera.quaternion)
   impact.scale.setScalar(reduced?2.35:2.12+1.6*(1-life))
   impact.material.opacity=Math.min(1,life*2)
  }
  body.position.set(p.x,h,.02)
  body.rotation.set(0,PI-bank,bank*2.3)
  body.scale.set(.57,.57-.256*duck,.57+.13*duck)
  balance.position.set(0,1.13+.09*Math.abs(step)*(1-duck),0)
  balance.rotation.set(.12+.27*duck+.18*s.flash,.068*step,.05*step)
  tail.rotation.x=.1+.22*step+.44*duck
  for(const {d,foot,ear,arm} of limbs){
   foot.position.set(.369*d,.2*Math.max(0,d*step)+.15*h,.1-.42*d*cos(phase)+.46*duck)
   foot.rotation.x=.33*Math.max(0,d*step)-.28*h-duck
   ear.rotation.z=d*(.059+.053*step+.14*h)
   ear.rotation.x=-.19-.41*duck+.11*cos(phase)
   arm.rotation.set(-.3+.55*d*cos(phase),0,d*(.12+.42*h+.9*duck))
  }
  shadow.position.set(p.x,.022,.11);shadow.material.opacity=1-h*.44
  road.offset.y=m/13.2
  const offset=m%24
  for(let i=0;i<4;i++)woods[i].position.z=offset-i*24
  for(let i=0;i<3;i++)motes[i].position.set(.18*sin(t),.22*cos(t*.96),offset-24*i)
  for(const b of all)b.count=0
  if(tier)for(let j=-4;j<3;j++)for(const d of [-1,1])place('glow',d*3.57,2.96,offset+j*12-17.7,tier===1?1.9:3.3)
  for(const row of s.rows){
   const z=s.local-row.at
   for(let i=0;i<3;i++){
    const key=row.lanes[i]
    if(key&&z<3&&z> -50){
     let depth=z-obstacleOffset(row,key),size=1,tilt=0
     // Only the object actually struck tips away. Neighbouring hazards
     // keep their original position and the burst stays at contact.
     if(row.index===s.impact?.row&&i===s.impact.lane){
      const u=1-s.flash/impactTime
      if(u>=1)continue
      depth=s.impact.z-(reduced?0:1.6*u*(2-u))
      tilt=reduced?0:-1.3*u
      size=1-u*u
     }
     place(key,(i-1)*laneWidth,0,depth,size,tilt)
     place('contact',(i-1)*laneWidth,.011,depth,size*(key==='log'?.76:1))
    }
   }
   for(const q of row.pickups){
    if(q.taken||z-q.offset>2.1||z-q.offset< -49)continue
    const x=row.lane*laneWidth,y=(q.offset===0?row.type==='log'?1.74:row.type==='arch'?.55:.87:.87)+.041*sin(t*3+q.offset)
    place('light',x,y,z-q.offset)
    place('glow',x,y,z-q.offset+.24,1.72)
   }
  }
  if(!reduced&&s.pickupTime!==undefined){
   const u=(t-s.pickupTime)*2.6
   if(u<1)for(let i=0;i<6+tier*2;i++){
    const a=i*2.4
    place('spark',s.pickupX+cos(a)*(.3+u),.74+u*1.91+sin(a)*.49,u*.7,(1-u)*1.64)
   }
  }
  for(const b of all){b.visible=b.count>0;b.instanceMatrix.needsUpdate=true}
  renderer.info.reset();renderer.render(scene,camera)
 }
 function dispose(){
  scene.remove(body)
  const owned=new Set([road,shade,burst,scene.background])
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)owned.add(o.geometry);if(o.material)owned.add(o.material)})
  for(const object of owned)object?.dispose()
 }
 return {draw,dispose}
}
