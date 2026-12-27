import {clamp} from './land.js'

export const presets={performance:.67,balanced:.84,high:1,ultra:1,anime:1}
export const defaults=Object.freeze({quality:'high',hintsRun:0,textSize:0,autoSeasons:false,season:0,reflections:true,fov:54,sensitivity:100,invert:false,shake:true,volume:65,ambience:100,effects:100,music:45,soundtrack:0,footprints:true,weather:0})
const key='mosslight.options.v1'
export function preferences(store){
 let saved
 try{saved=JSON.parse(store?.getItem(key))}catch{}
 const options={...defaults}
 const ranges={textSize:[0,2],hintsRun:[0,2],season:[0,3],fov:[45,76],sensitivity:[20,240],ambience:[0,100],effects:[0,100],volume:[0,100],music:[0,100],soundtrack:[0,3],weather:[0,2]}
 for(const k in defaults){
  const v=saved?.[k]
  if(k==='quality'){if(Object.hasOwn(presets,v)&&typeof v==='string')options[k]=v}
  else if(ranges[k]){if(Number.isFinite(v))options[k]=clamp(Math.round(v),...ranges[k])}
  else if(typeof v==='boolean')options[k]=v
 }
 if(saved?.bindings&&typeof saved.bindings==='object'){
  const entries=Object.entries(saved.bindings).filter(([a,b])=>/^Key[A-Z]$/.test(a)&&typeof b==='string'&&/^Key[A-Z]$/.test(b))
  if(entries.every(([,b])=>entries.some(([a])=>a===b))&&new Set(entries.map(e=>e[1])).size===entries.length)options.bindings=Object.fromEntries(entries)
 }
 function save(){
  try{if(store){store.setItem(key,JSON.stringify(options));return true}}catch{}
  return false
 }
 return {options,save}
}
