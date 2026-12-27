import {validVillage} from './village.js'
import {styles,maxBeds,growTime} from './farm.js'
import {stories,resources} from './stories.js'
import {byId,racks} from './tailor.js'
import {albumKey,validAlbum} from './album.js'

// Only these records travel between editions. Mobile adds its own prefix
// through mobileStore. Never use a file's property names as storage keys.
export const records={
 progress:'mosslight.save.v1',garden:'mosslight.garden.v1',journal:'mosslight.journal.v1',
 valley:'mosslight.valley.v1',best:'mosslight.seek.seconds',options:'mosslight.options.v1',photos:albumKey
}
const previousKey='mosslight.previous.v1'
export const maxBytes=2*1024*1024
const invalid='That file is incomplete or damaged. Choose a Mosslight save.'
function requireValid(condition){if(!condition)throw Error(invalid)}
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const bool=v=>typeof v==='boolean'
const number=(v,max,min=0)=>Number.isFinite(v)&&v>=min&&v<=max
const count=(v,max=99999,min=0)=>Number.isInteger(v)&&number(v,max,min)
const array=(v,limit,check)=>Array.isArray(v)&&v.length<=limit&&v.every(check)
const distinct=(a,n,test)=>array(a,n,test)&&new Set(a).size===a.length
const ids=(a,n)=>distinct(a,n,v=>count(v,n-1))
const position=p=>obj(p)&&number(p.x,180,-180)&&number(p.z,180,-180)
const flags=(v,...fields)=>fields.every(k=>bool(v[k]))
const fixed=(a,n,check)=>array(a,n,check)&&a.length===n
const triple=a=>fixed(a,3,n=>count(n))
function validate(file){
 requireValid(obj(file)&&file.format==='Mosslight')
 if(file.version!==1)throw Error('Unsupported save version. Try updating Mosslight first.')
 const {progress:p,garden:f,journal:j,valley:v,best,options:o}=file
 // Earlier v1 saves did not contain a photo journal.
 if(file.photos===undefined)file.photos={}
 requireValid(validAlbum(file.photos))
 requireValid(count(file.savedAt,8640000000000000,1)&&number(best,36000))
 requireValid(obj(p)&&p.valley===2&&flags(p,'found','mute')&&count(p.seeds)&&count(p.mode,2))
 if(p.clock!==undefined)requireValid(obj(p.clock)&&bool(p.clock.auto)&&number(p.clock.hour,24)&&p.clock.hour<24)
 if(p.clock?.date!==undefined)requireValid(count(p.clock.date,1e9)&&number(p.clock.time,24)&&p.clock.time<24)
 requireValid(ids(p.awakened,5)&&ids(p.trail,7)&&ids(p.broken,4096))
 const broken=new Set(p.broken)
 requireValid(array(p.pending,broken.size,d=>position(d)&&broken.has(d.id))&&new Set(p.pending.map(d=>d.id)).size===p.pending.length)
 const w=p.wardrobe
 requireValid(obj(w)&&distinct(w.owned,byId.size,id=>byId.has(id))&&count(w.redeemed,Math.min(7,w.owned.length)))
 requireValid(obj(w.equipped)&&Object.entries(w.equipped).every(([k,id])=>Object.hasOwn(racks,k)&&w.owned.includes(id)&&byId.get(id).slot===k))
 requireValid(obj(f)&&f.layout===2&&count(f.slot,8)&&count(f.turn,3)&&count(f.chosen,2)&&flags(f,'picked','built','later','equipped'))
 requireValid(count(f.wood)&&count(f.fences)&&triple(f.seeds)&&triple(f.fruit)&&fixed(f.style,styles.length,(n,i)=>count(n,styles[i].length-1)))
 requireValid(array(f.cooldown,4096,n=>number(n,75))&&array(f.pieces,4096,b=>position(b)&&[0,1,2,6,7,8].includes(b.slot)&&count(b.turn,3)))
 requireValid(array(f.beds,maxBeds,b=>position(b)&&flags(b,'fenced','water')&&number(b.age,growTime)&&count(b.crop,2,-1)))
 requireValid(obj(j)&&bool(j.enabled)&&distinct(j.marks,128,k=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(k)))
 requireValid(obj(v)&&fixed(v.steps,stories.length,(n,i)=>count(n,stories[i].length))&&fixed(v.gifts,stories.length,n=>count(n,3)))
 if(v.village!==undefined)requireValid(validVillage(v.village))
 requireValid(obj(v.bag)&&Object.keys(resources).every(k=>count(v.bag[k],999999))&&['roam','hidden','follow'].includes(v.company))
 requireValid(flags(v,'festival','hat','sash','gold','light')&&count(v.active,6,-1)&&count(v.outfit,3)&&count(v.decor,3)&&count(v.choice,2))
 requireValid(count(v.festivalCount,999999)&&count(v.mint,8640000000000000)&&number(v.income,90))
 requireValid(obj(o)&&['performance','balanced','high','ultra','anime'].includes(o.quality)&&count(o.season,3)&&count(o.weather,2))
 requireValid(flags(o,'footprints','reflections','invert','shake')&&count(o.fov,76,45)&&count(o.sensitivity,240,20)&&count(o.volume,100)&&count(o.music,100))
 if(o.soundtrack!==undefined)requireValid(count(o.soundtrack,3))
 return file
}
export function parseSave(text){
 if(typeof text!=='string'||text.length>maxBytes)throw Error('Choose a Mosslight save under 2 MB.')
 let file
 try{file=JSON.parse(text.replace(/^\uFEFF/,''),(k,v)=>{
  if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error()
  return v
 })}catch{throw Error(invalid)}
 return validate(file)
}
// Capture the live state, even between autosaves or when device storage is full.
export function exportSave(g,savedAt=Date.now()){
 const text=JSON.stringify({format:'Mosslight',version:1,savedAt,
  progress:g.progress(),garden:g.farm.progress(),valley:g.valley.state,
  journal:{marks:[...g.journal.marks],enabled:g.journal.enabled},
  photos:g.album?.photos||{},best:g.home.game.best,options:{...g.options,weather:g.weather}})
 parseSave(text)
 return text
}
export function recovery(store){
 try{const text=store?.getItem(previousKey);if(text){parseSave(text);return text}}catch{}
 return null
}
export function installSave(store,text,backup){
 const file=parseSave(text)
 parseSave(backup)
 if(store?.install){
  try{return store.install(file,backup)}
  catch{throw Error('Unable to import. Check available storage and close other copies of the game.')}
 }
 const changes=[[previousKey,backup],...Object.entries(records).map(([field,key])=>[key,JSON.stringify(file[field])])]
 const undo=[]
 try{
  for(const [key,value] of changes){
   const old=store.getItem(key)
   store.setItem(key,value)
   undo.push([key,old])
   if(store.getItem(key)!==value)throw Error()
  }
 }catch{
  // Undo in reverse order so a quota failure frees space before restoring
  // the old recovery copy. Leave unrelated data on this origin alone.
  for(const [key,old] of undo.reverse()){
   try{if(old===null)store.removeItem(key);else store.setItem(key,old)}
   catch{throw Error('Storage failed during recovery. Keep this game open and export your progress.')}
  }
  throw Error('Could not save here. Allow site storage or free up space, then try again.')
 }
}
