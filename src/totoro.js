import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The character faces local +Z. All animation is relative to the sole plane.
const pi=Math.PI, tau=pi*2, {cos,sin,sqrt,abs,min,max}=Math
const sat=a=>max(0,min(1,a))
const mix=(a,b,t)=>a+(b-a)*t
const band=(l,r,x)=>{const k=sat((x-l)/(r-l));return k*k*(3-2*k)}
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const bodyBottom=.112,bodyTop=2.421

// Rings are specified as height, lateral radius, depth, forward offset, lateral offset.
// The single continuous pear profile keeps the face and rounded shoulders seamless.
const coat=[
 [bodyBottom,.0001,.0001,-.04,0],[.135,.26,.248,-.04,0],
 [.195,.47,.441,-.014,0],[.298,.662,.61,.011,0],
 [.46,.792,.749,.023,0],[.695,.853,.832,.032,0],
 [.95,.866,.862,.031,0],[1.188,.84,.815,.026,0],
 [1.4,.784,.732,.017,0],[1.615,.699,.643,.003,0],
 [1.768,.627,.581,-.002,0],[1.932,.563,.541,.008,0],
 [2.049,.523,.497,.012,0],[2.159,.463,.433,.014,0],
 [2.266,.388,.354,.012,0],[2.349,.285,.26,.007,0],
 [2.4,.164,.149,.004,0],[bodyTop,.0001,.0001,0,0]
]
function profile(rows,y) {
 let b=1
 while (b<rows.length-1 && y>rows[b][0]) b++
 const s=rows[b-1], e=rows[b], prev=rows[max(0,b-2)], next=rows[min(b+1,rows.length-1)]
 const diff=e[0]-s[0], u=sat((y-s[0])/diff), u2=u*u
 const row=[y]
 for(let i=1;i<=4;i++){
  const a=(e[i]-prev[i])/(e[0]-prev[0]), c=(next[i]-s[i])/(next[0]-s[0])
  row[i]=mix(s[i],e[i],u2*(3-2*u))+diff*u*(1-u)*((1-u)*a-u*c)
 }
 return row
}

// Same coat and facial proportions as the player, with a separate resting rig.
export function makeSleeper(){
 const {root}=makeTotoro(),body=root.getObjectByName('Fur and face'),balance=root.getObjectByName('Balance')
 root.name='Guardian of Dreaming Peak'
 root.getObjectByName('Tail').visible=false
 const ink=materials().black,awakeEyes=[]
 for(let side of [-1,1]){
  const eye=root.getObjectByName('Blink '+side)
  awakeEyes.push(eye)
  mesh(eye,'Closed eyelid',strand([v(-.104,.016,-.007),v(-.061,-.015,.006),v(0,-.027,.012),v(.069,-.011,.007),v(.103,.016,-.006)],.011,.82,12),ink,false)
  const arm=root.getObjectByName('Arm '+side)
  arm.rotation.set(-.77,0,-.62*side,'ZXY')
  const foot=root.getObjectByName('Step '+side)
  foot.rotation.set(.22,.24*side,side*.1);foot.position.z=.013
 }
 const mouth=root.getObjectByName('Mouth')
 mouth.clear()
 mesh(mouth,'Sleeping breath',oval(0,.005,.004,.047,.029,.016),ink,false)
 const mats=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  if(!mats.has(o.material))mats.set(o.material,o.material.clone())
  o.material=mats.get(o.material)
 })
 root.rotation.x=-.45;root.scale.setScalar(4.94)
 root.position.set(-10,58.21,-110.1)
 const l=root.getObjectByName('Ear -1'),r=root.getObjectByName('Ear 1')
 return {root,update(t,awake=false){
  for(const eye of awakeEyes)for(const node of eye.children)node.visible=node.name==='Closed eyelid'?!awake:!!awake
  const breath=Math.sin(t*1.49)
  balance.scale.z=1.046+.042*breath
  balance.scale.x=1+.012*breath
  balance.rotation.x=.014*breath
  l.rotation.z=.06+.026*Math.sin(t*1.47)
  r.rotation.z=-.06+.13*Math.pow(Math.max(0,Math.sin(.67*t)),26)*Math.sin(11*t)
  mouth.scale.y=1+.46*breath
 }}
}
function surface(row,a) {
 return v(row[4]+sin(a)*row[1],row[0],row[3]+cos(a)*row[2])
}
function armShape(s){return [
   [-.981,.0001,.0001,.145,.194*s],[-.936,.087,.116,.14,.207*s],
   [-.84,.132,.183,.139,.215*s],[-.69,.17,.222,.131,.214*s],
   [-.499,.182,.22,.108,.18*s],[-.284,.185,.217,.08,.127*s],
   [-.106,.178,.206,.04,.051*s],[.042,.131,.167,.018,-.01*s],
   [.128,.0001,.0001,0,-.061*s]
  ]}
