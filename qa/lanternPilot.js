// Scripted controls use visible targets and public inputs only. A turn
// stays active through its exit, even if the sideways swipe is late.
export function pilot(fps,{chase=true,delay=.30,miss=false}={}){
 let acted=-1,moveAt=0,turned=-1,frame=0,combos=0
 return {
  get combos(){return combos},
  play(s){
   frame++
   const row=s.rows.find(q=>!q.hit&&!q.bypass&&q.due+(q.exit?.32:0)>s.time+1e-9)
   if(!row||miss&&(s.seed+row.index)%9===0)return
   const left=row.due-s.time,p=s.p
   const target=!chase&&row.alternate!==undefined?row.alternate:row.lane
   const key=row.lanes[target+1],delta=target-p.lane
   const shift=d=>s.input(d<0?'left':'right')
   const bend=key&&row.combo&&Math.abs(delta)===1
   const lead=row.exit?.37:key==='pit'?.35:bend?.54:key==='arch'?.40:.36
   if(row.exit&&acted===row.index){
    if(frame>=moveAt&&turned!==row.index){
     shift(row.exit);turned=row.index
    }
    return
   }
   if(delta&&!p.changing&&!p.used&&!bend&&left<=(row.exit?.92:row.slalom>1?.31:row.pit?.70:.65)+1e-9)shift(delta)
   if(key&&acted!==row.index&&left<=lead+1e-9){
    s.input(key==='arch'?'down':'up')
    acted=row.index
    moveAt=frame+Math.ceil(fps*(typeof delay==='function'?delay(row):delay))
    if(bend||row.exit)combos++
   }
   if(bend&&acted===row.index&&frame>=moveAt&&!p.changing)shift(delta)
  }
 }
}
