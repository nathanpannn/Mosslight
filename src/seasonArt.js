import * as T from 'three'
import {figure} from './visitors.js'
import {rng,distance} from './land.js'
import {assembly} from './magic.js'
import {rod} from './villageArt.js'
import {villageOrigin} from './villageMap.js'
import {lots} from './lots.js'
import {stones} from './seasonsChapter.js'

const oak=0x754335,bark=0x4f3530,gold=0xffc670,cream=0xffe8b3,mint=0x8af1c8
const palette=[
 [0x8cb983,0xbde8df,0xffb1be],[0x80ac62,0x92d7db,0xfede6e],[0x9e6049,0xfcbe78,0xf67b37],
 [0x99c4dc,0x607faa,0xe1ffff],[0x767d60,0x81adad,0xe9ad63],[0x31405c,0x243049,0x8beddd],
 [0xdfb570,0x9bdbe2,0xff835b],[0x9e7541,0xb6dee9,0x9fdf74],[0x644439,0x253b40,0xffcd7e]
]
const leaf=(a,c,x,y,z,w,h,d,r=0)=>a.add(new T.DodecahedronGeometry(),c,x,y,z,w,h,d,0,r,0)
function lamp(a,x,y,z,c){
 a.cylinder(bark,x,y,z,.086,1.84,.086)
 a.cylinder(c,x,y+.89,z,.25,.59,.25)
 for(const d of [-1,1])a.cylinder(oak,x,y+.89+d*.31,z,.29,.08,.29)
 a.add(new T.ConeGeometry(.47,.34,6),bark,x,y+1.39,z,1,1,1)
}
function arch(a,x,z,sz=1){
 for(const sign of [-1,1]){
  let prev=[x+sign*2.9*sz,0,z]
  for(let j=1;j<=9;j++){
   const u=j*.171,p=[x+sign*2.9*Math.cos(u)*sz,4.53*Math.sin(u)*sz,z]
   rod(a,oak,prev,p,.18*sz);prev=p
   for(let k=0;k<4;k++)leaf(a,[0x549554,0x91c65e,cream,0xffaf96][k],p[0]+Math.cos(k*2.3)*.25*sz,p[1]+Math.sin(k*2.3)*.32*sz,z+k*.08,.27*sz,.29*sz,.23*sz,u)
  }
  lamp(a,x+sign*2.52*sz,1,z,cream)
 }
}
function wagon(a,x,z){
 a.box(0xa63e32,x,1.38,z,4.3,2.14,2.08)
 a.box(0x344343,x,2.58,z,4.6,.29,2.44)
 for(let j=-1;j<2;j++){
  a.box(oak,x+j*1.36,1.76,z+1.08,1.16,1.21,.17)
  a.box(gold,x+j*1.36,1.78,z+1.15,.94,.92,.11)
  a.box(oak,x+j*1.36,1.78,z+1.24,.08,.93,.09)
 }
 for(const k of [-1,1])a.cylinder(bark,x+k*1.42,.38,z+1,.47,.33,.47,Math.PI/2)
}
function scenery(i,mat){
 const [floor,sky,accent]=palette[i],a=assembly(mat),random=rng(736+i)
 const sea=i===6,cave=i===5,bridge=i===7
 a.cylinder(sea?0x40b2bb:bridge?0x528575:floor,0,-1.07,0,40,.6,40)
 a.cylinder(floor,0,-.48,0,7.55,.95,7.55)
 // Soft banks of small facets and a contrasting inlaid trail keep the
 // route readable from overhead at phone widths.
 if(bridge){
  a.cylinder(0x805638,0,.014,0,6.46,.058,6.46)
  for(let k=-13;k<=13;k++){
   const z=.46*k
   a.box(k%3?0xb38156:0xc5905f,0,.053,z,2*Math.sqrt(40-z*z),.047,.44)
  }
 }
 for(let j=0;j<145;j++){
  const u=j*2.4,r=1+random()*5.9,x=Math.cos(u)*r,z=Math.sin(u)*r
  const shade=new T.Color(floor).multiplyScalar(.83+random()*.43)
  leaf(a,shade,x,.01,z,.26+random()*.41,.014,.19,u)
  if(!bridge&&j<74&&r>4.8){
   const c=i===3?cream:i===5?mint:i===2?gold:accent
   leaf(a,c,x,.17,z,.16,.22,.12,u)
   for(let d=0;d<3;d++)leaf(a,c,x+.125*Math.sin(d*2),.29,z+.12*Math.cos(d*2),.11,.09,.11)
  }
 }
 if(i===3)for(let j=0;j<9;j++){
  const u=j*.76
  rod(a,0xd6faff,[Math.cos(u)*1.3,.02,Math.sin(u)*1.3],[Math.cos(u+.24)*6.1,.033,Math.sin(u+.24)*6.1],.035,.002)
 }
 if(i===8)for(let j=0;j<4;j++){
  a.add(new T.TorusGeometry(.91,.081,6,32),gold,(j-1.5)*1.78,2.61,-4.91,1,1,1)
  rod(a,gold,[(j-1.5)*1.78,3.52,-4.91],[(j-1.5)*1.78,6,-4.91],.045)
 }
 if(i===2||i===4||i===6)for(const side of [-1,1])for(let j=0;j<5;j++){
  const x=side*(3+j*.92),z=3.8-j*.72
  leaf(a,0x694836,x,.069,z,.48,.08,.36)
  leaf(a,sea?cream:0xe7b673,x,.099,z,.41,.079,.28)
 }
 if(i===6)for(let j=0;j<22;j++){
  const u=j*.8
  a.add(new T.TorusGeometry(.94,.037,4,18,3.9),0xb5ffff,Math.sin(u)*10,-.69,Math.cos(u)*10,1,1,1,Math.PI/2,0,u)
 }
 for(let k=0;k<46;k++){
  const u=k*2.4,r=8+random()*9,x=r*Math.cos(u),z=r*Math.sin(u)
  if(z>5&&Math.abs(x)<9)continue
  const h=2.45+random()*4.6
  if(sea){
   leaf(a,0x9a7358,x,-.55,z,1.11,1.03,1.55,u)
   if(k%6===0){leaf(a,oak,x,.04,z,1.36,.4,.62);rod(a,bark,[x,0,z],[x,2.62,z]);a.add(new T.ConeGeometry(1,2,3),cream,x+.26,1.55,z,.64,1,.18)}
  }else if(cave){
   leaf(a,0x425173,x,h*.27,z,2.56,h,2.11,u)
   a.cylinder(cream,x,h*.18,z+1.88,.145,h*.55,.145)
   leaf(a,k%2?mint:0x90ccfa,x,h*.48,z+1.88,.83,.39,.73,u)
  }else{
   rod(a,bark,[x,-1,z],[x+.5,h,z],.5,.27)
   for(let m=0;m<4;m++)leaf(a,m===1?accent:i===8?0x286760:i===3?0xb0cee7:i===2?0x9b4126:0x49754e,x+Math.cos(2*m),h+.9*Math.sin(m*4),z+Math.sin(m*2),2.11,1.46,2.1,u)
  }
 }
 if(i===4){
  for(let k=-13;k<=13;k++)a.box(oak,k,.025,-6.32,.41,.13,2.34)
  for(const z of [-5.51,-7.1])a.box(0x69797a,0,.14,z,26,.14,.11)
  for(let k=0;k<8;k++)a.box(oak,-3.2+k*.41,.037,3-k*.6,1.64,.11,.28,0,-.58)
 }else if(i===6){
  a.cylinder(cream,5,2.3,-6,.92,4.8,.92)
  for(let k=0;k<3;k++)a.cylinder(0xd24d31,5,1+k*1.5,-6,.95,.54,.95)
  a.cylinder(0xffd772,5,4.96,-6,.74,.95,.74)
  a.add(new T.ConeGeometry(1.26,1.32,8),bark,5,5.88,-6,1,1,1)
  for(let j=0;j<11;j++)leaf(a,0x725246,-5+2*Math.cos(.314*j),2.68*Math.sin(.314*j),-5,.8,.82,1.45)
  for(const x of [-2,2])a.cylinder(0x51bdc2,x,.024,2.1,1,.05,1)
 }else if(i===8||i===0){
  rod(a,bark,[0,0,-6],[.3,9,-7],1.91,1.08)
  for(let j=0;j<16;j++){
   const v=j*2.41,x=Math.cos(v)*6,z=-3+Math.sin(v)*4
   rod(a,j%3?oak:cream,[0,.69,-6],[x,.023,z],.39,.04)
  }
 }
 for(let j=0;j<144;j++){
  const u=j*2.4,r=6.4+random(),x=Math.sin(u)*r,z=Math.cos(u)*r
  leaf(a,j%4?floor:accent,x,.06,z,.26,.08+random()*.37,.3,u)
 }
 for(const sign of [-1,1]){
  lamp(a,sign*5.44,1,-2.6,accent)
  if(i===0||i===5)rod(a,0x70574d,[sign*4.4,.04,.58],[0,.04,-4.21],.17)
  if(i===1||bridge){
   for(let j=0;j<18;j++)a.box(j%2?0xc48b52:0xbe7c45,sign*(4.3-j*.25),.041,.52-j*.277,1.53,.094,.24,0,sign*.735)
   for(const d of [-1,1])rod(a,cream,[sign*(4.32+.56*d),.68,.52-d*.49],[sign*.56*d,.68,-4.21-d*.49],.04)
  }
 }
 for(const [k,q] of stones.entries()){
  const {x,z}=q
  a.cylinder(oak,x,.025,z,1.08,.09,1.08)
  a.cylinder(cream,x,.085,z,.83,.056,.83)
  if(i===1||bridge){
   a.cylinder(oak,x,1.37,z,.092,2.65,.092)
   if(bridge)a.box(0xe65933,x+.4,2.39,z,.83,.61,.05)
  }else if(i===2||i===4){
   a.box(oak,x,1.34,z,1.65,2.49,.24)
   a.cylinder(gold,x,1.62,z+.17,.75,.14,.75,Math.PI/2)
   if(i===4){a.box(bark,x,1.81,z+.28,.062,.48,.1);a.box(bark,x+.19,1.6,z+.28,.48,.08,.13)}
   else for(let m=-k-1;m<=k+1;m++)a.add(new T.OctahedronGeometry(),[0xb76517,0xcf3730,0xfff183][k],x+.15*Math.sin(m*.62),1.48+.21*Math.cos(m*.62),z+.27,.145,.44,.07,0,0,-m*.62)
  }else if(i===3){
   for(const side of [-1,1])a.box(bark,x+side*.67,1.24,z,.16,2.39,.16)
   a.box(oak,x,2.46,z,1.74,.17,.26)
   a.add(new T.CylinderGeometry(.32,.54,.9,12),gold,x,1.73,z,1,1,1)
   a.ball(oak,x,1.22,z,.125,.2,.125)
  }else if(i===6){
   for(let j=0;j<15;j++)leaf(a,cream,x+Math.sin(j*.7)*j*.045,.15,z+Math.cos(j*.7)*j*.045,.14,.07,.17)
  }else if(i!==8)leaf(a,cave?mint:accent,x,.48,z,.68,.58,.65,k)
 }
 return a.done()
}

