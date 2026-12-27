import {slotPanel} from './valleySlots.js'
import {exportSave,parseSave,installSave,recovery,maxBytes} from './saveFile.js'

const arrow=(up)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v4h16v-4M12 3v12'+(up?'M7 8l5-5 5 5':'M7 10l5 5 5-5')+'"/></svg>'
export const saveMarkup=`
 <div class="save-choices">
  <h3>Your valley</h3>
  <div class="save-stats"></div>
  <div class="save-health" role="status"></div>
  <button type="button" class="save-retry" hidden>Retry save</button>
  <p>Keep this browser profile and game address when updating. Before moving or renaming a download, choose Export Save here and Import Save in the new copy.</p>
  <div class="save-buttons">
   <button type="button" class="save-out">${arrow(true)}Export Save</button>
   <button type="button" class="save-in">${arrow(false)}Import Save</button>
  </div>
  <input type="file" hidden accept=".json,application/json" aria-label="Choose a Mosslight save">
  <button type="button" class="save-undo" hidden>Restore previous save</button>
  <div class="save-backups"></div><div class="valley-slots"></div>
 </div>
 <div class="save-confirm" hidden>
  <h3></h3><div class="save-stats"></div>
  <p>This replaces your progress and settings on this device. You’ll restart at a safe entrance. You can restore the previous save from this tab.</p>
  <div class="save-buttons">
   <button type="button" class="save-cancel">Cancel</button>
   <button type="button" class="save-apply">Import &amp; reload</button>
  </div>
 </div>
 <div class="save-notice" role="status" aria-live="polite"></div>`

const stats=(p,f)=>p.awakened.length+' / 5 spirits  ·  '+p.seeds+(p.seeds===1?' spirit seed':' spirit seeds')+'  ·  '+f.beds.length+(f.beds.length===1?' plot':' plots')
export function savePanel(section,g,store){
 section.className='save-panel'
 section.innerHTML=saveMarkup
 const el=q=>section.querySelector(q)
 const file=el('input'),confirm=el('.save-confirm'),notice=el('.save-notice')
 const refreshSlots=slotPanel(el('.valley-slots'),g,store,show)
 let request=0,pending=null
 function show(message,error=false){
  notice.textContent=message
  notice.classList.toggle('save-error',error)
  if(message)notice.scrollIntoView({block:'nearest'})
 }
 function reset(visible){
  request++;pending=null;file.value='';show('')
  confirm.hidden=true;el('.save-choices').hidden=false
  if(visible){
   refreshSlots()
   el('.save-choices .save-stats').textContent=stats(g.progress(),g.farm)+'  ·  '+(g.album?.count||0)+' photos'
   el('.save-undo').hidden=!recovery(store)
   el('.save-health').textContent=store?.status||''
   el('.save-retry').hidden=!store?.warning
   const list=el('.save-backups')
   list.replaceChildren()
   for(const {at,text} of store?.backups?.()||[]){
    const btn=document.createElement('button')
    btn.type='button';btn.textContent='Review automatic backup · '+new Date(at).toLocaleString()
    btn.onclick=()=>review(text,true)
    list.append(btn)
   }
  }
 }
 function review(text,restore=false){
  const save=parseSave(text)
  pending=text
  el('.save-choices').hidden=true;confirm.hidden=false
  el('.save-confirm h3').textContent=restore?'Restore previous save?':'Import this save?'
  el('.save-confirm .save-stats').textContent=new Date(save.savedAt).toLocaleString()+'  ·  '+stats(save.progress,save.garden)+'  ·  '+Object.keys(save.photos).length+' photos'
  el('.save-apply').textContent=restore?'Restore & reload':'Import & reload'
  show('');section.parentElement.scrollTop=0
  el('.save-cancel').focus({preventScroll:true})
 }
 el('.save-retry').onclick=()=>{
  g.save();store.retry();reset(true)
  show(store.warning||'Your valley is saved.',!!store.warning)
 }
 el('.save-out').onclick=()=>{
  try{
   const data=exportSave(g)
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
   const link=document.createElement('a')
   link.href=url
   link.download='Mosslight-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json'
   link.hidden=true;section.append(link)
   try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
   show('Check Downloads or Files for '+link.download+'.')
  }catch{show('Could not export your save. Keep this game open and try again.',true)}
 }
 el('.save-in').onclick=()=>{show('');file.value='';file.click()}
 file.onchange=async()=>{
  const selected=file.files?.[0]
  if(!selected)return
  const ticket=++request
  try{
   if(selected.size>maxBytes)throw Error('Choose a Mosslight save under 2 MB.')
   const text=await selected.text()
   if(ticket===request)review(text)
  }catch(err){if(ticket===request)show(err instanceof DOMException?'Could not read that file. Try choosing it again.':err.message,true)}
 }
 el('.save-undo').onclick=()=>{
  const text=recovery(store)
  if(text)review(text,true)
  else show('The previous save is unavailable.',true)
 }
 el('.save-cancel').onclick=()=>{reset(true);el('.save-in').focus()}
 el('.save-apply').onclick=()=>{
  if(!pending||g.loadingSave)return
  try{installSave(store,pending,exportSave(g))}
  catch(err){show(err.message,true);return}
  pending=null;g.loadingSave=true
  show('Save loaded. Reopening your valley…')
  location.reload()
 }
 return reset
}
