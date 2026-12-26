import * as T from 'three'
import {drawing} from './figureArt.js'
import {portrait,peach,sides} from './portraits.js'
const {sin,cos,PI}=Math
const linen=0xfff2dd,ink=0x2b2330,ruby=0xcd324d,gold=0xf8b957,indigo=0x564584

function boot(a,i,s){
 const how=i===5,foot=i===2?peach:how?0x392433:i===3?0x6e352b:0xf2e9d7
 const x=s*.122,z=s*.038
 a.loft(foot,[[.019,.066,.132,.046+z,x,.66],[.053,.077,.141,.05+z,x],
  [.086,.068,.116,.033+z,x],[.127,.056,.06,z,x],[how?.38:.15,.06,.059,z,x]],15)
 if(i!==2)a.loft(i===0?0x813433:0x321d29,[[0,.07,.14,.048+z,x],[.034,.075,.147,.048+z,x],[.045,.073,.138,.048+z,x]],16)
 if(i===0)for(const j of sides)
  a.sweep(ruby,[[x,.082,z+.169,.013],[x+j*.046,.107,z+.08,.016],[x+j*.071,.064,z+.034,.014]],.48)
 if(how)a.loft(0x513143,[[.328,.073,.064,z,x],[.394,.082,.074,z,x]])
}

function legs(i,s){
 const a=drawing(),x=.122*s,z=.038*s,child=i===0,how=i===5
 boot(a,i,s)
 if(!how)a.loft(i===3?0xc8b5ad:peach,[[.088,.05,.052,z,x],[.242,.068,.066,z-.007,x],[.406,.078,.079,z,x],[.534,.069,.07,z+.019,x],[.81,.079,.085,z,x]],14)
 if(how){
  a.loft(0x292536,[[.337,.055,.053,z,x],[.41,.071,.073,z,x],[.604,.089,.086,z+.029,x],
   [.675,.084,.086,z+.034,x],[1.103,.13,.141,0,.103*s],[1.216,.114,.125,0,.104*s]],18)
 }else if(i!==3){
  const c=child?0xe64254:0x6d78a7,h=child?.537:.371
  a.loft(c,[[h-.03,.076,.081,z,x,.65],[h+.015,.086,.087,z,x],[h+.053,.139,.144,z,x],
   [h+.143,.152,.163,z,x],[1.04,.133,.164,.0,x*.87],[1.153,.097,.1,.0,x*.83]],24,.026,s)
  a.loft(child?0xb72b43:0x4a5080,[[h-.016,.084,.083,z,x],[h+.02,.096,.098,z,x]])
  if(!child)a.sweep(linen,[[x+s*.088,h-.02,z,.011],[x+s*.093,h+.004,z+.023,.01]])
 }
 const m=a.mesh(s<0?'Left foot':'Right foot')
 m.geometry.translate(0,-1.06,0);m.position.y=1.06
 return m
}

function hand(a,s,x,y,z){
 a.oval(peach,x,y,z,.044,.077,.058,.04*s)
 for(let j=0;j<4;j++){
  const d=z+.043-j*.025,h=[.109,.12,.111,.092][j]
  a.sweep(peach,[[x,y-.023,d,.019],[x+.008*s,y-.069,d+.009,.016],
   [x-.016*s,y-h,d+.015,.012],[x-.02*s,y-h-.007,d+.016,.002]],.88,7)
 }
 a.sweep(peach,[[x-.014*s,y+.028,z+.026,.027],[x-.039*s,y-.021,z+.072,.022],[x-.046*s,y-.056,z+.065,.012]])
}

function sleeve(i,s,c,old,flying){
 const a=drawing(),short=i===0||i===2,hat=i===3
 const out=i===2?.017:flying?.306:-.021
 const x=s*(.355+out),y=short?.977:1.008,z=hat?.142:.099+s*.039
 const elbow=s*(.309+out)
 if(short){
  a.sweep(peach,[[elbow,1.382,.024,.071],[elbow+s*.022,1.272,.018,.064],
   [x+s*.018,1.119,z*.58,.049],[x,y+.03,z,.036]],.95,12)
  a.sweep(c,[[.123*s,1.685,-.012,.048],[.192*s,1.677,-.01,.082],[.25*s,1.624,-.003,.121],
   [elbow,1.47,.019,.144],[elbow,1.353,.025,.153],[elbow,1.287,.015,.126,.139,.79],
   [elbow,1.323,.015,.064,.075,.54]],1.08,19)
  a.sweep(i===0?0xff7780:0xdcd9e2,[[elbow,1.31,.021,.148],[elbow,1.287,.016,.132]],1.11,18)
 }else{
  a.sweep(c,[[.125*s,1.691,0,.046],[.201*s,hat?1.676:1.651,0,.078],[.247*s,1.634,0,hat?.112:.091],[.283*s,1.57,.0,hat?.114:.084],
   [elbow,1.39,-.01,.097],[elbow,1.323,.017,.091],[x+.009*s,1.162,z-.046,.093],[x,1.092,z,.066]],
   1.08,16)
  a.sweep(c,[[x,1.133,z-.022,.073],[x,1.062,z,.061]],1,12)
  if(!flying)a.oval(gold,x+.068*s,1.091,z,.008,.012,.013)
 }
 hand(a,s,x,y,z)
 const m=a.mesh(s<0?'Left sleeve':'Right sleeve')
 m.geometry.translate(-s*.206,-1.68,0);m.position.set(s*.206,1.68-1.06,0)
 return m
}

