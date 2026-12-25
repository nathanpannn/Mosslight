// Transient lighting weights. A new target always starts from the radiance
// on screen, even if time is switched again before the last change settles.
import {sunlight} from './clock.js'
export function daylight(g,dt){
 const blend=g.lightPhase?1-Math.exp(-4*Math.max(0,dt)):1
 const phase=g.lightPhase??={day:0,dusk:0,night:0,autumn:0,winter:0,spring:0}
 const ease=(k,yes)=>{phase[k]+=(Number(yes)-phase[k])*blend}
 const light=g.sunPath=g.clock?.auto?sunlight(g.clock.hour):null
 ease('day',light?.day??(g.mode===0));ease('dusk',light?.dusk??(g.mode===1));ease('night',light?.night??(g.mode===2))
 ease('autumn',g.options.season===0);ease('winter',g.options.season===2);ease('spring',g.options.season===3)
 g.twilight=.065*phase.day+.66*phase.dusk+phase.night
 return phase
}
