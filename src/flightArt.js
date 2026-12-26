import * as T from 'three'
import {drawing} from './figureArt.js'
import {sides} from './portraits.js'
const {sin,cos,PI}=Math
const white=0xf1fcf9,sea=0x3ca999,tip=0x77d6b4,ink=0x283043

// Long primaries and two rows of overlapping coverts. Keep each wing
// pivot at the shoulder so that the hero and Howl can flap separately.
let plumes
export function wings(){
 if(!plumes){
  const pair=new T.Group()
  for(const s of sides){
   const a=drawing()
   a.sweep(0x1d2640,[[s*.11,0,0,.161],[s*.83,.753,-.07,.314],[s*1.674,1.139,-.129,.312],
    [s*2.37,1.074,-.162,.201],[s*3.247,.72,-.229,.003]],.52,14,27)
   for(let row=0;row<3;row++)for(let j=0;j<16;j++){
    const f=j/15,x=.194+f*2.137,y=.015+sin(2.139*f)*1.142,z=.099*row-.11-f*.109
    const l=(1-.291*row)*(.613+f*.567),k=.173+f*.99
    const col=[0x1b233e,0x293654,0x364666][row]
    a.sweep(j%3===1?col+0x040508:col,[[s*x,y,z,.082],[s*(x+l*.32*k),y-l*.231+.12*row,z+.012,.159],
     [s*(x+l*.644*k),y-l*.537+.081*row,z+.056,.112],[s*(x+l*k),y-l*.849+.103*row,z+.074,.002]],.28,7,9)
   }
   pair.add(a.mesh(s<0?'Left wing':'Right wing'))
  }
  plumes=pair
 }
 return plumes.clone()
}

