import {Vector3} from 'three'
import {distance} from './land.js'

export const albumKey='mosslight.album.v1'
export const seasons=['Autumn','Summer','Winter','Spring']
export const chapters=[
 [['finch','Little goldfinch','Look along the path ahead in Sunbell Meadow before nightfall.'],
  ['mill','Turning sails','Follow the western road to Clover Mill and look up.']],
 [['wings','Paper wings','Find a butterfly by the meadow crystals on a dry morning.'],
  ['friends','Garden friends','Frame Blue or White at Orchard House. Show companions in Stories if hidden.']],
 [['fir','Under the star','Look west from Sunbell Meadow. Regrow the tree if you chopped it down.'],
  ['giant','A quiet mountain','Follow Acorn Pass up to the giant at Dreaming Peak.']],
 [['portrait','Blossom portrait','Include Totoro in the frame. Turn around to show off your outfit.'],
  ['gate','Petal path','Head northwest to Blossom Gate in Petal Grove.']]
].map((entries,i)=>[...entries,['house','Orchard House','Cross the bridge east of the meadow and face the front porch.']].map(([subject,title,tip])=>({id:i+'-'+subject,season:i,subject,title,tip})))
const ids=new Set(chapters.flat().map(c=>c.id))
export const prizes=[
 {count:4,id:'finch',name:'Goldfinch beret',where:'Barber → Wardrobe'},
 {count:8,id:'chimes',name:'Glass wind chimes',where:'Orchard House porch'},
 {count:12,id:'starcap',name:'Starlight cap',where:'Barber → Wardrobe'}
]
// The twelve small JPEGs have a fixed budget. Only self-contained camera
// images may be displayed after a transfer, never external URLs or markup.
export function validAlbum(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>ids.size)return false
 return Object.entries(raw).every(([key,v])=>ids.has(key)&&typeof v==='string'&&v.length<55000&&
  v.startsWith('data:image/jpeg;base64,/9j/')&&v.length>100&&/^[A-Za-z0-9+/]+={0,2}$/.test(v.slice(23)))
}
export function makeAlbum(g,store){
 let photos={}
 try{const data=JSON.parse(store?.getItem(albumKey));if(validAlbum(data))photos=data}catch{}
 const album={photos,get count(){return Object.keys(photos).length},persisted:!!store}
 function unlock(){
  for(const p of prizes)if(album.count>=p.count&&p.id!=='chimes'&&!g.wardrobe.owned.includes(p.id)){
   g.wardrobe.owned.push(p.id);g.save()
  }
 }
 album.keep=(id,data)=>{
  if(!validAlbum({[id]:data}))throw Error('Could not save this picture. Try again.')
  const before=album.count
  photos[id]=data
  try{
   const text=JSON.stringify(photos)
   store?.setItem(albumKey,text)
   album.persisted=store?.getItem(albumKey)===text
  }catch{album.persisted=false}
  unlock()
  return prizes.find(p=>before<p.count&&p.count<=album.count)
 }
 unlock()
 return g.album=album
}

// Landmark heights are local to their actual ground. Check moving targets
// against the camera, season, terrain and nearby obstructions at shutter time.
export function viewfinder(g,camera,life,holiday,magic,party,hero){
 const screen=new Vector3(),pt=new Vector3(),actor=new Vector3()
 const t=g.terrain
 function subject(key){
  const site=(x,z,h,range,size)=>({x,y:t.height(x,z)+h,z,range,size})
  const follow=(o,h,range,size)=>({x:o.position.x,y:o.position.y+h,z:o.position.z,range,size})
  switch(key){
   case 'house':return {...site(73,22,5.7,40,5),z:27}
   case 'gate':return site(-86,-70,4.3,36,4)
   case 'mill':return site(-34,-7,10,45,4)
   case 'giant':return {x:-10,y:64,z:-111,range:39,size:6}
   case 'portrait':return hero.root.visible?follow(hero.root,1.56,24,1):'Show Totoro to take your portrait'
   case 'fir':return holiday.tree&&!holiday.tree.felled?site(-11.4,44.1,5.4,31,2.6):'Regrow the fir west of Sunbell Meadow'
   case 'finch':return life.birds[0].root.visible?follow(life.birds[0].root,.25,17,.21):
    g.mode===2?'Look for the bird in daylight':site(-2.28,42.25,.25,17,.21)
   case 'wings':return g.mode===2||g.rain>=.58?'Try a clear morning in Settings':
    magic.butterflies.filter(b=>b.obj.visible).map(b=>follow(b.obj,0,17,.19))
   case 'friends':return party.friends.filter(f=>f.root.visible).map(f=>follow(f.root,f.kind==='white'?.48:.76,21,.42))
  }
 }
 function test(o,key){
  const eye=camera.position
  pt.set(o.x,o.y,o.z)
  const d=pt.distanceTo(eye)
  screen.copy(pt).project(camera)
  const angle=Math.atan2(o.x-eye.x,eye.z-o.z)-g.aim
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle))
  const meters=Math.round(distance(o,g.p))+' m'
  const steer=Math.abs(turn)<.19?'Straight ahead':turn>0?'Turn right':'Turn left'
  if(d>o.range)return steer+'  ·  '+meters
  if(screen.z>1||screen.z<0||Math.abs(screen.x)>.88)return steer
  if(Math.abs(screen.y)>.83)return screen.y>0?'Look up':'Look down'
  if(key==='portrait')return ''
  if(hero.root.visible){
   actor.copy(hero.root.position);actor.y+=1.31
   if(actor.distanceTo(eye)<d){
    const y=actor.distanceTo(eye),scale=camera.projectionMatrix.elements[5]/Math.max(y,1)
    actor.project(camera)
    if(Math.abs(actor.x-screen.x)*camera.aspect<scale*.9&&Math.abs(actor.y-screen.y)<scale*1.35)return 'Hide Totoro for a clearer view'
   }
  }
  for(let j=1;j<d-o.size;j+=.72){
   const k=j/d,x=eye.x+(o.x-eye.x)*k,z=eye.z+(o.z-eye.z)*k,y=eye.y+(o.y-eye.y)*k
   if(t.height(x,z)>y+.04)return 'Find higher ground'
  }
  const x=o.x-eye.x,z=o.z-eye.z,len=x*x+z*z
  if(len>.01)for(const b of g.obstacles){
   if(b.felled||distance(o,b)<=o.size+.05)continue
   const k=((b.x-eye.x)*x+(b.z-eye.z)*z)/len
   if(k<=0||k>=1-o.size/d)continue
   if((b.x-eye.x-x*k)**2+(b.z-eye.z-z*k)**2<b.r*b.r&&eye.y+(o.y-eye.y)*k<b.base+b.h)return 'Move around the obstacle'
  }
  return ''
 }
 function check(card){
  check.focus=null
  const obj=subject(card.subject)
  if(typeof obj==='string')return obj
  const list=Array.isArray(obj)?obj:[obj]
  if(!list.length)return card.subject==='wings'?'Try the meadow near the blue crystals':'Look for Blue or White in the garden'
  let closest=Infinity,message=''
  for(const o of list){
   const why=test(o,card.subject)
   if(!why){
    check.focus={x:(screen.x+1)/2,y:(1-screen.y)/2,depth:pt.applyMatrix4(camera.matrixWorldInverse).z*-1}
    return ''
   }
   const d=distance(o,g.p)
   if(d<closest){closest=d;message=why}
  }
  return message
 }
 return check
}
