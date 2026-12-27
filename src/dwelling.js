import {people} from './stories.js'
import {sleepUntil,dateLabel} from './clock.js'
import {furniture,centre,spots,occupied,placement,validLayout} from './cottageFurniture.js'
import {workshop} from './workshop.js'
import {lots} from './lots.js'

export const surfaces=[
 ['Walls',['Buttermilk','Sage','Rose clay','Rain blue'],[0xffe2a4,0xb5cfa5,0xe6a08c,0x99bed2]],
 ['Floor',['Oak','Walnut','Birch','Chestnut'],[0xb87843,0x794734,0xe4b875,0x9e533b]],
 ['Rug',['Fern','Poppy','Lagoon','No rug'],[0x4f804f,0xb04435,0x287181,0]]
]
const safeLayout=a=>validLayout(a)&&(!a.some(o=>o?.x!==undefined)||!placement(a))
export const validRoom=r=>!!r&&Array.isArray(r.style)&&(r.fire===undefined||typeof r.fire==='boolean')&&(r.shelf===undefined||typeof r.shelf==='boolean')&&(r.layout===undefined||safeLayout(r.layout))&&(r.undo===undefined||safeLayout(r.undo))&&r.style.length===3&&r.style.every(n=>Number.isInteger(n)&&n>=0&&n<4)
export const roomOf=p=>p?.room||{style:[0,0,0]}

