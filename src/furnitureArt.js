import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {models} from './detail.js'
import {assembly} from './magic.js'
import {rod,bud} from './villageArt.js'
import {centre,furniture} from './cottageFurniture.js'
const {PI,cos,sin}=Math
const dark=0x532f25,wood=0x99542d,rim=0xc98247,gold=0xe8ac4e,ivory=0xffe5b1,ink=0x30252a
const blue=0x408484,rose=0xb54539,moss=0x658449
function model(kind,mat,level,painted=false){
 const a=assembly(mat,'wood'),{box,cylinder,ball}=a
 function legs(w,d,h){
  for(const x of [-w,w])for(const z of [-d,d])rod(a,dark,[x*1.05,0,z*1.05],[x,h,z],.061,.094)
 }
 if(kind==='chair'||kind==='sofa'){
  const chair=kind==='chair',w=chair?.735:1.11,c=chair?0xcf7442:moss
  legs(w-.16,.49,.36)
  box(dark,0,.354,0,2*w,.181,1.241)
  a.surface('cloth')
  a.add(new RoundedBoxGeometry(w*2,.985,.29,2,.136),c,0,.944,-.508,1,1,1,-.16)
  ball(c,0,1.41,-.585,w,.208,.164)
  for(const s of [-1,1]){
   a.add(new RoundedBoxGeometry(.26,.498,1.248,1,.085),c,s*(w-.127),.604,.017,1,1,1)
   cylinder(c,s*(w-.127),.846,.017,.141,1.23,.141,PI/2)
   ball(0xffcb6b,s*(w-.127),.832,.641,.084,.084,.024)
   for(let j=0;j<2;j++)bud(a,ivory,s*(w-.29),1.05+j*.246,-.397-j*.048,.037)
  }
  const seats=chair?1:2
  for(let j=0;j<seats;j++){
   const width=(w-.25)/seats,x=seats===1?0:(j?1:-1)*width
   a.add(new RoundedBoxGeometry(2*width-.02,.285,1.069,2,.127),c,x,.571,.131,1,1,1)
   ball(c,x,.672,.11,width,.093,.544)
   if(level>=2){
    rod(a,0x743c2e,[x-width+.116,.687,.567],[x+width-.116,.687,.567],.013)
    if(level===3){
     for(const s of [-1,1])rod(a,ivory,[x+s*(width-.11),.557,.663],[x+s*(width-.034),.557,.571],.014)
     for(let i=-5;i<=5;i++)box(ivory,x+i*width*.134,.571,.669,.035+.005*cos(i),.011,.009)
    }
   }
   rod(a,chair?0xffbe73:0xacc960,[x-width+.11,.557,.663],[x+width-.11,.557,.663],.015)
  }
  ball(chair?ivory:gold,-w*.39,.945,-.184,.35,.331,.155,-.21,0,.32)
  if(level===3){
   a.add(new T.TorusGeometry(.082,.026,6,16),chair?ivory:gold,-w*.39,.95,-.043,1,1,1)
   bud(a,rose,-w*.39,.95,-.036,.051)
  }else bud(a,rose,-w*.39,.95,-.032,.075)
 }else if(kind==='table'){
  legs(.804,.492,.64)
  box(dark,0,.577,0,1.806,.176,1.032)
  for(let j=-2;j<=2;j++)box(j%2?wood:rim,0,.728,j*.246,2.02,.134,.24)
  a.surface('cloth')
  box(blue,-.12,.804,0,.8,.016,1.218)
  for(const k of [-1,1])box(ivory,-.12,.814,k*.52,.8,.011,.042)
  a.surface('glaze')
  ball(rose,-.12,1.032,0,.326,.245,.253)
  a.as('brass').cylinder(gold,-.12,1.243,0,.187,.054,.187)
  bud(a,ink,-.12,1.32,0,.068)
  rod(a,rose,[.041,.981,0],[.336,1.241,0],.105,.068)
  a.add(new T.TorusGeometry(.144,.034,6,14),ink,-.432,1.061,0,1,1,1)
  for(const s of [-1,1]){
   cylinder(ivory,s*.68,.832,.239,.163,.034,.163)
   cylinder(ivory,s*.68,.918,.239,.101,.147,.101)
   cylinder(wood,s*.68,.991,.239,.083,.009,.083)
   if(level===3){
    a.as('glaze','rim').add(new T.TorusGeometry(.094,.011,5,16),painted?0xffdb76:0xbb6541,s*.68,.997,.239,1,1,1,PI/2)
    a.as('glaze','handle').add(new T.TorusGeometry(.046,.012,6,14),ivory,s*.794,.922,.239,1,1,1)
    for(let j=-2;j<=2;j++)a.as('cloth','weft').box(painted?0xffda74:ivory,j*.14-.12,.815,.454*s,.063,.007,.063,0,PI/4)
   }
  }
 }else if(kind==='bookcase'){
  box(dark,0,1.215,-.291,1.939,2.378,.086)
  for(const s of [-1,1])box(wood,s*.941,1.21,0,.122,2.409,.689)
  for(let j=0;j<=4;j++){
   const y=.128+.566*j
   box(j%2?wood:rim,0,y,0,2.032,.095,.741)
   if(level===3)a.as('matte','shelf shadow').box(0x4f3026,0,y-.063,-.194,1.789,.034,.101)
   if(j===4)continue
   for(let i=0;i<10;i++){
    const x=-.769+i*.167,h=.26+.18*Math.abs(cos(i+2*j))
    if(i===2+j||i===8)continue
    const lean=level&&i===3+j?-.213:level&&i===7?.19:0
    const cover=[blue,ivory,moss,rose,gold,dark][(i+2*j)%6]
    const spine=x-Math.sin(lean)*h*.5
    a.as('cloth','spine').box(cover,spine,y+.05+h/2,.016,.145,h,.428,0,0,lean)
    a.as('matte','pages').box(i%2?0xffdda2:ivory,spine,y+.052+h/2,.009,.112,h,.389,0,0,lean)
    if(level)a.as('cloth','cover').box(cover,spine,y+.05+h/2,.234,.149,h,.015,0,0,lean)
    a.as('brass').box(gold,x-.06*Math.sin(lean),y+.11,.247,.131,.026,.024,0,0,lean)
   }
  }
  box(dark,0,2.464,0,2.095,.106,.788)
 }else if(kind==='bed'){
  legs(.69,1,.422)
  box(wood,0,.381,0,1.767,.29,2.377)
  box(dark,0,.854,-1.121,1.778,.86,.162)
  box(rim,0,1.275,-1.121,1.81,.117,.207)
  a.surface('cloth')
  box(ivory,0,.613,.036,1.689,.264,2.102)
  ball(ivory,0,.833,-.673,.722,.156,.36)
  for(let j=0;j<4;j++)for(let k=-2;k<=2;k++){
   const x=k*.348,z=-.144+j*.366
   const swatch=[blue,0x77abb2,ivory,0xcc6143][(j+k+4)%4]
   a.add(new RoundedBoxGeometry(.349,.154,.37,1,.04),swatch,x,.784,z,1,1,1)
   if(j===3)box(swatch,x,.663,1.136,.34,.25,.046)
   if((j+k)%2===0)box(gold,x,.866,z,.15,.012,.15,0,PI/4)
  }
  box(ivory,0,.862,-.286,1.72,.033,.158)
  if(level>=2){
   cylinder(ivory,0,.831,1.129,.042,1.745,.042,0,0,PI/2)
   if(level===3){
    for(const s of [-1,1])cylinder(ivory,s*.857,.83,1.026,.028,.226,.028,PI/2)
    for(let i=-13;i<=13;i++)box(rose,i*.061,.849,1.164,.036+.009*cos(i),.011,.009)
   }
  }
 }else if(kind==='plant'){
  a.surface('matte')
  rod(a,0xaa5239,[0,.02,0],[0,.73,0],.305,.466)
  cylinder(0xd37446,0,.72,0,.502,.152,.502)
  cylinder(dark,0,.803,0,.424,.042,.424)
  for(let j=0;j<13;j++){
   const u=j*2.4,r=.45+.22*cos(j),y=1.22+.39*sin(j*3.05)
   rod(a,moss,[0,.75,0],[r*cos(u),y,r*sin(u)],.027)
   ball(j%2?0x77a640:0x41723f,r*cos(u),y,r*sin(u),.205,.472,.15,.82,PI/2-u,0)
  }
 }else if(kind==='lamp'){
  cylinder(dark,0,.086,0,.409,.165,.409)
  a.as('brass').cylinder(gold,0,.21,0,.252,.106,.252)
  cylinder(wood,0,1,0,.078,1.691,.078)
  a.as('paper').ball(new T.Color(2.8,1.42,.55),0,1.88,0,.455,.581,.455)
  cylinder(wood,0,2.246,0,.479,.168,.479)
  ball(rim,0,2.343,0,.433,.174,.433)
  rod(a,dark,[0,2.412,0],[.105,2.69,0],.083,.052)
  for(let j=0;j<8;j++)bud(a,gold,.477*cos(j*PI/4),2.26,.477*sin(j*PI/4),.043)
 }else if(kind==='chest'){
  box(wood,0,.446,0,1.651,.815,1.01)
  for(let j=0;j<3;j++)box(rim,0,.176+.229*j,0,1.69,.044,1.037)
  box(dark,0,.859,0,1.714,.158,1.098)
  for(const s of [-1,1])box(dark,s*.595,.481,0,.117,.943,1.079)
  a.as('brass').box(gold,0,.77,.563,.28,.304,.046)
  bud(a,ink,0,.795,.587,.051)
 }else if(kind==='clock'){
  box(wood,0,1.401,0,1.048,2.73,.71)
  box(dark,0,.914,.352,.743,1.36,.07)
  a.as('brass').cylinder(gold,0,2.121,.36,.471,.097,.471,PI/2)
  cylinder(ivory,0,2.121,.426,.412,.045,.412,PI/2)
  for(let i=0;i<12;i++)bud(a,wood,.35*sin(i*PI/6),2.121+.35*cos(i*PI/6),.456,.025)
  for(const r of [-.81,1.17])rod(a,ink,[0,2.121,.472],[.29*sin(r),2.121+.29*cos(r),.472],.024)
  for(const y of [.12,1.551,2.742])box(dark,0,y,0,1.225,.177,.849)
  for(let i=0;i<4;i++)box(rim,0,2.84+i*.088,0,1.05-i*.275,.094,.633)
  rod(a,gold,[0,1.49,.417],[0,.631,.417],.037)
  a.as('brass').cylinder(gold,0,.611,.426,.215,.064,.215,PI/2)
 }
 return a.done()
}
// A single softened occlusion footprint per design. The legs rotate with the
// model, including on a rug, without four extra transparent draws per chair.
export function footprint(kind){
 const {w,d}=furniture[kind],n=64,bytes=new Uint8Array(n*n*4)
 const feet={chair:[.575,.49],sofa:[.95,.49],table:[.804,.492],bed:[.69,1]}[kind]
 const round=kind==='plant'||kind==='lamp'
 for(let i=0;i<n*n;i++){
  const x=Math.abs(((i%n+.5)/n-.5)*w*3.5),z=Math.abs(((Math.floor(i/n)+.5)/n-.5)*d*3.5)
  const r=round?Math.hypot(x/w,z/d):Math.hypot(x/w,Math.max(0,z/d-.7))*.5+Math.max(x/w,z/d)*.5
  const leg=feet?Math.exp(-46*((x-1.05*feet[0])**2+(z-1.05*feet[1])**2)):0
  const shade=(feet?.39:.73)*Math.exp(-1.17*r**4)+.65*leg
  bytes.set([255,255,255,Math.round(255*Math.min(1,shade))],i*4)
 }
 const t=new T.DataTexture(bytes,n,n)
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function furnishingArt(world,g,mat,halo){
 const {dwelling:h}=g.village,library=new Map(),objects=[]
 const pool=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 const warm=new T.MeshBasicMaterial({map:halo,color:0xffab41,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false})
 const shadows=new Map()
 // Reuse geometry across cottages. A separate low-opacity material keeps
 // tall furniture from hiding the player along the camera's line of sight.
 const clear=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.17,depthWrite:false})
 function refresh(layout){
  for(const o of objects)if(o)world.remove(o)
  objects.length=0
  for(const [i,piece] of layout.entries())if(piece){
   const {kind,turn}=piece
   if(!library.has(kind))library.set(kind,models(1.5,(level,paint)=>model(kind,mat,level,paint),true))
   const o=library.get(kind).clone(),[x,z]=centre(piece,i)
   o.position.set(x,(i===3||i===4)&&h.room().style[2]!==3?.097:.006,z);o.rotation.y=turn*PI/2
   if(kind==='lamp'){
    const spill=new T.Mesh(pool,warm)
    spill.position.y=.018;spill.scale.set(5.29,1,5.29);o.add(spill)
    const light=new T.Sprite(lampGlow)
    light.position.y=1.845;light.scale.set(3.6,3.6,1);o.add(light)
   }
   if(!shadows.has(kind))shadows.set(kind,new T.MeshBasicMaterial({map:footprint(kind),color:0x240f17,transparent:true,opacity:.73,depthWrite:false}))
   const contact=new T.Mesh(pool,shadows.get(kind))
   contact.position.y=.014;contact.scale.set(furniture[kind].w*3.5,1,furniture[kind].d*3.5);o.add(contact)
   objects[i]=o;world.add(o)
  }
 }
 const lampGlow=new T.SpriteMaterial({map:halo,color:0xffbc52,transparent:true,opacity:.53,blending:T.AdditiveBlending,depthWrite:false})
 let last='',home
 return ()=>{
  const layout=h.room().layout||[],p=g.valley.pos
  warm.opacity=(.24+.33*mat.userData.dusk.value)/Math.max(1,Math.sqrt(layout.filter(item=>item?.kind==='lamp').length*.43))
  if(home!==h.plot()||last!==g.village.revision){
   home=h.plot();last=g.village.revision;refresh(layout)
  }
  for(const [i,piece]of layout.entries())if(piece){
   const o=objects[i],dx=p.x-o.position.x,dz=o.position.z-p.z
   const tall=piece.kind==='bookcase'||piece.kind==='clock'||piece.kind==='lamp'
   const covers=tall&&dz>0&&dz<3.6&&Math.abs(dx)<1.42
   o.material=covers?clear:mat
   for(const glow of o.children)if(glow.isSprite)glow.visible=!covers
  }
 }
}
