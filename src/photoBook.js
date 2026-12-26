import {chapters,seasons,prizes,makeAlbum,viewfinder} from './album.js'
import {assembly} from './magic.js'
import * as T from 'three'

// Painted placeholders give each assignment a recognizable silhouette.
const pictures={
 finch:'<path d="M40 73q15 4 28-21 10-20 27-9l9 7 10 3-13 5Q95 94 64 81l-27 6 14-11Z"/><circle cx="92" cy="49" r="2.6" fill="#fff7d9"/>',
 mill:'<path d="m62 89 7-42 10-8 11 8 8 42zm16-40L55 28l7-7 17 27 21-23 8 6-27 19 23 20-7 7-18-25-21 23-6-8Z"/>',
 house:'<path d="M36 82V61h90v21zm-9-21 24-21h58l24 21z"/><path d="M59 82V51l14-22h12l14 22v31" fill="#ffe9b6"/><path d="M67 82V61h24v21zm7-42h10v11H74z"/>',
 wings:'<path d="M79 62C37-7 27 51 59 65c-26 27 18 32 21 3 8 31 47 22 21-3 34-19 20-67-20-3l6-24-7 15-8-15Z"/>',
 friends:'<path d="M36 84Q26 69 46 46l7-21 7 15 10-14 2 22q22 25 4 36zm52 0q-9-10 4-25l3-14 7 11 8-10 2 13q14 15 5 25z"/>',
 fir:'<path d="m80 23-22 28h9L51 67h11L44 83h72L98 67h11L93 51h10z"/><path d="m80 12 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#fffbbe"/>',
 giant:'<path d="m24 82q-6-25 18-29l8-18 7 16 10-15 1 17q33-10 58 23l13 6z"/>',
 portrait:'<path d="M43 88Q29 58 58 41l3-24 12 18h13l12-18 3 24q30 23 15 47z"/><g fill="#fff2cd"><circle cx="62" cy="51" r="5"/><circle cx="97" cy="51" r="5"/><ellipse cx="80" cy="83" rx="25" ry="14"/></g>',
 gate:'<path d="M38 31q40 9 84 0l-6 12H44zm9 20h66v6H47zm10-11h8v49h-8zm38 0h8v49h-8z"/>'
}
const cameraIcon='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 8Q2 6 4 6h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2Z"/><circle cx="12" cy="13" r="4"/></svg>'
function illustration(key){
 return '<svg class="ph-sketch" aria-hidden="true" viewBox="0 0 160 102" preserveAspectRatio="xMidYMid slice"><circle cx="115" cy="30" r="18" fill="#fff1b6"/><path fill="currentColor" opacity=".24" d="M0 59 32 29 79 67 117 44 160 61v42H0Z"/><path fill="currentColor" opacity=".42" d="M0 81Q41 53 112 77l48-12v38H0Z"/><g fill="currentColor">'+pictures[key]+'</g><path fill="currentColor" d="M0 82q26-9 63 1t97-5v25H0Z"/><path stroke="#fff5d0" fill="none" d="M10 25V11h14m112 0h14v14M10 77v14h14m112 0h14V77"/></svg>'
}
function prizeChimes(scene,t){
 const a=assembly()
 for(const x of [-1.92,1.92]){
  const tone=x<0?0x4ebcbd:0xe3564f
  a.cylinder(0xfac65c,x,-.146,0,.016,.34,.016)
  a.ball(tone,x,-.4,0,.198,.16,.198)
  a.cylinder(0xffdb8d,x,-.499,0,.198,.048,.198)
  a.cylinder(0xffe2a3,x,-.66,0,.012,.32,.012)
  a.box(x<0?0xffe5a2:0xcceff4,x,-.976,0,.169,.463,.021)
  a.ball(tone,x,-.93,.016,.05,.05,.017)
 }
 const bells=a.done()
 bells.position.set(73,t.height(73,22)+4.26,6.84+22)
 bells.visible=false;bells.name='Journal wind chimes';scene.add(bells)
 return bells
}
function thumbnail(src){
 const c=document.createElement('canvas')
 for(const width of [520,420,326,220]){
  const f=Math.min(1,width/Math.max(src.width,src.height))
  c.width=Math.max(1,Math.round(src.width*f));c.height=Math.max(1,Math.round(src.height*f))
  const ctx=c.getContext('2d')
  ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,c.width,c.height)
  const small=c.toDataURL('image/jpeg',.79)
  if(small.length<55000)return small
 }
 throw Error('Could not make a thumbnail. Please try again.')
}
function download(src,title){
 const a=document.createElement('a')
 a.download='Mosslight - '+title+'.jpg';a.href=src;document.body.append(a);a.click();a.remove()
}
export function photoBook({g,scene,store,stage,draw,life,holiday,magic,party,hero,camera}){
 const album=makeAlbum(g,store),bells=prizeChimes(scene,g.terrain)
 const check=viewfinder(g,camera,life,holiday,magic,party,hero)
 const book=document.createElement('dialog'),finder=document.createElement('div')
 book.id='ph-book';book.setAttribute('aria-label','Seasonal photography journal')
 finder.id='ph-view';finder.hidden=true
 const btn=(action,label,cls='')=>'<button type="button" data-ph="'+action+'" class="'+cls+'">'+label+'</button>'
 finder.innerHTML='<div class="ph-meter"><strong></strong><span></span></div><i class="ph-frame" hidden></i><div class="ph-shoot">'+
   btn('zoom','1×')+
   btn('toggle','Show Totoro')+btn('snap',cameraIcon+'<span>Snap</span>','ph-primary')+btn('album','Journal')+btn('exit','Exit')+'</div>'
 document.body.append(finder,book)
 const meter=finder.querySelector('.ph-meter'),toggle=finder.querySelector('[data-ph=toggle]')
 const focusRing=finder.querySelector('.ph-frame'),zoomButton=finder.querySelector('[data-ph=zoom]')
 zoomButton.title='Zoom in on the framed subject'
 zoomButton.setAttribute('aria-label','Change camera zoom')
 let zoom=1,centre={x:.5,y:.5}
 function magnify(factor){
  if(factor===1){
   if(zoom!==1)camera.clearViewOffset()
   centre={x:.5,y:.5}
  }else{
   // Crop around the subject without rotating the player's movement axes.
   const clamp=u=>Math.min(1-.5/factor,Math.max(.5/factor,u))
   const focus=check.focus||{x:.5,y:.5}
   centre={x:clamp(centre.x+(focus.x-.5)/zoom),y:clamp(centre.y+(focus.y-.5)/zoom)}
   const w=camera.aspect*1000
   camera.setViewOffset(w,1000,w*(centre.x-.5/factor),1000*(centre.y-.5/factor),w/factor,1000/factor)
  }
  zoom=factor
  zoomButton.textContent=zoom+'×'
 }
 let early=null
 function progress(){
  if(!early||!book.open)return
  const btn=book.querySelector('[data-ph=recapture]')
  if(!btn)return
  btn.disabled=!!g.preparingMaps
  btn.textContent=g.preparingMaps?'Textures loading…':'Recapture at full quality'
 }
 let season=0,target=null,shown=false,choice=null,shot=null,photo=null,displayed='',lastCheck=-1
 function close(){
  if(book.open)book.close()
  g.panel='';g.keys.clear();early=null;shot=null;choice=null;photo=null
 }
 function exit(){
  close();magnify(1);hero.root.visible=true;g.free=false;g.photoDepth=0;target=null;finder.hidden=true
 }
 function pause(){
  g.keys.clear();g.panel='album';finder.hidden=true
  if(document.pointerLockElement)document.exitPointerLock()
  if(!book.open)book.showModal()
 }
 function open(page=g.options.season,notice=''){
  pause();early=null;season=page;photo=shot=choice=null
  const cards=chapters[page],active=page===g.options.season,n=album.count
  const prize=prizes.find(p=>p.count>n)
  const count=i=>chapters[i].filter(c=>album.photos[c.id]).length
  const title=!album.persisted&&n?'Session only · Export your save now':notice||(prize?'At '+prize.count+' photos · '+prize.name:'Collection complete · Starlight cap unlocked')
  book.dataset.season=page
  book.innerHTML='<header><div><small>FIELD NOTES  &nbsp; / &nbsp; '+n+' OF 12</small><h2>Seasonal photos</h2></div>'+
   btn('exit','Close')+'</header><nav>'+[3,1,0,2].map(i=>btn('page'+i,seasons[i]+' <small>'+count(i)+'/3</small>',page===i?'ph-active':'')).join('')+
   '</nav><div class="ph-scroll"><p class="ph-note">'+(active?'Choose a subject, frame it and press Snap.':'Switch to '+seasons[page]+' in Settings → Graphics to take these photos.')+'</p>'+
   '<div class="ph-grid">'+cards.map((c,i)=>{
    const saved=album.photos[c.id]
    return '<button type="button" data-ph="card'+i+'" class="ph-card">'+(saved?'<img alt="" src="'+saved+'">':illustration(c.subject))+
     '<strong>'+(saved?'✓ &nbsp;':'')+c.title+'</strong><span>'+(saved?'View photograph':c.tip)+'</span></button>'
   }).join('')+'</div></div><footer><div><b>'+title+'</b><span>'+
   (!album.persisted&&n?'Storage is full or unavailable.':n>=8?'Wind chimes at Orchard House · Hats in Barber':n>=4?'Your beret is in the Barber wardrobe.':'You can revisit any season in Settings.')+
   '</span></div>'+btn('camera',cameraIcon+'Camera','ph-primary')+'</footer>'
  book.querySelector('.ph-active').focus({preventScroll:true})
 }
 function enter(card=null){
  if(g.valley?.zone||g.valley?.flight||g.farm.placing||g.inside){
   exit();g.message('Return outdoors to use the seasonal camera');return
  }
  close();magnify(1);g.free=true;target=card;g.greeting=null;g.keys.clear()
  if(document.pointerLockElement)document.exitPointerLock()
  shown=card?.subject==='portrait'
  displayed='';lastCheck=-1
  update(true)
 }
 function match(){
  if(target)return {card:target,hint:check(target)}
  const cards=chapters[g.options.season]
  const card=[...cards].sort((a,b)=>Number(!!album.photos[a.id])-Number(!!album.photos[b.id])).find(c=>!check(c))
  return {card,hint:card?'':'Frame a subject or take a postcard'}
 }
 function update(force=false){
  bells.visible=album.count>=8;bells.rotation.x=.203+.095*Math.sin(g.time*2.46)
  finder.hidden=!g.free||!!g.panel||g.inside
  hero.root.visible=!g.free||g.inside||shown
  if(!g.free||g.inside){g.photoDepth=0;if(zoom!==1)magnify(1)}
  if(finder.hidden)return
  if(target&&target.season!==g.options.season)target=null
  if(!force&&g.time-lastCheck<.11)return
  lastCheck=g.time
  const {card,hint}=match(),name=card?.title||seasons[g.options.season]+' · Free camera'
  g.photoDepth=check.focus?.depth||0
  focusRing.hidden=zoom>1||!!hint||!['wings','finch','friends'].includes(card?.subject)
  if(!focusRing.hidden){
   focusRing.style.left=(check.focus.x*100)+'%';focusRing.style.top=(check.focus.y*100)+'%'
  }
  const detail=g.preparingMaps?'Textures loading · You can still take a photo':hint||((album.photos[card.id]?'Retake':'In frame')+'  ·  Snap when ready')
  const key=name+detail+shown
  if(key===displayed)return
  displayed=key
  meter.querySelector('strong').textContent=name
  meter.querySelector('span').textContent=(shown?'Totoro in frame · ':'Totoro hidden · ')+detail
  meter.classList.toggle('ph-found',!hint)
  toggle.setAttribute('aria-pressed',String(shown))
  toggle.textContent=shown?'Hide Totoro':'Show Totoro'
 }
 function preview(src,card,fresh=false,hint='',second=false){
  pause()
  choice=card;photo=src
  book.dataset.season=season
  const original=card&&album.photos[card.id],label=card?.title||'Valley postcard'
  book.innerHTML='<header><div><small>'+seasons[season].toUpperCase()+' &nbsp; / &nbsp; '+(fresh?'NEW PHOTO':'JOURNAL')+'</small><h2>'+label+'</h2></div>'+btn('album','Journal')+
   '</header><div class="ph-proof"><img alt="'+label+'"></div><footer><div><b>'+(hint||(fresh?(original?'Replace your previous photo?':'A new page for your journal'):'Saved in your journal'))+
   '</b><span>'+(fresh?'Download now for full resolution.':'The journal keeps a compact copy.')+'</span></div><div class="ph-row">'+
   btn('download','Download')+(early?(second?btn('first','View first photo'):btn('recapture','Textures loading…')):'')+(fresh||season===g.options.season?btn('retake','Retake'):'')+
   (fresh&&card?btn('keep',original?'Replace':'Keep photo','ph-primary'):'')+'</div></footer>'
  book.querySelector('img').src=src
  progress()
  book.querySelector('.ph-primary, [data-ph=download]').focus({preventScroll:true})
 }
 function snap(second=false){
  if(g.panel||!g.free)return
  try{
   update(true);draw()
   const {card,hint}=match()
   season=g.options.season
   const src=stage.toDataURL('image/jpeg',.95)
   if(!src.startsWith('data:image/jpeg'))throw Error()
   const ok=card&&!hint
   const small=ok?thumbnail(stage):null
   if(!second)early=g.preparingMaps?{src,card:ok?card:null,small,hint:ok?'':hint}:null
   preview(src,ok?card:null,true,second?'Full quality · Compare with your first photo':early?'Early photo · Keep it or recapture when ready':ok?'':hint,second)
   shot=small
  }catch{
   if(second&&early){preview(early.src,early.card,true,'Recapture failed · First photo retained');shot=early.small}
   else{exit();g.message('Camera unavailable. Please try again.')}
  }
 }
 function handle(action){
  if(action==='album')open(book.open?season:g.options.season)
  else if(action==='exit')exit()
  else if(action==='camera')enter()
  else if(action==='zoom'){magnify(zoom===4?1:zoom*2);update(true)}
  else if(action==='toggle'){shown=!shown;update(true)}
  else if(action==='snap')snap()
  else if(action==='recapture'&&early&&!g.preparingMaps){
   g.panel='';snap(true)
  }
  else if(action==='first'&&early){
   preview(early.src,early.card,true,'First photo · '+(early.hint||'Ready to keep'));shot=early.small
  }
  else if(action==='download')download(photo,choice?.title||g.title)
  else if(action==='retake')enter(choice||target)
  else if(action==='keep'&&choice&&shot){
   try{
    const prize=album.keep(choice.id,shot)
    open(season,prize?'Unlocked · '+prize.name:'Saved · '+choice.title)
   }catch(e){book.querySelector('footer b').textContent=e.message}
  }else if(action.startsWith('page'))open(Number(action.at(-1)))
  else if(action.startsWith('card')){
   const c=chapters[season][Number(action.at(-1))],saved=album.photos[c.id]
   if(saved)preview(saved,c)
   else if(season===g.options.season)enter(c)
   else open(season,'Choose '+seasons[season]+' in Settings → Graphics')
  }
 }
 book.addEventListener('cancel',e=>{e.preventDefault();exit()})
 for(const el of [finder,book]){
  for(const event of ['mousedown','mouseup','wheel'])el.addEventListener(event,e=>e.stopPropagation())
  el.addEventListener('click',e=>{const action=e.target.closest('button')?.dataset.ph;if(action)handle(action)})
 }
 return g.photos={open,enter,exit,snap,update,progress}
}
