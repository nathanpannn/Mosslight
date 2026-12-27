import {V, distance, destinations, clamp} from '../src/land.js'
import {gate} from '../src/villageMap.js'
import {choices} from '../src/actions.js'
import {makePanels, valleyArt} from './panels.js'
import {areas} from '../src/stories.js'
import {stationery} from '../src/woodland.js'
import {stampsForBag,titles} from '../src/slots.js'
import {makeGestures} from './gestures.js'

// A user can host both editions on one origin without mixing their settings.
export function mobileStore(store){
 return {edition:'phone',getItem:key=>store.getItem('phone.'+key),setItem:(key,value)=>store.setItem('phone.'+key,value),removeItem:key=>store.removeItem('phone.'+key)}
}

const paths={
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 shrink:'<path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/>',
 print:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M3 17l6-7 5 6 3-3 4 4"/><circle cx="16" cy="9" r="1.6"/>',
 photos:'<path d="M2 8Q2 6 4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2Z"/><circle cx="12" cy="13" r="4"/>',
 bag:'<path d="M8 6V4c0-3 8-3 8 0v2M5 8C6 4 18 4 19 8l2 10q0 4-4 4H7q-4 0-4-4ZM7 13h10v6H7zm3-4h4"/>',
 story:'<path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6ZM19 2v5M16.5 4.5h5"/>',
 down:'<path d="M12 3v17m-6-6 6 6 6-6"/>',
 hand:'<path d="M8 12V4a1.55 1.55 0 0 1 3.1 0v6-7a1.5 1.5 0 1 1 3 0v7-5.8a1.5 1.5 0 0 1 3 0V11 7a1.5 1.5 0 0 1 3 0v7c0 5-2.3 8-7 8h-.6c-2.8 0-4.7-1.4-6.3-4L3 12.7c-1.2-2.1.9-3.8 2.6-2L8 13"/>',
 leap:'<path d="M12 16V3M6 9l6-6 6 6M5 16l3-2m8 0 3 2M3 21l5-2m8 0 5 2"/>',
 glide:'<path d="M12 19v-6C10 10 6 8 2 8c1 6 4 9 10 11Zm0 0c6-2 9-6 10-13-5 1-8 3-10 7M4 4l3 1"/>',
 more:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19.5" cy="12" r="2"/></g>',
 guide:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14M5 9h3m-3 4h3m8-4h3m-3 4h3"/>',
 cog:'<path d="m10 2-.6 2.4-2 .9L5 4.1 2 9l2 1.8v2.4L2 15l3 4.9 2.4-1.2 2 .9L10 22h4l.6-2.4 2-.9 2.4 1.2 3-4.9-2-1.8v-2.4L22 9l-3-4.9-2.4 1.2-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.4"/>',
 eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 pin:'<path d="m12 2 8 10-8 10-8-10Z" fill="#ffda79" stroke="#193930"/><circle cx="12" cy="12" r="2" fill="#14392f" stroke="none"/>',
 map:'<path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6 3V6"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="9" rx="2.6" ry="3.3" transform="rotate(-23 4 9)"/><ellipse cx="12" cy="5.4" rx="2.7" ry="3.6"/><ellipse cx="20" cy="9" rx="2.6" ry="3.3" transform="rotate(23 20 9)"/><path d="M5 16Q12 5 19 16C23 23 16 21 12 20.7S1 23 5 16Z"/></g>',
 nut:'<g transform="rotate(24 12 12)" stroke="#0f3328" stroke-width="1.2"><path d="M5 11Q4 18 12 23Q20 18 19 11Z" fill="#ffc460"/><path d="M4 12Q4 3 12 6Q20 4 20 12Q11 15 4 12Z" fill="#bd7341"/><path d="M12 6Q9 1 20 1Q19 7 12 6Z" fill="#c7e990"/></g>',
 smash:'<path d="M3 14 7 8l-1-4 7-2 6 6-2 5-4-1-8 10-3-3 8-9m8 7 2 3m1-6 2 1m-9 4v3"/>',
 up:'<path d="m7 14 5-5 5 5"/>',
 chat:'<path d="M5 17C0 13 1 3 12 3s14 15 0 15H9l-5 3Z"/><path d="M7 11h.1m5 0h.1m5 0h.1" stroke-width="2.8"/>',
 leaf:'<path d="M5 18C0 6 15 7 21 2c1 14-5 20-16 16Zm-2 4 12-12"/>',
 swipe:'<path d="M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4"/>',
 door:'<path d="M4 21V3h13v18M4 3l9 3v15l-9-1m6-7h.2M2 21h20"/>'
}
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'
const texts={craft:'Craft',newBed:'Plot',guideFarm:'Find',plant:'Plant',water:'Water',pick:'Pick',place:'Place',bag:'Items',guest:'Visit',more:'Actions',smash:'Smash',restore:'Regrow',replant:'Replant',invite:'Play',resume:'Resume',clue:'Clue',talk:'Talk',stone:'Wake',door:'Enter',tag:'Tag',soar:'Soar',giant:'Rest',rise:'Get up',slam:'Slam',lift:'Lift',wind:'Wind',view:'View',map:'Map',porch:'Garden'}
const signs={smash:'smash',slam:'smash',restore:'leaf',replant:'leaf',talk:'chat',invite:'paw',tag:'paw',door:'door',soar:'glide',lift:'glide',clue:'eye',stone:'leaf'}
const text=(el,str)=>{if(el.textContent!==str)el.textContent=str}
function button(id,title,symbol,word=''){
 return '<button id="ml-'+id+'" type="button" aria-label="'+title+'">'+icon(symbol)+'<span>'+word+'</span></button>'
}
function markup(){
 return `
 <div class="ml-top">
  <div class="ml-place"><strong></strong><span>${icon('nut')}<b></b></span></div>
  <button id="ml-quest" type="button" aria-label="Quest journal">
   <span>${icon('pin')}<b></b><i>›</i></span><small></small>
  </button>
  <div class="ml-quick">
   ${button('stories','The Living Valley','story','Stories')}
   ${button('items','Inventory and crafting','bag','Items')}
   ${button('photos','Seasonal photography journal','photos','Photos')}
  </div>
 </div>
 <div class="ml-nav">
  <div>${button('guide','Field guide','guide')}${button('settings','Settings','cog')}</div>
  <button id="ml-map" type="button" aria-label="Map and travel"><canvas width="192" height="192"></canvas><b>N</b><span>${icon('map')}</span></button>
  <section class="ml-capture">${button('screen','Full screen','expand')}${button('postcard','Save postcard','print')}</section>
 </div>
 ${button('lot','Take lot postcard','print','Take lot postcard')}
 <div id="ml-goal" hidden><span></span>${icon('pin')}</div>
 <div id="ml-toast" role="status" hidden></div>
 <div id="ml-tip">${icon('swipe')}Swipe to look</div>
 <div id="ml-stick" role="group" aria-label="Drag to walk. Push to the edge to sprint.">
  ${icon('up').repeat(4)}
  <div id="ml-knob">${icon('paw')}</div>
 </div>
 <div class="ml-buttons">
  ${button('jump','Jump or hold to glide','leap','Jump')}
  ${button('action','Actions','hand','Actions')}
  ${button('more','More actions','more')}
 </div>
 <div id="ml-tools" hidden>
  <small></small><div>
  <button id="ml-put" type="button"><img alt=""><span>Place</span></button>
  <button id="ml-rotate" type="button">Rotate</button>
  <button id="ml-recover" type="button">Recover</button>
  <button id="ml-stow" type="button">Done</button>
  </div>
 </div>
 ${button('smash','Smash nearby object','smash','Smash')}
 <div id="ml-count" hidden>${icon('paw')}<strong>Close your eyes…</strong><b></b><span>One Totoro on each floor</span></div>
 `
}

