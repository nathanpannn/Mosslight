import * as T from 'three'

// All coordinates are local to the occupied storey. A placed piece owns a
// single rectangular movement footprint, including protruding shelves/handles.
export function furnish(tools){
 const {floor,box,ball,round,leaf,beam,shade,local,block,rand,pick,animated,group,hide}=tools
 const pi=Math.PI,tau=2*pi,walnut=0x4b3129,chestnut=0x80472b,oak=0xb77540,honey=0xd59452
 const gold=0xd7a049,iron=0x323841,creamy=0xffebc0,paper=0xfff6d8,sky=0x7bafbd,ink=0x345365
 const lak=0xb14a35,green=0x568263,sage=0x9fae77,mauve=0x905570,blue=0x315876
 const books=[ink,green,lak,0xa46b3d,0xe2bb75,0xa3b898,0x855042,0x4c543e,0xba8346]
 const herbs=[0x6e983e,0x306e41,0x609c50,0x80b248]
 function put(x,z,w,d,h,fn,yaw=0){
  local(x,z,yaw,()=>{block(0,0,w,d,h);shade(0,0,w*1.67+.32,d*1.71+.24);fn()})
 }
 function pot(x,y,z,r,c,flowers=false){
  round(x,y+.65*r,z,r*.733,1.3*r,c,'clay',1.382)
  round(x,y+1.271*r,z,r*1.073,.233*r,c)
  round(x,y+1.393*r,z,r*.895,.04*r,walnut)
  for(let j=0;j<9;j++){
   const a=j*2.4,u=x+Math.sin(a)*r*.81,v=z+Math.cos(a)*r*.81,h=y+r*(2.2+rand()*1.28)
   beam([x,y+1.36*r,z],[u,h,v],.026,green,'cloth')
   leaf(u,h,v,r*.47,r*.217,r*1.236,pick(herbs),a,-.21-rand()*.84)
   if(flowers&&j%2===0){
    const color=pick([0xffb3ae,0xe1727b,0xffe9ae,0xed786f])
    for(let i=0;i<5;i++)leaf(u+r*.254*Math.sin(i*tau/5),h+.517*r,v+r*.254*Math.cos(i*tau/5),r*.26,r*.24,r*.26,color)
    leaf(u,h+.673*r,v,r*.198,r*.188,r*.198,0xffc137)
   }
  }
 }
 function plant(x,z,r=.425){put(x,z,r*2,r*2,r*3.42,()=>pot(0,0,0,r,pick([blue,lak,creamy]),true))}
 function crock(x,y,z,r,c){
  ball(x,y+r*.887,z,r,r*.962,r,c)
  round(x,y+r*1.769,z,r*.663,r*.708,c,'clay',.814)
  round(x,y+r*2.133,z,r*.637,.055,creamy)
  round(x,y+r*2.164,z,r*.511,.017,walnut)
  round(x,y+r*.73,z,r*1.01,r*.17,c===creamy?blue:gold)
 }
 function lamp(x,y,z,r=.295){
  round(x,y+.05,z,r*.81,.102,walnut,'wood')
  round(x,y+.36,z,r*.153,.651,gold,'metal')
  round(x,y+.83,z,r*1.308,.582,0xffb95d,'glow',.72)
  round(x,y+.551,z,r*1.33,.049,chestnut,'wood')
  round(x,y+1.102,z,r*.981,.044,honey)
  ball(x,y+1.167,z,.062,.062,.062,gold,'metal')
 }
 function book(x,y,z,w,h,d,c,yaw){
  local(x,z,yaw,()=>{
   box(.009,y,0,w-.057,h-.035,d-.058,creamy,'cloth')
   for(const s of [-1,1]){
    box(0,y+s*(h-.018)/2,0,w,.018,d-.027,c,'cloth')
    // Shortened edges and rounded cloth corners on the exposed cover.
    for(const end of [-1,1])round((w*.5-.021)*end,y+s*(h-.018)/2,d*.5-.017,.021,.018,c,'cloth',1,7)
   }
   box(-w*.5+.018,y,0,.041,h,d-.018,c,'cloth')
   box(-w*.5+.044,y,d*.5-.023,.015,h-.021,.026,walnut)
   for(const s of [-1,1])box(-w*.5-.004,y,s*d*.31,.008,h*.71,.032,gold,'cloth')
   box(.074,y+h*.5+.002,0,.113,.006,.113,gold,'cloth',pi/4)
  })
 }
 function booksRow(x,y,z,w,scale=1){
  for(let px=-w/2;px<w/2-.175;){
   const a=(.092+rand()*.111)*scale,b=(.375+rand()*.244)*scale
   box(x+px+a/2,y+b/2,z,a-.007,b,.374,pick(books),'cloth')
   for(let q of [.14,.75])box(x+px+a/2,y+q*b,z+.192,a-.024,.035,.014,creamy,'cloth')
   px+=a
  }
 }
 function drawer(x,y,z,w,h,c){
  box(x,y,z,w,h,.063,c)
  box(x,y+h*.21,z+.052,w*.284,.044,.094,gold,'metal')
 }
 function cabinet(x,z,w,h,kind='books',yaw=0){
  const d=kind==='closet'?1.35:.922
  put(x,z,w,d,h,()=>{
   box(0,h/2,-d/2+.071,w-.153,h,.136,walnut)
   for(const s of [-1,1])box(s*(w/2-.071),h/2,0,.143,h,d,chestnut)
   box(0,h-.054,0,w+.07,.133,d+.075,oak)
   box(0,.144,0,w-.129,.248,d,walnut)
   if(kind==='closet'){
    for(let i=0;i<4;i++){
     const a=(w-.253)/4,u=(i-1.5)*a
     box(u,h*.536,0,a-.025,h-.39,d-.156,oak)
     box(u,h*.536,d/2-.067,a-.149,h-.625,.048,i%2?0xa2643c:0xb57846)
     round(u+(i%2?-.321:.321)*a,h*.49,d/2,.077,.1,walnut,'metal',1,10,0,pi/2)
    }
   }else{
    const n=Math.max(1,Math.round((h-.91)/.736)),spacing=(h-.852)/n
    for(let i=0;i<n;i++){
     const yy=.783+i*spacing
     box(0,yy,0,w-.172,.085,d-.044,oak)
     if(kind==='books')booksRow(0,yy+.044,.14,w-.344,Math.min(1,spacing/.709))
     else if(kind==='bolts'){
      for(let k=0;k<Math.floor(w/.54);k++)for(let j=0;j<3;j++)
       box(k*.494-w/2+.46,yy+.145+j*.193,.032,.472,.178,.752,pick([sage,mauve,sky,creamy,lak,ink]),'cloth',.055*(rand()-.5))
     }else{
      const count=Math.floor(w/.693)
      for(let j=0;j<count;j++){
       const px=(j-(count-1)/2)*.662
       if(j%2)crock(px,yy+.06,.123,.24,i%2?sky:creamy)
       else for(let k=0;k<4;k++)round(px,yy+.099+k*.087,.147,.202,.092,k%2?paper:ink,'clay',1.314)
      }
     }
    }
    for(let i of [-1,1])drawer(i*(w-.253)*.25,.494,d*.476,(w-.282)*.5,.474,oak)
   }
  },yaw)
 }
 function table(x,z,w,d,h,fn,yaw=0,height=h){
  put(x,z,w,d,height,()=>{
   box(0,h-.074,0,w,.148,d,oak)
   box(0,h-.187,0,w-.162,.17,d-.158,chestnut)
   for(const i of [-1,1])for(const j of [-1,1]){
    box(i*(w/2-.153),h*.463,j*(d/2-.162),.162,h*.921,.172,walnut)
    box(i*(w/2-.153),.09,j*(d/2-.162),.168,.085,.179,honey)
   }
   fn(h)
  },yaw)
 }
 function chair(x,z,yaw=0){
  table(x,z,1.17,1.165,.721,h=>{
   box(0,h+.087,0,1.088,.209,1.037,green,'cloth')
   for(let i of [-1,0,1])box(i*.463,h+.406,-.531,.094,1.013,.117,chestnut)
   box(0,h+.892,-.531,1.104,.268,.134,oak)
  },yaw,1.784)
 }
 function tatami(x,z,w,d,n=4,m=3){
  const dx=w/n,dz=d/m
  box(x,.008,z,w,.016,d,0x465d48,'cloth')
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const xx=x-w/2+(i+.5)*dx,zz=z-d/2+(j+.5)*dz
   box(xx,.018,zz,dx-.116,.012,dz-.035,pick([0xccbd7c,0xd0c080,0xd3c991,0xc5bd80]),'cloth')
   for(let q of [-1,1])box(xx+q*(dx*.5-.095),.026,zz,.019,.003,dz-.085,0x9b915d,'cloth')
  }
 }
 function cushion(x,z,c,a=0){
  local(x,z,a,()=>{
   shade(0,0,2.021,1.882)
   shade(0,.036,1.67,1.54,.034)
   for(let j=0;j<28;j++){
    const u=j*tau/28
    box(.714*Math.sin(u),.197+.009*Math.sin(3*u),.669*Math.cos(u),.139,.017,.019,creamy,'cloth',u)
   }
   round(.056,.309,-.244,.062,.012,lak,'cloth',1,10)
   for(const d of [-1,1]){
    for(const z of [-.108,.073])box(.103*d,.313,z,.264,.009,.034,gold,'cloth',d*-.64)
    leaf(.48*d,.264,.06,.026,.016,.184,0x352341,d*.12)
   }
   box(0,.113,0,1.138,.161,1.045,c,'cloth')
   ball(0,.183,0,.719,.127,.671,c,'cloth')
   for(let s of [-1,1]){
    box(s*.438,.257,0,.033,.019,.725,creamy,'cloth')
    for(let i of [-1,1])leaf(.539*s,.104,.494*i,.091,.052,.071,gold)
   }
  })
 }
 function tea(x,y,z){
  round(x,y+.026,z,.654,.064,lak,'wood',1,24)
  ball(x,y+.267,z,.273,.237,.273,ink)
  round(x,y+.479,z,.174,.078,ink)
  ball(x,y+.546,z,.062,.072,.062,gold)
  round(x+.276,y+.357,z,.116,.291,ink,'clay',.6,10,-.921)
  for(let s of [-1,1]){
   const u=x+s*.357
   round(u,y+.155,z+.329,.102,.194,creamy,'clay',1.187)
   round(u,y+.252,z+.329,.094,.017,0x81933e)
  }
 }
 function basket(x,y,z,r){
  round(x,y+r*.504,z,r*.819,r,0xbc8146,'wood',1.159)
  for(let i=0;i<5;i++)round(x,y+(.185+i*.185)*r,z,r*(.864+.029*i),r*.051,i%2?honey:chestnut,'wood')
  round(x,y+r,z,r,.131,0xc89052,'wood')
  ball(x,y+r+.11,z,.119,.078,.096,walnut)
 }
 function scroll(x,z,yaw=0){
  local(x,z,yaw,()=>{
   box(0,2.23,0,1.764,2.758,.091,ink,'cloth')
   box(0,2.273,.054,1.521,2.237,.028,creamy,'cloth')
   for(let s of [-1,1])round(0,2.226+s*1.344,.027,.073,1.958,chestnut,'wood',1,9,pi/2)
   round(.261,2.819,.091,.301,.026,lak,'clay',1,22,0,pi/2)
   for(let i=0;i<3;i++){
    const c=i===2?green:ink
    const y=2.079-i*.213
    beam([-.644,y-.129,.103],[-.193,y+.323,.103],.047,c)
    beam([-.193,y+.323,.103],[.532,y-.129,.103],.057,c)
   }
   box(.491,1.427,.096,.139,.186,.049,lak)
  })
 }
 function trunk(x,z,w=2.382,c=oak){
  put(x,z,w,1.437,1.251,()=>{
   box(0,.615,0,w,1.196,1.427,c)
   for(let i of [-1,1]){
    box(i*w*.34,.626,0,.144,1.247,1.462,walnut)
    box(0,.534+.43*i,0,w+.032,.076,1.447,chestnut)
   }
   box(0,.94,.758,.252,.284,.102,gold,'metal')
  })
 }

 if(!floor){
  // Entry, shoe cupboard, umbrella stand and staircase alcove.
  cabinet(-3.938,12.191,2.172,1.506,'dishes',pi)
  pot(-4.318,1.53,12.112,.217,sky,true)
  put(4.277,11.813,.798,.872,2.278,()=>{
   round(0,.617,0,.372,1.22,ink,'clay',1.03)
   for(let i of [-1,1]){
    beam([0,.931,0],[.366*i,2.315,0],.068,walnut)
    round(.168*i,1.417,0,.117,1.053,i<0?lak:sky,'cloth',1.577,9,-i*.24)
    ball(.376*i,2.328,0,.108,.092,.114,chestnut)
   }
  })
  scroll(0,-7.173,pi)
  plant(-4.524,-12.031);plant(4.524,-12.031)
  hide('Umbrella stand',3.017,10.643)

  // Doma kitchen with a twin iron stove, chopping table, baskets and crocks.
  cabinet(-7.306,-12.228,2.671,3.139,'dishes')
  table(-12.151,-11.902,6.654,1.5,1.117,h=>{
   box(0,.519,0,6.222,1.049,1.268,walnut)
   for(let i=-2;i<=2;i++)drawer(i*1.214,.519,.674,1.162,.797,i%2?oak:honey)
   for(let i=-2;i<=0;i++)crock(i*.873-.626,h,-.193,.297,i%2?ink:creamy)
   box(1.226,h+.044,0,1.535,.087,.964,creamy)
   for(let i=0;i<7;i++)leaf(1+rand()*.81,h+.184,rand()*.489-.213,.144,.153,.134,i%2?lak:green)
   pot(2.703,h,-.189,.227,green)
  })
  put(-16.841,-9.158,3.647,1.527,1.862,()=>{
   box(0,.638,0,3.633,1.286,1.518,0x938675,'clay')
   box(0,1.292,0,3.72,.159,1.595,iron,'metal')
   for(let s of [-1,1]){
    const u=s*.881
    box(u,.571,.768,1.157,.823,.089,walnut)
    box(u,.611,.828,.937,.428,.061,0xe76927,'glow')
    for(let i=-2;i<=2;i++)box(u+i*.184,.596,.872,.071,.483,.043,iron,'metal')
    round(u,1.514,0,.499,.432,iron,'metal',1.112)
    round(u,1.778,0,.594,.093,chestnut,'wood')
    box(u,1.876,0,.562,.102,.121,honey)
   }
  },pi/2)
  table(-13.836,-8.215,2.391,1.166,1.056,h=>{
   basket(-.65,h,0,.414);round(.356,h+.08,0,.309,.163,creamy,'clay',1.43)
   for(let i=0;i<6;i++)ball(.356+.224*Math.cos(i),h+.229,.221*Math.sin(i),.127,.134,.129,i%2?0xffa233:lak)
  })
  scroll(-7.17,-4.681,pi)
  hide('Kitchen shelves',-7.37,-10.49);hide('Chopping board',-13.675,-6.451)

  // Soaking room. Cedar staves, copper hoops, water and folded linen.
  box(11.737,.009,-8.669,12.094,.016,8.183,0x536d75,'clay')
  for(let i=0;i<12;i++)for(let j=0;j<8;j++)box(6.26+i,.019,-12.187+j, .968,.008,.968,pick([0x809993,0xa1b0a7,0x93a79e]),'clay')
  put(14.916,-10.357,4.612,3.538,1.307,()=>{
   box(0,.591,0,4.53,1.155,3.461,honey)
   box(0,1.142,0,4.222,.186,3.177,0x55b9af,'metal')
   for(let i of [-1,1]){
    box(2.185*i,1.255,0,.297,.174,3.556,oak)
    box(0,1.255,1.657*i,4.592,.174,.264,oak)
    for(let j of [.32,.931]){
     box(0,j,1.743*i,4.535,.105,.049,iron,'metal')
     box(2.275*i,j,0,.039,.105,3.531,iron,'metal')
    }
    for(let j=-7;j<=7;j++)box(j*.293,.616,1.736*i,.018,1.131,.012,chestnut)
   }
   for(let i=0;i<18;i++)leaf(rand()*3.71-1.8,1.24,rand()*2.781-1.36,.122,.016,.072,pick([0xfeab87,creamy,sage]),i)
  })
  cabinet(7.53,-5.208,2.655,2.319,'bolts',pi)
  table(7.711,-11.73,2.884,1.438,.931,h=>{
   round(0,h+.223,0,.417,.446,creamy,'clay',1.459)
   round(0,h+.453,0,.519,.035,sky,'metal')
   crock(-.977,h,0,.222,sky);crock(.988,h,0,.233,green)
   round(0,2.371,-.752,.777,.098,chestnut,'wood',1,24,0,pi/2)
   round(0,2.371,-.661,.689,.067,0xbddedf,'metal',1,24,0,pi/2)
  })
  table(15.633,-5.648,1.846,.968,.688,h=>basket(0,h,0,.421))
  plant(11.46,-12.111,.411)
  hide('Cypress bath',15.969,-7.612);hide('Towel cabinet',7.437,-6.826)

  // Tea room and its recessed display of mountain art and fresh flowers.
  tatami(-11.752,-.193,11.919,7.942,6,2)
  scroll(-15.204,-4.093)
  table(-15.204,-3.598,4.164,.772,.427,h=>{pot(-1.351,h,0,.317,ink,true);crock(1.191,h,0,.387,creamy)})
  table(-13.943,-.113,2.47,1.663,.606,h=>tea(0,h,0))
  for(let i of [-1,1])for(let s of [-1,1])cushion(-13.951+i*.712,-.118+s*1.672,i<0?blue:lak,.061*i*s)
  cabinet(-7.391,3.212,2.755,2.227,'dishes',pi)
  hide('Tea alcove',-16.21,-1.599);hide('Tea cabinet',-7.591,1.907)

  // A sunken hearth with glowing coals, iron kettle and suspended wooden fish.
  tatami(11.728,-.184,11.939,7.928,6,2)
  put(14.264,-.178,2.974,2.706,3.881,()=>{
   box(0,.175,0,2.951,.361,2.687,walnut)
   box(0,.366,0,2.437,.038,2.205,iron,'clay')
   for(let i=0;i<24;i++)leaf(.68*Math.sin(i),.466,.51*Math.cos(i),.264,.154,.173,pick([chestnut,iron,0xb43d21]),i)
   for(let i=0;i<9;i++)ball(.319*Math.sin(i),.514,.32*Math.cos(i),.184,.152+rand()*.181,.176,i%2?0xff6719:0xffad44,'glow')
   ball(0,1.106,0,.588,.462,.584,iron,'metal')
   // Follow the belly of the pot, just above the fire.
   for(let j=-7;j<=7;j++){
    const u=j*.19-.42,h=-.23+.049*Math.cos(2*u),r=.586*Math.sqrt(1-(h/.462)**2)
    box(r*Math.sin(u),1.106+h,r*Math.cos(u),.103,.014+.036*(1-Math.abs(j)/8),.014,
     Math.abs(j)<3?0xffba58:0xec712e,'glow',u)
   }
   round(0,1.476,0,.398,.136,iron,'metal')
   for(let i of [-1,1])beam([i*.55,1.144,0],[0,2.044,0],.058,iron,'metal')
   round(0,3.243,0,.043,2.553,chestnut,'wood')
   leaf(0,2.65,0,.735,.223,.098,lak)
   leaf(.63,2.654,0,.233,.309,.103,honey)
   ball(-.438,2.693,.077,.052,.052,.057,gold,'metal')
  })
  for(let s of [-1,1])cushion(14.156+s*2.272,-.226,ink)
  cabinet(14.969,3.218,4.418,2.319,'dishes',pi)
  scroll(15.211,-4.097);plant(7.02,-3.242)
  hide('Iron kettle',16.814,1.308);hide('Hearth fern',7.36,-1.906)

  // Study with an oak writing desk, reading globe and floor-to-ceiling books.
  cabinet(-14.699,4.776,5.457,3.481)
  cabinet(-6.263,5.764,2.653,3.409,'books',-pi/2)
  cabinet(-6.263,11.369,2.544,3.411,'books',-pi/2)
  table(-14.38,8.486,3.642,1.689,1.16,h=>{
   lamp(-1.209,h,-.237)
   for(let i of [-1,1]){
    box(i*.362,h+.067,.083,.73,.108,1.014,paper,'cloth',0,0,.063*i)
    for(let j=0;j<9;j++)box(i*.362,h+.132,-.264+j*.083,.506,.025,.015,ink,'cloth',0,0,.063*i)
   }
   for(let j=0;j<4;j++)book(1.241,h+.079+j*.132,.08,.644,.124,.935,books[j],.12*j)
  })
  chair(-14.178,10.227,pi)
  put(-16.651,11.638,1.384,1.369,2.523,()=>{
   round(0,.111,0,.543,.222,walnut,'wood')
   round(0,.664,0,.134,1.21,oak,'wood')
   ball(0,1.79,0,.658,.658,.658,sky,'clay')
   for(let i=0;i<11;i++)leaf(.627*Math.sin(i),1.698+.271*Math.cos(i*5.21),.627*Math.cos(i),.206,.229,.054,green,i)
   round(0,1.789,0,.671,.037,gold,'metal',1,26,.248)
  })
  hide('Bookcase',-15.134,6.511);hide('Reading desk',-7.79,11.24)

  // Sunroom, upholstered settle, conservatory pots and a small painter's easel.
  put(14.235,11.648,5.202,1.861,1.725,()=>{
   box(0,.484,0,5.18,.547,1.872,chestnut)
   box(0,1.067,.671,5.114,1.461,.516,green,'cloth')
   for(let i=-1;i<=1;i++){
    box(i*1.396,.851,-.219,1.371,.337,1.413,0x93ab78,'cloth')
    ball(i*1.492,1.321,.181,.669,.524,.328,i?creamy:lak,'cloth',i*.171)
   }
   for(let s of [-1,1])box(2.384*s,.806,0,.413,1.194,1.897,green,'cloth')
  })
  table(14.208,8.587,3.297,1.26,.826,h=>{tea(-.461,h,0);pot(.987,h,0,.201,sky,true)})
  plant(16.906,5.614,.502);plant(7.171,11.601,.544);plant(8.414,11.759,.319)
  put(14.394,5.347,2.14,1.263,3.218,()=>{
   for(let i of [-1,1])beam([i*.796,0,.126],[0,3.237,-.143],.119,oak)
   beam([0,0,-.659],[0,2.728,-.072],.103,chestnut)
   box(0,1.175,.141,2.127,.108,.248,chestnut)
   box(0,2.03,.155,1.949,1.702,.069,paper,'cloth')
   box(0,2.372,.197,1.786,.792,.04,sky,'cloth')
   for(let i=0;i<9;i++)leaf((i-4)*.191,1.804+rand()*.221,.229,.221,.33,.021,pick(herbs))
   round(.42,2.485,.261,.192,.033,0xffcc60,'glow',1,12,0,pi/2)
  })
  hide('Easel',14.442,6.759);hide('Garden pots',8.534,10.453)
  return
 }

 // The two bedrooms have different stitched quilts, low bedside lamps and
 // alcoves. Tatami under the futons runs right up to the cedar skirting.
 function futon(x,z,color,yaw){
  put(x,z,2.682,4.354,.627,()=>{
   box(0,.178,0,2.669,.283,4.319,paper,'cloth')
   box(0,.358,.504,2.73,.319,3.298,color,'cloth')
   for(let i of [-1,1]){
    box(1.213*i,.52,.503,.086,.018,3.294,creamy,'cloth')
    box(1.083*i,.52,.503,.034,.018,3.294,gold,'cloth')
   }
   box(0,.561,-.962,2.741,.117,.455,creamy,'cloth')
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    box((j-1)*.569,.528,i*.55-.408,.207,.025,.207,i%2?sage:creamy,'cloth',pi/4)
    box((j-1)*.569,.547,i*.55-.408,.072,.017,.072,color,'cloth',pi/4)
   }
   ball(0,.466,-1.589,.897,.231,.467,paper,'cloth')
   for(let s of [-1,1])box(s*.589,.605,-1.581,.101,.083,.437,sky,'cloth')
  },yaw)
 }
 tatami(-11.751,-6.491,11.98,12.47,6,4)
 futon(-14.626,-9.691,blue,0);futon(-11.432,-9.691,green,0)
 cabinet(-14.717,-1.089,5.193,3.295,'closet',pi)
 table(-8.073,-11.531,2.434,1.402,1.039,h=>{pot(.677,h,0,.231,blue,true);lamp(-.534,h,0)})
 trunk(-16.218,-4.541,2.139,chestnut)
 scroll(-7.703,-.335,pi)
 cushion(-7.707,-2.126,lak)
 hide('Linen chest',-14.011,-4.573);hide('Bedside lamp',-8.235,-9.638)

 futon(-15.029,9.531,lak,pi);futon(-11.189,9.531,0x5896b1,pi)
 cabinet(-14.759,.814,5.136,2.355)
 table(-7.591,11.652,2.958,1.5,1.058,h=>{
  lamp(-.96,h,0,.259)
  for(let i=0;i<4;i++)book(.672,h+.087+i*.148,.071,.85,.145,1.077,books[i],i*.033)
  round(-.247,h+.171,-.178,.121,.326,lak)
  for(let i=0;i<4;i++)round(-.32+i*.054,h+.47,-.18,.024,.411,books[i],'wood',1,7,(1.5-i)*.12)
 },pi)
 chair(-7.572,10.041)
 // Lacquered toy railway and a patchwork kite.
 put(-14.67,4.33,4.287,1.075,.867,()=>{
  for(let q of [-1,1])box(0,.093,.326*q,4.196,.047,.073,walnut)
  for(let i=0;i<13;i++)box(i*.329-1.978,.048,0,.099,.076,.92,oak)
  for(let i=-1;i<=1;i++){
   const x=i*1.332
   box(x,.383,0,1.187,.263,.656,i===1?lak:blue)
   for(let s of [-1,1])for(let j of [-1,1])round(x+j*.338,.275,.37*s,.158,.142,walnut,'wood',1,9,0,pi/2)
   if(i===1){
    box(x-.264,.713,0,.493,.442,.641,green)
    box(x-.264,.968,0,.642,.081,.776,honey)
    round(x+.321,.701,0,.126,.397,iron)
   }else for(let j=-1;j<=1;j++)box(x+j*.329,.642,0,.31,.302,.347,books[j+2])
  }
 })
 local(-7.511,.317,0,()=>{
  box(0,2.39,0,1.421,1.421,.064,lak,'cloth',0,0,pi/4)
  box(0,2.39,.047,.991,.991,.032,creamy,'cloth',0,0,pi/4)
  box(0,2.39,.077,.05,2.09,.052,chestnut)
  box(0,2.39,.077,2.066,.049,.052,chestnut)
  for(let i=0;i<4;i++)box(.085*Math.sin(i),1.213-i*.201,.047,.184,.169,.042,pick(books),'cloth',0,0,pi/4)
 })
 hide('Toy railway',-15.14,5.924);hide('School desk',-7.622,8.21)

 // Textile room with a treadle sewing machine, thread spools and folded cloth.
 cabinet(14.754,-1.056,5.412,3.429,'bolts',pi)
 cabinet(17.136,-5.413,2.723,2.358,'bolts',-pi/2)
 table(13.761,-11.299,4.721,1.652,1.163,h=>{
  box(0,h+.073,0,1.824,.124,.894,walnut)
  box(.581,h+.464,0,.358,.756,.499,iron,'metal')
  box(.016,h+.87,0,1.465,.363,.452,iron,'metal')
  round(-.572,h+.652,0,.151,.541,iron,'metal')
  round(-.569,h+.291,0,.028,.289,gold,'metal')
  round(.844,h+.795,0,.387,.118,iron,'metal',1,18,pi/2)
  round(.909,h+.795,0,.27,.026,gold,'metal',1,16,pi/2)
  box(-.891,h+.177,.22,.981,.077,.993,0xe45f59,'cloth')
  for(let i=0;i<4;i++){
   const x=1.376+(i%2)*.43,z=i<2?-.304:.246
   round(x,h+.219,z,.132,.376,pick([lak,sage,blue,mauve]),'cloth')
   for(let y of [.034,.419])round(x,h+y,z,.167,.068,honey,'wood')
  }
  lamp(-1.902,h,0)
 })
 chair(13.625,-9.407,pi)
 table(14.182,-5.762,3.252,1.706,1.123,h=>{
  for(let i=-2;i<3;i++)for(let j=0;j<3;j++)box(i*.58,h+.032,(j-1)*.478,.556,.057,.455,pick([sky,mauve,creamy,lak,ink]),'cloth')
  box(.341,h+.086,.313,2.182,.061,.128,honey,'wood',.246)
 })
 put(7.197,-11.108,1.35,1.35,2.573,()=>{
  round(0,.107,0,.507,.214,walnut,'wood')
  round(0,1.367,0,.087,2.533,oak,'wood')
  round(0,1.327,0,.641,1.022,blue,'cloth',.531)
  ball(0,2.052,0,.471,.487,.358,blue,'cloth')
  round(0,1.807,0,.407,.111,lak,'cloth')
  for(let q of [-1,1])round(q*.573,2.036,0,.19,.682,blue,'cloth',.91,9,q*.74)
 })
 hide('Thread spools',15.839,-9.438);hide('Fabric shelves',15.842,-3.075)

 // South attic. Rolled quilts, stacked travel trunks and an old telescope.
 for(let s of [-1,1])trunk(14.834+s*1.287,1.275,2.349,s>0?green:oak)
 trunk(16.109,3.038,2.347,chestnut)
 put(14.329,7.147,2.592,2.448,3.05,()=>{
  for(let j=0;j<3;j++){
   const a=j*tau/3
   beam([1.111*Math.cos(a),0,1.111*Math.sin(a)],[0,2.083,0],.136,oak)
  }
  round(0,2.077,0,.259,.264,walnut,'wood')
  round(0,2.399,0,.237,2.447,blue,'metal',1.467,14,-1.153)
  for(let i of [-1,0,1]){
   const d=i*1.162
   round(d*.914,2.399+d*.406,0,.307+.055*i,.163,gold,'metal',1,14,-1.153)
  }
  round(1.168,2.917,0,.273,.091,sky,'metal',1,14,-1.153)
 })
 cabinet(7.448,1.097,2.831,2.915,'closet')
 table(14.312,11.674,5.069,1.136,1.146,h=>{
  for(let i=-1;i<=1;i++)basket(1.623*i,h,0,.523)
 })
 plant(7.188,11.427)
 scroll(7.314,12.695,pi)
 hide('Travel trunks',13.372,3.174);hide('Telescope',15.886,9.298)

 // Upstairs reading nook and the moving pendulum in its oak clock case.
 cabinet(-4.469,8.851,3.499,2.744,'books',pi/2)
 plant(-4.423,11.495,.471)
 put(4.394,9.853,1.463,1.261,3.817,()=>{
  box(0,1.796,0,1.349,3.551,1.106,chestnut)
  box(0,1.473,.564,.977,2.067,.128,walnut)
  box(0,3.605,0,1.483,.233,1.213,oak)
  round(0,2.916,.605,.584,.117,gold,'metal',1,24,0,pi/2)
  round(0,2.916,.676,.521,.053,paper,'clay',1,24,0,pi/2)
  for(let i=0;i<12;i++)box(.428*Math.sin(i*pi/6),2.916+.428*Math.cos(i*pi/6),.714,.043,.082,.039,ink,'wood',0,0,-i*pi/6)
  beam([0,2.916,.741],[.225,3.081,.741],.052,ink)
  beam([0,2.916,.741],[-.331,3.109,.741],.047,ink)
 },pi)
 const pendulum=new T.Group(),golden=new T.MeshStandardMaterial({color:gold,roughness:.46,metalness:.49})
 const stem=new T.Mesh(new T.BoxGeometry(.04,1.333,.05),golden)
 const weight=new T.Mesh(new T.SphereGeometry(.159,12,8),golden)
 stem.position.y=-.658;weight.position.y=-1.341
 pendulum.position.set(4.394,2.303,9.076);pendulum.add(stem,weight);group.add(pendulum)
 let time=0
 animated.push(dt=>{time+=dt;pendulum.rotation.z=.214*Math.sin(time*3.087)})
 hide('Grandfather clock',3.035,8.816)
}