export function makeDwelling(t){
 const {v,g,s}=t
 let index=-1,upper=false
 const plot=()=>index===-2?(upper?s.estate.loft:s.estate):s.plots[index]
 const room=()=>roomOf(plot())
 const name=()=>index===-2?(upper?'My loft':'My homestead'):'Cottage '+(lots[index]?.label||'')
 function enter(i){
  if(i===-2&&v.zone==='estate'&&s.estate){index=i;upper=false;if(!v.enter('dwelling'))return false;v.pos.set(0,0,3.35);return true}
  if(v.zone!=='village'||s.plots[i]?.kind!=='home'||!Number.isInteger(i))return false
  index=i
  if(!v.enter('dwelling')){index=-1;return false}
  v.pos.set(0,0,3.35)
  g.message(name()+' · '+(g.stick?'Tap Room':'Press U')+' to decorate')
  return true
 }
 function doorway(x,z){
  const i=Math.round(x/7)+3+(Math.round(z/7)+2)*7
  const l=lots[i]
  return l&&s.plots[i]?.kind==='home'&&Math.abs(x-l.x)<.94&&z-l.z>=2.28&&z-l.z<=2.62?i:-1
 }
 function leave(){
  if(v.zone==='dwelling'&&index===-2){
   if(!v.enter('estate'))return false
   index=-1;v.pos.set(0,0,-9);return true
  }
  if(v.zone!=='dwelling'||!v.enter('village'))return false
  if(plot()?.kind==='home')t.approach(index)
  else v.pos.set(0,0,3.5)
  index=-1;t.route.arrived();g.heading=0
  return true
 }
 function blocked(x,z){
  return occupied(plot()?.room?.layout,x,z)||Math.abs(x)>5.73||Math.abs(z)>4.85||(Math.abs(x)<2.09&&z< -3.26)
 }
 function near(){
  if(v.pos.z>3.95&&Math.abs(v.pos.x)<1.55)return {name:'Step outside',key:'out'}
  const layout=plot()?.room?.layout
  let closest=2.32,target
  if(layout)for(const [i,o] of layout.entries())if(o){
   const [x,z]=centre(o,i),d=Math.hypot(v.pos.x-x,v.pos.z-z)
   if(d<closest){closest=d;target={key:'furnish:'+i,name:'Arrange '+furniture[o.kind].name.toLowerCase()}}
  }
  if(target)return target
  if(v.pos.z< -2.16&&Math.abs(v.pos.x)<2.28)return {name:'Decorate cottage',key:'room'}
 }
 function style(k,n){
  if(v.zone!=='dwelling'||!plot()||!Number.isInteger(k)||!surfaces[k]||!Number.isInteger(n)||n<0||n>3)return false
  const r=room()
  r.style[k]=n;plot().room=r;t.save();return true
 }
 const stairs=()=>index===-2&&s.estate.rank===3
 function floor(){
  if(v.zone!=='dwelling'||!stairs())return false
  s.estate.loft??={room:{style:[1,1,0]}}
  upper=!upper;v.pos.set(0,0,3.35);g.heading=Math.PI;t.save();return true
 }
 return {name,room,plot,enter,leave,doorway,blocked,near,style,floor,stairs,get upper(){return upper}}
}
export function roomMenu(g,{render,heading,action,close}){
 const t=g.village,h=t.dwelling
 const btn=(id,label,cls='',off=false)=>action('room/'+id,label,cls,off)
 const furnish=workshop(t,{render,heading,btn})
 function show(id=''){
  if(t.v.zone!=='dwelling')return
  const [op,a,b]=id.split(':')
  if(op==='fire'||op==='shelf'){
   const room=h.room()
   room[op]=!(room[op]??(op==='fire'))
   h.plot().room=room;t.save()
  }
  if(op==='sit'){
   const o=h.room().layout?.[+a]
   if(o&&['sofa','chair'].includes(o.kind)){
    const [x,z]=centre(o,+a);close()
    g.seat={x,z,turn:o.turn,plot:h.plot()};g.message('Seated · Walk to stand');return
   }
  }
  if(op==='read'){
   render(heading('Bookcase','A cottage library')+'<section>'+people.map(p=>g.valley.done(p.i)?'<article><h3>'+p.title+'</h3><p>'+p.blurb+'</p><p>'+t.walks.memory(p.i)+'</p></article>':'').join('')+btn('styleMenu','Return to room')+'</section>')
   return
  }
  if(op==='sleep'){sleepUntil(g,+a);close();g.message(dateLabel(g));return}
  if(op==='out'){close();h.leave();return}
  if(op==='walk'){close();return}
  if(op==='floor'){h.floor();id=''}
  if(op==='furnish')return furnish(a,b)
  if(op==='styleMenu'||op==='room')id=''
  if(op==='style')h.style(+a,+b)
  const r=h.room(),area=t.v.dialog.querySelector('.c-room')
  const scroll=area?.scrollTop||0
  const rows=surfaces.map(([title,labels,colors],k)=>'<fieldset><legend>'+title+'</legend><div class="row">'+labels.map((label,n)=>
   btn('style:'+k+':'+n,'<i style="background:'+(colors[n]?'#'+colors[n].toString(16).padStart(6,'0'):'transparent')+'"></i>'+label,r.style[k]===n?'selected':'')).join('')+'</div></fieldset>').join('')
  render(heading(h.name(),'Room style')+'<section class="v-style c-room">'+
   (h.plot()?.guest>=0&&t.walks?.memory(h.plot().guest)?'<p>'+t.walks.memory(h.plot().guest)+'</p>':'')+'<div class="row">'+btn('furnish','Furniture','main')+btn('walk','View room')+(h.stairs()?btn('floor',h.upper?'Downstairs':'Up to loft'):'')+'</div><p>Free finishes save as you go. Open Furniture to craft or buy.</p>'+rows+
   '<p>Rest in the cottage · '+dateLabel(g)+'</p><div class="row">'+[8,18].map(h=>btn('sleep:'+h,(h===8?'Morning':'Evening')+(g.clock.time>=h?' · next day':' · today'))).join('')+'</div><div class="row">'+btn('fire',r.fire===false?'Light fire':'Put out fire')+((t.s.fair.run.badges||t.s.fair.run.lantern)?btn('shelf',r.shelf?'Store trophies':'Display Lantern Run trophies'):'')+'</div><footer>'+btn('out','Step outside')+'</footer></section>', 'room/'+(id||'walk'))
  const el=t.v.dialog.querySelector('.c-room')
  el.scrollTop=scroll
  for(const item of el.querySelectorAll('fieldset button'))item.setAttribute('aria-pressed',String(item.classList.contains('selected')))
 }
 return show
}
