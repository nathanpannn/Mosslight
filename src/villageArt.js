import * as T from 'three'
import {models} from './detail.js'
import {assembly} from './magic.js'
import {figure} from './visitors.js'
import {rng,distance} from './land.js'
import {villageOrigin,villageLane} from './villageMap.js'
import {lots,wide} from './lots.js'
import {joinery} from './finishes.js'
const {sin,cos,PI}=Math
export const wood=0x884126,grain=0xdf9b50,cream=0xffe4a0,ink=0x402e31,fern=0x4b893e,gold=0xffc545
export const colours=[0xc84932,0x27888a,0xe29b30,0x83527f]
const amber=new T.Color(2.12,1.05,.21)
function lantern(a,x,y,z,r,level=0){
 a.as('paper').ball(amber,x,y,z,r,r*1.48,r)
 for(const side of [-1,1]){
  a.as('brass','collar').cylinder(ink,x,y+side*r*1.39,z,r*.59,r*.23,r*.59)
  a.as('brass','collar').cylinder(gold,x,y+side*r*1.16,z,r*.685,r*.102,r*.685)
 }
 if(level)a.as('brass','patina').cylinder(0x447363,x,y+1.23*r,z,r*.65,r*.071,r*.65)
 if(level>=2)a.as('cloth','lap seam').box(0xf6b551,x,y,z+r,r*.08,r*1.61,r*.049)
 if(level===3)for(let j=-2;j<=2;j++)a.as('paper','fold').cylinder(0xffc270,x,y+.31*r*j,z,r*(1.014-j*j*.022),r*.049,r*(1.014-j*j*.022))
 for(let i=0;i<6;i++){
  const u=i*PI/3,dx=cos(u)*r,dz=sin(u)*r
  for(const side of [-1,1])rod(a,wood,[x+dx,y,z+dz],[x+dx*.64,y+side*r*1.14,z+dz*.64],r*.042)
 }
}
export function rod(a,c,from,to,r=.1,end=r){
 const p=new T.Vector3(...from),q=new T.Vector3(...to),dir=q.clone().sub(p)
 const geo=new T.CylinderGeometry(end,r,dir.length(),8)
 geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
 a.add(geo,c,...p.lerp(q,.5).toArray(),1,1,1)
}
export const bud=(a,c,x,y,z,w,h=w,d=w)=>a.add(new T.IcosahedronGeometry(),c,x,y,z,w,h,d)
function petals(a,x,z,y,c,size=.22){
 for(let i=0;i<5;i++)bud(a.as('matte','petal'),c,x+cos(i*1.257)*size*.66,y,z+sin(i*1.257)*size*.66,size*.52,size*.4,size*.52)
 bud(a.as('matte','petal'),gold,x,y+.055,z,size*.44)
}
function trimmings(a,trim,c){
 const [roof,porch,garden]=trim
 if(roof==='2'){
  a.surface('brass','vane')
  rod(a,ink,[0,4.49,.54],[0,5.52,.54],.05)
  bud(a,gold,0,5.48,.54,.108)
  rod(a,gold,[-.67,5.29,.54],[.76,5.29,.54],.049)
  for(const k of [-1,1]){
   rod(a,gold,[.5,5.29+.16*k,.54],[.76,5.29,.54],.064,.024)
   a.ball(0x669d78,-.45,5.29+.1*k,.54,.33,.124,.049,0,0,-k*.42)
  }
 }else if(roof==='4'){
  for(let j=-2;j<=2;j++)a.as('matte').add(new T.OctahedronGeometry(),j%2?0xf28630:0xe75822,Math.sin(j*.67)*.37,4.84+Math.cos(j*.67)*.41,1.62,.195,.59,.1,0,0,-j*.67)
 }else if(roof==='3'){
  a.box(ink,0,4.56,.31,1.03,.19,1.03)
  a.as('glass').box(amber,0,4.96,.31,.68,.68,.69)
  for(const k of [-1,1])for(const j of [-1,1])a.box(wood,k*.366,4.96,.31+j*.36,.102,.697,.105)
  a.box(grain,0,5.29,.31,1.05,.11,1.05)
  a.add(new T.ConeGeometry(.78,.61,4),c,0,5.615,.31,1,1,1,0,PI/4)
  bud(a,gold,0,5.98,.31,.124)
 }
 a.surface('wood')
 if(porch==='2'){
  a.surface('cloth','awning')
  for(let k=-4;k<=4;k++){
   const x=k*.37,tint=k%2?cream:c
   a.box(tint,x,2.55,1.945,.368,.085,.663,.44)
   a.box(tint,x,2.31,2.221,.368,.211,.081)
   a.ball(tint,x,2.21,2.222,.179,.087,.043)
  }
 }else if(porch==='3'){
  const tie=k=>[k*.51,2.62+.027*k*k,2.117]
  for(let k=-3;k<=3;k++){
   const [x,y,z]=tie(k)
   if(k<3)rod(a,ink,tie(k),tie(k+1),.021)
   rod(a,ink,[x,y,z],[x,y-.124,z],.016)
   lantern(a,x,y-.22,z,.104)
  }
  for(const k of [-3,3])rod(a,ink,tie(k),[k*.51,2.86,1.64],.036)
 }
 for(const sign of [-1,1]){
  a.surface('wood')
  const x=sign*2.28,z=1.964
  if(garden==='2'){
   a.cylinder(wood,x,.51,z,.071,1.05,.071)
   a.box(c,x,1.107,z,.47,.33,.469)
   a.cylinder(c,x,1.273,z,.233,.472,.233,PI/2)
   a.box(ink,x,1.24,z+.248,.312,.052,.031)
   a.box(cream,x,1.097,z+.248,.175,.069,.032)
   a.box(gold,x+.256*sign,1.329,z,.035,.408,.029)
   a.box(0xd64726,x+.256*sign,1.476,z+.086,.037,.132,.181)
  }else if(garden==='3'){
   a.surface('glaze','pot')
   rod(a,0xad5132,[x,.012,z],[x,.502,z],.18,.279)
   a.cylinder(0xe38b53,x,.49,z,.315,.104,.315)
   a.surface('matte','flowers')
   for(let k=0;k<8;k++){
    const X=x+.179*sin(2.4*k),Z=z+.17*cos(2.4*k),y=.752+.213*sin(4*k)
    rod(a,fern,[x,.512,z],[X,y,Z],.024)
    bud(a,fern,X,.64,Z,.157,.213,.141)
    bud(a,k%2?0xff94b6:0x9480ea,X,y+.15,Z,.151)
    bud(a,cream,X,y+.188,Z+.112,.058)
   }
  }
 }
}
// A single batch covers both lots. The centre is halfway between their
// anchors. The customer side stays behind the collision line at z=2.48.
function hall(a,p,level){
 const workshop=p.kind==='workshop',cafe=p.kind==='cafe',accent=colours[p.paint]
 const {box,cylinder,ball}=a
 a.as('stone').box(0x876853,3.5,.16,0,11.32,.32,3.94)
 box(0x623d2b,3.5,1.46,-1.54,11.08,2.58,.21)
 for(let j=0;j<7;j++){
  const x=-1.78+j*1.76
  for(const z of [-1.67,1.6]){
   box(wood,x,1.69,z,.19,3.22,.2)
   if(level)box(ink,x,.48,z,.25,.22,.26)
  }
  if(j===6)continue
  box(cream,x+.88,1.74,-1.398,1.55,2.62,.11)
  if(workshop||cafe){
   a.as('glass').box(amber,x+.88,1.91,-1.3,1.21,1.31,.12)
   box(wood,x+.88,1.91,-1.18,.07,1.33,.12)
   box(wood,x+.88,1.91,-1.18,1.21,.081,.12)
  }
 }
 for(const d of [-1,1]){
  a.as('stone').box(accent,3.5,3.63,d*1.04,11.92,.22,2.47,d*.402)
  box(ink,3.5,3.08,d*2.2,12.03,.12,.18)
  for(let k=0;k<10;k++)box(0x623d2b,-2.08+k*1.24,3.77,d*1.04,.083,.074,2.47,d*.402)
 }
 box(grain,3.5,4.19,0,12.01,.2,.24)
 for(let i=0;i<24;i++){
  const c=i%2?cream:cafe?0xd95443:workshop?0x399486:0x45649d
  a.as('cloth').box(c,-2.25+i*.5,2.83,2.07,.501,.1,.97,.254)
  a.as('cloth').box(c,-2.25+i*.5,2.58,2.52,.5,.38,.066)
 }
 for(let j=0;j<3;j++){
  const x=-.04+j*3.54
  if(workshop){
   box(wood,x,.77,.9,2.79,.85,1.33);box(grain,x,1.26,.9,3.05,.17,1.47)
   for(let k=-1;k<=1;k++){
    rod(a,k?0xc48f5e:0x795334,[x+k*.61,1.61,.49],[x+k*.61,1.61,1.58],.267)
    rod(a,cream,[x+k*.61,1.61,1.58],[x+k*.61,1.61,1.61],.21)
   }
   if(j===0)box(ink,x,4.38,-.9,.82,2.09,.81)
  }else if(cafe){
   cylinder(0x623d2b,x,.67,.85,.14,.85,.14)
   cylinder(grain,x,1.12,.85,.96,.15,.96)
   for(const d of [-1,1]){
    cylinder(wood,x+d*1.25,.54,.92,.34,.53,.34)
    a.as('cloth').cylinder(accent,x+d*1.25,.83,.92,.36,.14,.36)
    cylinder(cream,x+d*.46,1.36,1,.175,.32,.175)
    cylinder(0x753a1a,x+d*.46,1.53,1,.137,.016,.137)
   }
   ball(0xffab4f,x,1.32,1,.22,.16,.23)
  }else{
   box(grain,x,.72,1.13,3.02,.85,1.22)
   for(let k=-2;k<=2;k++)for(let n=0;n<2;n++)bud(a,[0xe85d39,0x88c84e,0xf7bd37][j],x+.51*k,1.28+n*.23,.91+.41*n,.258)
   for(const z of [.57,1.69])box(wood,x,1.14,z,3.1,.33,.12)
  }
 }
 for(const x of [-1.78,8.78])lantern(a,x,2.02,1.99,.24,level)
 box(ink,3.5,3.37,2.19,1.91,.92,.17)
 if(workshop){
  box(grain,3.48,3.32,2.32,.115,.77,.1,0,0,-.6);box(cream,3.65,3.6,2.34,.57,.26,.14,0,0,-.6)
 }else if(cafe){
  cylinder(cream,3.5,3.32,2.44,.27,.43,.27)
  a.add(new T.TorusGeometry(.139,.045,5,12),cream,3.79,3.35,2.46,1,1,1)
 }else for(let j=-1;j<=1;j++)bud(a,j?gold:0xe26244,3.5+j*.46,3.38,2.39,.226)
 if(p.rank>1)for(const x of [.08,6.92])lantern(a,x,2.17,1.98,.213,level)
 if(p.rank===3)for(const x of [-.06,7.06])a.as('brass').add(new T.ConeGeometry(.257,.61,5),gold,x,4.62,0,1,1,1)
 return a.done()
}

