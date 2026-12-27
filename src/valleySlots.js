import {records,parseSave,exportSave} from './saveFile.js'
import {library,limit} from './postcardStore.js'

const root='mosslight.valleys.v1',original={id:'original',name:'My valley'}
const prefix=id=>id==='original'?'':'mosslight.slot.'+id+'.'
const title=name=>typeof name==='string'&&name.trim()&&name.length<=36
const bytes=32*1024*1024
const ensure=(ok,why='This backup is incomplete or damaged.')=>{if(!ok)throw Error(why)}
const keyOK=id=>typeof id==='string'&&/^(original|[a-f0-9]{32})$/.test(id)
function wrapped(storage,id,check){
 const path=prefix(id)
 return {getItem:k=>storage.getItem(path+k),setItem(k,v){check();storage.setItem(path+k,v)}}
}
export function openSlots(storage){
 const edition=storage.edition||'desktop'
 let stamp,index
 try{
  stamp=storage.getItem(root)
  index=stamp===null?{active:'original',list:[original]}:JSON.parse(stamp)
  ensure(Array.isArray(index.list)&&index.list.every(s=>keyOK(s.id)&&title(s.name))&&index.list.some(s=>s.id===index.active))
 }catch{
  // A damaged selector must never cause a write into a different valley.
  return {raw:{getItem(){throw SyntaxError('Cannot read save slots')},setItem(){throw Error('Check storage')}},blocked:true}
 }
 const active=index.active
 const check=()=>ensure(storage.getItem(root)===stamp,'Another window changed your valleys. Reload first.')
 const raw=wrapped(storage,active,check)
 const media=id=>id==='original'?'':edition+'-'+id
 function commit(next){
  check()
  const value=JSON.stringify(next)
  storage.setItem(root,value)
  ensure(storage.getItem(root)===value,'Check available storage.')
  // Leave the previous adapter locked until the new page boots.
  if(next.active===active){stamp=value;index=next}
 }
 function inspect(id){
  const db=wrapped(storage,id,check)
  const p=JSON.parse(db.getItem(records.progress)),m=JSON.parse(db.getItem('mosslight.commit.v1'))
  return {edition,revision:m?.revision||0,at:m?.at,location:p?.landmark||'meadow',seeds:p?.seeds||0,
   preview:db.getItem('preview')}
 }
 function rename(name){
  ensure(title(name),'Enter a name with 1–36 characters.')
  commit({...index,list:index.list.map(s=>s.id===active?{...s,name}:s)})
 }
 async function create(name,archive,makeLibrary=library){
  check()
  ensure(title(name),'Enter a name with 1–36 characters.')
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  ensure(!index.list.some(s=>s.id===id))
  const db=wrapped(storage,id,check)
  const previous=raw.getItem('mosslight.commit.v1')
  const keys=[]
  try{
   if(archive){
    const save=parseSave(archive.progress),read={format:'Mosslight',version:1,savedAt:save.savedAt}
    for(const [k,key] of Object.entries(records)){
     const text=JSON.stringify(save[k])
     db.setItem(key,text);keys.push(prefix(id)+key)
     ensure(db.getItem(key)===text)
     read[k]=JSON.parse(db.getItem(key))
    }
    parseSave(JSON.stringify(read))
    if(archive.prints.length){
     const gallery=makeLibrary(media(id))
     for(const print of archive.prints)await gallery('add',print)
     const list=await gallery('list')
     ensure(list.length===archive.prints.length&&list.every((p,i)=>p.src===archive.prints[i].src))
    }
   }
   ensure(raw.getItem('mosslight.commit.v1')===previous,'Another window saved during import. Reload first.')
   commit({active:id,list:[...index.list,{id,name}]})
  }catch(error){
   // Only discard writes made here, and only if the index is unchanged.
   if(storage.getItem(root)===stamp){
    for(const key of keys)storage.removeItem?.(key)
    if(archive?.prints.length&&typeof indexedDB!=='undefined')indexedDB.deleteDatabase('mosslight-postcards-'+media(id))
   }
   throw error
  }
 }
 return {active,raw,media:media(active),get list(){return index.list},inspect,rename,create,
  select(id){ensure(index.list.some(s=>s.id===id));commit({...index,active:id})},
  preview(src){try{raw.setItem('preview',src)}catch{ /* Previews are disposable. */ }}}
}
// An uncompressed manifest keeps expansion bounded. Inspect SOF before invoking an image decoder.
function dimensions(src){
 ensure(typeof src==='string'&&src.startsWith('data:image/jpeg;base64,')&&src.length<6*1024*1024)
 const data=atob(src.slice(23)),u=i=>data.charCodeAt(i),word=i=>256*u(i)+u(i+1)
 ensure(word(0)===0xffd8&&word(data.length-2)===0xffd9)
 for(let i=2;i<data.length-4;){
  ensure(u(i++)===255)
  const marker=u(i++),size=word(i)
  ensure(size>=2&&i+size<=data.length)
  if([192,193,194].includes(marker)){
   const w=word(i+5),h=word(i+3)
   ensure(w>0&&h>0&&w<=4096&&h<=4096&&w*h<=9000000)
   return [w,h]
  }
  i+=size
 }
 throw Error('Unreadable print.')
}
async function decode(src,w,h){
 const img=new Image()
 img.src=src
 await img.decode()
 ensure(img.naturalWidth===w&&img.naturalHeight===h)
}
export async function readArchive(text,decoder=decode){
 ensure(typeof text==='string'&&text.length<=bytes)
 const data=JSON.parse(text)
 ensure(data?.format==='Mosslight complete'&&data.version===1&&Object.keys(data).every(k=>['format','version','progress','prints'].includes(k)))
 ensure(Array.isArray(data.prints)&&data.prints.length<=limit)
 const save=parseSave(data.progress)
 ensure(Object.keys(save).every(k=>['format','version','savedAt',...Object.keys(records)].includes(k)))
 let total=0
 const prints=[]
 for(const [i,p] of data.prints.entries()){
  ensure(p&&p.name==='print-'+i+'.jpg'&&Object.keys(p).every(k=>['name','src','lot','kind','season','angle','height','zoom'].includes(k)))
  const {src,lot,kind,season,angle,height,zoom}=p
  ensure([lot,kind,season].every(Number.isInteger)&&lot>=0&&lot<12&&kind>=1&&kind<=10&&season>=0&&season<4)
  ensure([angle,height,zoom].every(Number.isFinite))
  const [w,h]=dimensions(src)
  total+=w*h*4;ensure(total<=256*1024*1024)
  await decoder(src,w,h)
  prints.push({src,lot,kind,season,angle,height,zoom})
 }
 return {progress:data.progress,prints}
}
export function makeArchive(progress,images){
 const prints=images.map(({src,lot,kind,season,angle,height,zoom},i)=>({name:'print-'+i+'.jpg',src,lot,kind,season,angle,height,zoom}))
 return JSON.stringify({format:'Mosslight complete',version:1,progress,prints})
}
export function slotPanel(host,g,store,show){
 const slots=g.slots
 if(!slots||slots.blocked)return ()=>{}
 host.innerHTML='<p>Export Save includes progress and journal photos. Complete backup adds up to 12 full-size homestead prints. Restore opens a separate valley.</p><div class="save-buttons"><button class="whole">Complete backup</button><button class="restore">Restore backup</button></div><input type="file" hidden accept=".mosslight,application/json"><h3>My valleys</h3><div class="s-list"></div><label>Valley name <input maxlength="36" type="text"></label><div class="save-buttons"><button class="rename">Rename</button><button class="new">New valley</button></div>'
 const el=q=>host.querySelector(q),file=el('[type=file]'),name=el('[type=text]')
 let busy=false
 function refresh(){
  const list=el('.s-list');list.replaceChildren()
  for(const s of slots.list){
   const current=s.id===slots.active,btn=document.createElement('button')
   btn.disabled=current
   btn.textContent=(current?'Playing · ':'Open · ')+s.name
   try{
    const info=slots.inspect(s.id)
    btn.textContent+=' · '+info.edition+' · '+info.location+' · '+info.seeds+' seeds · '+(info.at?new Date(info.at).toLocaleString():'New')
    if(info.preview?.startsWith('data:image/jpeg;base64,')){const img=new Image();img.width=72;img.alt='';img.src=info.preview;btn.prepend(img)}
   }catch{btn.disabled=true}
   btn.onclick=()=>run(()=>slots.select(s.id),true)
   list.append(btn)
  }
 }
 async function run(fn,reload=false){
  if(busy||g.loadingSave)return
  busy=true
  try{
   if(reload){
    g.save();g.valley.save();g.farm.save()
    ensure(store.flush(),'Save your current valley before switching.')
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=80
    try{canvas.getContext('2d').drawImage(document.querySelector('#world'),0,0,128,80);slots.preview(canvas.toDataURL('image/jpeg',.65))}catch{}
   }
   await fn()
   if(reload){g.loadingSave=true;location.reload()}else refresh()
  }catch(e){show(e.message||'Check storage and try again.',true)}
  finally{busy=false}
 }
 el('.rename').onclick=()=>run(()=>slots.rename(name.value.trim()))
 el('.new').onclick=()=>run(()=>slots.create(name.value.trim()),true)
 el('.whole').onclick=()=>run(async()=>{
  const prints=await library(slots.media)('list')
  const text=makeArchive(exportSave(g),prints)
  await readArchive(text)
  const blob=new Blob([text],{type:'application/json'})
  ensure(blob.size<=bytes,'This backup exceeds 32 MiB. Download some individual prints first.')
  if(!confirm('Save progress, journal and '+prints.length+' prints ('+Math.ceil(blob.size/1024)+' KiB)?'))return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='Mosslight-'+Date.now()+'.mosslight';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 })
 el('.restore').onclick=()=>{file.value='';file.click()}
 file.onchange=()=>run(async()=>{
  const item=file.files[0]
  ensure(item&&item.size<=bytes,'Choose a backup under 32 MiB.')
  const archive=await readArchive(await item.text())
  ensure(confirm('Open a new valley with '+parseSave(archive.progress).progress.seeds+' seeds and '+archive.prints.length+' prints? Your old valley stays available.'),'Import cancelled.')
  await slots.create(name.value.trim()||'Restored valley',archive)
 },true)
 return refresh
}
