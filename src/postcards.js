import {beds,projects} from './estate.js'
import {seasons} from './album.js'

const limit=12
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const label=card=>projects[card.kind]+' · Lot '+(card.lot+1)
const title=card=>label(card)+' · '+seasons[card.season]
const btn=(id,text,main=false)=>'<button type="button" data-pc="'+id+'"'+(main?' class="pc-main"':'')+'>'+text+'</button>'

// The gallery is optional local media. Keep large images out of the save,
// which needs to remain writable even on a device with limited storage.
function library(){
 let opening
 function database(){
  return opening??=new Promise((resolve,reject)=>{
   const request=indexedDB.open('mosslight-postcards',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('prints',{keyPath:'id',autoIncrement:true})
   request.onerror=()=>reject(request.error)
   request.onblocked=()=>reject(Error('Busy'))
   request.onsuccess=()=>{
    const db=request.result
    db.onversionchange=()=>{db.close();opening=null}
    resolve(db)
   }
  })
 }
 return async (op,item)=>{
  const db=await database()
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('prints',op==='list'?'readonly':'readwrite'),store=tx.objectStore('prints')
   let result
   if(op==='list')result=store.getAll()
   else if(op==='delete')store.delete(item)
   else{
    // Count and insert in one transaction, even with two windows open.
    const count=store.count()
    count.onsuccess=()=>{
     if(count.result>=limit){tx.abort();return}
     result=store.add(item)
    }
   }
   tx.onabort=()=>reject(tx.error||Error('Full'))
   tx.oncomplete=()=>resolve(result?.result)
  })
 }
}
export function postcardPose(camera,card,angle,height,zoom){
 const {x,z}=beds[card.lot],a=angle*Math.PI/180
 const centre=[0,1.75,.7,1.55,1.55,1.55,1.55,.55,.62,.4,1.48][card.kind]
 // Keep the camera high enough to clear roofs on the next lot.
 const reach=4.6,vertical=height-centre
 camera.position.set(x+Math.sin(a)*reach,height,z+Math.cos(a)*reach)
 camera.lookAt(x,centre,z)
 camera.fov=2*Math.atan(3.65/(Math.hypot(reach,vertical)*Math.min(1,camera.aspect)*zoom))*180/Math.PI
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function mount(stage,card){
 const c=document.createElement('canvas'),w=stage.width,h=stage.height
 const pad=Math.max(8,Math.round(Math.min(w,h)*.036)),foot=Math.round(w*.096)
 c.width=w+pad*2;c.height=h+2*pad+foot
 const ctx=c.getContext('2d')
 ctx.fillStyle='#fff6dc';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(stage,pad,pad)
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
 const memory=[]
 const photos=qa?async(op,item)=>{
  if(op==='list')return [...memory]
  if(op==='delete'){const k=memory.findIndex(p=>p.id===item);if(k>=0)memory.splice(k,1);return}
  const id=(memory.at(-1)?.id||0)+1
  memory.push({...item,id});return id
 }:library()
 const $=sel=>dialog.querySelector(sel)
 function reset(){angle=-18;height=5.8;zoom=1}
 function position(){
  if(!active||!card)return
  postcardPose(camera,card,angle,height,zoom)
  const button=$('[data-pc=snap]')
  if(button&&button.disabled!==!!g.preparingMaps){
   button.disabled=!!g.preparingMaps;button.textContent=button.disabled?'Textures loading…':'Snap'
  }
 }
 function render(world,renderScene){
  if(!active||!card)return renderScene()
  const hidden=[hero.root,...party.friends.map(f=>f.root),...(world.userData.harvestMarkers||[])].filter(o=>o.visible)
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
   '<nav>'+btn('reset','Reset')+btn('gallery','Gallery')+btn('snap','Snap',true)+'</nav></footer>')
  draw()
 }
 function open(i){
  if(g.valley.zone!=='estate'||active)return
  const kind=g.village.s.estate.plots[i]
  if(i!==undefined&&(!beds[i]||!kind))return
  prepare()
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
  epoch++;active=false;cancelAnimationFrame(raf)
  dialog.close();dialog.replaceChildren();document.body.classList.remove('pc-shooting')
  camera.position.copy(original.position);camera.quaternion.copy(original.rotation)
  camera.fov=original.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  drag=current=original=card=null;items=[]
  g.keys.clear();g.panel=''
 }
 function preview(item,note=''){
  current=item
  display('proof',heading('Homestead postcard',title(item))+'<div class="pc-proof"><img alt="Your homestead"></div>'+
   '<footer><small role="status"></small><nav>'+btn('gallery','Gallery')+(card?btn('frame',item.id?'Camera':'Retake'):'')+
   btn('download','Download JPG')+(item.id?btn('delete','Remove'):btn('save','Keep',true))+'</nav></footer>')
  $('img').src=item.src
  $('[role=status]').textContent=note||(item.id?'Saved on this device':'Download a copy or keep it here.')
 }
 async function gallery(){
  current=null
  display('gallery',heading('Homestead postcards','On this device · Separate from seasonal photos')+
   '<section class="pc-grid"></section><footer><small role="status">Opening gallery…</small><nav>'+(card?btn('frame','Camera',true):'')+'</nav></footer>')
  const visit=epoch
  try{
   const result=await photos('list')
   if(visit!==epoch)return
   items=result.reverse().filter(p=>Number.isInteger(p.id)&&Number.isInteger(p.lot)&&beds[p.lot]&&Number.isInteger(p.kind)&&projects[p.kind]&&Number.isInteger(p.season)&&seasons[p.season]&&typeof p.src==='string'&&p.src.startsWith('data:image/jpeg'))
   $('.pc-grid').innerHTML=items.map((p,i)=>btn('view-'+i,'<img alt="">'+title(p))).join('')
   $('.pc-grid').querySelectorAll('img').forEach((img,i)=>{img.src=items[i].src})
   $('[role=status]').textContent=items.length?items.length+' / '+limit+' saved · Download JPGs before changing devices.':'Choose a built lot and take your first postcard.'
  }catch{if(visit===epoch)$('[role=status]').textContent='Gallery unavailable. You can still download your pictures.'}
 }
 async function handle(id){
  if(id==='exit')return exit()
  if(busy||!active)return
  if(id==='gallery'){items=[];return gallery()}
  if(id==='frame')return frame()
  if(id==='reset'){reset();frame();return}
  if(id==='snap'&&!g.preparingMaps){
   try{draw();preview({...card,src:mount(stage,card)})}
   catch{$('header small').textContent='Camera unavailable · Please try again'}
   return
  }
  if(id.startsWith('view-'))return preview(items[Number(id.slice(5))])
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
  if(id==='save'||id==='confirm'){
   busy=true
   const visit=epoch
   try{
    if(id==='save'){
     const key=await photos('add',current)
     if(visit===epoch)preview({...current,id:key},'Saved to your local gallery')
    }else{
     await photos('delete',current.id)
     if(visit===epoch)gallery()
    }
   }catch(e){
    if(visit===epoch)$('[role=status]').textContent=e.message==='Full'?'Gallery full · Download this photo or remove an older one.':'Cannot update gallery · Download a JPG to keep your photo.'
   }finally{if(visit===epoch)busy=false}
  }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();exit()})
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