const sleeves=[armShape(-1),armShape(1)]
export function fabricPoint(y,a,offset,side=0){
 const row=profile(side?sleeves[(side+1)/2]:coat,y)
 row[1]+=offset;row[2]+=offset
 return surface(row,a)
}
export function atFace(x,y){
 const row=profile(coat,y)
 return v(x,y,row[3]+row[2]*sqrt(max(0,1-(x/row[1])**2)))
}

// Brushed pigment and directional fibers are generated once, including the irregular
// bib edge and two rows of chevrons. Seams fall at the middle of the back.
const marks=[
 [-.419,1.486,.137,.078,.077,.22],[0,1.547,.141,.071,.071,0],[.419,1.486,.131,.085,.077,-.22],
 [-.555,1.276,.113,.078,.067,.24],[-.188,1.342,.12,.066,.066,.084],
 [.183,1.344,.123,.067,.069,-.089],[.55,1.276,.113,.076,.069,-.24]
]
function furTexture(body){
 const w=body?1536:384,h=body?768:384, data=new Uint8Array(w*h*4)
 const rng=random(body?347:211),grain=Float32Array.from({length:256*256},rng)
 function grainAt(x,y,period){
  x*=period;y*=period
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,
    i=a&(period-1),j=(a+1)&(period-1),k=(b&255)*256,l=((b+1)&255)*256
  return mix(mix(grain[i+k],grain[j+k],u),mix(grain[i+l],grain[j+l],u),v)-.5
 }
 const xMap=Float32Array.from({length:w},(_,x)=>sin(((x+.5)/w-.5)*tau))
 const cMap=Float32Array.from({length:w},(_,x)=>cos(((x+.5)/w-.5)*tau))
 for(let j=0,p=0;j<h;j++){
  let f=(j+.5)/h,y=mix(bodyBottom,bodyTop,f),row=profile(coat,y)
  for(let i=0;i<w;i++,p+=4){
   const u=(i+.5)/w, x=row[1]*xMap[i], front=cMap[i]
   const wave=grainAt(u,f*.88,16),warp=u+.027*wave+.004*grainAt(u,f,64)
   const fiber=grainAt(warp,f*.18,256),tip=grainAt(warp,f*.53,128)
   const scuff=grainAt(u,f*.6,64), haze=grainAt(u,f*.5,8)
   const brush=4*wave+10*scuff+7*haze+11*tip+15*fiber+(rng()-.5)*7
   let light=0,smudge=0
   if(body&&y<1.782&&front>-.19){
    const uneven=.026*fiber+.016*tip+.013*scuff
    const arc=(y-.882)/.873
    const threshold=.312+.718*arc*arc+.042*scuff+.043*fiber+.025*tip
    light=band(-.007,.007,front-threshold)
    if(light&&y>1.142&&y<1.61){
     for(let k=0;k<marks.length;k++){
      const m=marks[k],dx=(x-m[0])/m[2]
      if(abs(dx)>1.05)continue
      const r=1-dx*dx, top=m[1]+m[5]*(x-m[0])-m[3]*Math.pow(abs(dx),1.71)
      const d=top-y+uneven*.61,thick=m[4]*sqrt(max(r,0))
      const edge=min(d,thick-d,r*.047)
      if(edge>-.006){
       const ink=band(-.007,.006,edge)
       light*=1-ink;smudge=ink*(14+15*band(.017,0,edge))
      }
     }
    }
   }
   const ambient=body?(.85+.15*band(.1,.77,y))*(1-.088*band(.56,.03,abs(front))*band(.73,.97,y)*band(1.92,1.32,y)):1
   const val=(brush-smudge)*(1-.45*light)
   data[p]=min(255,(mix(130,255,light)+val)*ambient)
   data[p+1]=min(255,(mix(126,241,light)+val)*ambient)
   data[p+2]=min(255,(mix(113,194,light)+val)*ambient)
   data[p+3]=255
  }
 }
 // A fine rake of hair follows the direction of gravity, with gentle outward sweeps.
 for(let i=0;i<(body?54200:7900);i++){
  const x=rng()*w,y=rng()*h,n=3+Math.floor(rng()*9), dx=(rng()-.5)*.32+.24*sin(x/w*tau)
  const mag=rng()>.5?17:-13
  for(let j=0;j<n;j++){
   const a=(Math.floor(x-dx*j)+w)%w,b=Math.floor(y-j)
   if(b<0)break
   const o=(b*w+a)*4, u=sin(pi*j/n)*mag
   for(let k=0;k<3;k++)data[o+k]=min(255,max(0,data[o+k]+u))
  }
 }
 const t=new T.DataTexture(data,w,h)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.wrapS=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true
 return t
}
let shared
function materials(){
 if(shared)return shared
 function fur(body){
  const t=furTexture(body)
  // Let the actual brushed fibres catch the key light in the field and mirror.
  // Reuse the same mip chain so distant fur does not shimmer.
  return new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.0065,color:0xffffff,vertexColors:true,roughness:.89,metalness:0,
   emissive:body?0x181616:0x111113})
 }
 shared={coat:fur(true),arm:fur(false),black:new T.MeshStandardMaterial({color:0x201b20,roughness:.85}),
  iris:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  ivory:new T.MeshStandardMaterial({color:0xf7edd7,roughness:.55,emissive:0x252222}),
  leaf:new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide}),
  veins:new T.MeshStandardMaterial({color:0xa5c84a,roughness:.8,emissive:0x122305})}
 return shared
}
function group(parent,name,x=0,y=0,z=0){
 const node=new T.Group();node.name=name;node.position.set(x,y,z);parent.add(node);return node
}
function mesh(parent,name,geo,mat,cast=true){
 const node=new T.Mesh(geo,mat)
 node.castShadow=cast;node.receiveShadow=!mat.isMeshBasicMaterial;node.name=name;parent.add(node)
 return node
}
function geoFrom(points,normals,uvs,colors,indices){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 else g.computeVertexNormals()
 return g
}
// Seam-independent analytical normals keep the nape smoothly lit. Small tapered
// tufts interpolate normals and pigment from the main skin to avoid harsh seams.
function plush(rows,N,M,tufts,seed,tint,tag){
 const rng=random(seed),p=[],n=[],uv=[],c=[],index=[],lo=rows[0][0],hi=rows.at(-1)[0]
 const texScale=tag==='torso'?1:tag==='tail'?1.5:1.23
 function rowVertex(f,a,u,offset=0){
  const y=mix(lo,hi,f),row=profile(rows,y),point=surface(row,a)
  const across=v(cos(a)*row[1],0,-sin(a)*row[2])
  const up=surface(profile(rows,y+.001),a).sub(surface(profile(rows,y-.001),a))
  const normal=across.cross(up).normalize()
  if(f<1e-6)normal.set(0,-1,0)
  if(f>.999999)normal.set(0,1,0)
  let value=tint*(.74+.26*band(0,.27,f))
  if(tag==='ear'){
   value*=.74+.3*band(0,.56,f)
   const inset=band(.42,.98,cos(a))*band(.12,.44,f)*band(1,.76,f)
   value*=1-.34*inset
   point.z-=.034*inset
   normal.x-=.55*sin(a*2.)*inset
   normal.normalize()
  }
  if(tag==='arm')value*=1-.18*band(.84,1,f)
  if(tag==='tail')value*=.85+.15*band(.12,.82,f)
  point.addScaledVector(normal,offset)
  p.push(point.x,point.y,point.z);n.push(normal.x,normal.y,normal.z)
  uv.push(u*texScale,f);c.push(value,value,value)
  return p.length/3-1
 }
 for(let j=0;j<=M;j++){
  const f=(1-cos(pi*j/M))*.5
  for(let i=0;i<=N;i++){
   const u=i/N,q=rowVertex(f,(u-.5)*tau,u)
   if(i&&j){const t=q-N-2;index.push(t,t+1,q,t,q,q-1)}
  }
 }
 for(let i=0;i<tufts;i++){
  let f=.085+.833*rng(),u=rng()
  if(tag==='torso'&&f>.704&&abs(u-.5)<.184)continue
  const angle=(u-.5)*tau, radial=profile(rows,mix(lo,hi,f))[1]
  let factor=tag==='torso'?1:tag==='ear'?.61:.76
  const w=(.004+rng()*.012)*factor/max(.064,radial),dist=(.017+rng()*.031)*factor,
    out=(.009+rng()*.024)*factor
  const sweep=(rng()-.5)*1.15*w
  let next=f-dist/(hi-lo)
  if(tag==='ear'||(tag==='torso'&&f>.84))next=f+dist/(hi-lo)
  const a=rowVertex(f,angle-w,u-w/tau,-.003)
  const b=rowVertex(f,angle+w,u+w/tau,-.003)
  const tip=rowVertex(min(.998,max(.002,next)),angle+sweep,u+sweep/tau,out)
  if(next<f)index.push(a,tip,b)
  else index.push(a,b,tip)
 }
 // Broader, overlapping locks catch side light on the cheeks, nape and tail.
 // Each fold grows directly out of the coat so dyes follow the same UVs.
 if(tag==='torso'||tag==='tail'){
  const head=tag==='torso'
  for(let j=0;j<(head?8:5);j++)for(let k=0;k<(head?34:19);k++){
   const u=(k+.2+.6*rng())/(head?34:19),a=(u-.5)*tau
   if(head&&abs(a)<1.15)continue
   const f=(head?.64:.32)+j*(head?.042:.117)+rng()*.019
   const w=(.038+.046*rng())/(head?1:1.22)
   const along=f-(head?.024:.097)*(.65+rng()),sweep=.052*sin(a)+.044*(rng()-.5)
   const l=rowVertex(f,a-w,u-w/tau,-.008),r=rowVertex(f,a+w,u+w/tau,-.008)
   const m=rowVertex(f*.57+along*.43,a+sweep*.45,u,.026)
   const tip=rowVertex(along,a+sweep,u+sweep/tau,.035+.032*rng())
   for(let i=l;i<=tip;i++){
    const lift=i===tip?1.1:i===m?1.02:.89
    for(let j=0;j<3;j++)c[3*i+j]*=lift
   }
   index.push(l,tip,m,m,tip,r,l,m,r)
  }
 }
 return geoFrom(p,n,uv,c,index)
}
function oval(x,y,z,a,b,d,tone=null,size=22){
 const g=new T.SphereGeometry(1,size,Math.max(8,Math.floor(size*.61)))
 g.scale(a,b,d);g.translate(x,y,z)
 if(tone!=null){
  const col=new T.Color(tone),values=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<values.length;i+=3)col.toArray(values,i)
  g.setAttribute('color',new T.BufferAttribute(values,3))
 }
 return g
}
function strand(path,r,taper=.17,steps=9,sides=6){
 const curve=new T.CatmullRomCurve3(path),g=new T.TubeGeometry(curve,steps,r,sides,false)
 const p=g.attributes.position,q=v()
 for(let i=0;i<=steps;i++){
  const center=curve.getPointAt(i/steps)
  for(let j=0;j<=sides;j++){
   let k=i*(sides+1)+j
   q.fromBufferAttribute(p,k).sub(center).multiplyScalar(mix(1,taper,i/steps)).add(center)
   p.setXYZ(k,q.x,q.y,q.z)
  }
 }
 return g
}
function combined(arr){
 const g=mergeGeometries(arr)
 for(const a of arr)a.dispose()
 return g
}

