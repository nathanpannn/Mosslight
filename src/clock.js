// One valley day takes 24 minutes of unpaused play. The existing two-minute
// village request timer stays separate so old saves keep their daily rewards.
const start=[8,18,22]
export const phaseAt=h=>h<5||h>=20?2:h<7||h>=17?1:0
export function readClock(saved,mode){
 const c=saved?.clock
 return {auto:c?c.auto===true:!saved,hour:Number.isFinite(c?.hour)&&c.hour>=0&&c.hour<24?c.hour:start[mode]}
}
export function selectTime(g,mode){
 g.clock.auto=mode===3
 if(mode!==3){g.mode=mode;g.clock.hour=start[mode]}
 else g.mode=phaseAt(g.clock.hour)
}
export function advanceTime(g,dt){
 const c=g.clock
 if(!c?.auto||!g.options||g.panel||dt<=0)return
 // A story can cue the lantern night while the clock is running.
 if(g.mode!==phaseAt(c.hour))c.hour=start[g.mode]
 const before=Math.floor(c.hour*4)
 c.hour=(c.hour+dt/60)%24
 g.mode=phaseAt(c.hour)
 if(before!==Math.floor(c.hour*4))g.save()
}
export function clockLabel(g){
 const n=Math.floor(g.clock.hour*60)
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
export function sunlight(hour){
 const rise=hour<12?hour:24-hour+1
 const fade=(a,b)=>{const t=Math.min(1,Math.max(0,(rise-a)/(b-a)));return t*t*(3-2*t)}
 const night=1-fade(4.5,6.2),day=fade(6.2,8.35)
 const arc=(hour-6)*Math.PI/12
 return {day,night,dusk:1-night-day,x:-Math.cos(arc),y:.112+.76*Math.abs(Math.sin(arc)),z:-.77}
}
