import * as T from 'three'
import {assembly} from './magic.js'
import {fabricPoint,atFace} from './totoro.js'
import {regions} from './regionList.js'
import {byId} from './tailor.js'

const tau=Math.PI*2,sides=[-1,1],ink=0x201c29,butter=0xffe39b,cream=0xfff5db,gold=0xf6ad32
const point=(x,y,z)=>new T.Vector3(x,y,z)
const fabric=()=>assembly(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}))
// Use model space so the weave stays attached while an arm swings. Fade the
// individual threads before they become too small to resolve on screen.
function tailorFinish(shader){
 const seam='varying vec3 clothPoint;\n'
 shader.vertexShader=seam+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPoint=position;')
 shader.fragmentShader=seam+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 loom=vec2(clothPoint.x+.63*clothPoint.z,clothPoint.y+.08*clothPoint.z);
  vec2 p=vec2(loom.x+.31*loom.y,loom.y-.24*loom.x)*55.;
  float fade=1.-smoothstep(.22,.53,max(fwidth(p.x),fwidth(p.y)));
  vec2 yarn=sin(p*6.28318);
  float woven=(yarn.x*yarn.y+.42*yarn.y)*fade;
  diffuseColor.rgb*=.995+.123*woven;
 `).replace('#include <opaque_fragment>',`
  float nap=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
  outgoingLight+=sqrt(diffuseColor.rgb)*nap*.11;
  #include <opaque_fragment>
 `)
}
function strand(a,c,coords,rad,closed=false){
 const path=new T.CatmullRomCurve3(coords,closed)
 a.add(new T.TubeGeometry(path,Math.max(18,coords.length*2),rad,7,closed),c,0,0,0,1,1,1)
}
function shape(a,c,n,m,at){
 const geo=new T.PlaneGeometry(1,1,n,m),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
  const v=at(.5+p.getX(j),.5+p.getY(j))
  p.setXYZ(j,v.x,v.y,v.z)
 }
 geo.computeVertexNormals()
 a.add(geo,c,0,0,0,1,1,1)
}
function star(a,c,x,y,z,r,turn=0){
 const face=new T.Shape()
 for(let j=0;j<10;j++){
  const u=j*tau/10,l=r*(j%2?.46:1)
  face[j?'lineTo':'moveTo'](Math.sin(u)*l,Math.cos(u)*l)
 }
 face.closePath()
 a.add(new T.ExtrudeGeometry(face,{depth:r*.22,bevelEnabled:true,bevelSize:r*.055,bevelThickness:r*.045,bevelSegments:1}),c,x,y,z,1,1,1,0,turn)
}
const leather=0x78402a,oak=0xb56a36,pine=0x245744,plum=0x584499,honey=0xffbe28,cocoa=0x45283a
const suit={raincoat:[0xffb31a,0xd97913,0xffdc60],stripes:[0xbb314c,0x293556,cream],tux:[0x25314a,ink,0x435675],
 ranger:[pine,0x133d39,0xe7b56b],astral:[0x343269,plum,gold],bumble:[honey,cocoa,0xffe395]}
function clothes(id,side=0){
 const a=fabric(),[main,rim,trim]=suit[id],bottom=side?-.636:.531,top=side?.125:1.653
 // Fit the jacket and both sleeves to the same spline as the animated fur.
 function band(c,lo,hi,pad=.049){
  shape(a,c,side?26:62,Math.max(2,Math.ceil((hi-lo)*23)),(u,f)=>fabricPoint(lo+(hi-lo)*f,tau*u,pad,side))
 }
 function piping(c,y,width=.019,pad=.052){
  strand(a,c,Array.from({length:36},(_,k)=>fabricPoint(y,tau*k/36,pad,side)),width,true)
 }
 if(id==='bumble'){
  const n=side?5:7
  for(let j=0;j<n;j++)band(j%2?cocoa:honey,bottom+j*(top-bottom)/n,bottom+(j+1)*(top-bottom)/n)
 }else if(id==='stripes'){
  const count=side?6:9
  for(let j=0;j<count;j++)band(j%2?cream:main,bottom+j*(top-bottom)/count,bottom+(j+1)*(top-bottom)/count)
 }else band(main,bottom,top)
 band(rim,bottom,bottom+.084,.058);piping(trim,bottom+.08);piping(rim,bottom,.029)
 if(side){
  if(id==='astral'||id==='ranger')piping(trim,bottom+.16,.013)
  a.ball(main,-side*.065,.109,0,.114,.058,.125)
  if(id==='raincoat')piping(cream,bottom+.14,.016)
  if(id==='tux')a.ball(gold,side*.414,bottom+.048,.122,.037,.037,.038)
  return a.done()
 }
 piping(rim,top,.037)
 const detail=(c,angle,y,pad,w,h,d,rotation=0)=>{
  const v=fabricPoint(y,angle,pad)
  a.ball(c,v.x,y,v.z,w,h,d,0,angle,rotation)
 }
 if(id==='ranger'){
  for(const s of sides){
   strand(a,leather,[.76,.95,1.26,1.52,1.64].map(y=>fabricPoint(y,s*(.622+.19*(y-1)),.072)),.054)
   detail(oak,s*.39,.98,.082,.147,.137,.041)
   detail(0xd9974c,s*.39,1.036,.12,.158,.059,.03)
   detail(gold,s*.39,1.004,.15,.024,.024,.015)
   detail(trim,s*.215,1.53,.089,.17,.08,.044,s*.66)
  }
  strand(a,rim,[.6,1,1.22,1.63].map(y=>fabricPoint(y,0,.069)),.025)
  for(let j=0;j<5;j++)detail(gold,0,.756+j*.178,.095,.029,.03,.021)
  // Rounded leather pack, closure, stitched straps and rolled bedroll.
  a.ball(leather,0,1.19,-.806,.46,.388,.221)
  a.ball(oak,0,1.205,-.839,.438,.347,.212)
  a.ball(0xc78540,0,1.314,-.962,.409,.17,.105)
  a.cylinder(0x82a793,0,1.565,-.787,.122,.93,.122,0,0,Math.PI/2)
  for(const s of sides){
   a.cylinder(leather,.258*s,1.565,-.787,.129,.059,.129,0,0,Math.PI/2)
   a.cylinder(cream,.467*s,1.565,-.787,.086,.009,.086,0,0,Math.PI/2)
   a.box(leather,.199*s,1.213,-1.032,.062,.32,.028)
   a.box(gold,.199*s,1.18,-1.052,.086,.066,.017)
   a.box(oak,.199*s,1.18,-1.063,.055,.036,.01)
  }
 }else if(id==='astral'){
  const back=Math.PI
  for(const s of sides){
   const edge=[0,.18,.4,.68,1].map(t=>fabricPoint(1.258+.381*t,s*t*.66,.083))
   strand(a,plum,edge,.083)
   strand(a,gold,edge.map(p=>p.add(point(0,.023,.066))),.013)
   for(let j=0;j<9;j++){
    const angle=s*(.22+j*.342),y=.765+.082*(j%2),p=fabricPoint(y,angle,.072)
    star(a,j%2?gold:butter,p.x,y,p.z,.039+(j%3)*.013,angle)
   }
   for(const [t,y] of [[.46,1.27],[.75,1.469],[.59,1.072],[.192,1.504]]){
    const angle=back+s*t,p=fabricPoint(y,angle,.073)
    star(a,butter,p.x,y,p.z,t*.083+.012,angle)
   }
  }
  star(a,gold,0,1.281,.985,.136)
  detail(0x8fffe7,0,1.281,.205,.047,.047,.025)
  for(let j=0;j<23;j++){
   const t=j/22,u=-.81*Math.PI+t*1.62*Math.PI
   const p=fabricPoint(1.212+.204*Math.sin(u),back+.221*Math.cos(u),.082)
   const r=.01+.058*Math.sin(t*Math.PI)
   a.ball(gold,p.x,p.y,p.z,r,r,.038)
  }
  star(a,butter,.068,1.223,-.911,.084,Math.PI)
 }else if(id==='bumble'){
  piping(cream,1.611,.046,.079)
  for(const s of sides){
   for(const [x,y,w,h,tilt] of [[.285,1.416,.188,.378,.803],[.265,1.119,.132,.247,1.88]]){
    const z=-.88,rot=-tilt*s
    a.ball(0x8dcbd2,x*s,y,z,w,h,.083,0,0,rot)
    a.ball(0xe1fcf6,x*s,y,z-.024,w*.9,h*.92,.08,0,0,rot)
    strand(a,0xb3dfdc,[-.78,0,.78].map(f=>point(x*s-h*f*Math.sin(rot),y+h*f*Math.cos(rot),z-.108+.042*f*f)),.011)
   }
  }
  a.ball(cocoa,0,1.207,-.962,.117,.16,.096)
  for(let j=0;j<3;j++)detail(butter,0,.777+j*.318,.072,.042,.042,.023)
 }else if(id==='stripes'){
  for(const s of sides){
   strand(a,rim,[.63,.49,.32,.15,0].map(x=>fabricPoint(1.33+.5*x,s*x,.077)),.065)
   detail(rim,s*.095,1.21,.117,.064,.151,.045,s*.42)
  }
  detail(gold,0,1.319,.134,.077,.074,.052)
  for(const s of sides)strand(a,cream,[0,.25,.53,.81].map(x=>fabricPoint(1.222+.48*x,Math.PI+s*x,.08)),.05)
 }else{
  for(const s of sides){
   if(id==='tux'){
    shape(a,cream,12,14,(u,t)=>fabricPoint(1.03+t*.61,s*u*t*.496,.069))
    strand(a,trim,[0,.28,.57,.81,1].map(t=>fabricPoint(1.048+.592*t,s*t*.514,.088)),.05)
    detail(0xe33248,s*.158,1.535,.152,.14,.108,.061,s*.22)
    detail(ink,s*.53,.873,.066,.17,.043,.03,s*.16)
   }else{
    detail(rim,s*.487,.922,.061,.164,.15,.036,s*.13)
    detail(trim,s*.487,.971,.089,.176,.044,.034,s*.16)
    detail(ink,s*.488,.928,.103,.027,.031,.025)
    strand(a,cream,[0,.33,.66,1].map(t=>fabricPoint(1.66-.284*t,s*(.21+.042*t),.091)),.014)
   }
  }
  if(id==='tux')detail(0x941934,0,1.532,.18,.068,.078,.053)
  else{
   strand(a,rim,[.594,.83,1.12,1.45,1.66].map(y=>fabricPoint(y,0,.051)),.025)
   a.ball(rim,0,1.43,-.699,.485,.339,.239)
   a.ball(main,0,1.43,-.728,.464,.309,.244)
   a.ball(butter,0,1.432,-.966,.154,.141,.035)
   for(const s of sides)a.ball(ink,s*.058,1.477,-.998,.018,.024,.013)
   a.ball(0xf37918,0,1.402,-1.011,.084,.04,.026)
  }
  for(let j=0;j<(id==='tux'?3:5);j++){
   const y=.739+j*.183
   detail(ink,0,y,.086,.052,.053,.021)
   detail(id==='tux'?gold:butter,0,y,.106,.034,.034,.014)
  }
 }
 return a.done()
}
function hat(id){
 const a=fabric()
 const disc=(c,r,b,h,y)=>a.add(new T.CylinderGeometry(r,b,h,44),c,0,y,0,1,1,1)
 if(id==='scout'){
  disc(leather,.696,.683,.04,2.387);disc(0xc78c4b,.683,.694,.03,2.413)
  disc(0xc78c4b,.326,.439,.279,2.555);disc(leather,.409,.439,.091,2.492)
  disc(0xd4a666,.272,.326,.032,2.707)
  a.box(gold,0,2.496,.432,.152,.092,.022)
  a.box(pine,0,2.496,.448,.109,.057,.012)
  for(let i=0;i<8;i++){
   const t=i/8
   a.ball(i%3?0x3c9ea4:0x163d61,.342+.199*t,2.513+.365*t,.262-.12*t,.084*(1-t*.65),.092,.024,0,0,-.68)
  }
  strand(a,cream,[point(.321,2.47,.296),point(.419,2.694,.238),point(.545,2.869,.18)],.009)
 }else if(id==='wizard'){
  a.ball(0x392762,0,2.393,0,.665,.068,.617)
  disc(plum,.436,.481,.122,2.47);disc(gold,.429,.468,.061,2.523)
  shape(a,plum,36,18,(u,t)=>{
   const r=.43*(1-t)+.008
   return point(.515*t**3+r*Math.sin(tau*u),2.53+.887*t-.46*t**4,.036*t+r*Math.cos(tau*u))
  })
  for(let i=0;i<9;i++){
    if(i===2||i===7)continue
    const u=tau*i/9
   star(a,butter,.354*Math.sin(u),2.704,.354*Math.cos(u)+.012,.055,u)
  }
  strand(a,gold,[point(.512,2.956,.04),point(.541,2.887,.064),point(.549,2.816,.083)],.012)
  star(a,gold,.549,2.774,.086,.087)
 }else if(id==='antenna'){
  a.ball(honey,0,2.447,0,.484,.295,.462)
  disc(cocoa,.482,.49,.088,2.423);disc(cocoa,.36,.427,.056,2.614)
  for(const s of sides){
   strand(a,cocoa,[point(.128*s,2.701,.067),point(.17*s,2.882,.064),point(.257*s,2.946,.058)],.023)
   a.ball(cocoa,.266*s,2.962,.062,.084,.084,.083)
   a.ball(butter,.244*s,2.997,.122,.021,.021,.018)
  }
 }else if(id==='finch'){
  disc(0x973a28,.379,.409,.095,2.407)
  a.ball(0xe68726,.033,2.526,-.012,.455,.171,.437,0,0,-.14)
  a.ball(0x873938,.036,2.699,0,.053,.041,.048)
  a.ball(0xffd541,.352,2.653,.294,.061,.178,.036,0,0,-.64)
  a.ball(ink,.309,2.588,.326,.067,.059,.028)
 }else if(id.startsWith('trail')){
  const k=Number(id.at(-1)),c=regions[k].color
  a.ball(c,0,2.564,0,.44,k===2?.39:.27,.445)
  disc(cream,k===1?.57:.493,k===1?.57:.49,k===2?.16:.073,2.419)
  if(k===0)for(const j of [-1,1])a.ball(c,.17*j,2.92,0,.128,.31,.06,0,0,-j*.58)
  if(k===1){disc(c,.32,.33,.22,2.82);disc(cream,.393,.39,.088,2.94)}
  if(k===2)a.ball(cream,0,3.03,0,.173,.16,.16)
  if(k===3)for(let j=0;j<6;j++)a.ball(0xffadbc,.21*Math.sin(j*1.047),2.805,.21*Math.cos(j*1.047),.115,.092,.26,0,j*1.047,0)
  if(k===4)for(let j=-1;j<=1;j++)a.add(new T.ConeGeometry(1,1,5),gold,.235*j,2.844,0,.173,.45-.15*Math.abs(j),.175,0,0,-j*.22)
  if(k===5)for(const j of [-1,1])for(let n=0;n<3;n++)a.ball(cream,j*(.48-.031*n),2.83-.107*n,0,.29-.04*n,.07,.11,0,0,j*.54)
  a.add(new T.OctahedronGeometry(),gold,0,2.663,.41,.111,.128,.084)
 }else if(id==='starcap'){
  a.ball(0x293954,0,2.564,0,.411,.32,.401)
  disc(cream,.419,.44,.122,2.419)
  a.ball(gold,0,2.928,0,.115,.118,.109)
  for(let j=0;j<12;j++){
   const u=j*tau/12
   a.add(new T.OctahedronGeometry(),j%2?cream:gold,.403*Math.sin(u),2.59,.403*Math.cos(u),.041,j%2?.049:.083,.04)
  }
 }else if(id==='frog'){
  disc(0x427446,.396,.615,.139,2.406)
  disc(0x91c845,.318,.414,.204,2.57)
  disc(0xa5d459,.402,.633,.071,2.387)
  for(const s of sides){
   a.ball(0x81b649,.178*s,2.689,.171,.137,.145,.13)
   a.ball(cream,.178*s,2.705,.246,.109,.114,.083)
   a.ball(ink,.177*s,2.713,.306,.063,.076,.038)
   a.ball(cream,.177*s-.015,2.742,.343,.019,.021,.012)
   a.ball(0xff966d,.208*s,2.516,.322,.054,.026,.021)
  }
  strand(a,ink,[point(-.112,2.56,.371),point(0,2.521,.398),point(.112,2.56,.371)],.012)
 }else if(id==='topper'){
  disc(ink,.366,.368,.045,2.407);disc(0x32314a,.259,.222,.394,2.623)
  disc(0xc62046,.239,.23,.097,2.491);disc(ink,.264,.261,.026,2.822)
  a.box(gold,0,2.501,.235,.131,.095,.026)
  a.box(ink,0,2.501,.252,.075,.051,.021)
 }else{
  a.ball(cream,0,2.389,0,.645,.091,.614)
  a.ball(0xdb3633,0,2.469,0,.676,.293,.65)
  for(let i=0;i<10;i++){
   const t=i*tau/10,y=i%2?.168:.071,f=Math.sqrt(1-(y/.293)**2)
   a.ball(cream,.666*f*Math.sin(t),2.477+y,.649*f*Math.cos(t),.095,.071,.058,-.1,t)
  }
  a.ball(cream,0,2.747,0,.147,.024,.137)
 }
 return a.done()
}
function glasses(id){
 const a=fabric(),rose=0xf23f72,frame=id==='hearts'?rose:id==='shade'?ink:id==='aviator'?oak:gold
 for(const s of sides){
  const x=s*.349,y=2.056,z=.535
  if(id==='daisy')for(let i=0;i<12;i++){
   const t=tau*i/12,u=.155*Math.cos(t),v=.142*Math.sin(t)
   a.ball(i%2?0xff8190:0xffbfc7,x+u,y+v,z-.32*s*u-.18*v,.061,.039,.026,0,0,t)
  }
  if(id==='aviator'){
   a.ball(leather,x,y,.514,.205,.189,.058,-.176,s*.314)
   a.ball(0x195064,x,y,.54,.17,.152,.056,-.176,s*.314)
   strand(a,0x99f4fa,[[-.109,.031],[-.068,.083],[-.006,.108]].map(([u,v])=>point(x+u,y+v,.594-.32*s*u-.18*v)),.013)
   a.ball(cream,x+.07,y-.046,.599-s*.021,.022,.023,.011)
   a.box(gold,.563*s,2.073,.438,.074,.099,.056,0,s*.53)
  }
  const loop=Array.from({length:id==='twinkle'?10:44},(_,j)=>{
   const t=j*tau/44
   if(id==='twinkle'){
    const u=(j%2?.11:.197)*Math.sin(j*tau/10),v=(j%2?.11:.188)*Math.cos(j*tau/10)
    return point(x+u,y+v,z-.32*s*u-.18*v)
   }
   const u=id==='hearts'?.183*Math.sin(t)**3:.164*Math.sin(t)
   const v=id==='hearts'?.0093*(13*Math.cos(t)-5*Math.cos(t*2)-2*Math.cos(t*3)-Math.cos(t*4))+.013:.152*Math.cos(t)
   return point(x+u,y+v,z-.32*s*u-.18*v)
  })
  strand(a,frame,loop,id==='round'||id==='daisy'?.018:.025,true)
  strand(a,frame,[point(.517*s,2.069,.485),point(.577*s,2.08,.317),point(.553*s,2.066,-.021)],.019)
  if(id==='shade'){
   a.ball(0x242241,x,y,.54,.178,.158,.036,-.176,s*.314)
   strand(a,0x9fddec,[point(x-.106,2.072,.58+s*.036),point(x-.036,2.163,.568+s*.014)],.012)
  }
 }
 strand(a,frame,[point(-.19,2.072,.594),point(0,2.115,.596),point(.19,2.072,.594)],.019)
 return a.done()
}
function whiskers(id){
 const a=fabric(),c=id==='curl'?0x39202a:id==='walrus'?0xce5b27:0xfff8df
 for(const s of sides){
  const cheek=(x,y,d=.086)=>atFace(s*x,y).add(point(0,0,d))
  if(id==='duke'){
   for(let j=0;j<9;j++){
    const t=j/8,u=.235*Math.sin(t*1.59),v=1.935-.243*t**2
    const p=cheek(u,v,.091),r=.068-.02*t
    a.ball(j===7?gold:j%2?0x843d21:0x69311e,p.x,p.y,p.z,r,j===7?.023:r,r,0,0,s*.4)
   }
   continue
  }
  if(id==='sage'){
   for(let j=0;j<3;j++){
    strand(a,j===1?0xbecde1:cream,[[0,1.933],[.12,1.881-j*.031],[.261,1.891-j*.03],[.354+.039*j,1.936-j*.016],[.384+.043*j,1.981-j*.015]].map(([x,y])=>cheek(x,y,.106)),.024-j*.002)
   }
   continue
  }
  if(id==='sprig'){
   const p=cheek(.154,1.91,.103)
   a.ball(0x71af34,p.x,p.y,p.z,.172,.078,.036,0,s*.223,.163*s)
   strand(a,0xe0ec80,[[0,1.922],[.147,1.903],[.263,1.926]].map(([x,y])=>cheek(x,y,.143)),.009)
   continue
  }
  const pts=id==='curl'?[[0,1.941],[.093,1.929],[.24,1.873],[.36,1.902],[.341,1.956],[.293,1.94]]:
    [[0,1.932],[.12,1.921],[.205,1.88],[.247,1.818],[.251,1.764]]
  const path=new T.CatmullRomCurve3(pts.map(([x,y])=>atFace(x*s,y).add(point(0,0,.077))))
  const geo=new T.TubeGeometry(path,32,1,12)
  const p=geo.attributes.position
  for(let j=0;j<p.count;j++){
   const t=Math.floor(j/13)/32,b=path.getPointAt(t)
   const r=(id==='curl'?.069:.093)*(.46+.64*Math.sin(Math.PI*Math.pow(t,.71)))*(1-t**3)+.003
   const q=point().fromBufferAttribute(p,j).sub(b).multiplyScalar(r).add(b)
   p.setXYZ(j,q.x,q.y,q.z)
  }
  geo.computeVertexNormals();a.add(geo,c,0,0,0,1,1,1)
  if(id==='snow')for(let j=0;j<4;j++)a.ball(cream,s*(.139-j*.028),1.812-.055*j,.677+.033*j,.119,.124,.097)
 }
 return a.done()
}
export function fittings(root,preview,presence){
 const models=new Map()
 return function dress(outfit){
  const selected=Object.values(outfit)
  for(const id of selected){
   if(!id||models.has(id))continue
   const k=byId.get(id)?.slot
   if(!k)continue
   const parts=[]
   function add(mesh,parent='Fur and face'){
    mesh.name='Tailor · '+id
    if(k==='eyes'){
     mesh.material.roughness=.29;mesh.material.metalness=.22
    }
    if(!preview||k!=='eyes'){
     mesh.material.customProgramCacheKey=()=> 'outfit-'+preview+'-'+(k==='eyes')
     mesh.material.onBeforeCompile=shader=>{
      if(k!=='eyes')tailorFinish(shader)
      if(preview)return
      shader.uniforms.presence=presence
      shader.fragmentShader='uniform float presence;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(presence<.45)discard;')
     }
    }
    root.getObjectByName(parent).add(mesh);parts.push(mesh)
   }
   if(k==='coat'){
    add(clothes(id))
    for(const s of sides)add(clothes(id,s),'Arm '+s)
   }else add(k==='hat'?hat(id):k==='eyes'?glasses(id):whiskers(id))
   models.set(id,parts)
  }
  for(const [id,parts]of models)for(const part of parts)part.visible=selected.includes(id)
 }
}
