import * as T from 'three'
import {assembly} from './magic.js'
import {rng} from './land.js'

const {sin,cos,PI}=Math
const red=0xd22c35,brass=0xffb525,snow=0xf7f9ff,twig=0x673727,green=0x105845
const colors=[0xff4444,0xffcf5b,0x8cffce,0xffe3a7]
function decorations(halo){
 const root=new T.Group(),body=assembly()
 const radiance=new T.MeshBasicMaterial({vertexColors:true})
 const bulbs=assembly(radiance),lights=[],tints=[]
 const gem=(c,x,y,z,w,h=w,d=w)=>body.add(new T.IcosahedronGeometry(),c,x,y,z,w,h,d)
 function light(c,x,y,z,size){
  bulbs.add(new T.IcosahedronGeometry(),c,x,y,z,size,size,size)
  lights.push(x,y,z);tints.push(...new T.Color(c).toArray())
 }
 function finish(){
  const glow=new T.BufferGeometry()
  glow.setAttribute('position',new T.Float32BufferAttribute(lights,3))
  glow.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  const points=new T.Points(glow,new T.PointsMaterial({map:halo,vertexColors:true,opacity:.85,transparent:true,size:.98,depthWrite:false,blending:T.AdditiveBlending}))
  const sockets=bulbs.done();sockets.castShadow=false
  root.add(body.done(),sockets,points)
  return {root,twinkle(g,phase){
   const lit=(g.mode===0?.48:.94)+.095*sin(phase+g.time*2)
   radiance.color.setScalar(2.3+lit*2.7)
   points.material.opacity=lit
  }}
 }
 return {body,bulbs,light,gem,finish}
}

function evergreen(halo){
 const {body,bulbs,gem,light,finish}=decorations(halo)
 const random=rng(112633)
 body.cylinder(twig,0,.56,0,.48,2.65,.48)
 // Staggered tiers have overlapping, scalloped drifts of snow. All solid
 // details, even the baubles and ribbons, share a single draw call.
 for(let j=0;j<6;j++){
  const w=2.52-.337*j,h=2.86-.19*j,y=1.62+j*1.11
  body.add(new T.ConeGeometry(w,h,19),j%2?green:0x176d52,0,y+h/2,0,1,1,1)
  body.add(new T.ConeGeometry(w*.78,h*.81,19),0xd3e8ef,0,y+h*.65,0,1,1,1)
  const n=26-2*j
  for(let i=0;i<n;i++){
   const a=2*PI*i/n+j*.69,r=w*(.89+.055*random()),x=r*sin(a),z=r*cos(a)
   const dip=.21*cos(a*4)+.093*random()
   body.add(new T.OctahedronGeometry(),i%2?0x206a51:0x1d5842,x,y+dip,z,w*.17,.26,w*.29,.52,a)
   gem(snow,x*.97,y+dip+.17,z*.97,w*.192,.15,w*.24)
   const q=(w+.053)/r
   if(!(i%3)){
    gem(i%2?red:brass,x*q,y+dip-.22,z*q,.157,.186,.157)
    gem(brass,x*q,y+dip-.053,z*q,.052,.082,.052)
   }
   light(colors[(i+j)%4],x*q,y+dip+.033,z*q,.079)
  }
 }
 const star=new T.Shape()
 for(let i=0;i<10;i++){
  const r=i%2?.31:.714
  const x=sin(PI*i/5)*r,y=cos(PI*i/5)*r
  if(i)star.lineTo(x,y);else star.moveTo(x,y)
 }
 star.closePath()
 bulbs.add(new T.ExtrudeGeometry(star,{depth:.095,bevelThickness:.042,bevelSize:.023,bevelSegments:1}),brass,0,9.17,0,1,1,1,0,.62)
 light(0xffe495,0,9.17,0,.182)
 for(let i=0;i<5;i++){
  const a=i*1.26,r=.718,w=.45+random()*.18
  const x=r*sin(a),z=r*cos(a)
  body.box([red,0x2a8478,0x277487,brass,red][i],x,.19,z,w,w*.96,w)
  body.box(snow,x,.19,z,.073,w*.99,w+.01)
  body.box(brass,x,.19,z,w+.01,w,.076)
  for(const s of [-1,1])gem(brass,x+.092*s,w*.5+.232,z,.115,.064,.08)
 }
 const tree=finish()
 tree.root.name='Christmas fir'
 return tree
}

function porch(halo){
 const {body,light,gem,finish}=decorations(halo)
 // The garland follows the two bays of the white pergola.
 for(let i=0;i<=64;i++){
  const u=i/64,x=5.36*(u-.5),y=4.26-.49*Math.abs(sin(2*PI*u))
  gem(i%3?green:0x3b925b,x,y,6.85,.162,.145,.137)
  if(i%2===0)light(colors[(i>>1)%4],x,y-.082,6.989,.056)
  if(i%8===0)gem(red,x,y-.188,6.93,.091,.103,.091)
 }
 for(let i=0;i<36;i++){
  const a=PI*i/18,x=.827*sin(a),y=7+.827*cos(a)
  gem(i%2?green:0x248456,x,y,5.364,.24,.23,.173)
  if(i%3===0)light(brass,x,y,5.559,.066)
  if(i%4===0)gem(red,x+.102,y+.048,5.52,.106)
 }
 for(const s of [-1,1]){
  body.ball(red,s*.221,6.208,5.604,.254,.158,.104,0,0,s*.42)
  body.box(red,s*.159,5.919,5.583,.14,.519,.053,0,0,s*.39)
 }
 gem(brass,0,6.2,5.699,.124)
 for(let s of [-1,1])for(let j=0;j<22;j++){
  const u=j/21
  light(colors[(j+2)%4],s*(3.74-2.52*u),4.13+5.82*u,5.808,.062)
 }
 const house=finish()
 house.root.name='Holly and candlelight'
 return house
}

export function christmas(scene,terrain,trees,halo){
 const fir=evergreen(halo),house=porch(halo)
 // Reuse a harvestable tree, its collision, fall animation and regrowth.
 const tree=trees.find(q=>q.x===-11.4)
 if(tree)tree.root.add(fir.root)
 house.root.position.set(73,terrain.height(73,22),22)
 scene.add(house.root)
 house.root.visible=fir.root.visible=false
 return {tree,house:house.root,fir:fir.root,update(g){
  const winter=g.options.season===2
  if(tree)tree.mesh.visible=!winter
  house.root.visible=fir.root.visible=winter
  if(winter){fir.twinkle(g,0);house.twinkle(g,2.4)}
 }}
}