function wrap(a,child){
 const c=child?0xff7077:0xb4c5d3
 // Two overlapping collar panels and a tied sash on the left hip.
 for(const s of sides){
  a.sweep(c,[[s*.109,1.795,.008,.033],[s*.115,1.753,.094,.043],
    [s*.054,1.642,.174,.043],[-s*.068,1.485,.18,.041],[-s*.172,1.302,.13,.029]],.23,9)
  a.sweep(child?0xbc304c:0x50446d,[[s*.09,1.754,.107,.006],[s*.065,1.722,.158,.006],
   ...(s===1?[[.032,1.666,.195,.006],[.004,1.629,.191,.001]]:
     [[.028,1.586,.209,.007],[.12,1.43,.187,.006],[.165,1.356,.152,.002]])],.58)
 }
 if(child){
  for(const s of sides){
   a.sweep(linen,[[s*.168,1.232,.129,.021],[s*.197,1.531,.133,.033],[s*.197,1.734,.071,.039],
    [s*.179,1.781,-.01,.036],[s*.141,1.727,-.111,.031],[s*.028,1.477,-.208,.031],
    [-s*.18,1.221,-.133,.024]],.86,10,24,[1,0,0])
  }
  for(const s of sides){
   a.sweep(linen,[[0,1.257,-.19,.033],[s*.086,1.292,-.235,.047],[s*.148,1.344,-.226,.039],
    [s*.093,1.345,-.21,.026],[0,1.249,-.204,.031]],.61,9)
   a.sweep(linen,[[0,1.262,-.193,.041],[s*.069,1.158,-.231,.031],[s*.084,1.033,-.231,.037]],.39)
  }
  a.oval(0xffe3bf,0,1.264,-.219,.053,.052,.053)
 }else{
  a.oval(indigo,.239,1.235,.082,.093,.089,.083)
  a.sweep(0x9982c3,[[.244,1.218,.091,.06],[.298,1.138,.146,.077],[.324,.93,.203,.056],
   [.31,.847,.224,.034]],.39)
  a.sweep(indigo,[[.26,1.205,.124,.06],[.33,1.189,.189,.065],[.437,1.084,.223,.046]],.41)
 }
}

function mantle(a){
 // Cut the diamonds into the cloth. They share the same curved seams and
 // stretch with the hem, with no overlapping decal faces.
 for(const s of sides){
  function fold(u,v){
   const t=u*PI*.89+.11*PI
   const radius=.315+.078*Math.min(1,v*10)+.334*v+.061*sin(v*2.15)
   const pleat=sin(6*t+.36*v)*v
   return [s*(radius+.028*pleat)*sin(t),1.815-1.38*v-.064*sin(t)-.086*u*u*(1-v)+.089*v*sin(t)+.07*v*v*s*(1-u),
    .246*cos(t)-.063*u-.607*v-.081*(1-u)**8*(1-v)**8-.22*v*v-.047*pleat,1+.123*pleat]
  }
  // Join the top of the cape to the collar along the same curved edge.
  a.patch(38,6,0x514766,(u,v)=>{
   const [x,y,z]=fold(u,0),t=(.11+.89*u)*PI
   return [x*(1-v)+s*.137*sin(t)*v,y*(1-v)+1.798*v+.024*sin(PI*v),
    z*(1-v)+(.117*cos(t)-.021)*v]
  })
  for(let k=0;k<8;k++){
   const lo=k/8*.98,hi=(k+1)/8*.98
   for(const [side,L,R] of [[0,.012,.169],[1,.169,.326]]){
    const col=k%2?0xf2869e:0xe96a89
    for(const pink of [false,true]){
     a.patch(6,5,pink?col:0x534a68,(u,v)=>{
      const f=k%2?1-v:v
      const edge=side?f:1-f
      const q=(pink===!!side)?u*edge:edge+u*(1-edge)
      return fold(L+(R-L)*q,lo+(hi-lo)*v)
     })
    }
   }
   a.patch(23,5,0x45405b,(u,v)=>fold(.326+.674*u,lo+(hi-lo)*v))
   a.patch(1,5,gold,(u,v)=>fold(.012*u,lo+(hi-lo)*v))
  }
  a.patch(38,1,gold,(u,v)=>fold(u,.98+.02*v))
  a.sweep(0xe15677,[[s*.115,1.746,.121,.007],[s*.141,1.769,.147,.05],[s*.211,1.791,.059,.076],[s*.163,1.85,-.138,.077],
   [0,1.857,-.183,.061]],.72)
 }
}