function compass(canvas,g){
 const p=canvas.getContext('2d'),factor=96/57
 let last=-1,season=-1
 return ()=>{
  if(g.inside)return
  if(season===g.options.season&&last>=0&&g.time-last<.06)return
  last=g.time;season=g.options.season
  p.setTransform(1,0,0,1,96,96)
  p.fillStyle='#75957b';p.fillRect(-96,-96,192,192)
  p.drawImage(valleyArt(g),(-160-g.p.x)*factor,(-160-g.p.z)*factor,320*factor,320*factor)
  p.lineWidth=4;p.strokeStyle='#183e36'
  for(const [i,q] of [...destinations,gate].entries()){
   const tracked=q===gate?g.village?.tracking:i===g.marker
   let x=(q.x-g.p.x)*factor,y=(q.z-g.p.z)*factor
   const r=Math.hypot(x,y)
   if(r>80){
    if(!tracked)continue
    x*=78/r;y*=78/r
   }
   if(r<15)continue
   p.fillStyle=(i===5?g.found:g.activated.has(i))?'#86f3b3':'#ffdd78'
   p.beginPath();p.moveTo(x,y-10);p.lineTo(x+9,y);p.lineTo(x,y+10);p.lineTo(x-9,y);p.closePath();p.stroke();p.fill()
   if(tracked){p.strokeStyle='#fffbea';p.lineWidth=2;p.beginPath();p.arc(x,y,14,0,Math.PI*2);p.stroke();p.lineWidth=4;p.strokeStyle='#183e36'}
  }
  const quest=g.village?.guardian?.guide()?.target
  const homestead=g.village?.estate?.gate
  for(const [q,symbol] of [[homestead,'H'],[quest===homestead?null:quest||g.village?.events?.target(),'★']]){
   if(!q)continue
   let x=(q.x-g.p.x)*factor,y=(q.z-g.p.z)*factor
   const d=Math.hypot(x,y)
   if(d<14||d>80&&q!==quest)continue
   if(d>80){x*=76/d;y*=76/d}
   p.fillStyle='#183e36';p.beginPath();p.arc(x,y,12,0,Math.PI*2);p.fill()
   p.fillStyle='#fff5c8';p.textAlign='center';p.font='bold 17px system-ui';p.fillText(symbol,x,y+6)
   if(q===quest&&symbol==='H'){
    p.lineWidth=2;p.strokeStyle='#ffda78';p.stroke()
    p.fillStyle='#183e36';p.beginPath();p.arc(x+10,y-10,8,0,Math.PI*2);p.fill()
    p.fillStyle='#ffda78';p.font='bold 13px system-ui';p.fillText('★',x+10,y-5)
   }
  }
  p.rotate(g.aim)
  p.fillStyle='#fffbd785';p.beginPath();p.moveTo(0,0);p.arc(0,0,68,-2.25,-.89);p.fill()
  p.lineJoin='round';p.fillStyle='#fffceb';p.lineWidth=5
  const arrow=new Path2D('M0 -21L15 13 0 7 -15 13Z');p.stroke(arrow);p.fill(arrow)
 }
}

