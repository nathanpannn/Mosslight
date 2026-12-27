import {drawFieldPins,fieldPins,pinTrail} from './fieldPins.js'
import {gate,villageOrigin} from './villageMap.js'
import {V,destinations,bridges,lifts,clamp,distance,rng,noise,TAU} from './land.js'
import {areas} from './stories.js'
import {choices,actionsForMenu,interactionPrompt} from './actions.js'
import {home} from './play.js'
import {counts,stampsForBag,slotIds,titles} from './slots.js'

import {bodyFace as sans,titleFace as serif,stationery,sprig} from './woodland.js'

const ink='#473a2c',moss='#36583e',rust='#90461f',muted='#63583f',line='#c6af83'
const white='#fff9e6',gold='#ffd17c',mint='#a6c479',washGreen='#e2e6bd',oat='#eeddaf'
const step=2,extent=160,side=extent*step*2
// Hand-tinted hillshade, trails, bridges and tree stands from the playable terrain.
function atlas(g,season=1){
 const autumn=season===0
 const t=g.terrain,c=document.createElement('canvas')
 c.width=c.height=side
 const p=c.getContext('2d'),pic=p.createImageData(side,side),rand=rng(1191)
 for(let j=0,m=0;j<side;j++)for(let i=0;i<side;i++){
  const x=i/step-extent,z=j/step-extent,h=t.height(x,z),w=t.shore(x,z),d=Math.hypot(x,z)
  let n=2*noise(x*.071,z*.071)+noise(x*.163,z*.163),shade=22*(t.height(x+1,z+1)-h)+n*12+rand()*11-28
  const a=clamp(h/33,0,1),b=Math.max(0,Math.floor(h/3.5))
  if(b&&h-b*3.5<.19)shade-=16
  let rgb=h<0?[65,173,186]:w<1.1?[248,226,155]:autumn?[223-a*104,177-a*68,87+a*13]:[181-a*102,208-a*61,124+a*20]
  if(h>=0&&season===2)rgb=[211-a*36,229-a*21,235]
  if(h>=0&&season===3)rgb=[172-a*87,215-a*53,114+a*34]
  if(d>154){rgb=[104,139,115];shade*=.36}
  for(let k of rgb)pic.data[m++]=k+shade
  pic.data[m++]=255
 }
 p.putImageData(pic,0,0);p.translate(side*.5,side*.5);p.scale(step,step);p.lineCap='round'
 for(let route of t.routes){
  p.beginPath()
  for(let v of route)p.lineTo(v.x,v.z)
  p.lineWidth=3;p.strokeStyle='#ffebad';p.stroke()
 }
 for(let b of bridges){
  p.fillStyle='#9d6534';p.fillRect(b.x-8,b.z-2.5,16,5)
  p.fillStyle='#f3ce8a';p.fillRect(b.x-8,b.z-1.5,16,3)
 }
 p.fillStyle='#dcc794';p.fillRect(villageOrigin.x-26,villageOrigin.z-19,52,38)
 p.fillStyle='#59a5b6';p.fillRect(villageOrigin.x-26,villageOrigin.z+5.5,52,3)
 p.strokeStyle='#ffe4a7';p.lineWidth=3;p.beginPath();p.moveTo(-8,60);p.lineTo(gate.x,96);p.lineTo(gate.x,135);p.stroke()
 for(let a of g.items){
  if(!a.tree)continue
  for(let i=0;i<5;i++){
   const x=a.x+rand()*6-3,z=a.z+rand()*5-2.5
   p.fillStyle='#12453e55';p.beginPath();p.arc(x,z,2.5,0,TAU);p.fill()
   p.fillStyle=season===2?(rand()>.5?'#779ba8':'#406c78'):season===3?(rand()>.5?'#ef9db1':'#73ac51'):autumn?(rand()>.5?'#b74622':'#dd7131'):x<-55&&z<-24?'#f4adb0':x>37&&z>0?'#eab851':rand()>.5?'#468458':'#5e9958'
   p.beginPath();p.arc(x-.4,z-1,2.17,0,TAU);p.fill()
  }
 }
 return c
}