function glider(parent,mat){
 const pivot=group(parent,'Leaf sail',0,3.47,.025)
 const xyz=[],uv=[],colors=[],indices=[],stems=[]
 const edge=76, rings=14
 function pos(a,r){
  const waves=1+.042*sin(a*7+.23)+.032*sin(11*a)
  const scale=waves*(1-.16*Math.pow(abs(sin(a*.5)),20))
  return v(1.94*r*sin(a)*scale,
    -.49*r*r+(.063*cos(9*a)+.029*sin(17*a))*r*r,
    1.64*r*cos(a)*scale+.11*r*r)
 }
 for(let j=0;j<=rings;j++)for(let i=0;i<=edge;i++){
  const a=i/edge*tau,r=(j+.001)/(rings+.001),q=pos(a,r),k=xyz.length/3
  xyz.push(q.x,q.y,q.z);uv.push(i/edge,r)
  const value=.63+.33*r+.07*cos(9*a)+.044*sin(7*a+2*r)
  colors.push(.137*value,.56*value,.038*value)
  if(i&&j){
   const l=k-edge-2
   indices.push(l,k,l+1,l,k-1,k)
  }
 }
 const canopy=geoFrom(xyz,null,uv,colors,indices)
 const skin=mesh(pivot,'Lotus canopy',canopy,mat.leaf)
 skin.receiveShadow=false
 for(let i=0;i<9;i++){
  const a=i/9*tau,points=[]
  for(let j=0;j<6;j++)points.push(pos(a,j*.19).add(v(0,-.016,0)))
  stems.push(strand(points,.026,.27,11))
  for(const sign of [-1,1]){
   const branch=[pos(a,.45),pos(a+.13*sign,.62),pos(a+.27*sign,.79)]
   stems.push(strand(branch.map(q=>q.add(v(0,-.024,0))),.013,.23,6))
  }
 }
 for(const s of [-1,1]){
  stems.push(strand([v(s*1.15,-1.02,.148),v(s*1.095,-.63,.1),v(s*.96,-.14,.024),v(s*.846,-.07,.02)],.032,.93,9,9))
 }
 stems.push(strand([v(0,.005,0),v(.026,.152,-.02),v(.102,.22,-.014)],.037,.53,7))
 mesh(pivot,'Veins and handles',combined(stems),mat.veins)
 pivot.visible=false
 return pivot
}