function dragonHead(){
 const a=drawing()
 const rows=[[-.75,.51,.48,.06],[-.34,.719,.711,.103],[.181,.757,.68,.044],[.548,.697,.591,-.034],
  [.814,.582,.479,-.084],[1.01,.424,.342,-.134],[1.426,.346,.271,-.212],
  [1.81,.32,.27,-.182],[2.031,.243,.195,-.171],[2.134,.019,.021,-.138]]
 a.patch(36,rows.length-1,white,(u,v,i,j)=>{
  const [z,w,h,y]=rows[j],t=u*PI*2
  return [w*sin(t),y+cos(t)*h,z,.839+.16*cos(t)]
 },true)
 a.oval(0x908b9c,0,-.051,1.998,.284,.147,.149,0,0,20)
 for(const s of sides){
  a.oval(ink,s*.135,-.058,2.121,.059,.032,.018,-.246*s)
  a.sweep(ink,[[.203*s,-.29,2.043,.011],[.33*s,-.311,1.791,.014],[.344*s,-.335,1.409,.012],
   [.433*s,-.291,.983,.009],[.571*s,-.264,.821,.002]])
  // Slanted eyes cut around the cheek, with a dark brow and two glints.
  const yaw=s*.82
  const eye=(c,x,depth,w,h,z,y=0)=>a.oval(c,.513*s+x*cos(yaw)+z*sin(yaw),.144+y,
   .787+z*cos(yaw)-x*sin(yaw),w,h,depth,s*.347,0,18,yaw)
  eye(ink,0,.093,.249,.112,.008);eye(white,0,.084,.226,.089,.024)
  eye(0x124544,-s*.017,.055,.085,.099,.075);eye(0x142536,-s*.017,.051,.056,.083,.09)
  eye(white,-.041,.016,.019,.024,.14,.047)
  a.sweep(0x345969,[[s*.338,.054,.981,.017],[s*.502,.224,.877,.034],
   [s*.64,.318,.682,.049],[s*.79,.411,.428,.002]],.6)
  for(let j=0;j<4;j++)a.sweep(white,[[s*.569,.22-j*.094,.463,.141],
   [s*.778,.195-j*.123,.377,.121],[s*(1.075-j*.044),.33-j*.184,.115,.003]],.8)
  a.sweep(white,[[s*.46,.484,-.043,.201],[s*.824,.828,-.194,.215],[s*1.138,1.42,-.497,.005]],.56,13)
  a.sweep(0xc58c90,[[s*.656,.65,-.011,.021],[s*.832,.856,-.061,.109],[s*1.11,1.364,-.454,.003]],.37)
  a.sweep(0xf7d49b,[[.314*s,.515,-.06,.069],[.426*s,.866,-.408,.077],[.57*s,1.271,-.697,.053],
   [.755*s,1.909,-1.16,.003]],1,11)
  a.sweep(white,[[.285*s,-.114,1.786,.047],[1.308*s,-.218,1.593,.044],[2.39*s,.37,.198,.036],
   [2.401*s,.414,-1.843,.026],[1.342*s,.264,-3.29,.019],[1.439*s,.812,-4.893,.001]],1,8,56,[0,1,0])
  for(let j=0;j<6;j++){
   const x=s*(.083+j*.111)
   a.sweep(j%2?sea:tip,[[x,.539-.068*j,.31,.115],[x,.845-.09*j,-.33,.188],
    [x*1.22,1.046-.13*j,-.842,.134],[x*1.56,1.086-.172*j,-1.39,.002]],.94,9,13,[0,1,0])
  }
 }
 return a.mesh('River dragon')
}
function claw(s){
 const a=drawing()
 a.sweep(white,[[s*.38,-.193,0,.19],[s*.8,-.522,-.184,.199],[s*.872,-.938,.072,.097]],1,11)
 a.sweep(0xeaba84,[[s*.872,-.893,.052,.119],[s*.879,-1.152,.157,.128],[s*.889,-1.226,.258,.104]])
 for(let i=-1;i<=1;i++){
  const x=s*.892+i*.089
  a.sweep(0xe4ab72,[[x,-1.171,.202,.061],[x+i*.045,-1.215,.361,.062],[x+i*.075,-1.297,.471,.044]])
  a.sweep(ink,[[x+i*.075,-1.298,.471,.045],[x+i*.074,-1.338,.499,.031],[x+i*.065,-1.411,.512,.002]])
 }
 return a.mesh('Claw')
}
export function dragon(){
 const root=new T.Group(),head=dragonHead(),body=drawing(),legs=[]
 root.add(head)
 const radius=v=>.699*(1-.97*Math.pow(v,2.36))
 const spine=v=>3.57-v*14.12
 body.patch(26,76,u=>cos(PI*2*u)<-.53?0xb3c8ca:white,(u,v)=>{
  const angle=u*PI*2,r=radius(v)
  return [sin(angle)*r,cos(angle)*r,spine(v)]
 },true)
 for(let j=0;j<42;j++){
  const v=j/42,z=spine(v),r=radius(v)
  for(const s of sides){
   const x=s*r*.12
   body.sweep(j%3===0?tip:sea,[[x,r*.72,z,r*.25],[x,r*1.154,z-.239,r*.29],
    [x*2,r*1.335,z-.502,r*.168],[x*3,r*1.174+.06*sin(j),z-.97,.001]],1.08,7,8,[0,1,0])
  }
 }
 for(const z of [2.04,-4.21])for(const s of sides){
  const leg=claw(s);leg.position.z=z;legs.push(leg);root.add(leg)
 }
 const mesh=body.mesh('Flowing mane'),geo=mesh.geometry
 root.add(mesh)
 const p=geo.attributes.position,base=p.array.slice()
 geo.computeBoundingSphere();geo.boundingSphere.radius+=2.42
 p.setUsage(T.DynamicDrawUsage)
 // Seam duplicates share a wave. Retain double precision until setXY
 // writes the final vertex so even the smallest whiskers follow the old pose.
 const groups=new (p.count>65535?Uint32Array:Uint16Array)(p.count)
 const depth=[]
 {
  const ids=new Map()
  for(let i=0;i<p.count;i++){
   const z=base[3*i+2]
   if(!ids.has(z)){ids.set(z,depth.length);depth.push(z)}
   groups[i]=ids.get(z)
  }
 }
 const xs=new Float64Array(depth.length),ys=new Float64Array(depth.length)
 // Displace a continuous surface. The amplitude approaches zero at the
 // rider's seat. Feet and head sample the same wave as the spine.
 function swim(t){
  const wave=z=>sin(2.36*t+.54*z)*Math.min(1.72,.029*z*z)
  const bob=z=>-.733+cos(2.56*t+.687*z)*Math.min(.94,.022*z*z)
  for(let j=0;j<depth.length;j++){
   xs[j]=wave(depth[j]);ys[j]=bob(depth[j])
  }
  for(let i=0;i<p.count;i++){
   const j=groups[i]
   p.setXY(i,base[3*i]+xs[j],base[3*i+1]+ys[j])
  }
  p.needsUpdate=true
  head.position.set(wave(3.57),bob(3.57),3.57)
  head.rotation.set(.051*sin(t*2.56),.103*cos(t*2.36),.056*sin(t*2.36))
  for(const {position:q} of legs){q.x=wave(q.z);q.y=bob(q.z)}
 }
 swim(0)
 return {root,swim}
}