export function makeHud(canvas,g){
 const unlocked=i=>i===6||(i===5?g.found:g.activated.has(i))
 const p=canvas.getContext('2d'),maps=[],vec=new V(),hits=[]
 let W,H,scale
 const {page,friend}=stationery(p)
 const shade='#334f37ee'
 function label(s,x,y,size=16,color=ink,font='650',align='left',family=sans){
  p.font=font+' '+size+'px '+family;p.textAlign=align;p.fillStyle=color;p.textBaseline='middle';p.fillText(s,x,y)
 }
 function box(x,y,w,h,r,col,border,lw=1){
  p.beginPath();p.roundRect(x,y,w,h,r);p.fillStyle=col;p.fill()
  if(border){p.strokeStyle=border;p.lineWidth=lw;p.stroke()}
 }
 function circle(x,y,r,col,edge,lw=1){
  p.beginPath();p.arc(x,y,r,0,TAU)
  if(col){p.fillStyle=col;p.fill()}
  if(edge){p.strokeStyle=edge;p.lineWidth=lw;p.stroke()}
 }
 function key(s,x,y,w=28){
  box(x,y-12,w,24,8,moss,'#2d4933',1.2)
  label(s,x+w*.5,y-.5,14,white,'800','center')
 }
 function zone(x,y,w,h,action){
  const transform=p.getTransform()
  hits.push({x:x+transform.e/scale,y:y+transform.f/scale,w,h,action})
 }
 function acorn(x,y,f=1){
  p.save();p.translate(x,y);p.rotate(.37);p.scale(f,f)
  const shape=(d,c)=>{let path=new Path2D(d);p.lineWidth=1.5;p.strokeStyle=ink;p.stroke(path);p.fillStyle=c;p.fill(path)}
  shape('M-8 -3 Q-10 6 0 12 Q10 6 8 -3Z','#f8af46')
  shape('M-10 -1 C-11 -12 11 -12 10 -1 Q0 2 -10 -1Z','#905637')
  shape('M0 -8 Q-1 -17 12 -17 Q11 -7 0 -8Z','#b4ed72')
  circle(-4,3,1.7,white);p.restore()
 }
 function diamond(x,y,r,c,mark=false){
  p.save();p.translate(x,y);p.rotate(Math.PI/4)
  if(mark){
   box(-r-4,-r-4,r*2+8,r*2+8,3,'#123627dc','#172d27',3.5)
   box(-r-3,-r-3,r*2+6,r*2+6,3,'#123627dc',white,1.6)
  }
  box(-r,-r,r*2,r*2,2,c,ink,1.8);p.restore()
 }
 function chart(x,y,r,big){
  const f=big?r/156:r/58,ox=x-(big?0:g.p.x)*f,oy=y-(big?0:g.p.z)*f
  circle(x,y,r+5,white,ink,2.2)
  circle(x,y,r+2,'#b69561')
  p.save();p.beginPath();p.arc(x,y,r,0,TAU);p.clip()
  p.fillStyle='#678876';p.fillRect(x-r,y-r,2*r,2*r)
  const season=g.options.season
  const art=maps[season]??=atlas(g,season)
  p.drawImage(art,ox-extent*f,oy-extent*f,2*extent*f,2*extent*f)
  circle(ox,oy,154*f,null,'#f9f4c9aa',1.6)
  for(const b of g.farm?.beds||[]){
   const cx=ox+b.x*f,cy=oy+b.z*f
   circle(cx,cy,big?7:4,b.crop>=0&&b.age>=32?gold:'#80d67f',ink,1.3)
   if(big)label(String(g.farm.beds.indexOf(b)+1),cx,cy,10,ink,'bold','center')
  }
  for(let b of lifts){
   let cx=ox+b.x*f,cy=oy+b.z*f
   circle(cx,cy,big?6:3.2,'#51c8d9',white,1.6)
   if(big)label('↑',cx,cy-1,11,ink,'bold','center')
  }
  for(let [i,q] of [...destinations,home,gate].entries()){
   let a=(q.x-(big?0:g.p.x))*f,b=(q.z-(big?0:g.p.z))*f
   let len=Math.hypot(a,b),focus=i===7?g.village?.tracking:g.marker===i
   if(len>r-7&&!big){if(!focus)continue;a*= (r-9)/len;b*=(r-9)/len}
   let X=x+a,Y=y+b
   if(big){
    circle(X,Y,14,i===6?white:unlocked(i)?mint:gold,ink,2)
    if(i===g.focus)circle(X,Y,17,null,white,2)
    label(i===6?'0':i===7?7:i+1,X,Y-.6,16,ink,'bold','center')
    zone(X-17,Y-17,34,34,()=>g.select(i===6?-1:i))
   }else if(len>8)diamond(X,Y,4.4,i===6?white:unlocked(i)?mint:gold,focus)
  }
  if(big&&g.village?.estate){
   const pins=fieldPins(g,[...destinations,home,gate],f)
   drawFieldPins(p,pins,ox,oy,f)
   for(const {x,z,id} of pins)zone(ox+x*f-11,oy+z*f-11,22,22,()=>pinTrail(g,id))
  }
  p.save();p.translate(ox+g.p.x*f,oy+g.p.z*f)
  p.rotate(g.aim)
  p.beginPath();p.moveTo(0,0);p.arc(0,0,big?43:32,-2.22,-.92);p.closePath();p.fillStyle='#fffeed88';p.fill()
  const arrow=new Path2D('M0 -11 L8 9 L0 5 L-8 9Z')
  p.strokeStyle=ink;p.lineWidth=3.2;p.lineJoin='round';p.stroke(arrow);p.fillStyle='white';p.fill(arrow);p.restore()
  p.restore();circle(x,y-r,11,ink,white,1.4);label('N',x,y-r-.5,13,white,'bold','center')
 }
 function sheet(ww,hh,title,sub){
  box(0,0,W,H,0,'#202d24a1')
  p.save();p.translate((W-ww)/2,(H-hh)/2)
  page(0,0,ww,hh,25,'#6b5337',true)
  box(18,99,ww-36,1.2,1,line)
  acorn(49,42,1.34);label(title,81,41,34,moss,'bold','left',serif)
  p.font='650 16px '+sans
  const limit=ww-60
  const maxSize=Math.min(16,16*limit/p.measureText(sub).width)
  const textWidth=p.measureText(sub).width*maxSize/16
  if(textWidth>ww-348)box(24,64,textWidth+22,29,10,'#fff7dff2')
  label(sub,35,78,maxSize,muted)
  circle(ww-42,38,18,white,'#745430',1.5)
  label('×',ww-42,37,26,ink,'700','center')
  const close=()=>{g.panel=''}
  zone(ww-69,18,50,50,close)
 }
 function map(){
  let compact=W<885,ww=compact?624:886,hh=compact?768:570
  sheet(ww,hh,'Map of the Vale','7  Woodland Village     H  Homestead     ★  Current trail or event')
  const r=compact?158:199
  chart(compact?312:247,compact?285:325,r,true)
  const X=compact?34:486,Y=compact?454:120,a=compact?36:47,w=ww-X-34
  for(let i=0;i<8;i++){
   const q=i===7?gate:i===6?home:destinations[i],y=Y+a*i
   let on=unlocked(i),focus=i===g.focus
   box(X,y,w,a-5,11,focus?moss:'#e5d3a874')
   circle(X+24,y+(a-5)/2,13,on?mint:gold,ink,1.4)
   label(i===6?'0':i===7?7:i+1,X+24,y+(a-5)/2-1,15,ink,'bold','center')
   label(q.name,X+48,y+(a-5)/2-1,18,focus?white:ink,'bold')
   label(on?'Travel':Math.round(distance(q,g.p))+' m',X+w-14,y+(a-5)/2-1,15,focus?white:on?moss:rust,'bold','right')
   zone(X,y,w,a-5,()=>g.select(i===6?-1:i))
  }
  if(!compact){
   label('●  Wind lift',X,506,15,'#226879');label('●  Sleeping',X+120,506,15,rust);label('●  Awake',X+250,506,15,moss)
   label('↑ ↓   Select       E   Confirm       M   Close',X,536,15,muted)
  }
  p.restore()
 }
 function guide(){
  const compact=W<885,ww=compact?624:870,hh=compact?760:554
  sheet(ww,hh,'Field guide','Follow paw prints to the gold outline. Left-click to break. E to interact.')
  const rows=[
   ['W A S D','Move or swim'],['Shift','Sprint'],['Arrows','Look around'],['Right drag','Look with the mouse'],['Wheel / 1–9','Select a hotbar slot'],['Space','Jump, hold to glide'],['E','Interact or confirm'],['Left-click','Break objects, hold to chop'],
   ['Right-click','Place the selected item'],['Tab','Inventory, crafting, barber, shop'],['M','Map or floor plan'],['K   /   U','Guide journal / Valley stories'],['Esc','Settings and pause'],['Z','Rotate fence / indoor view'],['P   /   O','Camera / snap · K for journal'],['Shift + wheel','Zoom']]
  const n=compact?16:8
  rows.forEach(([k,v],i)=>{
   const x=compact?73:38+406*Math.floor(i/n),y=127+(i%n)*(compact?33:40)
   box(x,y-13,111,27,9,washGreen)
   label(k,x+55,y-1,15,moss,'bold','center')
   label(v,x+125,y-1,17)
  })
  box(35,hh-87,ww-70,1,1,line)
  label('X    Return to meadow',42,hh-48,17,moss,'600')
  zone(36,hh-70,210,42,()=>g.warp(-1))
  if(!g.inside)photoTab(ww/2-12,hh-69)
  box(ww-245,hh-68,205,42,21,moss)
  label('Resume     H / Esc',ww-142,hh-49,17,white,'bold','center')
  zone(ww-245,hh-68,205,42,()=>{g.panel=''})
  p.restore()
 }

 function strip(list,x,y,right=false){
  let w=12
  p.font='600 15px '+sans
  const offsets=list.map(([k,l])=>{
   const a=Math.max(25,p.measureText(k).width+15),b=w
   w+=a+8+p.measureText(l).width+17
   return [b,a]
  })
  if(right)x-=w
  page(x,y-21,w,42,20)
  list.forEach(([k,l,action],i)=>{
   const [b,a]=offsets[i];key(k,x+b,y,a);label(l,x+b+a+7,y-1,15)
   if(action)zone(x+b-7,y-21,(offsets[i+1]?.[0]??w)-b,42,action)
  })
 }
 function toast(mid){
  if(g.toastTime<=0)return
  p.save();p.globalAlpha=Math.min(1,g.toastTime*3)
  p.font='bold 17px '+sans
  const w=p.measureText(g.toast).width+48
  const ty=H-152-(W<1250&&!g.journal.firstSteps?.(choices(g)[0])?86:0)-(g.attention&&!g.inside?43:0)
  box(mid-w/2,ty,w,40,20,moss,'#fff1be',1.5)
  label(g.toast,mid,ty+19,17,white,'bold','center');p.restore()
 }
 function photoTab(x,y,w=148){
  box(x-w/2,y,w,42,21,washGreen,line)
  label(w<100?'Photos':'Photos  '+(g.album?.count||0)+'/12',x,y+20,16,moss,'bold','center')
  zone(x-w/2,y,w,42,()=>g.photos.open())
 }
 function journal(){
  const j=g.journal,compact=W<885,ww=compact?624:842,hh=compact?769:582
  const current=j.current
  sheet(ww,hh,'The waking valley',j.count+' of '+j.chapters.length+' chapters   ·   Explore in any order.')
  if(!g.inside){
   box(ww-211,31,175,40,18,washGreen,line)
   label('Choose a path',ww-124,51,16,moss,'bold','center')
   zone(ww-211,31,175,40,()=>g.valley.open('paths'))
  }
  const x=37,dy=compact?48:32
  j.chapters.forEach(([k,title,tip],i)=>{
   const y=110+i*dy,done=j.marks.has(k),on=current?.[0]===k
   if(on)box(x-9,y-2,ww-56,dy-1,9,'#f2d38c','#d29b4a')
   circle(x+12,y+12,10,done?moss:on?rust:oat,on||done?null:line)
   label(done?'✓':String(i+1),x+12,y+12,13,done||on?white:ink,'bold','center')
   label(title,x+36,y+12,16,on?rust:done?moss:ink,'bold')
   label(tip,x+(compact?36:210),y+(compact?34:12),14,on?ink:muted,'650')
  })
  const toggle=()=>g.press('Enter')
  box(34,hh-69,241,42,21,washGreen,line)
  label(j.override||g.farm?.pin?'Follow chapter    E':j.enabled?'Hide quest hints    E':'Show quest hints    E',155,hh-49,16,moss,'bold','center')
  zone(34,hh-69,241,42,toggle)
  if(!g.inside)photoTab(ww/2+18,hh-69,compact?94:148)
  box(ww-241,hh-69,205,42,21,moss)
  label('Resume    K / Esc',ww-139,hh-49,17,white,'bold','center')
  zone(ww-241,hh-69,205,42,()=>g.press('KeyK'))
  p.restore()
 }
 function quest(x,y){
  const j=g.journal
  if(!g.farm?.pin&&!j?.enabled)return
  const {title,tip,tracked,story,chapter}=j.guidance()
  const book=tracked||story
  p.font='650 15px '+sans
  const detail=p.measureText(tip).width
  p.font='bold 18px '+serif
  const w=Math.ceil(Math.max(261,detail+36,p.measureText(title).width+68))
  const dy=chapter?23:0
  page(x,y,w,66+dy,16,j.flash>0?'#eb963f':'#705632')
  key(book?'U':'K',x+13,y+20,24)
  if(chapter)label(chapter,x+48,y+18,14,rust,'bold')
  label(title,x+(chapter?15:48),y+19+dy,18,moss,'bold','left',serif)
  label(tip,x+15,y+46+dy,15,ink)
  zone(x,y,w,66+dy,()=>g.press(book?'KeyU':'KeyK'))
 }
 function plan(){
  const a=g.home,l=a.plan,ww=612,hh=585
  sheet(ww,hh,'Orchard House',a.visited.size+' / '+a.rooms.length+' rooms explored    ·    Use ↑ ↓ or select a floor')
  for(let i=0;i<2;i++){
   const x=39+i*270,y=108
   box(x,y,263,37,12,l===i?moss:oat)
   label((i+1)+(i?'   Upstairs':'   Ground floor'),x+131,y+18,17,l===i?white:ink,'bold','center')
   zone(x,y,263,37,()=>{a.plan=i})
  }
  const f=14.65,X=306,Y=352
  const pin=a.game.clue>0?a.nearest():null
  for(const r of a.rooms){
   if(r.level!==l)continue
   let x=X+r.x*f,y=Y+r.z*f,w=r.w*f,h=r.d*f
   const visited=a.visited.has(r.name),on=pin?.room===r.name
   box(x-w/2+1,y-h/2+1,w-2,h-2,1,on?'#ffdc85':visited?'#cae4be':'#e6d3aa')
   if(!r.x&&r.name!=='Entry Hall')y=Y-154
   if(l===a.level&&Math.abs(X+f*g.p.x-x)<74&&Math.abs(Y+f*g.p.z-y)<21)
    y+=Y+f*g.p.z>=y?-22:22
   label(r.name,x,y,16,ink,'bold','center')
  }
  for(const b of a.blocks){
   if(b.level!==l||b.h<4)continue
   box(X+(b.x-b.w/2)*f,Y+(b.z-b.d/2)*f,b.w*f,b.d*f,0,'#624733')
  }
  const stairs=a.stairs
  for(let i=0;i<19;i++)box(X-26,Y+(stairs.z1+.5*i)*f,52,5,1,'#8d6949')
  label('↑',X,Y-38,46,white,'bold','center')
  if(l===a.level){
   p.save();p.translate(X+f*g.p.x,Y+f*g.p.z);p.rotate(g.aim)
   circle(0,0,11,ink,white,1.6);p.fillStyle=gold;p.fill(new Path2D('M0 -10 L7 7 L0 3 L-7 7Z'));p.restore()
  }
  label(pin?'Clue   ·   '+(pin.level?'Upstairs':'Ground floor')+'   ·   '+pin.room:'M   Close floor plan     ·     E   Use the front door',306,559,15,pin?rust:moss,'600','center')
  p.restore()
 }
 function actions(){
  const options=actionsForMenu(g),step=Math.min(44,Math.floor((H-172)/options.length)),hh=164+options.length*step
  sheet(510,hh,'Actions','Choose with ↑ ↓ or W S. Press E to confirm.')
  options.forEach(({label:title,id},i)=>{
   const y=109+i*step,on=i===g.actionFocus
   box(33,y,444,step-4,11,on?moss:'#dcc69e55')
   label(title,52,y+step/2-2,17,on?white:ink,'bold')
   if(on)label('E',446,y+step/2-2,16,white,'bold','center')
   zone(33,y,444,step-4,()=>g.action(id))
  })
  label('Esc   Back to the valley',255,hh-31,15,muted,'600','center')
  p.restore()
 }
 function prompt(){
  const top=interactionPrompt(g)
  if(!top)return
  p.font='bold 17px '+sans
  const more=actionsForMenu(g).length>1
  const w=p.measureText(top.label).width+72+(more?50:0)
  const x=(W-w)/2,y=H-(W<1250?177:77)
  page(x,y-24,w,48,22)
  box(x+9,y-16,32,32,11,moss)
  label('E',x+25,y-1,18,white,'800','center')
  label(top.label,x+53,y-1,17,ink,'bold')
  zone(x,y-25,w-(more?47:0),50,()=>g.press('KeyE'))
  if(more){
   box(x+w-47,y-12,1,24,.5,line)
   for(let i=-1;i<=1;i++)circle(x+w-24+i*7,y,2,rust)
   zone(x+w-47,y-24,47,48,()=>g.press('Tab'))
  }
 }
 function barWidth(){return (W<920?39:47)*9+12}
 function pocket(){
  if(!g.farm||!g.satchel)return
  const f=g.farm,icons=stampsForBag(),values=counts(g),w=barWidth()
  const step=(w-12)/9,size=step-4,x=W-w-20,y=H-size-26
  const craft=f.task==='craft'&&g.journal.enabled
  page(x,y-38,w,size+48,16)
  const buttons=W<920?161:183,bx=x+w-buttons-6
  sprig(p,x+20,y-19,.83)
  label(titles[f.slot],x+36,y-20,W<920?14:17,moss,'700','left',serif)
  box(bx+1,y-32,buttons/2-5,24,10,washGreen)
  box(bx+buttons/2,y-32,buttons/2-4,24,10,craft?moss:'#f2dfb4')
  label('Inventory',bx+buttons*.25-1,y-20,14,moss,'800','center')
  label('Crafting',bx+buttons*.75-2,y-20,14,craft?white:rust,'800','center')
  zone(x,y-38,w-6-buttons/2,36,()=>g.satchel.open('bag'))
  zone(bx+buttons/2,y-38,buttons/2,36,()=>g.satchel.open('craft'))
  p.save();p.imageSmoothingEnabled=false
  slotIds.forEach(slot=>{
   const q=x+8+slot*step,selected=slot===f.slot,lit=f.recent===slot&&g.time<f.litUntil
   if(selected)box(q-2.5,y-3,size+5,size+6,10,'#e9ad48','#88541e',1.5)
   box(q,y,size,size,8,lit?'#ffe6a0':selected?'#ffefb0':'#e4d4ad',selected?'#fff5d4':'#a89067',1.2)
   box(q+2,y+2,size-4,size-4,6,'#ffffff16','#fff7de88')
   const dim=size-12+(lit?3:0)
   p.globalAlpha=values[slot]||selected?1:.56
   p.drawImage(icons[slot].canvas,q+(size-dim)/2,y+(size-dim)/2,dim,dim)
   p.globalAlpha=1
   const num=String(values[slot]),fs=num.length>3?12:16
   p.textBaseline='middle'
   p.font='900 11px '+sans;p.textAlign='left'
   p.fillStyle=selected?rust:muted;p.fillText(String(slot+1),q+3,y+8)
   p.font='900 '+fs+'px '+sans;p.textAlign='right'
   p.strokeStyle='#fff5db';p.lineJoin='round';p.lineWidth=3
   p.strokeText(num,q+size-3,y+size-7)
   p.fillStyle=values[slot]?ink:'#746749';p.fillText(num,q+size-3,y+size-7)
   zone(q-2,y-3,step,size+7,()=>f.selectSlot(slot))
  })
  p.restore()
  const prop=f.proposal
  if(prop&&!g.inside&&!g.rest&&!g.free){
   const txt=prop.error||(prop.stump?'Right-click to replant · 1 spirit seed':prop.joined?(prop.joined===2?'Both ends joined':'Snapped to post')+'   ·   Right-click to place':f.slot===2?'Right-click to place   ·   Z to rotate':prop.bed?'Right-click to plant':'Right-click to place')
   p.font='bold 14px '+sans
   const tw=Math.min(w,p.measureText(txt).width+32)
   box(x+w-tw,y-75,tw,30,13,prop.error?'#823c27':moss,prop.joined?gold:white,1.5)
   label(txt,x+w-tw/2,y-60,14,prop.joined&&!prop.error?gold:white,'bold','center')
  }
 }
 function breakPrompt(){
  if(g.inside||g.rest||g.swim||g.slam||g.valley?.near())return
  const o=g.attention
  if(!o&&g.grounded)return
  const name=!g.grounded?'Ground pound':o.tree?'Chop tree':o.kind==='wood'?'Break crate':o.kind==='berry'?'Break berry bush':'Break '+o.kind
  const hits=g.grounded&&o.max>1?'   '+'●'.repeat(o.hp)+'○'.repeat(o.max-o.hp):''
  const text=(hits?'Hold left-click':'Left-click')+'   '+name+hits
  p.font='bold 16px '+sans
  const w=p.measureText(text).width+36,y=H-(W<1250?225:129)
  page(W/2-w/2,y-18,w,36,14)
  label(text,W/2,y,16,rust,'bold','center')
 }
 function lowerLeft(minimal=false){
  const keys=[['Tab','Actions',()=>g.press('Tab')],['H','Guide',()=>g.press('KeyH')]]
  if(!minimal&&W>1160)keys.push(['Esc','Settings',()=>g.press('Escape')])
  strip(keys,22,H-42)
 }
 function shortcuts(inside=false){
  lowerLeft();pocket()
  breakPrompt()
  prompt()
 }
 function indoor(){
  const a=g.home,t=a.game,mid=W/2,playing=t.state==='seek'
  const btn=k=>()=>g.press('Key'+k)
  if(t.state==='count'){
   box(0,0,W,H,0,'#092c2def')
   acorn(mid,H/2-115,2.3)
   label('Close your eyes…',mid,H/2-46,36,white,'bold','center',serif)
   label(String(Math.ceil(t.left)),mid,H/2+33,82,gold,'bold','center',serif)
   label('One Totoro on each floor',mid,H/2+113,19,white,'600','center')
   return
  }
  page(24,23,276,79,17)
  label(g.title,40,50,23,moss,'bold','left',serif)
  label((a.level?'Upstairs':'Ground floor')+'    ·    '+a.visited.size+' / '+a.rooms.length+' rooms',41,81,15,muted)
  if(playing||t.state==='won'){
   const x=W-325
   page(x,23,301,103,17)
   label(playing?'Hide and seek':'Both found!',x+17,47,21,moss,'bold','left',serif)
   label(t.elapsed.toFixed(1)+' s',x+281,47,18,ink,'bold','right')
   for(let i=0;i<2;i++){
    const y=79,X=x+24+i*130,found=t.targets[i]?.found||t.state==='won'
    circle(X,y,8,i?white:'#7dc2ed',ink)
    label((i?'White':'Blue')+(found?'  ✓':'  ?'),X+15,y,16,found?moss:ink,'bold')
   }
   let tip=t.best?'Best time    '+t.best.toFixed(1)+' s':'Tab   Play another round'
   if(playing){
    const h=a.nearest(),d=distance(g.p,h)
    tip=t.clue>0?(h.level?'Upstairs':'Ground floor')+'   ·   '+h.room:
     h.level!==a.level?(a.level?'Listen downstairs…':'Listen upstairs…'):d<3?'Very close!':d<7?'Getting warmer…':'E    Ask for a clue'
   }
   label(tip,x+17,108,15,rust)
   if(!playing&&g.valley?.unlocked()){
    page(x,134,301,38,15);label('Little companions   ·   U',x+150,153,17,moss,'bold','center')
    zone(x,134,301,38,()=>g.valley.open('companions'))
   }
   zone(x,23,301,103,btn(playing?'Q':'J'))
  }
  if(!playing)quest(24,114)
  toast(mid)
  shortcuts(true)
 }
 function beginner(step){
  const [control,title,tip,index]=step
  p.font='700 16px '+sans
  const line=p.measureText(tip).width
  const maxWidth=Math.max(496,Math.min(W-30,W-barWidth()-295))
  const w=Math.min(maxWidth,Math.max(490,line+120))
  const elevated=W-barWidth()<w+293
  const mid=elevated?W/2:Math.min(W/2,W-barWidth()-35-w/2)
  const x=mid-w/2,y=H-(elevated?194:65)
  page(x,y-47,w,94,20)
  p.drawImage(friend,x+17,y-42,67,58)
  box(x+16,y-6,70,39,12,'#293e29')
  box(x+16,y-8,70,38,12,'#4e7145','#304b30',1.45)
  label(control,x+51,y+11,control.length>1?17:24,white,'900','center')
  p.font='700 22px '+serif
  const titleSize=Math.min(22,22*(w-228)/p.measureText(title).width)
  label(title,x+98,y-19,titleSize,moss,'700','left',serif)
  p.font='700 16px '+sans
  if(line<=w-114)label(tip,x+98,y+13,16,ink,'700')
  else {
   const bits=tip.split(' '),head=[]
   while(bits.length&&p.measureText([...head,bits[0]].join(' ')).width<w-114)head.push(bits.shift())
   label(head.join(' '),x+98,y+6,16,ink,'700')
   label(bits.join(' '),x+98,y+25,16,ink,'700')
  }
  for(let i=0;i<11;i++){
   const a=x+w-119+i*10
   if(i===index-1)circle(a,y-19,4.2,'#e98f32','#9a571e',1)
   else circle(a,y-19,2.65,i<index?moss:'#d4c49d')
  }
  if(control==='E'||control==='Tab')zone(x,y-47,w,94,()=>g.press(control==='E'?'KeyE':'Tab'))
  if(control==='Craft')zone(x,y-47,w,94,()=>g.satchel.open('craft'))
  lowerLeft(true);pocket()
  page(W-248,24,224,36,18)
  label('Free explore',W-194,42,14,ink,'600','center')
  zone(W-248,24,102,36,()=>{g.journal.toggle();g.message('Press K, then E to bring tips back.')})
  key('Esc',W-137,42,36);label('Settings',W-92,42,15,ink)
  zone(W-143,24,119,36,()=>g.press('Escape'))
  p.save();p.translate(0,y-H+38);toast(mid);p.restore()
 }
 function bookButton(x,y,gy=y+48){
  page(x,y,185,40,17);key('U',x+11,y+20,27)
  label(g.valley.zone==='dwelling'?'Room':g.valley.zone==='loft'?'Chronicle':g.valley.zone==='village'?'Village plan':'The Living Valley',x+47,y+20,16,moss,'bold','left',serif)
  zone(x,y,185,40,()=>g.press('KeyU'))
  page(x,gy,185,40,17);key('F2',x+11,gy+20,27)
  label('Minigames',x+47,gy+20,16,moss,'bold','left',serif)
  zone(x,gy,185,40,()=>g.press('F2'))
 }
 function away(camera){
  const v=g.valley,q=v.near(),flight=v.flight,storm=flight==='storm',mid=W/2
  const dest=storm?v.rings[v.ring]:v.goal()
  page(22,21,414,98,17)
  label(flight?(storm?'Five feathers   ·   '+v.ring+' / 5':'Ride the river dragon'):v.zone==='dwelling'?g.village.dwelling.name():v.zone==='sanctuary'?g.village.sanctuaries.title():v.zone==='expedition'?g.village.journeys.title():areas[v.zone],41,47,24,moss,'bold','left',serif)
  label(flight?'WASD   Fly     ·     Space   Rise     ·     Shift   Dive':(v.zone==='deep'?'WASD   Swim':'WASD   Walk')+'    ·    E   Interact    ·    Tab   Leave',41,78,16,ink)
  const guide=v.zone==='sanctuary'?g.village.sanctuaries.hint():v.zone==='expedition'?g.village.journeys.hint():v.zone==='dwelling'?'U   Decorate    ·    Walk out over the doormat':v.zone==='loft'?'U   Read the chronicle':v.zone==='village'?'U   '+(g.village.guide.tip()?'Tutorial · '+g.village.guide.tip():'Village plan · '+g.village.stars()+' / 5 stars'):storm?'Fly through the gold rings':flight?'U   Explore Cloud Orchard':dest?'Find '+dest.name:v.step()?'Tab   Return for the next stop':'Explore at your own pace'
  const objective=!flight&&g.journal.enabled&&g.journal.guidance()
  const show=objective?.story&&!['village','estate','dwelling','expedition','loft'].includes(v.zone)
  label(show?objective.title:guide,41,101,15,rust)
  if(show){
   page(22,126,414,40,15)
   key('U',35,146,24)
   label(objective.tip,72,146,15,moss,'bold')
   zone(22,126,414,40,()=>g.press('KeyU'))
  }
  if(!flight)bookButton(W-214,24)
  if(dest&&(!flight||storm)){
   vec.set(dest.x,storm?dest.y:2.6,dest.z).project(camera)
   const x=clamp(mid*(1+vec.x),72,W-72),y=clamp(H*.5*(1-vec.y),show?205:155,H-145)
   diamond(x,y,9,gold,true);circle(x,y,3,moss)
   box(x-70,y-35,140,22,10,shade)
   label(storm?'Feather '+(v.ring+1):dest.name,x,y-24,14,white,'bold','center')
  }
  if((q&&g.speed<=.35)||flight){
   const s=flight?'E   Land':('E   '+q.name)
   page(mid-153,H-83,306,49,18);label(s,mid,H-58,18,moss,'bold','center')
   zone(mid-153,H-83,306,49,()=>g.press('KeyE'))
  }
  if(!flight){
   page(24,H-77,142,43,17);label('Tab   Leave',95,H-55,17,moss,'bold','center')
   zone(24,H-77,142,43,()=>g.press('Tab'))
  }
  if(!flight&&g.toastTime>.3&&!areas[v.zone]?.includes(g.toast)){
   box(mid-245,H-144,490,34,15,shade);label(g.toast,mid,H-127,16,white,'bold','center')
  }
 }
 function draw(camera){
  const {width:w,height:h}=canvas
  scale=Math.min(Math.max(w/1320,Math.min(w/720,h/795)),h/670)
  if(w/h>=1.28)scale=Math.min(w/1280,h/700)
  if(g.panel)scale=Math.min(w/920,h/620)
  if(g.panel&&w/h<1.12)scale=Math.min(w/664,h/815)
  W=w/scale;H=h/scale
  hits.length=0;p.setTransform(scale,0,0,scale,0,0);p.clearRect(0,0,W,H)
  if(g.panel==='settings'||g.panel==='valley'||g.panel==='satchel'||g.panel==='album')return
  if(g.panel==='actions'){actions();return}
  if(g.panel){if(g.panel==='map')g.inside?plan():map();else if(g.panel==='journal')journal();else guide();return}
  if(g.blossomView)return
  if(!g.free&&g.skillCue?.until>g.time){
   box(W*.5-133,H*.29,266,31,13,shade)
   label(g.skillCue.label,W*.5,H*.29+15,15,white,'bold','center')
  }
  if(g.valley?.zone||g.valley?.flight)return away(camera)
  if(g.farm?.placing){
   const x=W*.5,y=H-81,err=g.farm.error
   page(x-226,y-43,452,86,20,err?rust:moss)
   label(err||'Press E to place your plot here',x,y-13,21,err?rust:moss,'bold','center')
   label('WASD   Move     ·     Arrows   Aim     ·     Esc   Cancel',x,y+18,15,ink,'600','center')
   zone(x-226,y-43,452,86,()=>g.press('KeyE'))
   return
  }
  if(g.free&&(!g.inside||g.home.game.state!=='count'))return
  if(g.inside)return indoor()
  const mid=W*.5
  const first=g.journal.firstSteps?.(choices(g)[0])
  if(first){
   bookButton(24,24,118)
   page(24,72,185,38,17)
   label('Choose a path',116,91,16,moss,'bold','center')
   zone(24,72,185,38,()=>g.valley.open('paths'))
   return beginner(first)
  }
  if(!g.rest)bookButton(W-380,25)
  if(g.rest){
   p.save();p.shadowColor=ink;p.shadowBlur=7*scale
   label('A shared dream',mid,49,34,white,'bold','center',serif)
   label('Free wind calls unlocked',mid,85,18,gold,'bold','center');p.restore()
   shortcuts()
   return
  }
  p.save();p.scale(1,.47)
  const wash=p.createRadialGradient(50,54,0,50,54,358)
  wash.addColorStop(0,'#27351ee8');wash.addColorStop(.48,'#2f3520a8');wash.addColorStop(1,'#36422700')
  p.fillStyle=wash;p.fillRect(0,0,430,435);p.restore()
  p.save();p.shadowColor='#272311ed';p.shadowBlur=4*scale;p.shadowOffsetY=1*scale
  const town=g.valley?.district?.()
  label(town||g.title,29,38,28,white,'bold','left',serif)
  if(g.activated.size===5&&g.journal.enabled&&g.journal.guidance().story){
   const v=g.valley,n=v.steps.filter((_,i)=>v.done(i)).length
   label(v.state.festival?'Lantern festival complete':'Stories complete',31,70,16,white)
   if(!v.state.festival)label(n+' / 6',186,70,17,gold,'bold')
  }else if(g.title==='Acorn Pass'||g.title==='Dreaming Peak'||g.marker===5&&g.journal.override||['dream','trail','soar'].includes(g.journal.current?.[0])){
   label('Mountain acorns',31,70,16,white);label(g.trail.size+' / 7',178,70,17,gold,'bold')
  }else{
   label(g.activated.size===5?'All spirits awake':'Wake the spirits',31,70,16,white)
   label(g.activated.size+' / 5',177,70,17,gold,'bold')
  }
  p.restore()
  const mx=W-96,my=94
  chart(mx,my,62,false)
  key('M',mx+34,my+46,26);zone(mx-68,my-68,136,136,()=>g.press('KeyM'))
  quest(28,95)
  const goal=g.journal.enabled||g.journal.override||g.farm?.pin?g.journal.destination():null
  if(goal&&!(g.marker===5&&g.nearGiant&&goal.z<-100)){
   const b=goal,r=distance(b,g.p)
   vec.set(b.x,g.terrain.height(b.x,b.z)+3.9,b.z).project(camera)
   let x=mid*(1+vec.x),y=H*.5*(1-vec.y)-35
   if(vec.z>1||vec.z<0||x<44||x>W-44){
    x=(b.x-g.p.x)*Math.cos(g.aim)+(b.z-g.p.z)*Math.sin(g.aim)>0?W-46:46
    y=H*.42
   }
   y=clamp(y,x<365||x>W-190?254:71,H-185)
   if(r>4){
    box(x-32,y-31,64,23,12,shade)
    label(Math.round(r)+' m',x,y-20,14,white,'bold','center')
    diamond(x,y+4,8.4,gold,true);circle(x,y+4,3,ink)
    if(g.village?.guardian?.guide()?.target)label('★',x,y+4,14,ink,'bold','center')
   }
  }
  if(g.greeting&&g.toastTime<=0){
   const {i,title,text}=g.greeting,x=mid-267,y=H-200
   page(x,y,534,86,18)
   circle(x+24,y+25,8,i?white:'#76b6ec',ink)
   label(title,x+41,y+25,21,moss,'bold','left',serif)
   if(g.neighbor>=0){
    key('E',x+361,y+25,24);label('Hide and seek',x+394,y+24,16,ink)
    zone(x+346,y+6,178,38,()=>g.press('KeyE'))
   }
   label(text,x+18,y+60,17)
  }else toast(mid)
  shortcuts()
 }
 function click(cx,cy,test=false){
  const rect=canvas.getBoundingClientRect(),x=(cx-rect.left)*W/rect.width,y=(cy-rect.top)*H/rect.height
  for(let b of hits)if(x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h){if(!test)b.action();return true}
  return !!g.panel
 }
 return {draw,click,over:(x,y)=>click(x,y,true)}
}