export function project(p,material,level=0,painted=false){
 const a=assembly(material,'wood'),{box,ball,cylinder}=a,r=p.rank,c=colours[p.paint]
 if(wide(p.kind))return hall(a,p,level)
 if(p.border){
  for(let j=-4;j<=4;j++){
   const x=j*.62
   if(p.border===1)a.as('matte').ball(j%2?0x547638:0x718734,x,.36,-2.66,.45,.44,.44)
   if(p.border===2)box(wood,x,.44,-2.66,.39,.84,.093)
   if(p.border===3)a.as('stone').cylinder(0xc1a37b,x,.047,2.46+.33*Math.cos(j*.64),.413,.058,.413)
  }
  if(p.border===2)box(wood,0,.43,-2.73,5.42,.147,.12)
 }
 if(p.kind==='home'){
  if(p.front){
   const colour=[0,0x579b8d,0xdb6746,0x4f74af][p.front]
   for(let j=-4;j<=4;j++){
    const x=j*.421
    a.as('cloth').box(j%2?colour:cream,x,2.58,2.01,.426,.088,.94,.28)
    a.as('cloth').box(j%2?colour:cream,x,2.34,2.45,.424,.26,.061)
   }
  }
  if(p.porch){
   const x=-2.48+p.offset*.25
   if(p.porch===1){
    a.as('stone').cylinder(0xb25636,x,.211,2.13,.261,.412,.193)
    for(let k=0;k<5;k++)a.as('matte').ball(k%2?0xf9d277:0xe67979,x+.11*Math.sin(k),.59+.095*Math.cos(k),2.14+.123*Math.cos(k),.119,.126,.111)
   }else{
    cylinder(wood,x,.57,2.13,.052,1.16,.061)
    if(p.porch===2)a.as('glass').ball(amber,x,1.23,2.13,.2,.31,.19)
    else box(c,x,1.15,2.13,.7,.41,.09)
   }
  }
  box(wood,0,.24,0,4.44,.47,3.66)
  a.as('matte').box(cream,0,1.5,0,4.14,2.64,3.32)
  for(const side of [-1,1]){
   box(wood,side*1.94,1.52,1.67,.18,2.72,.19)
   box(wood,side*1.28,1.56,1.69,1.05,1.3,.096)
   const paneX=side*1.28
   a.as('glass').box(amber,paneX,1.56,1.754,.85,1.1,.044)
   // Within the jamb, keep a band of lit glass between silhouettes.
   a.as('matte','shelf').box(0x714431,paneX,1.351,1.781,.81,.046,.009)
   if(level>=2){
    for(let i=0;i<3;i++)a.as('matte','rain streak').box(0xdcb78e,paneX+side*(.24+i*.076),.783-.018*i,1.666,.029,.131+.051*i,.018)
    a.as('stone','footing').box(0x91816a,paneX,.517,1.746,1.068,.122,.187)
   }
   a.as('matte','sill shade').box(0x543527,paneX,.806,1.681,1.095,.071,.04)
   if(level){
    a.as('cloth','curtain').box(c,paneX+side*.328,1.685,1.792,.164,.817,.012,0,0,-.076*side)
    if(level>=2)for(let j=0;j<3;j++)
     a.as('cloth','fold').box(j===1?cream:c,paneX+side*(.274+.05*j),1.681,1.805,.026,.81,.018,0,0,-.076*side)
    if(level===3){
     a.as('glaze','vase').ball(0x39716a,paneX-side*.209,1.441,1.788,.087,.104,.016)
     for(const k of [-1,1])box(grain,paneX+k*.416,1.56,1.807,.026,1.092,.029)
    }
   }
   box(wood,side*1.28,.881,1.78,1.19,.103,.31)
   box(wood,side*1.28,2.24,1.78,1.19,.103,.31)
   // The lane can be approached from any side. Give the rear and both
   // gable returns their own recessed frames, shutters and stone footings.
   box(wood,side*1.94,1.52,-1.67,.18,2.72,.19)
   box(wood,side*2.086,1.51,0,.11,1.31,1.4)
   a.as('glass').box(amber,side*2.15,1.53,0,.033,1.09,1.21)
   box(ink,side*2.18,1.52,0,.052,.071,1.27)
   for(const bar of [-1,1]){
    box(ink,side*2.18,1.52,bar*.207,.06,1.11,.055)
    box(wood,side*2.144,1.52,bar*.935,.085,1.17,.376)
    for(let j=-2;j<=2;j++)box(c,side*2.198,1.52+j*.203,bar*.935,.052,.172,.324,0,0,-side*.18)
   }
   box(grain,side*2.145,.856,0,.31,.109,1.662)
   box(wood,side*.924,1.53,-1.704,1.29,1.45,.092)
   a.as('glass').box(amber,side*.924,1.53,-1.764,1.09,1.25,.035)
   box(ink,side*.924,1.53,-1.79,1.16,.07,.061)
   box(ink,side*.924,1.53,-1.79,.061,1.26,.061)
   box(grain,side*.924,.817,-1.763,1.46,.091,.273)
   for(let j=-3;j<=3;j++){
    const stone=[0x715f50,0x968469,0x84725e][(j+3)%3]
    a.as('stone').box(stone,j*.627,.234,side*(1.814+(level?.023*cos(j*3):0)),.604,.41,.113)
    a.as('stone').box(stone,side*2.21,.234,j*.509,.112,.41,.482)
   }
   box(ink,side*1.28,1.56,1.81,.065,1.09,.066);box(ink,side*1.28,1.57,1.81,.93,.074,.066)
   if(r>=2){
    box(wood,side*1.28,.99,1.88,1.17,.33,.38)
    for(let j=-2;j<=2;j++)bud(a.as('matte','flowers'),j%2?c:0xffeb9d,side*1.28+j*.209,1.26,1.92,.14)
   }
  }
  for(let j=0;j<12;j++)box(wood,0,2.77+j*.149,0,4.22-j*.337,.164,3.39)
  for(const side of [-1,1]){
   box(c,side*1.26,3.464,0,3.26,.291,4.154,0,0,-side*.642)
   const roof=new T.Color(c)
   for(let j=0;j<8;j++){
    const d=(j-3.5)*.403
    const x=side*(1.26+d*.801+.105),y=3.464-d*.599+.141
    for(let i=-4;i<=4;i++){
     const tint=.79+.25*(.5+.5*sin(j*14.83+i*73.1))+(level>=2?.067*sin(i*7+j*3+side):0)
     a.as('stone').box(roof.clone().multiplyScalar(tint),x,y,.46*i,.432,.089,.448,0,0,-side*.579)
    }
   }
   for(const z of [-2.086,2.086])box(r===3?gold:ink,side*1.356,3.586,z,3.47,.202,.129,0,0,-side*.642)
   box(wood,side*2.56,2.494,0,.168,.284,4.25)
   if(level)a.as('matte','drip stain').box(0x725542,side*2.57,2.432,2.129,.026,.131,.011)
   if(level>=2&&side===1){
    a.as('brass','gutter').box(0x597265,2.57,2.486,2.12,.213,.233,.097)
    if(level===3){
     a.as('brass','bracket').box(ink,2.57,2.42,2.214,.074,.079,.231)
     for(let j=0;j<7;j++)bud(a.as('stone','wet grit'),j%2?0x53463a:0x716356,2.57+.112*sin(j),.011,2.3+.11*cos(j),.061,.032,.048)
    }
    for(let i=0;i<8;i++)a.as('brass','chain').add(new T.TorusGeometry(.051,.012,5,12),0xa06e39,2.57,2.381-i*.105,level===3?2.296:2.156,.71,1.46,1,0,i%2*PI/2)
   }
   for(let j=-3;j<=3;j++){
    box(wood,side*2.303,2.372,j*.623,.67,.121,.137,0,0,-side*.4)
    a.as('brass').cylinder(gold,side*2.651,2.509,j*.623,.04,.038,.04,0,0,PI/2)
   }
  }
  box(ink,0,4.495,0,.349,.24,4.41)
  for(let j=-5;j<=5;j++)a.as('stone').cylinder(c,0,4.598,j*.393,.193,.38,.193,PI/2)
  for(const s of [-1,1])a.as('brass').cylinder(gold,0,4.601,s*2.172,.103,.053,.103,PI/2)
  if(level===3){
   for(const k of [-1,1]){
    a.as('wood','recess').box(0x492a24,k*.489,1.279,1.802,.046,1.84,.041)
    a.as('wood','eave').box(painted?0xffad68:0x9a5639,k*2.21,2.788,0,.093,.083,4.182)
    a.as('stone','corner').box(0x6c5041,k*2.23,2.677,1.784,.19,.048,.46)
   }
   for(let j=-2;j<=2;j++)a.as('wood','door wear').box(0xffc977,j*.183,.48+.018*Math.sin(j),1.802,.107,.018,.022)
   if(painted)for(const k of [-1,1])a.as('matte','leaf').ball(0xffdc92,k*.066,1.146,1.826,.054,.126,.024,0,0,-k*.68)
  }
  box(c,0,1.262,1.722,1.035,1.875,.135)
  box(wood,0,2.259,1.774,1.218,.148,.27)
  for(const side of [-1,1]){
   box(wood,side*.545,1.271,1.749,.076,1.91,.184)
   box(ink,-.397,1.277+.636*side,1.818,.221,.071,.057)
  }
  cylinder(ink,0,1.788,1.836,.206,.074,.206,PI/2)
  a.as('glass').cylinder(amber,0,1.788,1.881,.156,.025,.156,PI/2)
  for(const angle of [0,PI/2])box(wood,0,1.788,1.904,.039,.335,.047,0,0,angle)
  for(let j=-2;j<=2;j++)box(wood,j*.191,1.282,1.793,.02,1.86,.02)
  bud(a.as('brass'),gold,.34,1.19,1.86,.083)
  box(grain,0,.189,1.99,1.345,.31,.659)
  for(let i=-5;i<=5;i++)a.as('matte','scuff').box(0xe9b870,i*.063,.345,2.183-.0048*i*i,.066,.005,.046+.013*sin(i),0,.124*i)
  if(level===3)for(let j=0;j<5;j++)bud(a.as('matte','step chip'),0x8c512c,-.411+j*.025,.334,2.317,.026,.019,.016)
  if(p.trim?.[1]==='2'){
   // Fixed to the awning design, outside the resident's doorway.
   a.as('brass','can').cylinder(0x427b72,-1.34,.223,2.145,.192,.409,.192)
   a.as('brass','handle').add(new T.TorusGeometry(.148,.022,6,16),0xdeaa5a,-1.34,.468,2.145,1,1,1)
   rod(a.as('brass','spout'),0x558974,[-1.46,.162,2.145],[-1.764,.456,2.156],.072,.044)
  }
  if(r>=2){box(0x964a39,1.16,3.89,-.8,.61,1.86,.64);box(ink,1.16,4.8,-.8,.77,.23,.77)}
  if(r===3){
   cylinder(ink,0,3.274,1.71,.45,.13,.45,PI/2)
   a.as('brass').cylinder(gold,0,3.274,1.8,.325,.115,.325,PI/2)
   for(const k of [-1,1])box(ink,0,3.28,1.899,.06,.704,.055,0,0,k*.78)
  }
  if(p.trim)trimmings(a,p.trim,c)
  a.surface('wood')
  if(p.guest>=0)for(const side of [-1,1])lantern(a,side*.687,2.13,1.91,.136)
 }else if(p.kind==='bridge'){
  for(let j=-6;j<=6;j++){
   const y=.084+.132*cos(j*.26)
   box(j%2?grain:wood,0,y,j*.346,3,.18,.33)
   a.as('wood','traffic').box(j%2?0xe4aa67:0x9a5637,.046*sin(j),y+.091,j*.346,1.17+.12*cos(j),.007,.315)
   if(level>=2)for(const end of [-1,1]){
    const x=end*1.213,z=j*.346+.031*sin(j+end)
    a.as('wood','fastener stain').cylinder(0x75482c,x,y+.092,z,.067,.008,.063)
    a.as('brass','deck peg').cylinder(0x996739,x,y+.098,z,.032,.009,.028)
    if(level===3&&j%3===end)a.as('wood','split').box(0x56382a,end*1.37,y+.092,z,.25,.005,.017,0,.061*end)
   }
   if(level>=2)for(const edge of [-1,1])a.cylinder(grain,0,y+.069,j*.346+edge*.146,.023,2.98,.023,0,0,PI/2)
  }
  for(let k of [-1,1]){
   for(let j=-2;j<=2;j++){
    cylinder(c,1.41*k,.386,j,.092,1.08,.092)
    bud(a.as('brass','cap'),r>1?gold:grain,1.41*k,.991,j,.129)
   }
   if(level===3)for(let i=-2;i<=2;i++)a.as('cloth','splice').add(new T.TorusGeometry(.117,.017,5,12),0xecc78a,1.41*k,.802,1.82+i*.03,1,.91,1,0,.047*i)
   a.as('wood','rail').box(c,1.41*k,.8,0,.17,.117,4.456)
   if(level>=2){
    a.as('wood','hand wear').box(0xcb915e,1.398*k,.859,0,.098,.012,3.577)
    for(const z of [-2,2])a.as('brass','foot').cylinder(0x80643c,1.41*k,.266,z,.121,.16,.121)
   }
   if(r>1)a.as('wood','rail').box(c,1.41*k,.509,0,.104,.098,4.44)
   if(r===3)for(const z of [-2,2])a.as('glaze').ball(cream,1.41*k,1.21,z,.219,.288,.219)
  }
 }else if(p.kind==='pond'){
  for(let i=0;i<22;i++)bud(a.as('stone','rim'),i%4?0x6e8067:c,2.1*cos(i*PI/11),.06,1.87*sin(i*PI/11),.47,.24,.41)
  a.as('water','pond').cylinder(0x3ea8bb,0,.027,0,2.11,.09,1.896)
  for(let j=0;j<r*3;j++){
   const x=1.38*cos(j*2.4),z=1.24*sin(j*2.4)
   a.as('matte','pad').cylinder(fern,x,.114,z,.328,.034,.333);petals(a,x,z,.211,c)
  }
  if(level>=2)for(const k of [-1,1]){
   for(let j=0;j<7;j++){
    const u=j*Math.PI/11,x=k*2.1*cos(u),z=1.87*sin(u)
    a.as('stone','water mark').ball(0x3f5b56,x,.102,z,.476,.059,.416)
    if(level===3&&j%2===0)a.as('stone','sunward').ball(painted?0xffeaab:0xa3af8b,x-.15,.259,z,.127,.029,.087)
   }
   for(let j=0;j<5;j++){
    const x=k*(1.61+.063*j)
    a.as('matte','rush').cylinder(0x628538,x,.389,-.72,.026,.72+.084*sin(j*3),.031,.12,0,.125*(j-2))
    if(j%2)a.as('matte','seed head').ball(0xb47938,x-.046*(j-2),.76,-.678,.038,.119,.037)
   }
   if(level===3)for(let j=0;j<3;j++)a.as('water','broken sky').ball(painted?0xffe9be:0xb1e8d6,k*(.38+.27*j),.09,-.87+.14*j,.19,.009,.025)
  }
  if(r===3)for(let j=0;j<4;j++)a.as('water','fountain').cylinder(0x92eaea,0,.12+j*.235,0,.55-j*.147,.25,.62-j*.141)
 }else if(p.kind==='garden'){
  for(let j of [-1,1]){
   a.as('wood','planter').box(wood,0,.114,j*.813,4,.32,1.4)
   a.as('soil').box(0x59342b,0,.29,j*.813,3.8,.115,1.21)
   for(let i=-4;i<=4;i++){
    const x=i*.409,y=.69+.17*sin(i*4)+.13*r
    a.as('matte','stem').cylinder(fern,x,y/2,j*.813,.049,y,.049)
    bud(a.as('matte','leaf'),fern,x+.11,y*.72,j*.813,.229,.087,.15)
    petals(a,x,j*.813,y,i%3?c:cream,.217+r*.03)
   }
   if(r>=2)box(grain,0,.323,j*1.51,4.16,.18,.173)
  }
  if(r===3)for(let j=-3;j<=3;j++)box(wood,j*.59,.65,-1.71,.11,1.4,.09)
 }else if(p.kind==='seat'){
  for(let k of [-1,1]){
   box(c,0,.455,k*.93,3,.14,.472)
   for(let x of [-1,1]){
    box(wood,x,.242,k*.93,.189,.482,.26)
    box(wood,x,.475,k*.36,.189,.95,.189)
   }
  }
  box(grain,0,1,0,3.25,.15,1.29)
  if(r>1)for(let j=-1;j<=1;j++){a.as('glaze','dish').cylinder(cream,j,1.107,0,.257,.086,.257);bud(a.as('matte','fruit'),c,j,1.25,0,.166)}
  if(r>1&&level>=2){
   a.as('wood','cup ring').add(new T.TorusGeometry(.116,.007,4,21,5.35),0x785137,.491,1.078,.28,1,1,1,PI/2)
   a.as('cloth','napkin').box(0x95b19a,-.552,1.088,-.18,.251,.023,.405,0,.24)
   a.as('glaze','cup').cylinder(0x407d76,-.56,1.181,-.124,.073,.166,.091)
   a.as('matte','tea').cylinder(0x643a27,-.56,1.268,-.124,.074,.009,.074)
  }
  if(r===3){cylinder(wood,0,1.77,0,.066,2.79,.066);a.as('cloth','parasol').add(new T.ConeGeometry(2.18,.775,14),c,0,3.21,0,1,1,1)}
 }else{
  for(let j=-2;j<=2;j++)for(let k of [-1,1])a.as('stone','paver').box(new T.Color(j%2?0xd6bc80:0xe6cb96).multiplyScalar(.96+.061*sin(j*36+k)),k*.65,.031,j*1.31,1.25,.076,1.249,0,.028*j)
  if(level>=2)for(let j=-2;j<=2;j++)for(const k of [-1,1]){
   const z=j*1.31
   a.as('soil','damp seam').box(0x645332,k*.659,.041,z+.633,1.206,.022,.049,0,.028*j)
   a.as('stone','lip').box(0xffe2a8,k*.69,.069,z+.595,1.109,.021,.033,0,.028*j)
   for(let s=0;s<4;s++){
    const x=k*(1.34+.092*Math.sin(j*11+s)),u=z+.21*s-.33
    a.as('matte','moss').ball(s%2?0x789141:0x8f9d46,x,.044,u,.155,.041,.216)
    if(level===3){
     a.as('matte','blade').ball(painted?0xa9c956:0x748d35,x,.119,u,.024,.14,.054,.41,0,k*.37)
     a.as('matte','petal').ball(s%2?0xffbf6a:0xffd0b1,x*.84,.085,u,.022,.011,.06,0,s*2.37)
    }
   }
  }
  if(p.kind==='lamp')for(let k of [-1,1]){
   cylinder(wood,k*1.94,1.25,0,.095,2.59,.095)
   box(wood,k*1.94,2.465,0,1.456,.111,.128)
   for(let j=0;j<r;j++)lantern(a,k*1.94-.48+j*.48,2.107,.094,.209,level)
  }
  for(let j=0;j<r*5;j++)petals(a,(j%2?1:-1)*1.68,j*.43-3,.135,c)
 }
 return a.done()
}

