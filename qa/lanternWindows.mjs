import assert from 'node:assert/strict'
import {advance,collision,crouch,layout,lift,linkedTurn,move,runner,step} from '../src/lanternRun.js'

// Replay from the previous safe strip through the following landing, moving
// both presses by one simulation tick at a time. Values are ticks to contact.
function windowFor(speed,entry,side,roof,turn,gap){
 const make=(index,beat)=>({index,beat,band:5,cap:speed,speed,due:600+beat*step,tail:21})
 const lane=entry+side
 const row=turn?linkedTurn(make(1,0),side,roof,entry):
  layout(make(1,0),[-1,0,1].map(i=>i===lane?roof?'A':'L':'C').join(''),lane)
 const rows=[layout(make(0,-120),'LLL',entry),row,layout(make(2,120),'AAA',lane)]
 const ok=[]
 for(let lead=12;lead<=84;lead++){
  const p=runner(entry)
  let clear=true
  for(let n=-164;n<=139&&clear;n++){
   const command=n===-162?'up':n===-lead?(roof?'down':'up'):n===gap-lead?side<0?'left':'right':n===72?'down':null
   if(command&&!move(p,command)&&!p.queued){clear=false;break}
   const x=p.x,y=lift(p),d=crouch(p)
   advance(p)
   for(const q of rows){
    const t=(n-q.beat)*step
    if(Math.abs(t)<.52&&collision(q,p,x,y,d,-t*speed,-(t+step)*speed,t)){clear=false;break}
   }
  }
  if(clear&&p.lane===lane)ok.push(lead)
 }
 // Only a continuous range is usable.
 let longest=[],block=[]
 for(const k of ok){
  if(block.at(-1)!==k-1)block=[]
  block.push(k)
  if(block.length>longest.length)longest=block
 }
 return [longest[0],longest.at(-1)]
}
for(const turn of [true,false])for(const roof of [false,true]){
 const windows=[]
 for(let gap=30;gap<=54;gap++){
  let lo=0,hi=Infinity
  for(const speed of [7,9,11.5,13.5,15.5,17])for(const side of [-1,1])for(const entry of [0,-side]){
   const [min,max]=windowFor(speed,entry,side,roof,turn,gap)
   lo=Math.max(lo,min??120);hi=Math.min(hi,max??0)
  }
  windows.push([gap,lo,hi,Math.max(0,hi-lo-8)])
 }
 console.log(turn?'linked':'bend',roof?'slide':'jump',JSON.stringify(windows))
 // A standard two-swipe route must work with four ticks to spare at each end.
 const [,lo,hi,width]=windows.find(([gap])=>gap===36)
 assert.ok(width*step>=.08,JSON.stringify({turn,roof,lo,hi,width}))
}