// Build only the current diorama. Returning to a room reconstructs it from
// its saved checkpoint, keeping mobile geometry usage bounded.
export function seasonRoom(g){
 const world=new T.Scene(),t=g.village,h=t.sanctuaries,s=t.s.sanctuaries
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87})
 const sun=new T.DirectionalLight(0xffe4b7,2.11),sky=new T.HemisphereLight(0xfff7e1,0xf4ae96,1.52)
 sun.position.set(-5,12,6);world.add(sky,sun)
 const audience=new Map()
 const water=new T.MeshBasicMaterial({color:0x72eee1})
 const streams=[-1,1].map(d=>{
  const channel=assembly(water)
  rod(channel,cream,[d*4.4,.06,.58],[0,.06,-4.21],.178)
  const mesh=channel.done();world.add(mesh);return mesh
 })
 const trail=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),42)
 const dummy=new T.Object3D()
 trail.frustumCulled=false;world.add(trail)
 const rings=stones.map(({x,z})=>{
  const ring=new T.Mesh(new T.TorusGeometry(1.03,.063,6,32),new T.MeshBasicMaterial())
  ring.position.set(x,.18,z);ring.rotation.x=Math.PI/2;world.add(ring);return ring
 })
 const silks=stones.map(({x,z})=>{
  const a=assembly(mat)
  a.box(0xf56539,.4,0,0,.93,.09,.42)
  a.add(new T.ConeGeometry(.49,.67,4),gold,1,0,0,1,1,1,0,0,-Math.PI/2)
  const arrow=a.done();arrow.position.set(x,2.52,z);world.add(arrow);return arrow
 })
 const panels=palette.slice(0,4).map(([,,c],j)=>{
  const p=new T.Mesh(new T.OctahedronGeometry(.74),new T.MeshBasicMaterial({color:c}))
  p.position.set((j-1.5)*1.78,2.61,-4.76);world.add(p);return p
 })
 const train=assembly(mat);wagon(train,0,0)
 const car=train.done();world.add(car)
 const b=assembly(mat);arch(b,0,-2.81)
 const gate=b.done();world.add(gate)
 const cloth=assembly(mat)
 for(let j=0;j<16;j++)cloth.box(j%2===Math.floor(j/4)%2?0xf1886a:cream,2+(j%4)*.49,.07,-2+Math.floor(j/4)*.49,.5,.065,.5)
 cloth.box(oak,2,.37,-2,.73,.59,.6)
 const picnic=cloth.done();world.add(picnic)
 let last=-1,base
 function update(dt,camera){
  const i=h.index,p=g.valley.pos,k=Math.max(1,.85/camera.aspect),tim=g.time
  if(i!==last){
   if(base){world.remove(base);base.geometry.dispose()}
   last=i
   base=scenery(i,mat);world.add(base)
   world.background=new T.Color(palette[i][1]);world.fog=new T.Fog(world.background,15*k,34*k)
   sky.color.setHex(i===5||i===8?0x99d5ed:0xfff8e3)
  }
  const beat=Math.sin(tim*4)
  if(i===8&&h.ceremony>0){
   let n=0
   for(const home of t.homes()){
    const id=home.guest
    if(t.social.away(id))continue
    if(!audience.has(id)){
     const model=figure(id,id===3&&g.valley.steps[3]>=5);world.add(model);audience.set(id,model)
    }
    const o=audience.get(id),sign=n%2?1:-1
    o.position.set(sign*(1.49+Math.floor(n/2)*.69),.11,-1.37+Math.floor(n/2)*1.48)
    o.rotation.y=-sign*.78;o.userData.pose(tim,false,true,true);n++
   }
  }
  for(const [id,guest] of audience)guest.visible=i===8&&h.ceremony>0&&!t.social.away(id)&&t.neighbours.home(id)>=0
  for(let j=0;j<2;j++)streams[j].visible=(i===0||i===5)&&s.at[i]>=(i===0?j+1:2-j)
  // Pollen, flecks of ice and light reflected by the shutters share a
  // single draw and never consume any gameplay random numbers.
  const active=i===8?s.receipt:s.at[i]>0
  trail.count=g.options.quality==='performance'?17:42
  trail.material.color.setHex(i===5?mint:i===6?0xd2ffff:palette[i][2])
  for(let j=0;j<trail.count;j++){
   const v=j*2.399,u=(tim*.21+j*.347)%1,r=2.25+3.41*Math.sin(j*.56)
   const d=(active?.06:.042)*Math.sin(Math.PI*u)
   if(i===1&&active){
    const x=u*8.62-4.31
    dummy.position.set(x,2.43+.26*Math.sin(v),Math.abs(x)*1.11-4.32+.2*Math.cos(v))
   }else if(i===2&&active)dummy.position.set((j%2?1:-1)*4.21*(1-u),1.59+.036*Math.sin(v),.55-u*4.77)
   else dummy.position.set(Math.sin(v+tim*.08)*r,i===3?5-u*5:u*4.2,Math.cos(v+tim*.08)*r)
   dummy.rotation.set(v,tim+v,v);dummy.scale.set(d,d*1.5,d)
   dummy.updateMatrix();trail.setMatrixAt(j,dummy.matrix)
  }
  trail.instanceMatrix.needsUpdate=true
  for(let j=0;j<3;j++){
   const lit=h.signal===j,ring=rings[j]
   ring.visible=i!==8&&(i!==0||j!==1)
   ring.material.color.setHex(lit?0xfff577:h.complete(i)?mint:0xc7dacd)
   ring.scale.setScalar(lit?1.24+.16*beat:1)
   const arrow=silks[j];arrow.visible=i===1;arrow.rotation.y=(1-s.vanes[j])*(Math.PI/2);arrow.rotation.x=.14*beat
  }
  panels.forEach((o,j)=>{
   o.visible=i===8;o.rotation.y=tim*.6+j;o.position.y=2.61+.11*Math.sin(tim+j)
   o.material.color.setHex(s.panels&1<<j?palette[j][2]:0x927866)
  })
  gate.visible=i===8&&s.receipt
  gate.scale.y=h.ceremony>0?Math.max(.02,Math.min(1,(10-h.ceremony)/3)):1
  car.visible=i===4;car.position.set(h.ride>0?(5-h.ride)*3.76-7.9:-4.72,.11,-6.31)
  picnic.visible=i===7&&(h.complete(i)||!!(s.panels&2))
  const zoom=h.ride>0||h.ceremony>0
  const x=zoom?0:p.x*.58,z=zoom?-4:p.z*.66
  camera.position.set(x,(zoom?5.2:i===6?10.33:8.63)*k,z+(zoom?10.1:i===6?11.74:9.6)*k)
  camera.lookAt(x,zoom?1.74:.71,z-.88);camera.updateMatrixWorld();g.arm=13
 }
 return {world,update}
}

