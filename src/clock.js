// One valley day takes 24 minutes of unpaused play. The existing two-minute
// village request timer stays separate so old saves keep their daily rewards.
const start=[8,18,22]
export const phaseAt=h=>h<5||h>=20?2:h<7||h>=17?1:0
export function readClock(saved,mode){
 const c=saved?.clock
 return {...(Number.isSafeInteger(c?.date)&&c.date>=0&&c.date<=1e9&&c.time>=0&&c.time<24&&typeof c.time==='number'?{date:c.date,time:c.time}:{}),auto:c?c.auto===true:!saved,hour:Number.isFinite(c?.hour)&&c.hour>=0&&c.hour<24?c.hour:start[mode]}
}
export function selectTime(g,mode){
 g.clock.auto=mode===3
 if(mode!==3){g.mode=mode;g.clock.hour=start[mode]}
 else {g.clock.hour=g.clock.time??g.clock.hour;g.mode=phaseAt(g.clock.hour)}
}
export function advanceTime(g,dt){
 const c=g.clock
 if(!c||!g.options||g.panel||dt<=0)return
 const beforeDate=c.date
 if(beforeDate!==undefined){
  c.time+=dt/60
  if(c.time>=24){c.date+=Math.floor(c.time/24);c.time%=24;syncSeason(g)}
  if(!c.auto){if(beforeDate!==c.date||Math.floor(c.time*4)!==Math.floor((c.time-dt/60)*4))g.save();return}
 }else if(!c.auto)return
 // A story can cue the lantern night while the clock is running.
 if(g.mode!==phaseAt(c.hour))c.hour=start[g.mode]
 const before=Math.floor(c.hour*4)
 c.hour=(c.hour+dt/60)%24
 g.mode=phaseAt(c.hour)
 if(before!==Math.floor(c.hour*4))g.save()
}
export function clockLabel(g){
 const n=Math.floor((g.clock.time??g.clock.hour)*60)
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
export function sunlight(hour){
 const rise=hour<12?hour:24-hour+1
 const fade=(a,b)=>{const t=Math.min(1,Math.max(0,(rise-a)/(b-a)));return t*t*(3-2*t)}
 const night=1-fade(4.5,6.2),day=fade(6.2,8.35)
 const arc=(hour-6)*Math.PI/12
 return {day,night,dusk:1-night-day,x:-Math.cos(arc),y:.112+.76*Math.abs(Math.sin(arc)),z:-.77}
}

const seasonOrder=[3,1,0,2]
export function initCalendar(g){
 const c=g.clock
 if(c.date===undefined){
  c.date=Math.max(0,seasonOrder.indexOf(g.options.season))*7
  c.time=c.hour
  const s=g.village?.s
  for(const d of s?.neighbours||[])if(d.party===Math.floor(s.clock/120))d.year=0
  g.village?.v.save()
  g.save()
 }
 syncSeason(g)
}
export function syncSeason(g){
 if(!g.options.autoSeasons)return
 const next=seasonOrder[Math.floor(g.clock.date%28/7)]
 if(next!==g.options.season){g.options.season=next;g.persistOptions?.()}
}
export function dateLabel(g){
 const date=g.clock.date??0
 return ['Spring','Summer','Autumn','Winter'][Math.floor(date%28/7)]+' '+(date%7+1)+' · Year '+(1+Math.floor(date/28))
}
export function sleepUntil(g,hour){
 const c=g.clock
 if(hour!==8&&hour!==18)return
 if(hour<=c.time)c.date++
 c.time=hour
 if(c.auto){c.hour=hour;g.mode=phaseAt(hour)}
 syncSeason(g);g.save()
}
