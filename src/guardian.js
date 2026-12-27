import * as T from 'three'
import {valleyGuide,validTrail} from './valleyGuide.js'
import {rod} from './villageArt.js'
import {assembly} from './magic.js'
import {villageOrigin} from './villageMap.js'
import {distance,falls,rng} from './land.js'
import {whole} from './wildlife.js'

const fresh=()=>({seals:0,bloom:false})
const valid=s=>!!s&&validTrail(s)&&whole(s.seals,127)&&typeof s.bloom==='boolean'&&(!s.bloom||s.seals===127)
export const guardian={key:'guardian',fresh,valid,create(t,s){
 const {v,g}=t
 let crownPoints
 function goals(){
  const q=t.s
  return [
   ['Renew the forest',q.estate.plots.filter(n=>n===1||n===2).length,3,'Plant three flower patches or orchards at home.'],
   ['Wild sanctuary',t.wildlife.count(),4,'Restore four habitats by leaving treats.'],
   ['A happy village',q.neighbours.filter(n=>n.xp>=4).length,3,'Give gifts or help three residents earn four friendship points each.'],
   ['Abundant harvest',q.estate.harvest+q.farmstead.yields,16,'Gather produce in the village or at home.'],
   ['Hidden wonders',t.forest.points()/3,6,'Make discoveries in the village Nature guide.'],
   ['Seasonal celebrations',q.fair.rounds.filter(n=>n>0).length,4,'Finish a village festival in each season.'],
   ['Keeper of the valley',q.events.seen.toString(2).split('1').length-1,8,'Complete all eight returning events.']
  ]
 }
 const trail=valleyGuide(t,s,goals)
 const rank=()=>s.seals.toString(2).split('1').length-1
 const ready=()=>t.s.claimed&&t.age()===4
 function seal(i){
  if(!ready()||!whole(i,6)||s.seals&(1<<i))return false
  const [,n,m]=goals()[i]
  if(n<m)return false
  if(s.trail==='goal'+i)trail.clear()
  s.seals|=1<<i;v.pay(null,{coin:8});t.save();return true
 }
 function blossom(){
  if(!ready()||s.seals!==127||s.bloom||v.zone!=='village'||Math.hypot(v.pos.x,v.pos.z+9)>6)return false
  s.bloom=true;g.seeds=Math.min(99999,(g.seeds||0)+35);g.save();t.save()
  g.cheer=3;g.message('Guardian of the Valley · The Heart Tree blooms',7);return true
 }
 function page(ctx,op,a){
  const {card,primary,row,btn,close}=ctx
  const help=trail.help(ctx,op,a)
  if(help===true)return
  if(op==='seal')seal(+a)
  if(op==='tree'&&t.enter()){v.pos.set(0,0,-5);t.route.arrived();close();return}
  if(op==='bloom'&&blossom()){close();return}
  if(s.bloom&&(op==='view'||op==='postcard')){
   if(v.zone!=='village'&&!t.enter())return
   close();v.pos.set(0,0,-5);t.route.arrived()
   g.blossomView={crownPoints,start:g.time-(op==='postcard'?3:0)}
   if(op==='postcard')g.treePhoto?.()
   return
  }
  const near=v.zone==='village'&&Math.hypot(v.pos.x,v.pos.z+9)<=6
  return card(s.bloom?'Guardian of the Valley':'Prosperity · '+rank()+' / 7',s.bloom?'The Heart Tree will flower forever. The valley is yours to explore.':ready()?'Claim each seal for eight coins. Bring all seven to the Heart Tree.':'Grow the Heart Tree to Ancient Heart first · '+t.score()+' / 90. Earlier work counts.',
   s.bloom?row(ctx.button('seasons:enter:8','Follow the pale roots'),primary('view','Watch the blossom'),btn('postcard','Save tree postcard')):row(s.seals===127&&near?primary('bloom','Bring the blossom home'):primary('tree','Visit Heart Tree')))+
   (!ready()?trail.growth(ctx):'')+goals().map(([name,n,max,hint],i)=>card((s.seals&(1<<i)?'✓ ':'')+name+' · '+Math.min(n,max)+' / '+max,hint,
    row(btn('activity:'+i,'Open activity'),s.seals&(1<<i)?'':btn('pin:'+(s.trail==='goal'+i?'':'goal'+i),s.trail==='goal'+i?'Unpin':'Pin goal'),ready()&&!(s.seals&(1<<i))?primary('seal:'+i,'Claim seal',n<max):''))).join('')+help
 }
 function art(scene){
  const crown=new T.Group(),spray=new T.Group(),flowers=new T.Group(),rand=rng(94)
  scene.add(crown,flowers,spray);crown.position.set(villageOrigin.x,villageOrigin.y,villageOrigin.z-9)
  const a=assembly(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}))
  const bloom=[0xf89eb4,0xffd3d1,0xf9bcbe,0xe97b95,0xfac5ab,0xffe3d3]
  rod(a,0x683d30,[0,4,0],[.4,19,0],1.41,.66)
  for(let j=0;j<23;j++){
   const u=j*2.4,r=12-j*.44,x=Math.sin(u)*r,z=Math.cos(u)*r,y=25-r*.61+rand()*2
   const joint=[x*.55,y-5,z*.42]
   rod(a,0x81503e,[0,y-10,0],joint,.66,.39)
   rod(a,0x875342,joint,[x,y,z],.45,.15)
   for(let k=0;k<17;k++){
    const v=k*2.41,d=rand()*3.35,xx=x+Math.sin(v)*d,zz=z+Math.cos(v)*d,yy=y+rand()*1.4-d*.49
    const w=.83+rand()*1.03
    a.add(new T.DodecahedronGeometry(),k%9?bloom[Math.floor(rand()*6)]:0xa1435e,xx,yy,zz,w,w*.72,w*.87,v,d,.08)
    for(let l=0;l<3;l++)a.add(new T.IcosahedronGeometry(),bloom[(l+k)%6],xx+Math.cos(l*2.1)*w,yy-.36,zz+Math.sin(l*2.1)*w,.47,.41,.5)
   }
  }
  const blossomMesh=a.done()
  crownPoints=blossomMesh.geometry.attributes.position
  crown.add(blossomMesh)
  for(let i=0;i<7;i++){
   const b=assembly()
   for(let j=0;j<44;j++){
    const z=61+rand()*36,x=-8-5*(z-60)/36+(j%2?1:-1)*(1.91+rand()*4.4)
    b.add(new T.IcosahedronGeometry(),j%3?0xffaac7:0xffe89c,x,g.terrain.floor(x,z)+.32,z,.17,.23,.17)
   }
   flowers.add(b.done())
  }
  const geom=new T.SphereGeometry(.11,6,4),mat=new T.MeshBasicMaterial({color:0xffecc1})
  for(let j=0;j<32;j++)spray.add(new T.Mesh(geom,mat))
  return ()=>{
   crown.visible=s.bloom
   const n=rank();flowers.visible=n>0&&distance(g.p,villageOrigin)<96
   flowers.children.forEach((o,j)=>o.visible=j<n)
   const p=distance(g.p,falls)<42?falls:villageOrigin
   spray.visible=n>1&&distance(g.p,p)<50
   if(spray.visible)spray.children.forEach((o,j)=>{
    const u=g.time*.64+j*2.41
    o.position.set(p.x+Math.sin(u)*(4+j%7),p===falls?1+(u*3%9):12+(u%11),p.z+Math.cos(u)*6-(p===falls?0:9))
   })
  }
 }
 return {id:'guardian',label:'Guardian',...trail,rank,goals,seal,blossom,page,art}
}}
