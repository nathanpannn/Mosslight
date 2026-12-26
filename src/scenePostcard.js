// Web browsers don't report download completion. Leave a small retry preview
// on screen, including when the browser silently ignores the first request.
export function scenePostcard(stage,draw,g){
 let busy=false,last=-Infinity,timer
 const tray=document.createElement('aside')
 tray.id='scene-print'
 tray.innerHTML='<img alt="Postcard preview"><a>Retry JPG</a><button type="button" aria-label="Close preview">×</button>'
 const link=tray.querySelector('a')
 function close(){
  clearTimeout(timer);tray.remove()
  if(link.href)URL.revokeObjectURL(link.href)
  link.removeAttribute('href');tray.firstChild.removeAttribute('src')
 }
 tray.lastChild.onclick=close
 tray.addEventListener('mousedown',e=>e.stopPropagation())
 return ()=>{
  if(busy||performance.now()-last<850)return
  busy=true;close()
  link.download='Mosslight - '+g.title+'.jpg'
  function done(blob){
   busy=false;last=performance.now()
   if(!blob){g.message('Could not create JPG. Please try again.');return}
   link.href=tray.firstChild.src=URL.createObjectURL(blob)
   document.body.append(tray)
   try{link.click();g.message('JPG requested · Tap Retry if needed')}
   catch{g.message('Download blocked · Tap Retry JPG')}
   timer=setTimeout(close,12000)
  }
  try{draw();stage.toBlob(done,'image/jpeg',.96)}catch{done(null)}
 }
}
