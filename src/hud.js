import {V,destinations,bridges,lifts,clamp,distance,rng,noise,TAU} from './land.js'
import {choices,actionsForMenu} from './actions.js'
import {home} from './play.js'

const ink='#143c3b',white='#fffbea',gold='#ffdb7d',mint='#96edc2'
const sans='"Segoe UI",Arial,sans-serif',serif='Georgia,serif'
const step=2,extent=160,side=extent*step*2
// Hand-tinted hillshade, trails, bridges and tree stands from the playable terrain.
function atlas(g,autumn=false){
 const t=g.terrain,c=document.createElement('canvas')
 c.width=c.height=side
 const p=c.getContext('2d'),pic=p.createImageData(side,side),rand=rng(1191)
 for(let j=0,m=0;j<side;j++)for(let i=0;i<side;i++){
  const x=i/step-extent,z=j/step-extent,h=t.height(x,z),w=t.shore(x,z),d=Math.hypot(x,z)
  let n=2*noise(x*.071,z*.071)+noise(x*.163,z*.163),shade=22*(t.height(x+1,z+1)-h)+n*12+rand()*11-28
  const a=clamp(h/33,0,1),b=Math.max(0,Math.floor(h/3.5))
  if(b&&h-b*3.5<.19)shade-=16
  let rgb=h<0?[65,173,186]:w<1.1?[248,226,155]:autumn?[223-a*104,177-a*68,87+a*13]:[181-a*102,208-a*61,124+a*20]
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
 for(let a of g.items){
  if(!a.tree)continue
  for(let i=0;i<5;i++){
   const x=a.x+rand()*6-3,z=a.z+rand()*5-2.5
   p.fillStyle='#12453e55';p.beginPath();p.arc(x,z,2.5,0,TAU);p.fill()
   p.fillStyle=autumn?(rand()>.5?'#b74622':'#dd7131'):x<-55&&z<-24?'#f4adb0':x>37&&z>0?'#eab851':rand()>.5?'#468458':'#5e9958'
   p.beginPath();p.arc(x-.4,z-1,2.17,0,TAU);p.fill()
  }
 }
 return c
}

export function makeHud(canvas,g){
 const unlocked=i=>i===6||(i===5?g.found:g.activated.has(i))
 const p=canvas.getContext('2d'),maps=[],vec=new V(),hits=[]
 let W,H,scale
 const shade='rgba(10,33,36,.68)'
 function label(s,x,y,size=16,color=white,font='600',align='left',family=sans){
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
  box(x,y-12,w,24,6,white,'#24433d77',1.2)
  label(s,x+w*.5,y-.5,14,ink,'bold','center')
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
  if(mark)box(-r-4,-r-4,r*2+8,r*2+8,3,'#fff3a62e',white,1.4)
  box(-r,-r,r*2,r*2,2,c,ink,1.8);p.restore()
 }
 function chart(x,y,r,big){
  const f=big?r/156:r/58,ox=x-(big?0:g.p.x)*f,oy=y-(big?0:g.p.z)*f
  circle(x,y,r+4,ink,white,2)
  p.save();p.beginPath();p.arc(x,y,r,0,TAU);p.clip()
  p.fillStyle='#678876';p.fillRect(x-r,y-r,2*r,2*r)
  const season=g.options.season
  const art=maps[season]??=atlas(g,!season)
  p.drawImage(art,ox-extent*f,oy-extent*f,2*extent*f,2*extent*f)
  circle(ox,oy,154*f,null,'#f9f4c9aa',1.6)
  for(let b of lifts){
   let cx=ox+b.x*f,cy=oy+b.z*f
   circle(cx,cy,big?6:3.2,'#51c8d9',white,1.6)
   if(big)label('↑',cx,cy-1,11,ink,'bold','center')
  }
  for(let [i,q] of [...destinations,home].entries()){
   let a=(q.x-(big?0:g.p.x))*f,b=(q.z-(big?0:g.p.z))*f
   let len=Math.hypot(a,b),focus=g.marker===i
   if(len>r-7&&!big){if(!focus)continue;a*= (r-9)/len;b*=(r-9)/len}
   let X=x+a,Y=y+b
   if(big){
    circle(X,Y,14,i===6?white:unlocked(i)?mint:gold,ink,2)
    if(i===g.focus)circle(X,Y,17,null,white,2)
    label(i===6?'0':i+1,X,Y-.6,16,ink,'bold','center')
    zone(X-17,Y-17,34,34,()=>g.select(i===6?-1:i))
   }else if(len>8)diamond(X,Y,4.4,i===6?white:unlocked(i)?mint:gold,focus)
  }
  p.save();p.translate(ox+g.p.x*f,oy+g.p.z*f)
  p.rotate(g.aim)
  p.beginPath();p.moveTo(0,0);p.arc(0,0,big?43:32,-2.22,-.92);p.closePath();p.fillStyle='#fffeed88';p.fill()
  const arrow=new Path2D('M0 -11 L8 9 L0 5 L-8 9Z')
  p.strokeStyle=ink;p.lineWidth=3.2;p.lineJoin='round';p.stroke(arrow);p.fillStyle='white';p.fill(arrow);p.restore()
  p.restore();circle(x,y-r,11,ink,white,1.4);label('N',x,y-r-.5,13,white,'bold','center')
 }
 function sheet(ww,hh,title,sub){
  box(0,0,W,H,0,'#09242999')
  p.save();p.translate((W-ww)/2,(H-hh)/2)
  box(0,0,ww,hh,28,'#123c39f7','#f6e6b7',2)
  box(9,9,ww-18,hh-18,21,'#0000','#fcf1c23d')
  acorn(49,47,1.32);label(title,82,44,33,white,'italic bold','left',serif)
  label(sub,36,85,ww<700?15:16,'#bee2d1')
  circle(ww-44,43,17,'#ffffff13','#d4f7d681')
  label('×',ww-44,41,26,white,'600','center')
  const close=()=>{g.panel=''}
  zone(ww-69,18,50,50,close)
 }
 function map(){
  let compact=W<885,ww=compact?624:886,hh=compact?768:570
  sheet(ww,hh,'Map of the Vale','Choose a landmark to follow its trail or fast travel.')
  const r=compact?158:199
  chart(compact?312:247,compact?285:325,r,true)
  const X=compact?34:486,Y=compact?466:120,a=compact?40:53,w=ww-X-34
  for(let i=0;i<7;i++){
   const q=i===6?home:destinations[i],y=Y+a*i
   let on=unlocked(i),focus=i===g.focus
   box(X,y,w,a-5,11,focus?'#fdf5cf':'#f5f2d312')
   circle(X+24,y+(a-5)/2,13,on?mint:gold,ink,1.4)
   label(i===6?'0':i+1,X+24,y+(a-5)/2-1,15,ink,'bold','center')
   label(q.name,X+48,y+(a-5)/2-1,18,focus?ink:white,'bold')
   label(on?'Travel':Math.round(distance(q,g.p))+' m',X+w-14,y+(a-5)/2-1,15,focus?ink:on?mint:gold,'bold','right')
   zone(X,y,w,a-5,()=>g.select(i===6?-1:i))
  }
  if(!compact){
   label('●  Wind lift',X,506,15,'#82e1fc');label('●  Sleeping',X+120,506,15,gold);label('●  Awake',X+250,506,15,mint)
   label('↑ ↓   Select       E   Confirm       M   Close',X,536,15,'#bddbd2')
  }
  p.restore()
 }
 function guide(){
  const compact=W<885,ww=compact?624:870,hh=compact?760:554
  sheet(ww,hh,'Field guide','Follow the prints. Use E for the action on screen, or Tab for more.')
  const rows=[
   ['W A S D','Move or swim'],['Shift','Sprint'],['Arrows','Look around'],['Right drag','Look with the mouse'],['Wheel','Zoom'],['Space','Jump, hold to glide'],['E','Use the shown action'],['Hold E','Keep smashing a target'],
   ['E in air','Ground pound'],['Tab','Choose another action'],['M','Map or floor plan'],['K','Quest journal'],['Esc','Settings and pause'],['Z','Indoor camera'],['P   /   O','Photo mode  /  save photo'],['C','Center camera']]
  const n=compact?16:8
  rows.forEach(([k,v],i)=>{
   const x=compact?73:38+406*Math.floor(i/n),y=127+(i%n)*(compact?33:40)
   box(x,y-13,111,27,6,'#ffffff19')
   label(k,x+55,y-1,15,gold,'bold','center')
   label(v,x+125,y-1,17)
  })
  box(35,hh-87,ww-70,1,1,'#ffedbe4a')
  label('X    Return to meadow',42,hh-48,17,white,'600')
  zone(36,hh-70,210,42,()=>g.warp(-1))
  box(ww-245,hh-68,205,42,21,gold)
  label('Resume     H / Esc',ww-142,hh-49,17,ink,'bold','center')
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
  box(x,y-21,w,42,21,shade,'#fffced40')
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
  box(mid-w/2,H-152,w,40,20,'#103635e6','#ffedac9c')
  label(g.toast,mid,H-133,17,gold,'bold','center');p.restore()
 }
 function journal(){
  const j=g.journal,compact=W<885,ww=compact?624:842,hh=compact?769:582
  const current=j.current
  sheet(ww,hh,'The waking valley',j.count+' of '+j.chapters.length+' chapters   ·   Explore in any order. Your discoveries are saved.')
  const x=37,dy=compact?52:32
  j.chapters.forEach(([k,title,tip],i)=>{
   const y=110+i*dy,done=j.marks.has(k),on=current?.[0]===k
   if(on)box(x-9,y-2,ww-56,dy-1,9,'#ffe99e24','#ffdc8066')
   circle(x+12,y+12,10,done?mint:on?gold:'#365f58',on||done?null:'#aacdb6')
   label(done?'✓':String(i+1),x+12,y+12,13,done||on?ink:white,'bold','center')
   label(title,x+36,y+12,16,on?gold:done?mint:white,'bold')
   label(tip,x+(compact?36:210),y+(compact?34:12),14,on?white:'#c1dfd5','500')
  })
  const toggle=()=>g.press('Enter')
  box(34,hh-69,241,42,21,'#ffffff18','#ffffff6b')
  label(j.override?'Follow chapter    E':j.enabled?'Hide quest hints    E':'Show quest hints    E',155,hh-49,16,white,'bold','center')
  zone(34,hh-69,241,42,toggle)
  box(ww-241,hh-69,205,42,21,gold)
  label('Resume    K / Esc',ww-139,hh-49,17,ink,'bold','center')
  zone(ww-241,hh-69,205,42,()=>g.press('KeyK'))
  p.restore()
 }
 function quest(x,y){
  const j=g.journal
  if(!j?.enabled||(!j.current&&!j.override))return
  const {title,tip}=j.guidance()
  p.font='600 15px '+sans
  const w=Math.max(261,p.measureText(tip).width+36)
  box(x,y,w,66,14,'#103635d9',j.flash>0?'#ffe398':'#ffe39866')
  key('K',x+13,y+20,24)
  label(title,x+48,y+19,18,gold,'bold')
  label(tip,x+15,y+46,15,white)
  zone(x,y,w,66,()=>g.press('KeyK'))
 }
 function plan(){
  const a=g.home,l=a.plan,ww=612,hh=585
  sheet(ww,hh,'Orchard House',a.visited.size+' / '+a.rooms.length+' rooms explored    ·    Use ↑ ↓ or select a floor')
  for(let i=0;i<2;i++){
   const x=39+i*270,y=108
   box(x,y,263,37,12,l===i?gold:'#ffffff18')
   label((i+1)+(i?'   Upstairs':'   Ground floor'),x+131,y+18,17,l===i?ink:white,'bold','center')
   zone(x,y,263,37,()=>{a.plan=i})
  }
  const f=14.65,X=306,Y=352
  const pin=a.game.clue>0?a.nearest():null
  for(const r of a.rooms){
   if(r.level!==l)continue
   let x=X+r.x*f,y=Y+r.z*f,w=r.w*f,h=r.d*f
   const visited=a.visited.has(r.name),on=pin?.room===r.name
   box(x-w/2+1,y-h/2+1,w-2,h-2,1,on?'#ffdc85':visited?'#cae4be':'#72968a')
   if(!r.x&&r.name!=='Entry Hall')y=Y-154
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
  label(pin?'Clue   ·   '+(pin.level?'Upstairs':'Ground floor')+'   ·   '+pin.room:'M   Close floor plan     ·     E   Use the front door',306,559,15,pin?gold:white,'600','center')
  p.restore()
 }
 function actions(){
  const options=actionsForMenu(g),step=44,hh=164+options.length*step
  sheet(510,hh,'Actions','Choose with ↑ ↓ or W S. Press E to confirm.')
  options.forEach(({label:title,id},i)=>{
   const y=109+i*step,on=i===g.actionFocus
   box(33,y,444,39,11,on?gold:'#fff9dc14')
   label(title,52,y+19,17,on?ink:white,'bold')
   if(on)label('E',446,y+19,16,ink,'bold','center')
   zone(33,y,444,39,()=>g.action(id))
  })
  label('Esc   Back to the valley',255,hh-31,15,'#bddbd2','600','center')
  p.restore()
 }
 function prompt(){
  const list=choices(g),top=list[0]
  if(!top)return
  p.font='bold 17px '+sans
  const more=list.length>1&&top.id!=='more'
  const w=p.measureText(top.label).width+72+(more?50:0)
  const x=(W-w)/2,y=H-87
  box(x,y-24,w,48,24,'#0c302df0','#fff1baad',1.4)
  box(x+9,y-16,32,32,11,gold)
  label('E',x+25,y-1,18,ink,'bold','center')
  label(top.label,x+53,y-1,17,white,'bold')
  zone(x,y-25,w-(more?47:0),50,()=>g.press('KeyE'))
  if(more){
   box(x+w-47,y-12,1,24,.5,'#ffdc8077')
   for(let i=-1;i<=1;i++)circle(x+w-24+i*7,y,2,gold)
   zone(x+w-47,y-24,47,48,()=>g.press('Tab'))
  }
 }
 function shortcuts(inside=false){
  const doc=[['Esc','Settings',()=>g.press('Escape')],['M',inside?'Floor plan':'Map',()=>g.press('KeyM')]]
  if(W>940)doc.push(['K','Quests',()=>g.press('KeyK')])
  strip(doc,24,H-35)
  const keys=[['Tab','Actions',()=>g.press('Tab')],['H','Guide',()=>g.press('KeyH')]]
  if(W>940)keys.unshift(inside?['Z',g.home.first?'Follow view':'First person',()=>g.press('KeyZ')]:['Space',g.swim?'Leap from water':g.grounded?'Jump / glide':'Glide'])
  strip(keys,W-24,H-35,true)
  prompt()
 }
 function indoor(){
  const a=g.home,t=a.game,mid=W/2,playing=t.state==='seek'
  const btn=k=>()=>g.press('Key'+k)
  if(t.state==='count'){
   box(0,0,W,H,0,'#092c2def')
   acorn(mid,H/2-115,2.3)
   label('Close your eyes…',mid,H/2-46,36,white,'italic bold','center',serif)
   label(String(Math.ceil(t.left)),mid,H/2+33,82,gold,'bold','center',serif)
   label('One Totoro on each floor',mid,H/2+113,19,white,'600','center')
   return
  }
  box(24,23,269,79,17,shade,'#ffe5b756')
  label(g.title,40,50,25,white,'italic bold','left',serif)
  label((a.level?'Upstairs':'Ground floor')+'    ·    '+a.visited.size+' / '+a.rooms.length+' rooms',41,81,15,mint)
  if(playing||t.state==='won'){
   const x=W-325
   box(x,23,301,103,17,'#0b3336d9','#ffe5b75c')
   label(playing?'Hide and seek':'Both found!',x+17,47,21,gold,'italic bold','left',serif)
   label(t.elapsed.toFixed(1)+' s',x+281,47,18,white,'bold','right')
   for(let i=0;i<2;i++){
    const y=79,X=x+24+i*130,found=t.targets[i]?.found||t.state==='won'
    circle(X,y,8,i?white:'#7dc2ed',ink)
    label((i?'White':'Blue')+(found?'  ✓':'  ?'),X+15,y,16,found?mint:white,'bold')
   }
   let tip=t.best?'Best time    '+t.best.toFixed(1)+' s':'E   Play another round'
   if(playing){
    const h=a.nearest(),d=distance(g.p,h)
    tip=t.clue>0?(h.level?'Upstairs':'Ground floor')+'   ·   '+h.room:
     h.level!==a.level?(a.level?'Listen downstairs…':'Listen upstairs…'):d<3?'Very close!':d<7?'Getting warmer…':'E    Ask for a clue'
   }
   label(tip,x+17,108,15,gold)
   zone(x,23,301,103,btn(playing?'Q':'J'))
  }else quest(24,114)
  toast(mid)
  shortcuts(true)
 }
 function draw(camera){
  const {width:w,height:h}=canvas
  scale=Math.min(Math.max(w/1320,Math.min(w/720,h/795)),h/670)
  if(w/h>=1.28)scale=Math.min(w/1280,h/700)
  if(g.panel)scale=Math.min(w/920,h/620)
  if(g.panel&&w/h<1.12)scale=Math.min(w/664,h/815)
  W=w/scale;H=h/scale
  hits.length=0;p.setTransform(scale,0,0,scale,0,0);p.clearRect(0,0,W,H)
  if(g.panel==='settings')return
  if(g.panel==='actions'){actions();return}
  if(g.panel){if(g.panel==='map')g.inside?plan():map();else if(g.panel==='journal')journal();else guide();return}
  if(g.free&&(!g.inside||g.home.game.state!=='count'))return
  if(g.inside)return indoor()
  const mid=W*.5
  if(g.rest){
   p.save();p.shadowColor=ink;p.shadowBlur=7*scale
   label('A shared dream',mid,49,34,white,'italic bold','center',serif)
   label('Free wind calls unlocked',mid,85,18,gold,'bold','center');p.restore()
   shortcuts()
   return
  }
  p.save();p.scale(1,.47)
  const wash=p.createRadialGradient(50,54,0,50,54,358)
  wash.addColorStop(0,'#0b383ad9');wash.addColorStop(.48,'#10343683');wash.addColorStop(1,'#12383600')
  p.fillStyle=wash;p.fillRect(0,0,430,435);p.restore()
  p.save();p.shadowColor='#0e323bde';p.shadowBlur=4*scale;p.shadowOffsetY=1*scale
  label(g.title,29,38,28,white,'italic bold','left',serif)
  if(g.title==='Acorn Pass'||g.title==='Dreaming Peak'||g.marker===5&&g.journal.override||['dream','trail','soar'].includes(g.journal.current?.[0])){
   label('Mountain acorns',31,70,16,white);label(g.trail.size+' / 7',178,70,17,gold,'bold')
  }else{
   label(g.activated.size===5?'All spirits awake':'Wake the spirits',31,70,16,white)
   label(g.activated.size+' / 5',177,70,17,gold,'bold')
  }
  p.restore()
  const mx=W-96,my=94
  chart(mx,my,62,false)
  key('M',mx+34,my+46,26);zone(mx-68,my-68,136,136,()=>g.press('KeyM'))
  const count=String(g.seeds),w0=44+count.length*11
  box(29,92,w0,32,16,shade,'#fff8d970')
  acorn(46,110,.88);label(count,61,107.5,16,white,'bold')
  quest(28,138)
  const goal=g.journal.enabled||g.journal.override?g.journal.destination():null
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
    diamond(x,y+4,7.7,gold,true);circle(x,y+4,2.5,ink)
   }
  }
  if(g.greeting&&g.toastTime<=0){
   const {i,title,text}=g.greeting,x=mid-267,y=H-200
   box(x,y,534,86,18,'#092c30f5','#fff2b2bf',1.4)
   circle(x+24,y+25,8,i?white:'#76b6ec')
   label(title,x+41,y+25,21,gold,'italic bold','left',serif)
   if(g.neighbor>=0){
    key('E',x+361,y+25,24);label('Hide and seek',x+394,y+24,16,white)
    zone(x+346,y+6,178,38,()=>g.press('KeyE'))
   }
   label(text,x+18,y+60,17)
  }else toast(mid)
  shortcuts()
 }
 function click(cx,cy){
  const rect=canvas.getBoundingClientRect(),x=(cx-rect.left)*W/rect.width,y=(cy-rect.top)*H/rect.height
  for(let b of hits)if(x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h){b.action();return true}
  return !!g.panel
 }
 return {draw,click}
}
