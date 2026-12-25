// Each finger keeps the control it started on, even when it crosses the HUD.
export function makeGestures({g,stage,stick,knob,jump,action,more,smash,press,start,aim,center}){
 const axis=g.stick={x:0,z:0,sprint:false}
 const held=new Map(),camera=new Map()
 const codes=new Map([[jump,'Space'],[action,'KeyE']])
 if(more)codes.set(more,'Tab')
 if(smash)codes.set(smash,'Mouse0')
 const command=el=>el.dataset?.key||codes.get(el)
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))

 function steer(p,x,y){
  const dx=x-p.cx,dz=y-p.cy,d=Math.hypot(dx,dz)
  const radius=d/p.radius
  // A little hysteresis at the outer ring avoids flickering between walk and run.
  const strength=clamp((radius-.12)/.64,0,1)
  const scale=strength/(d||1)
  axis.x=dx*scale;axis.z=dz*scale
  axis.sprint=radius>=(axis.sprint?.77:.88)
  stick.toggleAttribute('data-sprint',axis.sprint)
  const travel=Math.min(1,p.travel/(d||1))
  knob.style.transform='translate('+dx*travel+'px,'+dz*travel+'px)'
  // Moving should also leave the scripted conversation and dream cameras.
  if(strength&&(g.rest||g.greeting))press('KeyW')
 }
 function separation(){
  const [a,b]=camera.values()
  return Math.max(24,Math.hypot(a.x-b.x,a.y-b.y))
 }
 function move(e){
  const p=held.get(e.pointerId)
  if(!p)return
  if(g.panel){reset();return}
  if(p.el===stick){steer(p,e.clientX,e.clientY);if(axis.x||axis.z)center?.();return}
  if(p.el!==stage)return
  if(g.valley?.zone&&g.valley.zone!=='village')return
  if(aim&&!p.drag&&camera.size===1&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<6)return
  p.drag=true;center?.()
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  const before=camera.size===2?separation():0
  p.x=e.clientX;p.y=e.clientY
  if(before){
   const distance=g.zoom*before/separation()
   g.zoom=g.inside?clamp(distance,3.2,7.25):clamp(distance,4.6,14.6)
  }else g.look(dx*2,dy*1.55)
 }
 function down(e){
  const el=e.currentTarget,id=e.pointerId
  if(g.panel||e.button!==0)return
  e.preventDefault()
  if(held.has(id)||el===stage&&camera.size>=2)return
  if(el!==stage&&el.hasAttribute('data-active'))return
  start()
  const p={el,x:e.clientX,y:e.clientY}
  held.set(id,p)
  // Some browsers lose capture when a system gesture starts. Window-level
  // release handlers still retire the pointer if capture is unavailable.
  try{el.setPointerCapture(id)}catch{}
  if(el===stage){
   if(camera.size){p.drag=true;for(const other of camera.values())other.drag=true}
   camera.set(id,p);return
  }
  el.toggleAttribute('data-active',true)
  if(el===stick){
   const rect=stick.getBoundingClientRect()
   p.cx=rect.left+rect.width/2;p.cy=rect.top+rect.height/2
   p.radius=Math.max(1,Math.min(rect.width,rect.height)/2)
   p.travel=Math.max(0,p.radius-knob.offsetWidth/2)
   steer(p,p.x,p.y)
  }else{
   const key=p.key=command(el),warp=g.warpCount
   g.keys.add(key);press(key)
   if(g.panel||warp!==g.warpCount)reset()
  }
 }
 function release(id){
  const p=held.get(id)
  if(!p)return
  held.delete(id)
  const el=p.el
  if(el===stage)camera.delete(id)
  else{
   el.removeAttribute('data-active')
   if(el===stick){
    axis.x=axis.z=0;axis.sprint=false
    stick.removeAttribute('data-sprint')
    knob.style.transform=''
   }else if(![...held.values()].some(q=>q.key===p.key))g.keys.delete(p.key)
  }
  if(el.hasPointerCapture?.(id))el.releasePointerCapture(id)
 }
 function reset(){
  for(const id of held.keys())release(id)
 }
 for(const el of [stage,stick,...codes.keys()]){
  el.style.touchAction='none'
  el.addEventListener('pointerdown',down)
  el.addEventListener('lostpointercapture',e=>{if(e.target===el)release(e.pointerId)})
  el.addEventListener('contextmenu',e=>e.preventDefault())
  el.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation()
   // Support assistive technology that issues a click with no pointer.
   if(!e.detail&&!e.pointerType&&!g.panel&&codes.has(el)){
    start();press(command(el))
   }
  })
 }
 window.addEventListener('pointermove',move,{passive:true})
 window.addEventListener('pointerup',e=>{
  if(!held.has(e.pointerId))return
  const p=held.get(e.pointerId)
  if(p.el===stage&&!p.drag&&!g.panel&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<9)aim?.(e.clientX,e.clientY)
  release(e.pointerId)
  if(e.pointerType==='touch')start() // iOS audio may require the end of a tap.
 })
 window.addEventListener('pointercancel',e=>release(e.pointerId))
 for(const event of ['blur','pagehide','orientationchange','resize'])
  window.addEventListener(event,reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 stage.addEventListener('webglcontextlost',reset)
 return {reset}
}