export function human(i,young,flying){
 const root=new T.Group(),torso=new T.Group()
 const child=i===0,hat=i===3,old=hat&&!young,how=i===5
 const c=child?0xf74e5c:i===2?0xe3f2df:hat?(old?0x325989:0x509574):flying?0x17233e:linen
 const a=drawing()
 a.loft(peach,[[1.646,.107,.102],[1.811,.087,.081],[1.966,.093,.095,.019]],18)
 a.loft(c,[[how?1.186:1.075,.185,.126],[how?1.199:1.132,.216,.149],[1.26,.215,.161],[1.35,.237,.173],
  [1.527,.26,.188],[1.672,.249,.156],[1.729,.193,.127],[1.759,.084,.095]],32,.019)
 if(hat){
  a.loft(c,[[.149,.434,.343,-.028,0,.69],[.176,.453,.345,-.027],[.338,.427,.324,-.021],
   [.757,.348,.279,-.016],[1.058,.288,.204],[1.215,.222,.166],[1.279,.206,.153]],46,.037)
  a.loft(c,[[1.172,.25,.189],[1.227,.232,.177]])
  a.loft(linen,[[1.739,.116,.108],[1.778,.134,.115],[1.806,.115,.094]])
  for(let j=0;j<5;j++)a.oval(0x273748,0,1.336+j*.082,.178+sin(j*.86)*.016,.016,.016,.01)
  a.sweep(old?0x26476a:0x376c51,[[-.201,1.627,.113,.006],[0,1.546,.196,.006],[.201,1.627,.113,.006]])
 }else if(how){
  a.loft(ink,[[.988,.169,.109],[1.191,.235,.169],[1.246,.201,.143]])
  a.loft(0x75404c,[[1.168,.251,.186],[1.251,.239,.18]])
  a.oval(gold,0,1.201,.188,.044,.032,.014)
  if(!flying){
   mantle(a)
   for(const s of sides){
    a.sweep(linen,[[s*.085,1.814,.065,.037],[s*.146,1.731,.102,.067],[s*.068,1.568,.191,.006]],.22)
    a.sweep(gold,[[s*.075,1.761,.074,.006],[s*.137,1.695,.181,.008],[0,1.522,.216,.009]])
   }
   a.oval(gold,0,1.493,.208,.054,.077,.026)
   a.oval(0x1988ae,0,1.494,.226,.042,.061,.021)
   a.oval(linen,-.012,1.52,.249,.012,.015,.004)
  }else for(let n=-3;n<=3;n++)
   a.sweep(0x22304b,[[.073*n,1.716,.065,.046],[.057*n,1.867,.103,.046],[.099*n,1.972,.099,.001]],.48)
 }else{
  wrap(a,child)
  a.loft(child?0xb92a45:indigo,[[1.177,.239,.176],[1.246,.252,.19],[1.297,.248,.179]],32,.018)
  if(child)a.loft(linen,[[1.216,.255,.194],[1.247,.257,.196]])
 }
 const shirt=a.mesh('Clothing')
 shirt.position.y=-1.06
 const head=portrait(i,old,flying,old?0xefaf82:peach)
 head.scale.setScalar(child?.934:hat?.806:i===2?.804:.744)
 head.position.set(0,(child?1.799:old?1.811:1.846)-1.06,old?.099:.052)
 torso.name='Shoulders';torso.position.y=1.06
 torso.add(shirt,head,...sides.map(s=>sleeve(i,s,c,old,flying)))
 root.add(torso,...sides.map(s=>legs(i,s)))
 if(old)torso.rotation.x=.105
 return root
}
