// Shared geometry data, independent of the village logic and its art modules.
// Plot indices stay constant across saves and changes of season.
export const lots=Array.from({length:35},(_,i)=>({
 i,x:(i%7-3)*7,z:(Math.floor(i/7)-2)*7,
 label:String.fromCharCode(65+i%7)+(1+Math.floor(i/7)),stream:i>=21&&i<28,green:i%7===3
}))