function heart(material){
 const a=assembly(material,'wood'),rand=rng(678)
 for(let j=0;j<13;j++){
  const u=j*2.4,x=cos(u),z=sin(u)
  rod(a,j%2?wood:0x653924,[0,2.73,0],[2.542*x,-.115,2.542*z],.873,.203)
  rod(a,wood,[0,3.55,0],[3.1*x,6+j*.24,3.1*z],.626,.201)
  for(let k=0;k<4;k++){
   const h=6.17+j*.255+rand()*.86,r=2.1+rand()*1.81
   a.as('matte').add(new T.DodecahedronGeometry(1,1),[0x276954,0x3d9959,0x87be45,0xb8d65a][Math.min(3,Math.floor((h-6)*.98))],
    r*x+rand()-.5,h,r*z+rand()-.5,1.5+rand(),1.18+rand(),1.4+rand())
  }
  if(j%2===0){
   const y=4.4+rand()*.9
   rod(a,grain,[3.18*x,6.56,3.18*z],[3.18*x,y,3.18*z],.021)
   a.ball(gold,3.18*x,y,3.18*z,.164,.31,.164)
  }
 }
 a.add(new T.CylinderGeometry(.93,1.512,6.2,17),wood,0,3.13,0,1,1,1)
 a.as('matte').ball(0x94c755,0,9,0,3.34,2.371,3.34)
 return a.done()
}