function seekHint(g){
 const t=g.home.game,near=g.home.nearest()
 if(t.state==='won')return 'Best time  ·  '+t.best.toFixed(1)+' s'
 if(!near)return 'Both found!'
 if(t.clue>0)return (near.level?'Upstairs':'Downstairs')+' · '+near.room
 if(near.level!==g.home.level)return near.level?'Listen upstairs…':'Listen downstairs…'
 const d=distance(g.p,near)
 return d<3?'Very close!':d<7?'Getting warmer…':'Tap Clue to reveal a trail'
}

export function makeHud(hud,g,stage,interact,start,refresh,pointer){
 stationery(hud.getContext('2d'))
 const root=document.createElement('div')
 root.id='ml';root.innerHTML=markup();document.body.append(root)
 const $=q=>root.querySelector(q)
 const map=$('#ml-map'),updateMap=compass($('canvas'),g)
 const place=$('.ml-place strong'),seeds=$('.ml-place b'),quest=$('#ml-quest'),chapter=$('#ml-quest b'),hint=$('#ml-quest small')
 const count=$('#ml-count'),counter=$('#ml-count b'),toast=$('#ml-toast'),tip=$('#ml-tip'),goal=$('#ml-goal'),meters=$('#ml-goal span')
 const action=$('#ml-action'),jump=$('#ml-jump'),more=$('#ml-more'),stick=$('#ml-stick'),knob=$('#ml-knob')
 const point=new V()
 let lastWarp=g.warpCount,lastPanel='',lastCount=false,looked=false
 const press=key=>{interact(key);if(g.panel)gestures.reset();refresh()}
 const v=g.valley,f=g.farm,smash=$('#ml-smash'),stories=$('#ml-stories'),items=$('#ml-items')
 const tools=$('#ml-tools'),put=$('#ml-put'),rotate=$('#ml-rotate'),recover=$('#ml-recover'),stow=$('#ml-stow')
 const stamps=stampsForBag()
 let chosen=null,aimed=false,mode=''
 const center=()=>{pointer.center();chosen=null;aimed=false}
 function aim(x,y){
  if(g.inside||g.rest||v.zone||v.flight||f.placing||g.free)return
  const rect=stage.getBoundingClientRect()
  pointer.aim((x-rect.left)/rect.width,(y-rect.top)/rect.height)
  chosen=pointer.hitPiece()
  aimed=true
  if(!chosen&&!f.equipped)center()
 }
 const gestures=makeGestures({g,stage,stick,knob,jump,action,more,smash,press,start,aim,center})
 const panels=makePanels(g,press,refresh)
 function onTap(el,fn){el.addEventListener('click',()=>{
  if(g.panel)return
  start();fn();refresh()
 })}
 onTap($('#ml-settings'),()=>{gestures.reset();g.settings.open()})
 onTap($('#ml-guide'),()=>press('KeyH'))
 const screen=$('#ml-screen'),lot=$('#ml-lot')
 let fallback=!document.fullscreenEnabled,focus=false,changing=false
 function screenLabel(){
  const full=!!document.fullscreenElement
  const title=full?'Exit full screen':focus?'Exit Focus view':fallback?'Focus view':'Full screen'
  screen.setAttribute('aria-label',title);screen.title=title
  screen.innerHTML=icon(full||focus?'shrink':'expand')+(fallback?'<span>'+title+'</span>':'')
  root.classList.toggle('ml-focus',focus)
 }
 g.toggleScreen=async()=>{
  if(changing)return
  changing=true
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(fallback)focus=!focus
   else await document.documentElement.requestFullscreen()
  }catch{
   fallback=!document.fullscreenElement
   g.message(fallback?'Full screen unavailable · Try Focus view':'Use your browser to exit full screen')
  }finally{changing=false;screenLabel();refresh()}
 }
 screenLabel()
 document.addEventListener('fullscreenchange',screenLabel)
 onTap(screen,g.toggleScreen)
 onTap($('#ml-postcard'),()=>press('KeyO'))
 onTap(lot,()=>{gestures.reset();g.postcards.open(+lot.dataset.index)})
 onTap(map,()=>press('KeyM'))
 onTap(quest,()=>press(v.zone||g.journal.guidance().story||g.journal.guidance().tracked?'KeyU':'KeyK'))
 onTap(stories,()=>press('KeyU'))
 onTap($('#ml-photos'),()=>{gestures.reset();g.photos.open()})
 onTap(items,()=>{gestures.reset();g.satchel.open()})
 onTap(rotate,()=>press('KeyZ'))
 onTap(put,()=>{if(pointer.place())center()})
 onTap(recover,()=>{if(chosen&&f.pieces.includes(chosen))f.recover(chosen);center()})
 onTap(stow,()=>{if(f.equipped)f.selectSlot(f.slot);center()})
 for(const ev of ['resize','orientationchange'])window.addEventListener(ev,center)
 function building(){
  if(chosen&&!f.pieces.includes(chosen))center()
  tools.hidden=!!(v.zone||v.flight||g.inside||g.rest||f.placing||(!chosen&&!f.equipped))
  if(tools.hidden)return
  const n=f.quantity(),q=f.proposal
  recover.hidden=!chosen
  put.hidden=!f.equipped
  rotate.hidden=!f.equipped||f.slot!==2
  if(put.dataset.slot!==String(f.slot)){
   put.dataset.slot=f.slot;put.querySelector('img').src=stamps[f.slot].url
  }
  text(put.querySelector('span'),q?.stump?'Replant':'Place · '+n)
  put.disabled=!n
  const name=titles[f.slot]
  const note=!f.equipped?'Recover '+titles[chosen.slot].toLowerCase()+'?':!n?name+' · Empty':q?.error||
   (q?.stump?'Replant · 1 spirit seed':q?.joint?'Snapped to post':name+(aimed?' · Tap to adjust':' · Tap ground to aim'))
  text(tools.querySelector('small'),note)
 }
 function setButton(el,name,symbol,label){
  if(el.dataset.state===name&&el.getAttribute('aria-label')===label)return
  el.dataset.state=name
  el.setAttribute('aria-label',label)
  el.innerHTML=icon(symbol)+'<span>'+name+'</span>'
 }
 // The label row can grow when hints wrap or the phone rotates. Cache the
 // occupied edges rather than measuring layout on every camera frame.
 const topBar=$('.ml-top'),quick=$('.ml-quick'),navBar=$('.ml-nav'),actionsBar=$('.ml-buttons')
 let edges
 function measureHud(){
  const a=topBar.getBoundingClientRect(),last=$('#ml-photos').getBoundingClientRect()
  const b=navBar.getBoundingClientRect(),c=stick.getBoundingClientRect(),d=actionsBar.getBoundingClientRect()
  edges={left:a.left,right:innerWidth-b.right,topEnd:Math.max(a.right,last.right),topBottom:a.bottom,
   navStart:b.left,navBottom:b.bottom,stickEnd:c.right,stickTop:c.top,actionsStart:d.left,actionsTop:d.top}
 }
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(measureHud)
  for(const el of [root,topBar,navBar,quick,stick,actionsBar])observer.observe(el)
 }
 window.addEventListener('resize',measureHud)
 function marker(camera,visible){
  const ring=v.flight==='storm'&&v.rings[v.ring]
  const dest=ring||visible&&!v.flight&&!v.zone&&!g.inside&&!g.rest&&!g.greeting&&g.journal.destination()
  const d=dest&&distance(dest,g.p)
  goal.hidden=!dest||d<4||(g.nearGiant&&dest.z<-100)||(!toast.hidden&&innerHeight>innerWidth)
  if(goal.hidden)return
  const w=innerWidth,h=innerHeight,portrait=h>w
  point.set(dest.x,ring?dest.y:g.terrain.height(dest.x,dest.z)+3.6,dest.z).project(camera)
  let x=w*.5*(1+point.x),y=h*.5*(1-point.y)-8
  if(point.z>1||point.z<0||x<28||x>w-28){
   x=(dest.x-g.p.x)*Math.cos(g.aim)+(dest.z-g.p.z)*Math.sin(g.aim)>0?w-32:32
   y=h*.44
  }
  if(!edges)measureHud()
  const e=edges
  x=clamp(x,e.left+31,w-e.right-31)
  const upper=Math.max(x<e.topEnd+34?e.topBottom:0,x>e.navStart-34?e.navBottom:0)
  const lower=Math.min(x<e.stickEnd+18?e.stickTop:h,x>e.actionsStart-18?e.actionsTop:h)
  // A very short screen may fit just the diamond between two buttons.
  meters.hidden=lower-upper<53
  const min=Math.max(45,upper+(meters.hidden?15:37))
  const max=Math.min(lower-16,h-(portrait?128:61))
  goal.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(clamp(y,min,Math.max(min,max)))+'px,0)'
  text(meters,(g.village?.guardian?.guide()?.target?'★ ':'')+Math.round(d)+' m')
 }
 function draw(camera){
  const t=g.home.game,waiting=g.inside&&t.state==='count'
  const context=[v.zone,v.flight,f.placing,g.inside].join('/')
  if(mode!==context||g.warpCount!==lastWarp){mode=context;center();gestures.reset()}
  if(g.panel!==lastPanel||lastWarp!==g.warpCount||lastCount!==waiting){
   lastWarp=g.warpCount;lastPanel=g.panel;lastCount=waiting;gestures.reset()
  }
  panels.sync()
  root.hidden=!!g.panel
  if(g.panel)return
  count.hidden=!waiting
  root.classList.toggle('counting',waiting)
  if(waiting){text(counter,String(Math.ceil(t.left)));return}
  root.classList.toggle('inside',g.inside)
  root.classList.toggle('photo',!!g.free)
  const special=!!(v.zone||v.flight||f.placing)
  $('#ml-photos').hidden=special||g.inside
  building()
  map.hidden=special;items.hidden=special||g.rest
  $('#ml-guide').hidden=special
  stories.hidden=f.placing||v.flight==='storm'
  const inRoom=v.zone==='dwelling'
  const dragon=v.flight==='dragon'
  text(stories.querySelector('span'),inRoom?'Room':v.zone==='village'?'Village':dragon?'Cloud Orchard':'Stories')
  stories.setAttribute('aria-label',inRoom?'Decorate cottage':v.zone==='village'?'Village plan':dragon?'Visit Cloud Orchard':'The Living Valley')
  quest.disabled=!!(v.flight||f.placing)
  text(place,inRoom?g.village.dwelling.name():v.zone==='sanctuary'?g.village.sanctuaries.title():v.zone==='expedition'?g.village.journeys.title():areas[v.zone]||v.district()||g.title);text(seeds,String(g.seeds))
  const seeking=g.inside&&['seek','won'].includes(t.state)
  const hints=g.journal.enabled||g.journal.override
  const guide=g.journal.guidance()
  let title=guide.title,detail=guide.tip
  if(g.rest){title='A shared dream';detail='Tap Soar to ride the wind'}
  else if(seeking){
   title=(t.state==='won'?'Both found!':t.targets.filter(q=>q.found).length+' / 2 found')+' · '+t.elapsed.toFixed(1)+' s'
   detail=seekHint(g)
  }else if(!hints){title='Quests';detail=''}
  else if(g.inside)detail=(g.home.level?'Upstairs':'Ground floor')+' · '+g.home.visited.size+' / '+g.home.rooms.length+' rooms'
  else if(!guide.tracked&&g.journal.current?.[0]==='move'&&!g.journal.override)detail=g.options.footprints?'Drag the stick along the tracks':'Drag the stick to walk'
  const near=v.near(),ring=v.flight==='storm'&&v.rings[v.ring]
  const lotIndex=v.zone==='estate'&&near?.key.startsWith('field:estate:lot:')?Number(near.key.split(':').pop()):-1
  lot.hidden=lotIndex<0||!g.village.s.estate.plots[lotIndex]
  if(!lot.hidden&&lot.dataset.index!==String(lotIndex))lot.dataset.index=lotIndex
  if(v.zone){
   title=v.zone==='sanctuary'?g.village.sanctuaries.hint():v.zone==='expedition'?g.village.journeys.hint():near?.name||v.goal()?.name||areas[v.zone]
   detail=inRoom?'Tap Room to decorate · Exit to return':near?.key.startsWith('enterHome:')?'Walk through the front door or tap Enter':near?'Tap Visit to interact':v.zone==='village'?(g.village.guide.tip()?'Village → Tutorial · '+g.village.guide.tip():'Tap Village to build or invite friends'):'Use the stick to explore · Exit to return'
  }else if(v.flight){
   title=dragon?'Riding Haku':'Ring '+(v.ring+1)+' / 5'
   detail=ring&&Math.abs(ring.y-g.p.y)>6?(ring.y>g.p.y?'Climb':'Descend')+' to the ring':'Hold Up or Down to change altitude'
  }else if(f.placing){title='Place a plot';detail=f.error||'Move or swipe to aim · Tap Place'}
  else if(near){title=near.name;detail='Tap Visit to interact'}
  else if(!g.inside&&guide.task==='fence'&&f.equipped&&f.slot===2)detail='Tap a post to join · Rotate to turn'
  else if(!g.inside&&g.journal.current?.[0]==='restore'&&g.drops.nearest(16))detail='Walk over the glowing drop to collect it'
  const story=guide.story&&!v.flight&&!f.placing&&!seeking&&!g.rest&&!['village','estate','dwelling','expedition','loft','sanctuary'].includes(v.zone)
  if(story){
   title=guide.title
   detail=guide.touch||guide.tip
   if(guide.chapter&&v.zone!=='castle'&&!g.inside){
    const [name,progress]=guide.chapter.split('  ·  ')
    const prefix=progress&&title.includes(name)?progress:guide.chapter
    detail=(prefix+' · '+detail).replace(/(\d) m$/,'$1\u00a0m')
   }
  }
  const label=story?'Story guide · '+title+' · '+detail:'Quest journal'
  if(quest.getAttribute('aria-label')!==label)quest.setAttribute('aria-label',label)
  text(chapter,title);text(hint,detail)
  const mapLabel=g.inside?'Floor plan':'Map and travel'
  if(map.getAttribute('aria-label')!==mapLabel)map.setAttribute('aria-label',mapLabel)
  if(!special)updateMap()
  const options=choices(g),primary=options[0]
  const canBreak=!special&&!g.rest&&!g.inside&&!g.swim&&!!(g.attention||!g.grounded)
  const hit=canBreak&&(!g.grounded||!primary||primary.id==='guideFarm'||
   (primary?.id==='restore'&&g.journal.current?.[0]!=='restore'))
  smash.hidden=!canBreak||hit
  action.dataset.key=hit?'Mouse0':primary||special?'KeyE':'Tab'
  jump.dataset.key=g.inside?'KeyZ':v.zone||f.placing?'Tab':'Space'
  more.dataset.key=v.flight?'ShiftLeft':'Tab'
  more.hidden=!!(v.zone||f.placing||(!v.flight&&!hit&&!primary))
  setButton(more,v.flight?'Down':'',v.flight?'down':'more',v.flight?'Descend':'More actions')
  if(v.flight)setButton(action,'Land','leaf','Land')
  else if(v.zone){
   action.hidden=!near
   if(near)setButton(action,near.key.startsWith('enterHome:')?'Enter':inRoom?near.key==='out'?'Exit':near.key.startsWith('furnish:')?'Move':'Style':'Visit','chat',near.name)
  }else if(hit){
   const what=g.attention
   const label=!g.grounded?'Slam':'Smash'
   setButton(action,label,'smash',label==='Slam'?'Ground slam':'Smash '+(what.tree?'tree':what.kind==='wood'?'crate':what.kind==='berry'?'berry bush':what.kind))
  }else if(primary){
   const id=primary.id
   let label=texts[id]||primary.label.split(' ')[0].slice(0,8)
   if(id==='stone'&&primary.label==='Fast travel')label='Travel'
   if(id==='door'&&g.inside)label='Exit'
   setButton(action,label,signs[id]||'hand',primary.label)
  }else setButton(action,'Actions','hand','Actions')
  if(!v.zone)action.hidden=false
  if(v.flight)setButton(jump,'Up','up','Ascend')
  else if(v.zone)setButton(jump,'Exit','door','Exit area')
  else if(f.placing)setButton(jump,'Cancel','door','Cancel plot')
  else if(g.inside)setButton(jump,g.home.first?'Follow':'View','eye',g.home.first?'Follow camera':'First person')
  else if(g.rest)setButton(jump,'Soar','glide','Soar over the valley')
  else if(!g.grounded&&!g.swim)setButton(jump,'Glide','glide','Hold to glide')
  else setButton(jump,g.swim?'Leap':'Jump','leap',g.swim?'Leap from water':'Jump or hold to glide')
  const planting=!special&&primary?.id==='replant'&&!f.proposal?.stump
  const msg=g.toastTime>0?g.toast:g.skillCue?.until>g.time?g.skillCue.label:planting?primary.label:g.greeting?g.greeting.title+' · '+g.greeting.text:''
  toast.hidden=!msg
  if(msg)text(toast,msg)
  marker(camera,hints||v.step()||f.pin)
  if(Math.abs(g.aim)>.08||Math.abs(g.pitch-.224)>.09||g.time>20||g.journal.marks.has('move'))looked=true
  tip.hidden=special||!tools.hidden||looked||!!msg||!hints||g.inside
 }
 return {draw,reset:gestures.reset}
}
