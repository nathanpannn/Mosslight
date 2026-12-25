import {records,exportSave,parseSave} from './saveFile.js'

const marker='mosslight.commit.v1'
const previous='mosslight.previous.v1'
const slots=['mosslight.backup.0','mosslight.backup.1']
const keys=new Set(Object.values(records))
const conflict='Another window saved this valley. Export this session before reloading.'
const failed='Could not save. Keep playing here, free storage and retry, or export your progress.'
const damaged='Damaged local data. Choose a backup or import a save before continuing.'
// The browser commits one storage value atomically. Keep a redo record until
// every legacy key has been verified. Readers overlay that record even when
// quota prevents replaying it. No per-frame writes or change to export format.
export function protect(raw,now=Date.now){
 const staged=new Map()
 let last=null,stamp={},capture,queued=false,blocked=false,busy=false,loaded=false
 let warning='',backupWarning='',notify=()=>{}
 const write=(key,value)=>{
  raw.setItem(key,value)
  if(raw.getItem(key)!==value)throw Error(failed)
 }
 function check(){
  if(raw.getItem(marker)!==last)throw Error(conflict)
 }
 function read(key){
  if(staged.has(key))return staged.get(key)
  if(Object.hasOwn(stamp.redo||{},key))return stamp.redo[key]
  try{return raw?.getItem(key)??null}catch{warning=failed;return null}
 }
 function complete(){
  if(!stamp.redo)return
  for(const [key,value] of Object.entries(stamp.redo)){
   check()
   if(raw.getItem(key)!==value)write(key,value)
  }
  check()
  const {redo,...meta}=stamp,text=JSON.stringify(meta)
  write(marker,text);last=text;stamp=meta
 }
 function backups(){
  const list=[]
  for(const key of slots)try{
   const text=raw?.getItem(key)
   if(text)list.push({key,text,at:parseSave(text).savedAt})
  }catch{}
  return list.sort((a,b)=>b.at-a.at)
 }
 let due=0
 function snapshot(){
  if(!capture||now()<due||blocked||warning)return
  try{
   const list=backups()
   if(list[0]&&now()-list[0].at<180000){due=list[0].at+180000;return}
   const text=capture()
   check()
   write(list[0]?.key===slots[0]?slots[1]:slots[0],text)
   due=now()+180000;backupWarning=''
  }catch{backupWarning='Automatic backup unavailable. Export a copy.';due=now()+30000}
 }
 try{
  if(!raw)throw Error()
  last=raw.getItem(marker)
  if(last!==null){
   stamp=JSON.parse(last)
   if(!Number.isSafeInteger(stamp?.revision)||!Number.isFinite(stamp.at)||stamp.v!==1)throw SyntaxError()
   if('redo' in stamp){
    if(!stamp.redo||typeof stamp.redo!=='object'||Array.isArray(stamp.redo))throw SyntaxError()
    for(const [k,v] of Object.entries(stamp.redo)){
     if((k!==previous&&!keys.has(k))||typeof v!=='string')throw SyntaxError()
     JSON.parse(v)
    }
    complete()
   }
  }
  for(const key of keys){
   const text=raw.getItem(key)
   if(text===null)continue
   loaded=true
   const o=JSON.parse(text)
   if(key===records.best?!Number.isFinite(o):!o||typeof o!=='object'||Array.isArray(o))throw SyntaxError()
  }
 }catch(err){
  if(err instanceof SyntaxError){blocked=true;stamp={};warning=damaged}
  else warning=failed
 }
 function flush(){
  queued=false
  if(busy)return false
  busy=true
  try{
   if(blocked)return false
   check();complete()
   if(staged.size){
    const next={v:1,revision:(stamp.revision||0)+1,at:now(),id:Math.random().toString(36).slice(2),redo:Object.fromEntries(staged)}
    const text=JSON.stringify(next)
    check();write(marker,text)
    stamp=next;last=text;staged.clear()
    complete()
   }
   warning=''
   if(last)snapshot()
   return true
  }catch(e){warning=e.message===conflict?conflict:failed;return false}
  finally{busy=false;notify()}
 }
 function stage(key,value){
  if(!keys.has(key))throw Error('Unknown save record')
  staged.set(key,String(value))
  if(!queued){
   queued=true
   queueMicrotask(()=>{if(queued)flush()})
  }
 }
 function install(file,backup){
  // Only a player-confirmed restore may supersede damaged local data.
  check()
  if(!blocked)complete()
  // Commit the recovery copy and every incoming record in the same atomic
  // marker. Quota errors and interruptions can no longer lose the older copy.
  const next={v:1,revision:(stamp.revision||0)+1,at:now(),id:Math.random().toString(36).slice(2),
   redo:{[previous]:backup,...Object.fromEntries(Object.entries(records).map(([field,key])=>[key,JSON.stringify(file[field])]))}}
  const text=JSON.stringify(next)
  check();write(marker,text)
  last=text;stamp=next;staged.clear();queued=false;blocked=false
  // If interrupted here the next launch finishes installing all records.
  try{complete()}catch{warning=failed}
 }
 return {getItem:read,setItem:stage,install,backups,flush,retry(){due=0;return flush()},
  attach(g,changed=()=>{}){
   capture=()=>exportSave(g,now());notify=changed
   if(loaded&&!staged.size)snapshot()
   if(staged.size)flush()
   else notify()
  },
  get warning(){return warning||backupWarning},
  get status(){return warning||backupWarning||(staged.size?'Saving…':stamp.at?'Saved · '+new Date(stamp.at).toLocaleString():'Autosave ready')},
  get revision(){return stamp.revision||0},get pending(){return !!staged.size||!!stamp.redo}
 }
}