export function makeTotoro(){
 const root=new T.Group(),mat=materials()
 root.name='Totoro'
 // Tilt around the center of mass. The two feet are planted independently.
 const sway=group(root,'Balance',0,1.13,0),body=group(sway,'Fur and face',0,-1.13,0)
 const torso=mesh(body,'Brushed coat',plush(coat,100,66,5250,463,1,'torso'),mat.coat)
 torso.frustumCulled=false
 const ears=[],arms=[],feet=[],eyes=[],ink=[],whiskers=[],lids=[]
 const tail=group(body,'Tail',0,.695,-.576)
 const tailRows=[
  [-.45,.0001,.0001,-.648,0],[-.411,.145,.117,-.63,0],
  [-.33,.216,.225,-.589,0],[-.205,.265,.331,-.479,0],
  [-.063,.261,.396,-.378,0],[.056,.216,.361,-.31,0],
  [.15,.144,.211,-.248,0],[.217,.0001,.0001,-.211,0]
 ]
 mesh(tail,'Brush',plush(tailRows,46,28,910,77,.915,'tail'),mat.arm)
 for(const s of [-1,1]){
  const ear=group(body,'Ear '+s,.322*s,2.284,-.035)
  const earRows=[
   [-.052,.001,.001,0,0],[.012,.065,.069,0,.004*s],
   [.097,.056,.061,-.002,.013*s],[.164,.092,.085,-.003,.025*s],
   [.25,.111,.093,.005,.035*s],[.368,.089,.078,.018,.049*s],
   [.46,.061,.06,.028,.066*s],[.528,.037,.041,.032,.074*s],
   [.56,.001,.001,.038,.08*s]
  ]
  mesh(ear,'Tufted ear',plush(earRows,30,25,203,375+s,1,'ear'),mat.arm)
  ears.push(ear)
  const eyePos=atFace(.336*s,2.06)
  const eye=group(body,'Blink '+s,eyePos.x,eyePos.y,eyePos.z)
  // The ivory disks and pupils share a single rigid local coordinate frame.
  eye.rotation.order='YXZ';eye.rotation.y=.506*s;eye.rotation.x=-.29
  const sclera=combined([
   oval(0,0,.002,.112,.099,.051,0x201b19),
   oval(0,.001,.009,.103,.09,.054,0xfffdf4),
   oval(-.021*s,.003,.062,.045,.044,.016,0x18171c),
   oval(-.021*s-.015,.021,.077,.012,.012,.004,0xffffff,12)
  ])
  mesh(eye,'Dark eye with glint',sclera,mat.iris,false)
  eyes.push(eye)
  const lid=mesh(body,'Resting eyelid',strand([v(-.09,.012,.018),v(0,-.019,.04),v(.09,.012,.018)],.013,.63,10),mat.black,false)
  lid.position.copy(eye.position);lid.quaternion.copy(eye.quaternion);lid.visible=false;lids.push(lid)
  // Whiskers curve very slightly forwards at the cheeks and end in slender tips.
  const fan=group(body,'Whiskers '+s,.448*s,1.925,.32),stems=[]
  whiskers.push(fan)
  for(let j=-1;j<=1;j++){
   const y=1.925+j*.083
   const base=atFace(.448*s,y)
   const q=v(.566*s,y+.016*j,.301)
   const end=v((.959-.069*j)*s,y+.077*j,.318+.028*j)
   stems.push(strand([base.add(v(0,0,-.008)),q,v(.752*s,y+.044*j+.008,.31),end].map(pt=>pt.sub(fan.position)),.0158,.087,11,7))
  }
  mesh(fan,'Whisker tips',combined(stems),mat.black,false)
  const arm=group(body,'Arm '+s,.649*s,1.665,-.011)
  const armRows=armShape(s)
  mesh(arm,'Paw',plush(armRows,36,28,829,623+s,.938,'arm'),mat.arm)
  const tips=[]
  for(let k=-1;k<=1;k++){
   const z=.184+.072*k
   tips.push(strand([v(.221*s,-.905,z),v(.222*s,-.98+.014*k*k,z+.009),v(.199*s,-1.048+.021*k*k,z+.026)],.025,.065,8,8))
  }
  mesh(arm,'Fingertips',combined(tips),mat.ivory)
  arms.push(arm)
  const foot=group(root,'Step '+s,.369*s,0,.108)
  const paw=oval(0,.152,.068,.24,.166,.413)
  const fp=paw.attributes.position,shade=[]
  for(let i=0;i<fp.count;i++){
   const h=fp.getY(i)
   fp.setY(i,max(.003,h))
   const f=.67+.18*band(0,.19,h);shade.push(f,f,f)
  }
  paw.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  mesh(foot,'Sole',paw,mat.arm)
  const toes=[]
  for(let k=-1;k<=1;k++){
   const x=.118*k,z=.394-.031*k*k
   toes.push(strand([v(x,.147,z),v(1.06*x,.125,z+.09),v(1.1*x,.067,z+.156)],.036,.068,7,9))
  }
  const pads=[oval(0,.031,.074,.127,.03,.143,null,14)]
  for(let j=-1;j<=1;j++)pads.push(oval(.107*j,.057,.309-.039*j*j,.053,.043,.061,null,10))
  mesh(foot,'Paw pads',combined(pads),mat.black,false)
  mesh(foot,'Toes',combined(toes),mat.ivory);feet.push(foot)
 }
 const snout=atFace(0,2.043)
 ink.push(oval(0,snout.y,snout.z+.011,.078,.033,.037),
  oval(0,snout.y-.017,snout.z+.014,.036,.029,.037))
 for(const s of [-1,1]){
  ink.push(strand([v(.003*s,2.104,.501),v(.063*s,2.1,.491),v(.113*s,2.077,.492)],.0042,.13,7))
 }
 mesh(body,'Nose and whiskers',combined(ink),mat.black,false)
 const mouth=group(body,'Mouth',0,1.822,atFace(0,1.822).z+.008)
 mesh(mouth,'Pursed lip',strand([v(-.032,-.008,.001),v(0,.005,0),v(.032,-.008,.001)],.0064,.87,7),mat.black,false)
 const canopy=glider(body,mat)
 const yawn=mesh(mouth,'Sleepy yawn',oval(0,-.006,.007,.083,.091,.026),mat.black,false)
 yawn.visible=false

 let gait=0,time=0,blinkAt=2.63,flight=0,water=0,bounce=0,step=0,jump=0
 let wasGrounded=true,lastHeading,lean=0,earLag=0,brake=0,previousSpeed=0
 let idle=0,relax=0,surprise=0,stretch=0,sleepy=0,scratch=0
 const pulse=(a,b,t)=>band(a,a+.48,t)*band(b,b-.48,t)
 const rng=random(801)
 function update(dt,state={}){
  const {speed=0,grounded=true,vy=0,glide=false,swing=0,wave=0,swim=false}=state
  const delta=min(.1,max(dt,0)),rate=sat(speed/11)
  const damp=hz=>1-Math.exp(-hz*delta)
  time=state.time??time+delta
  const yaw=state.heading??0,turn=lastHeading===undefined?0:yaw-lastHeading
  lastHeading=yaw
  lean=mix(lean,Math.max(-.104,Math.min(.104,Math.sin(turn)*rate*.026/Math.max(delta,.008))),damp(8))
  earLag=mix(earLag,lean,damp(6))
  brake=Math.min(.082,brake*Math.exp(-delta*7)+Math.max(0,previousSpeed-speed)*.009)
  previousSpeed=speed
  water=mix(water,swim?1:0,damp(9))
  jump=mix(jump,!grounded&&!swim?1:0,damp(16))
  flight=mix(flight,glide&&!swim?1:0,damp(13))
  if(grounded&&!wasGrounded&&!swim)bounce=.076
  wasGrounded=grounded
  bounce*=Math.exp(-delta*13)
  step=mix(step,grounded&&!swim?band(.04,2.2,speed):0,damp(13))
  gait=(gait+delta*(4.52+rate*8.55)*band(0,.52,speed))%tau
  const beat=sin(gait),lift=abs(beat),breath=sin(time*2.16)
  const strike=sin(pi*band(0,.93,swing)),hit=sin(pi*band(.25,.68,swing)),wind=sin(pi*band(0,.37,swing))
  const hello=sin(pi*sat(wave)),walkBob=(.065+.067*rate)*lift*step
  const calm=grounded&&!swim&&!glide&&!swing&&!wave&&!state.slam&&!state.valley?.flight&&speed<.12
  idle=calm&&!state.greeting?(idle+delta)%34:0
  stretch=mix(stretch,pulse(4.5,7.1,idle),damp(18))
  sleepy=mix(sleepy,pulse(5,6.8,idle),damp(18))
  scratch=mix(scratch,pulse(11,13.45,idle),damp(18))
  relax=mix(relax,calm&&(state.rest||idle>19&&idle<29)?1:0,damp(calm?4.6:16))
  surprise=mix(surprise,calm&&!state.inside&&!state.valley?.zone&&state.options?.season!==2&&state.rain>.42&&relax+stretch+scratch<.1?1:0,damp(9))
  const bob=.012*breath+walkBob+.041*sin(time*3.1)*water+.042*wind-.083*hit-bounce
  sway.position.set(.036*cos(gait)*step,1.13+bob,0)
  sway.rotation.order='YXZ'
  sway.rotation.x=.026*breath+.119*step*rate+.147*hit-.072*wind+.057*water-.041*flight
  sway.rotation.z=lean+.057*cos(gait)*step+.063*hello+.043*wind-.096*hit+.02*sin(time*2)*flight
  sway.rotation.y=.062*beat*step-.29*wind+.32*hit+.04*hello
  const squash=.005*breath+.018*wind-.041*hit-bounce*.34+.013*step*lift
  sway.scale.set(1-squash*.49,1+squash,1-squash*.42)
  sway.position.y+=.084*stretch-.159*relax
  sway.position.z-=.12*relax
  sway.rotation.x-=.099*stretch+.12*relax+.114*surprise
  const listening=state.options?.quality==='anime'&&calm&&!state.rest?
   Math.pow(max(0,sin(idle*1.06-.63)),7)*(1-relax)*(1-scratch):0
  // The ears catch a sound before the body leans in to listen.
  const perk=state.options?.quality==='anime'&&calm&&!state.rest?
   Math.pow(max(0,sin(idle*1.06-.39)),12)*(1-relax)*(1-scratch):0
  sway.rotation.z+=.044*scratch+.053*listening
  sway.rotation.y+=.068*listening
  sway.scale.y-=.073*relax
  const blink=band(-.074,0,time-blinkAt)*band(.101,.016,time-blinkAt)
  if(time>blinkAt+.12)blinkAt=time+2.3+rng()*3.75
  for(let i=0;i<2;i++){
   const s=i===0?-1:1,cycle=gait+i*pi,up=max(0,sin(cycle)),pace=cos(cycle)
   const eye=eyes[i],ear=ears[i],arm=arms[i],foot=feet[i]
   eye.scale.y=1-.947*max(blink,sleepy,.73*relax*band(.38,1,breath))
   eye.visible=eye.scale.y>.18;lids[i].visible=!eye.visible
   whiskers[i].rotation.z=s*(.046*sin(time*3.1+i)+.085*beat*step+.13*hit+.08*stretch)
   whiskers[i].rotation.y=s*(.11*step*rate+.06*surprise)
   ear.rotation.z=s*(-.024+.027*sin(2.38*time+i)+.029*step*sin(cycle)+.061*hit+.085*bounce)
   ear.rotation.x=-.039-.084*step*rate+.046*sin(time*2.31+s)+.06*beat*step-.21*flight+.125*hit
   ear.rotation.z+=listening*.071+perk*(.064+.071*sin(idle*12+i*1.3))
   ear.rotation.z+=earLag*1.36
   ear.rotation.x+=brake+perk*(.086+.044*s)
   ear.rotation.z-=s*(.16*relax+.21*surprise+.14*scratch*(1+sin(time*15+i))+.19*Math.pow(max(0,sin(time*1.73+i*2)),15)*sin(time*23))
   const paddle=.54*sin(time*5.1+pi*i)*water
   const waving=i===1?hello:0
   arm.rotation.order='ZXY'
   arm.rotation.x=mix(-.041+.032*sin(time*2.26+i)-.48*step*pace+.28*wind-1.47*hit-.31*strike+.36*paddle,0,flight)
   arm.rotation.z=s*mix(.028+.048*step+.028*breath+.49*jump+.9*water+paddle*.48+.175*hit+waving*(2.26+.3*sin(wave*tau*3)),2.396,flight)
   arm.rotation.y=s*.036*step
   arm.rotation.z+=s*(stretch*2.24+.19*relax+.36*surprise)
   arm.rotation.x-=.28*relax
   if(i===1){
    arm.rotation.z+=scratch*(2.86+.074*sin(time*16))+surprise*(1.79+.11*sin(time*4))
    arm.rotation.x-=.37*scratch+.86*surprise
   }
   foot.position.set(.369*s,.145*step*up+.133*jump+.22*water,.108-.36*step*pace+.16*jump+.079*water*sin(time*4.3+i*pi))
   foot.rotation.x=.21*step*up*pace-.34*jump+.065*s*sat(vy/12)*jump+.31*water
   foot.rotation.y=s*.17
   foot.position.z+=.47*relax
   if(state.seat){foot.position.z+=.38;foot.position.y+=.16;foot.rotation.x-=.77}
   foot.position.y+=.27*relax
   if(grounded&&!swim&&state.p&&state.terrain?.floor&&!state.inside&&!state.valley?.zone&&step>.02){
    const x=.369*s,z=foot.position.z,ax=state.p.x+x*cos(yaw)+z*sin(yaw),az=state.p.z-x*sin(yaw)+z*cos(yaw)
    const rise=state.terrain.floor(ax,az)-state.p.y
    foot.position.y+=Math.max(-.105,Math.min(.115,rise))*(1-up)*step
    foot.position.y+=up*step*(state.options?.season===2?.072:.05*(state.wet||0))
   }
   foot.rotation.x-=.98*relax
  }
  tail.rotation.x=.035+.073*sin(time*2.24)+.208*step*lift+.36*flight+.41*water+.09*wind
  tail.rotation.y=.14*sin(time*1.76)+.22*step*beat+.1*sin(time*4)*water
  tail.rotation.x+=.27*relax
  mouth.scale.set(1+1.87*hello,1-2.73*hello,1)
  yawn.visible=sleepy>.04;yawn.scale.setScalar(sleepy)
  canopy.visible=flight>.036
  if(canopy.visible){
   canopy.scale.setScalar(.11+.89*flight)
   canopy.rotation.z=.022*sin(time*2.2)
   canopy.rotation.x=.021*sin(time*2.91)
  }
 }
 update(0)
 return {root,update}
}
