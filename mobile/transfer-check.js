// Local browser test only. The two builds share a session-scoped test store.
// Intercept the download to exercise the real Blob and file input without
// sending any of the test data outside this tab.
const $=selector=>document.querySelector(selector)
const result=document.createElement('output')
result.style.cssText='position:fixed;inset:0 0 auto;z-index:9999;padding:6px;background:#244332;color:white'
document.body.append(result)
const desktop=location.pathname.endsWith('desktop')
const phase=Number(sessionStorage.getItem('transfer-phase')||0)
const status=s=>{result.textContent=s;document.title=s}
const assert=(condition,message)=>{if(!condition)throw Error(message)}
async function until(test){
 const limit=performance.now()+60000
 while(!test()){
  if(performance.now()>limit)throw Error('Timed out')
  await new Promise(r=>requestAnimationFrame(r))
 }
}
async function download(){
 let received
 const capture=e=>{
  const a=e.target.closest('a[download]')
  if(!a)return
  e.preventDefault()
  assert(a.download.endsWith('.json'),'Filename')
  received=fetch(a.href).then(r=>r.text())
 }
 document.addEventListener('click',capture,true)
 try{$('.save-out').click()}finally{document.removeEventListener('click',capture,true)}
 assert(received,$('.save-notice').textContent||'Missing download')
 return await received
}
async function choose(data){
 const input=$('.save-panel input[type=file]'),transfer=new DataTransfer()
 transfer.items.add(new File([data],'Mosslight.json',{type:'application/json'}))
 input.files=transfer.files
 await input.onchange()
}
function apply(next){
 sessionStorage.setItem('transfer-phase',next)
 $('.save-apply').click()
 assert(!$('.save-error'),$('.save-notice').textContent)
}
async function run(){
 status('Checking save transfer · '+phase)
 await until(()=>$('#splash')?.hidden)
 if(phase===0){
  $('#ml-photos').click()
  $('#ph-book [data-ph=card0]').click()
  $('#ph-view [data-ph=snap]').click()
  $('#ph-book [data-ph=keep]').click()
  $('#ph-book [data-ph=exit]').click()
  $('#ml-stories').click()
  $('[data-act="village"]').click()
  $('[data-act="town/plot:16"]').click()
  $('[data-act="town/build:16:home"]').click()
  $('#ml-stories').click()
  $('[data-act="town/plot:16"]').click()
  $('[data-act="town/enterHome:16"]').click()
  $('#ml-stories').click()
  $('[data-act="room/style:2:2"]').click()
  $('[data-act="room/furnish"]').click()
  $('[data-act="room/furnish:item:lamp"]').click()
  $('[data-act="room/furnish:buy"]').click()
  $('[data-act="room/furnish:rotate"]').click()
  $('[data-act="room/out"]').click()
  $('#ml-stories').click()
  $('[data-act="town/farm"]').click()
  $('[data-act="town/farm:plant:0"]').click()
  $('[data-act="town/leave"]').click()
 }
 if(desktop)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))
 else $('#ml-settings').click()
 await until(()=>$('#settings[open]'))
 $('#settings nav button[data-section="3"]').click()
 const text=await download(),data=JSON.parse(text)
 if([0,2,4,5].includes(phase))assert(data.photos['1-wings']?.startsWith('data:image/jpeg'),'Missing transferred photo')
 if([0,2,4,5].includes(phase)){
  assert(data.valley.village?.plots[16]?.kind==='home','Missing cottage')
  const r=data.valley.village.plots[16].room
  assert(r?.style[2]===2&&r.layout[0]?.kind==='lamp'&&r.layout[0]?.turn===1,'Missing cottage furnishings')
  assert(data.valley.village.farmstead.beds[0]?.kind===1,'Missing summer crop')
 }
 if(phase===0){
  assert(!desktop&&data.progress.seeds===53&&data.garden.wood===16,'Old phone save with starter logs and cottage')
  sessionStorage.setItem('transfer-file',text)
  sessionStorage.setItem('transfer-phase','1')
  location.replace('/transfer-desktop')
 }else if(phase===1){
  assert(desktop&&data.progress.seeds===0,'Initial desktop')
  await choose('not a save')
  assert($('.save-error')&&$('.save-confirm').hidden,'Corrupt file rejected')
  await choose(sessionStorage.getItem('transfer-file'))
  assert(!$('.save-confirm').hidden,'Preview')
  $('.save-cancel').click()
  assert(JSON.parse(await download()).progress.seeds===0,'Cancel')
  await choose(sessionStorage.getItem('transfer-file'))
  apply(2)
 }else if(phase===2){
  assert(desktop&&data.progress.seeds===53&&data.valley.company==='follow'&&data.garden.wood===16&&data.best===32,'Desktop reload')
  assert(data.progress.wardrobe.equipped.hat==='frog'&&data.valley.steps[0]===2,'Wardrobe and stories')
  $('#settings nav button[data-section="0"]').click()
  $('#opt-season2').click()
  $('#settings nav button[data-section="3"]').click()
  sessionStorage.setItem('transfer-file',await download())
  $('.save-undo').click()
  apply(3)
 }else if(phase===3){
  assert(desktop&&data.progress.seeds===0&&data.garden.wood===0&&data.valley.steps[0]===0,'Recovery')
  sessionStorage.setItem('transfer-phase','4')
  location.replace('/transfer')
 }else if(phase===4){
  assert(!desktop&&data.options.season===1,'Separate mobile storage')
  await choose(sessionStorage.getItem('transfer-file'))
  apply(5)
 }else{
  assert(!desktop&&phase===5&&data.options.season===2&&data.progress.seeds===53&&data.garden.wood===16,'Mobile reload')
  for(const k of ['file','data','phase'])sessionStorage.removeItem('transfer-'+k)
  status('PASS · Phone → desktop → phone · Preview, cancel, recovery and reload')
 }
}
run().catch(e=>status('FAIL · '+phase+' · '+e.message))