export function chapterLandscape(scene,t,h){
 const {g}=t,s=t.s.sanctuaries,origin=villageOrigin
 const mat=new T.MeshStandardMaterial({vertexColors:true}),light=new T.MeshBasicMaterial({vertexColors:true})
 const items=[]
 function place(q,draw,show=()=>true,glow=false){
  const a=assembly(glow?light:mat);draw(a)
  const o=a.done();scene.add(o);o.position.copy(q);items.push([o,show])
 }
 function entrance(a,i){
  lamp(a,1.32,1.01,0,palette[i][2])
  for(let j=0;j<7;j++){
   const x=Math.sin(j*2.4),z=Math.cos(j*2.4)
   if(i===4)a.box(oak,0,.06,-2.4+j*.69,1.49,.12,.2)
   if(i===5){a.cylinder(cream,x,.28,z,.084,.52,.084);leaf(a,mint,x,.53,z,.32,.27,.3)}
   if(i===6)leaf(a,cream,x,.15,z,.21,.14,.34,j)
   if(i===7)a.cylinder(gold,x+1.31,2.01+.21*z,z,.06,.63,.06)
  }
 }
 h.entrances.forEach((p,j)=>place(p,a=>entrance(a,j+4)))
 place(h.orchard,a=>entrance(a,4),()=>h.complete(4))
 place(h.meadow,a=>{for(let j=0;j<38;j++)leaf(a,mint,Math.cos(j*.63),j*.132,Math.sin(j*.63),.13,.16,.07)},()=>s.panels&2||h.complete(7),true)
 place(h.bank,a=>{for(let j=0;j<18;j++)leaf(a,0x60c3cd,j*.26,.059,Math.sin(j*.31),.43,.09,.48)},()=>s.panels&1)
 place(h.bank,a=>{for(let j=0;j<12;j++)leaf(a,j%2?0xe9cdff:0xffe3cc,j*.37,.42,Math.sin(j*.48)-.64,.23,.38,.22)},()=>s.flowers)
 place(origin,a=>{
  for(let i=0;i<14;i++)leaf(a,cream,Math.sin(i*.73)*.69,.071,-9+i*.38,.14,.084,.41,i)
 },()=>t.s.guardian.bloom,true)
 place(origin,a=>arch(a,0,5,1.06),()=>s.receipt)
 for(const l of lots)if(!l.stream)place({x:origin.x+l.x,y:origin.y,z:origin.z+l.z},a=>{
  for(const d of [-1,1])for(let j=0;j<3;j++)leaf(a,gold,d*(.92+j*.18),1.71+.19*(j%2),1.97,.089,.17,.075,j)
 },()=>s.panels&4&&g.mode!==0&&t.s.plots[l.i]?.kind==='home',true)
 place(h.entrances[0],a=>lamp(a,-1.44,1,0,0xcaffff),()=>s.panels&8,true)
 const x=22,z=40
 place({x,z,y:g.terrain.floor(x,z)},a=>{
  for(let j=0;j<18;j++)leaf(a,0x7b9bbc,Math.sin(j*.8)*.38,.084,j*.21,.11,.06,.18,j)
 },()=>s.panels&8&&g.options.season===2)
 return ()=>{for(const [o,show] of items)o.visible=!!show()&&distance(o.position,g.p)<68}
}
