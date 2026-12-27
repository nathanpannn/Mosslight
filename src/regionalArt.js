import * as T from 'three'
import {assembly} from './magic.js'
import {rng,bridges} from './land.js'
import {joinery} from './finishes.js'

// Fixed landscape details live outside the loot, path and encounter random streams.
export const overlooks=[
 [0,48,'Sunbell Meadow'],[68,39,'Orchard House'],[-13,101,'Woodland Village'],[-10,-101,'Dreaming Peak']
]
export function regionalArt(scene,g,grains,halo){
 const nodes=[],mat=joinery(grains),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.91})
 const earth=(x,z)=>g.terrain.floor(x,z)
 function add(batch,x,z,min=1,range=36){
  const o=batch.done()
  o.position.set(x,earth(x,z),z);o.visible=false
  nodes.push({o,min,range});scene.add(o)
 }
 function flowers(x,z,k){
  const rand=rng(780+k),a=assembly(paint),b=assembly(mat,'wood')
  const shades=[[0xf4c85c,0xffeed0],[0x9fbced,0xe8b7c0],[0xe37a52,0xf3b652],[0xd9ddff,0xa8cfe4]][k]
  for(let i=0;i<24;i++){
   const u=rand()*1.26-.63,w=rand()*1.05-.525,y=earth(x+u,z+w)-earth(x,z),h=.19+.44*rand()
   a.cylinder(0x537348,u,y+h*.44,w,.023,h,.019)
   a.ball(shades[i%2],u,y+h,w,.072,.052,.076)
   a.ball(0x688142,u+.058,y+h*.44,w,.12,.037,.063,0,0,.55)
   if(i%2===0)b.as('stone').ball(0x968b79,u,y,w,.14,.073,.12)
  }
  add(a,x,z,1,32);add(b,x,z,3,15)
 }
 for(const [k,[x,z]] of overlooks.entries())for(const sign of [-1,1])flowers(x+sign*(k===3?4.8:3.15),z+sign*.8,k)
 // Split chestnut fence at the meadow turn and a woodpile beside the porch.
 for(const [x,z] of [[3.75,44],[79.5,28]]){
  const a=assembly(mat,'wood',true)
  for(let i=0;i<3;i++){
   const y=earth(x,z+i*1.55)-earth(x,z)
   a.box(0x825234,0,.52+y,1.55*i,.15,1.31,.16,0,0,i===2?.12:0)
   if(i<2)for(const h of [.47,.92])a.box(0xbf8855,0,h+y,1.55*i+.74,.11,.15,1.58,i===1&&h>.7?.37:0)
   for(const h of [.47,.92])a.as('brass').ball(0x875529,-.082,h+y,1.55*i,.045,.045,.045)
  }
  add(a,x,z,0,68)
 }
 const barrel=assembly(mat,'wood',true)
 barrel.cylinder(0x925031,0,.65,0,.63,1.31,.5)
 for(const h of [.25,.99,1.24])barrel.as('brass').cylinder(0x654332,0,h,0,.557+.08*h,.067,.557+.08*h)
 barrel.as('water').cylinder(0x548690,0,1.316,0,.55,.014,.55)
 for(let i=0;i<3;i++){
  const u=1.12+i*.61
  barrel.as('stone').cylinder(0xbc5436,u,.236,0,.33,.49,.205)
  for(let j=0;j<6;j++)barrel.as('matte').ball(j%2?0x739437:0x387855,u+.136*Math.cos(j),.6,.136*Math.sin(j),.08,.26,.12,Math.sin(j),0,Math.cos(j))
 }
 add(barrel,65.6,27.4,1,48)
 const laundry=assembly(mat,'wood',true)
 for(const x of [-2,2])laundry.cylinder(0x754224,x,1.27,0,.059,2.7,.084)
 laundry.box(0xa98853,0,2.45,0,4,.022,.022)
 for(const [i,c]of [0xf4ecd5,0x739bb5,0xf8cf83,0xf7faed].entries()){
  const x=i-.015-1.5
  laundry.as('cloth').box(c,x,1.81,0,.87,1.29,.06,0,0,.035*Math.sin(i))
  laundry.as('cloth').box(0x477371,x,1.3,.003,.869,.08,.063)
  for(const d of [-.33,.33])laundry.box(0xcc8f4d,x+d,2.46,0,.058,.159,.09)
 }
 add(laundry,81,20,2,53)
 const ridge=assembly(mat,'stone',true)
 for(let i=0;i<7;i++){
  const x=Math.sin(i*2.76)*.8,z=Math.cos(i)*.72,h=1+.81*Math.cos(i*4.034)
  ridge.as('glaze').add(new T.CylinderGeometry(.001,.225,h,5),i%2?0xcbc2f3:0x8ebada,x,h*.46,z,1,1,1,x*.34,0,z*.25)
 }
 add(ridge,-15,-102,1,61)
 // Stitched banners frame the open village lane.
 for(const side of [-1,1]){
  const a=assembly(mat,'wood',true),color=side<0?0xad4933:0x277474
  a.cylinder(0x795332,0,1.7,0,.067,3.55,.074)
  a.box(0xe6ae65,side*.58,3.18,0,1.36,.077,.08)
  a.as('cloth').box(color,side*.58,2.22,0,.91,1.87,.061)
  for(const z of [-.04,.04]){
   a.as('cloth').box(0xffcb65,side*.58,2.29,z,.52,.52,.014,0,0,.785)
   a.as('cloth').box(color,side*.58,2.29,z*1.3,.31,.31,.014,0,0,.785)
   for(const y of [1.42,3])a.as('cloth').box(0xffd796,side*.58,y,z,.91,.056,.012)
  }
  add(a,-13+side*2.85,98,0,65)
 }
 for(const p of bridges){
  const bank=assembly(mat,'stone',true)
  for(let j=0;j<22;j++){
   const x=Math.sin(j*54)*3.37,z=(j%2?1:-1)*(2.8+j*.14)
   bank.add(new T.DodecahedronGeometry(1,0),j%2?0x789685:0x777164,x,-earth(p.x,p.z)+.02,z,.38,.16,.27,0,j*.34,0)
  }
  add(bank,p.x,p.z,2,33)
 }
 // A few low banks of mist follow the waterline. No light or extra reflection pass.
 const mist=[]
 for(const b of bridges){
  for(let k=0;k<4;k++){
   const m=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,color:0xeedeb1}))
   m.visible=false;m.scale.set(12,1.74,1);scene.add(m)
   mist.push({m,b,k})
  }
 }
 const palette={performance:0,balanced:1,high:2,ultra:3,anime:3}
 const components=nodes.map(({o})=>o)
 return {components,update(){
  const level=palette[g.options.quality],anime=g.options.quality==='anime'
  mat.userData.update(g)
  const haze=level>=2?Math.min(.22,g.wet*.115+(g.mode===1?.096:.027)):0
  for(const {m,b,k} of mist){
   const distance=Math.hypot(g.p.x-b.x,g.p.z-b.z)
   m.visible=haze>.028&&distance<45
   if(!m.visible)continue
   m.position.set(b.x+1.33*Math.sin(g.time*.16+k),.31+.13*Math.sin(k+g.time*.38),b.z+(k%2?1:-1)*(5+Math.floor(k/2)*4))
   m.material.opacity=haze*Math.min(1,(45-distance)/13)
   m.material.color.setHex(g.mode===2?0x879ce7:anime?0xffccaa:0xe3efff)
  }
  paint.color.setHex(anime?0xffe6cb:g.options.season===2?0xadbccc:0xffffff)
  for(const entry of nodes){
   const {o,min,range}=entry,d=o.position.distanceToSquared(g.p),r=range*(level===3?1:.78)+(o.visible?3:0)
   o.visible=level>=min&&d<r*r&&!(o.material===paint&&g.options.season===2)
   if(!o.visible)continue
   if(o.material===paint)o.rotation.z=.03*Math.sin(g.time*1.55+o.position.x)
   if(o.material===paint)o.scale.setScalar(anime?1.17:1)
   o.castShadow=level>=2&&d<24*24
  }
 }}
}