// All village meshes live in the field scene so approaching from any direction
// uses the same sunlight, weather, camera, terrain and reflections as the valley.
export function villageWorld(g,halo,grains){
 const t=g.village,{s,v}=t,world=new T.Group(),rand=rng(551)
 world.name='Woodland Village';world.position.copy(villageOrigin)
 const add=(o,x=0,y=0,z=0)=>{world.add(o);o.position.set(x,y,z);return o}
 const solid=joinery(grains),veil=joinery(grains,true),banks=assembly(solid,'wood')
 for(const sign of [-1,1]){
  banks.cylinder(wood,sign*3.35,2.75,-18.7,.203,5.6,.203)
  banks.cylinder(grain,sign*3.35,.4,-18.7,.353,.77,.353)
  lantern(banks,sign*2.82,4.1,-18.7,.33)
  for(const y of [.782,3.86,4.815,5.469])banks.cylinder(ink,sign*3.35,y,-18.7,.243,.112,.243)
  rod(banks,wood,[sign*3.35,3.65,-18.7],[sign*2.18,4.94,-18.7],.119)
  banks.cylinder(wood,sign*2.82,4.54,-18.7,.13,.57,.13)
 }
 banks.box(wood,0,4.97,-18.7,8.31,.3,.52)
 banks.box(0x336750,0,5.28,-18.7,8.62,.33,1.19)
 for(let j=-14;j<=14;j++){
  const h=5.431+.22*(j/14)**4
  banks.cylinder(0x294d4b,j*.302,h,-18.7,.146,.679,.146,PI*.5)
 }
 banks.box(grain,0,4.34,-18.7,4.92,1.12,.26)
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=156
 const pen=canvas.getContext('2d')
 pen.fillStyle='#264538';pen.fillRect(0,0,768,156)
 pen.strokeStyle='#ffe1a2';pen.lineWidth=4;pen.strokeRect(10,10,748,136)
 pen.font='bold 69px Georgia';pen.textAlign='center';pen.fillStyle='#fff0ce'
 pen.fillText('Woodland Village',384,99)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(4.8,1),new T.MeshBasicMaterial({map}))
 for(const sign of [-1,1]){
  const o=add(board.clone(),0,4.34,-18.7+sign*.143)
  o.rotation.y=sign<0?PI:0
 }
 for(let z=62;z<96;z+=10){
  for(const side of [-1,1]){
   const x=villageLane(z)+side*2.94,u=x-villageOrigin.x,w=z-villageOrigin.z,y=g.terrain.floor(x,z)-villageOrigin.y
   banks.cylinder(wood,u,y+1.38,w,.09,2.76,.09)
   banks.box(wood,u,y+2.73,w,.97,.101,.16)
   lantern(banks,u-side*.322,y+2.31,w,.201)
   banks.cylinder(ink,u,y+.29,w,.157,.6,.157)
   banks.cylinder(grain,u,y+.576,w,.168,.065,.168)
  }
 }
 for(let j=0;j<136;j++){
  const x=rand()*51.4-25.7
  if(Math.abs(x)<1.45||Math.abs(x-7*Math.round(x/7))<1.41)continue
  for(const k of [-1,1])bud(banks.as('stone'),j%3?0x778671:0xaeb48a,x,-.213,7+k*1.63,.694,.38,.448)
 }
 for(let j=-18;j<=18;j++){
  const beam=j>=5&&j<=9
  for(let i=-1;i<=1;i++){
   const x=.842*i
   banks.as(beam?'wood':'stone').box(beam?0xa96f41:(i+j)%3?0xdab476:0xe6c289,x,.002,j,.832,.075,.977,0,.008*sin(j+i))
   if(beam||j%3===0)for(const k of [-1,1])banks.as('brass').cylinder(ink,x+k*.308,.042,j-.372,.024,.012,.024)
  }
 }
 for(const l of lots)if(!l.green&&!l.stream){
  for(const sign of [-1,1]){
   banks.cylinder(wood,l.x+sign*2.48,.206,l.z+2.32,.074,.51,.074)
   bud(banks,cream,l.x+sign*2.48,.495,l.z+2.32,.115)
  }
 }
 add(banks.done())
 const oak=add(heart(solid),0,0,-9)
 const glow=add(new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffab3a,blending:T.AdditiveBlending,depthWrite:false})))
 const cache=new Map(),plots=[],guests=new Map()
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:360*3},(_,i)=>i%3===1?rand()*11:rand()*52-26),3))
 const lights=add(new T.Points(particles,new T.PointsMaterial({map:halo,color:0xffff96,transparent:true,size:.26,blending:T.AdditiveBlending,depthWrite:false})))
 const layers=t.layers.map(factory=>factory({world,add,halo,t,g,oak}))
 const welcome=assembly(solid,'wood'),lightsByDoor=new Map()
 for(const sign of [-1,1]){
  lantern(welcome,sign*1.92,2.14,2.03,.21)
  welcome.cylinder(ink,sign*1.92,2.58,2.03,.025,.38,.025)
  for(let k=0;k<5;k++)petals(welcome,sign*(.92+k*.19),1.94,.97+.06*cos(k),k%2?0xffae49:0xf15463,.12)
 }
 const porch=welcome.done()
 const pole=assembly()
 pole.cylinder(0x663620,0,.09,0,.026,.69,.026)
 pole.box(0x69331c,0,.42,.175,.055,.06,.41)
 pole.cylinder(0x48242d,0,.32,.34,.014,.21,.014)
 pole.ball(0xff9c39,0,0,.34,.174,.238,.174)
 for(const y of [-.198,.198])pole.cylinder(0x602f32,0,y,.34,.136,.045,.136)
 pole.cylinder(0xac3525,0,-.285,.34,.017,.14,.04)
 const lamp=pole.done()
 const paper=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xffda77}))
 paper.position.z=.34;paper.scale.set(.179,.21,.179);lamp.add(paper)
 // The roof, tree and upper balcony share one wood material with the scenery.
 // Substitute a see-through material on just the obstructing meshes.
 const veilTree=blocked=>oak.traverse(o=>{if(o.isMesh)o.material=blocked?veil:solid})
 function refresh(){
  for(const [i,p]of s.plots.entries()){
   const key=p?[p.kind,p.paint,p.rank,p.guest>=0,p.trim||'111',p.front||0,p.porch||0,p.offset||0,p.border||0].join('/'):''
   if(key===(plots[i]?.name||''))continue
   if(plots[i])world.remove(plots[i])
   plots[i]=null
   if(!p)continue
   if(!cache.has(key)){
    const design={...p}
    cache.set(key,wide(p.kind)||p.kind==='home'||p.kind==='bridge'||p.kind==='lamp'?
     models(1.54,(level,paint)=>project(design,solid,level,paint),true):project(design,solid))
   }
   const o=plots[i]=add(cache.get(key).clone(),lots[i].x,0,lots[i].z);o.name=key
  }
  // Keep one shared mesh per occupied design, including when a plot moves.
  const active=new Set(plots.filter(Boolean).map(o=>o.name))
  for(const [key,mesh] of cache)if(!active.has(key)){
   mesh.geometry.dispose();cache.delete(key)
  }
  for(const o of guests.values())o.visible=false
  for(const o of lightsByDoor.values())o.visible=false
  t.residents=[]
  for(const [i,p]of s.plots.entries())if(p&&p.guest>=0){
   const id=p.guest
   if(!guests.has(id)){
    const body=add(figure(id,id===3&&g.valley.steps[3]>=5)),light=lamp.clone()
    light.position.set(id===4?.66:.47,.76,.06)
    light.name='parade';light.visible=false
    body.add(light);guests.set(id,body)
   }
   const o=guests.get(id);o.visible=true
   if(!lightsByDoor.has(id))lightsByDoor.set(id,add(porch.clone()))
   lightsByDoor.get(id).position.set(lots[i].x,0,lots[i].z)
   t.residents.push({i,id,root:o,light:o.getObjectByName('parade'),position:o.position})
  }
 }
 let version=-1
 function update(dt,camera){
  solid.userData.update(g);veil.userData.update(g)
  if(version!==t.revision){refresh();version=t.revision}
  const n=g.time,scale=.31+t.age()*.207
  oak.scale.setScalar(scale)
  glow.position.set(0,3.1*scale,-9+1.36*scale)
  glow.scale.setScalar((2.31+.17*sin(n*2))*scale)
  lights.position.y=.68*sin(n*.63);lights.rotation.y=n*.022
  const x=g.p.x-villageOrigin.x,z=g.p.z-villageOrigin.z
  const dx=camera.position.x-g.p.x,dz=camera.position.z-g.p.z,len=dx*dx+dz*dz
  function covers(u,w,r,h){
   const f=((u-x)*dx+(w-z)*dz)/(len||1)
   if(f<=0||f>1+r/Math.sqrt(len||1))return false
   const k=Math.min(f,1)
   return Math.hypot(x+k*dx-u,z+k*dz-w)<r&&
    g.p.y+1.6+k*(camera.position.y-g.p.y-1.6)<h+villageOrigin.y
  }
  veilTree(covers(0,-9,scale*4.1,scale*11))
  for(const [i,o]of plots.entries())if(o){
   const l=lots[i],hall=wide(s.plots[i].kind),tall=hall||s.plots[i].kind==='home'||s.plots[i].kind==='seat'&&s.plots[i].rank===3
   o.material=tall&&covers(l.x+(hall?3.5:0),l.z,hall?6.1:3.06,s.plots[i].trim?.[0]==='3'?6.1:4.95)?veil:solid
  }
  for(const r of t.residents){
   const trip=t.neighbours.at(r.id),here=!t.social.away(r.id)
   const old=r.root.userData.arrival??Number(here)
   const fade=here?Math.min(1,old+dt*2):Math.max(0,old-dt*2.5)
   r.root.userData.arrival=fade
   r.light.visible=trip.lantern||s.events.index===6
   r.light.rotation.x=.14*sin(n*(trip.moving?6:2)+r.id)
   r.root.visible=fade>0
   r.root.scale.setScalar(Math.max(.01,fade))
   r.position.set(trip.x,.037+(1-fade)*.55,trip.z)
   if(r.root.visible)r.root.userData.pose(n,trip.moving,distance(r.position,v.pos)<3,false,g.conversation)
   const facing=trip.moving?trip.yaw:distance(r.position,v.pos)<3?Math.atan2(v.pos.x-trip.x,v.pos.z-trip.z):cos(n*.45+r.id)*.63
   const gap=facing-r.root.rotation.y
   r.root.rotation.y+=Math.atan2(sin(gap),cos(gap))*(1-Math.exp(-dt*9))
   lightsByDoor.get(r.id).visible=s.neighbours[r.id].helped===t.neighbours.day()
  }
  for(const layer of layers)layer(dt,camera)
 }
 return {world,update}
}
