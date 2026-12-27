import {beds,projects} from './estate.js'
import {seasons} from './album.js'

import {library,memoryLibrary,limit} from './postcardStore.js'
import {lotOutline,postcardPose} from './postcardFit.js'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const label=card=>projects[card.kind]+' · Lot '+(card.lot+1)
const title=card=>label(card)+' · '+seasons[card.season]
const btn=(id,text,main=false)=>'<button type="button" data-pc="'+id+'"'+(main?' class="pc-main"':'')+'>'+text+'</button>'

function mount(stage,card,framed){
 const c=document.createElement('canvas'),w=stage.width,h=stage.height
 const pad=Math.max(8,Math.round(Math.min(w,h)*.036)),foot=Math.round(w*.096)
 c.width=w+pad*2;c.height=h+2*pad+foot
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fff6dc';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(stage,pad,pad)
 if(framed){
  ctx.strokeStyle='#926127';ctx.lineWidth=pad*.14
  ctx.strokeRect(pad*.73,pad*.73,w+.54*pad,h+.54*pad)
  ctx.fillStyle='#ecad3c'
  for(const x of [pad*.73,pad*1.27+w])for(const y of [pad*.73,pad*1.27+h]){
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4)
   ctx.fillRect(-pad*.35,-pad*.35,pad*.7,pad*.7);ctx.restore()
  }
 }
 ctx.fillStyle='#274e3e';ctx.textBaseline='middle'
 ctx.font='700 '+Math.round(w*.043)+'px Fraunces, Georgia'
 const cy=h+pad*1.5+foot*.5
 ctx.fillText(label(card),pad,cy,w*.56)
 ctx.textAlign='right';ctx.font='700 '+Math.round(w*.027)+'px Nunito, sans-serif'
 ctx.fillStyle=['#a2442a','#3f7342','#366682','#9a465c'][card.season]
 ctx.fillText('Mosslight  /  '+seasons[card.season],pad+w,cy,w*.38)
 const src=c.toDataURL('image/jpeg',.95)
 if(!src.startsWith('data:image/jpeg'))throw Error('Frame unavailable')
 return src
}
export function homesteadCamera({g,camera,stage,draw,hero,party,qa,prepare}){
 const dialog=document.createElement('dialog')
 dialog.id='postcards';dialog.setAttribute('aria-label','Homestead postcards')
 document.body.append(dialog)
 let angle,height,zoom,card,current,original,drag,items=[],epoch=0,busy=false,active=false,raf
 let pending,selected,outline,restoreFocus
 const photos=qa?memoryLibrary():library(g.slots?.media)
 const $=sel=>dialog.querySelector(sel)
 function reset(){angle=-18;height=5.8;zoom=1}
 function position(world){
  if(!active||!card)return
  outline??=lotOutline(world.userData.lots[card.lot],card.kind)
  postcardPose(camera,card,angle,height,zoom,outline)
  const button=$('[data-pc=snap]')
  if(button&&button.disabled!==!!g.preparingMaps){
   button.disabled=!!g.preparingMaps;button.textContent=button.disabled?'Textures loading…':'Snap'
  }
 }
 function render(world,renderScene){
  if(!active||!card)return renderScene()
  const hidden=[hero.root,...party.friends.map(f=>f.root),...(world.userData.harvestMarkers||[])].filter(o=>o.visible)
  const lot=world.userData.lots[card.lot],direction=camera.position.clone().sub(lot.position)
  direction.y=0;direction.normalize()
  for(const obj of [...world.userData.lots,...world.userData.homes]){
   if(!obj?.visible||obj===lot)continue
   const offset=obj.position.clone().sub(lot.position)
   if(offset.dot(direction)>2&&Math.abs(offset.x*direction.z-offset.z*direction.x)<5.6)hidden.push(obj)
  }
  for(const o of hidden)o.visible=false
  try{renderScene()}finally{for(const o of hidden)o.visible=true}
 }
 function refresh(){
  cancelAnimationFrame(raf)
  raf=requestAnimationFrame(()=>{if(active&&g.panel==='postcards')draw()})
 }
 function display(mode,body){
  epoch++;busy=false;drag=null
  dialog.dataset.mode=mode;dialog.innerHTML=body
  if(!dialog.open)dialog.showModal()
  dialog.querySelector('.pc-main,button')?.focus({preventScroll:true})
 }
 function heading(name,detail){
  return '<header><div><strong>'+name+'</strong><small>'+detail+'</small></div>'+btn('exit','Exit')+'</header>'
 }
 function frame(){
  current=null
  const range=(k,name,min,max,step,value)=>'<label>'+name+'<input type="range" aria-label="'+name+'" data-pc-range="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>'
  display('frame',heading(label(card),seasons[card.season]+' · Drag to orbit')+
   '<div class="pc-view" aria-label="Drag to turn the camera"></div><footer>'+
   range('orbit','Orbit',-180,180,1,angle)+range('height','Height',4.8,10,.1,height)+range('zoom','Zoom',.75,1.65,.05,zoom)+
   '<nav>'+btn('fit','Fit')+btn('reset','Reset')+btn('gallery','Gallery')+btn('snap','Snap',true)+'</nav></footer>')
  draw()
 }
 function open(i){
  if(g.valley.zone!=='estate'||active)return
  const kind=g.village.s.estate.plots[i]
  if(i!==undefined&&(!beds[i]||!kind))return
  restoreFocus=document.activeElement;prepare()
  original={position:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov}
  g.keys.clear();g.panel='postcards';active=true
  if(document.pointerLockElement)document.exitPointerLock()
  document.body.classList.add('pc-shooting')
  if(i===undefined)i=g.village.s.estate.plots.findIndex(Boolean)
  card=i>=0?{lot:i,kind:g.village.s.estate.plots[i],season:g.options.season}:null
  reset()
  if(kind)frame()
  else{gallery();draw()}
 }
 function exit(){
  if(!active)return
  if(pending)return discard('exit')
  epoch++;active=false;cancelAnimationFrame(raf)
  dialog.close();dialog.replaceChildren();document.body.classList.remove('pc-shooting')
  camera.position.copy(original.position);camera.quaternion.copy(original.rotation)
  camera.fov=original.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  outline=selected=pending=drag=current=original=card=null;items=[]
  requestAnimationFrame(()=>{if(!active)restoreFocus?.focus({preventScroll:true})})
  g.keys.clear();g.panel=''
 }
 function preview(item,note='',full=false){
  current=item;selected=null
  const back=pending&&item!==pending?btn('pending','Back to preview'):card?btn('frame',item.id?'Camera':'Retake'):''
  display('proof',heading('Homestead postcard',title(item))+'<div class="pc-proof"><img alt="Your homestead"></div>'+
   '<footer><small role="status"></small><nav>'+btn('gallery','Gallery')+(full?btn('pending','Back to preview'):back)+
   btn('download','Download JPG')+(item.id?btn('delete','Remove'):full?btn('replace','Replace a postcard',true):btn('save','Save on device',true))+'</nav></footer>')
  $('img').src=item.src
  $('[role=status]').textContent=note||(item.id?'Saved on this device':'12 local prints · Separate from save exports')
 }
 function compare(item){
  selected=item
  display('compare',heading('Replace this postcard?',title(item))+
   '<div class="pc-proof"><figure><img alt="Saved print"><figcaption>Saved</figcaption></figure><figure><img alt="New print"><figcaption>New</figcaption></figure></div>'+
   '<footer><nav>'+btn('pending','Cancel')+btn('download','Download JPG')+btn('swap','Replace',true)+'</nav></footer>')
  current=pending
  const images=dialog.querySelectorAll('img')
  images[0].src=item.src;images[1].src=pending.src
 }
 function discard(where){
  preview(pending,'Discard this unsaved photo?')
  $('footer nav').innerHTML=btn('pending','Cancel')+btn('download','Download JPG')+btn('discard-'+where,'Discard photo')
  $('[data-pc=pending]').focus()
 }
 async function gallery(replace=false){
  current=pending
  display(replace?'replace':'gallery',heading(replace?'Replace a postcard':'Homestead postcards','Local gallery · Separate from save exports')+
   '<section class="pc-grid"></section><footer><small role="status">Opening gallery…</small><nav>'+(pending?btn('pending',replace?'Cancel':'Back to preview',true)+btn('download','Download JPG'):card?btn('frame','Camera',true):'')+'</nav></footer>')
  const visit=epoch
  try{
   const result=await photos('list')
   if(visit!==epoch)return
   items=result.reverse().filter(p=>Number.isInteger(p.id)&&Number.isInteger(p.lot)&&beds[p.lot]&&Number.isInteger(p.kind)&&projects[p.kind]&&Number.isInteger(p.season)&&seasons[p.season]&&typeof p.src==='string'&&p.src.startsWith('data:image/jpeg'))
   $('.pc-grid').innerHTML=items.map((p,i)=>btn('view-'+i,'<img alt="">'+title(p))).join('')
   $('.pc-grid').querySelectorAll('img').forEach((img,i)=>{img.src=items[i].src})
   $('[role=status]').textContent=items.length?items.length+' of '+limit+' saved · '+(replace?'Choose an old print to compare.':'Download JPGs before changing devices.'):'Choose a built lot and take your first postcard.'
  }catch{if(visit===epoch)$('[role=status]').textContent='Gallery unavailable. You can still download your pictures.'}
 }
 async function handle(id){
  if(busy||!active)return
  if(id==='exit')return exit()
  if(id==='pending'&&pending)return preview(pending)
  if(id.startsWith('discard-')){pending=null;return id==='discard-frame'?frame():exit()}
  if(id==='gallery'||id==='replace')return gallery(id==='replace')
  if(id==='frame')return pending?discard('frame'):frame()
  if(id==='reset'||id==='fit'){if(id==='reset')reset();else zoom=1;frame();return}
  if(id==='snap'&&!g.preparingMaps){
   try{draw();pending={...card,angle,height,zoom,src:mount(stage,card,g.village.s.fair?.run?.badges&4)};preview(pending)}
   catch{$('header small').textContent='Camera unavailable · Please try again'}
   return
  }
  if(id.startsWith('view-')){
   const item=items[Number(id.slice(5))]
   return dialog.dataset.mode==='replace'?compare(item):preview(item)
  }
  if(!current)return
  if(id==='download'){
   const a=document.createElement('a')
   a.href=current.src;a.download='Mosslight - '+title(current)+'.jpg';dialog.append(a);a.click();a.remove()
  }
  if(id==='delete'){
   $('footer nav').innerHTML=btn('cancel','Cancel')+btn('confirm','Remove postcard')
   $('[role=status]').textContent='Remove this local copy?'
   $('[data-pc=cancel]').focus();return
  }
  if(id==='cancel')return preview(current)
  if(id==='save'||id==='confirm'||id==='swap'){
   busy=true
   const visit=epoch
   try{
    if(id==='confirm'){
     await photos('delete',current)
     if(visit===epoch)gallery()
    }else{
     const key=await photos(id==='save'?'add':'replace',pending,selected)
     if(visit===epoch){
      const saved={...pending,id:key}
      pending=null;preview(saved,'Saved to your local gallery')
     }
    }
   }catch(e){
    if(visit!==epoch)return
    if(e.message==='Full')preview(pending,'12 of 12 saved',true)
    else preview(pending||current,e.message==='Changed'?'That print changed. Reopen Gallery to try again.':'Cannot update gallery · Try again or download a JPG.')
   }finally{if(visit===epoch)busy=false}
  }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();handle(pending&&dialog.dataset.mode!=='proof'?'pending':'exit')})
 dialog.addEventListener('click',e=>{const b=e.target.closest('[data-pc]');if(b)handle(b.dataset.pc)})
 dialog.addEventListener('input',e=>{
  const input=e.target
  if(input.dataset.pcRange==='orbit')angle=+input.value
  if(input.dataset.pcRange==='height')height=+input.value
  if(input.dataset.pcRange==='zoom')zoom=+input.value
  refresh()
 })
 dialog.addEventListener('pointerdown',e=>{
  if(!e.target.matches('.pc-view')||e.button!==0)return
  e.target.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,h:height}
 })
 dialog.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  angle=Math.round(((drag.a+(drag.x-e.clientX)*300/innerWidth+540)%360)-180)
  height=clamp(drag.h+(e.clientY-drag.y)*8/innerHeight,4.8,10)
  $('[data-pc-range=orbit]').value=angle
  $('[data-pc-range=height]').value=height
  refresh()
 })
 dialog.addEventListener('lostpointercapture',()=>{drag=null})
 for(const type of ['keydown','mousedown','mouseup','wheel'])dialog.addEventListener(type,e=>e.stopPropagation())
 return g.postcards={open,exit,position,render,get active(){return active&&!!card}}
}
