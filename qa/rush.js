import {pilot} from './lanternPilot.js'
// Identical cap replay on each display. Render the congested part of the
// course in real frames and advance the long lead-in at simulation speed.
export async function rushReview(app,report,check,send,frame){
 const {g,stage,renderer,resize}=app,game=g.lantern
 const click=id=>document.querySelector('[data-lr="'+id+'"]').click()
 const canvas=()=>new Promise(r=>stage.toBlob(r,'image/jpeg',.94))
 let baseline
 report.samples=[]
 for(const quality of ['performance','balanced','high','ultra','anime']){
  g.options.quality=quality;g.panel=''
  game.open()
  for(const w of [390,1280])for(const reduced of [false,true]){
   const tag=[quality,w,reduced?'reduced':'normal'].join('-')
   resize(w,w===390?844:720)
   game.start('infinite',2,{startAt:480})
   const s=game.run
   game.pause()
   if(document.querySelector('[data-lr=motion]').textContent.includes('Reduced')!==reduced)click('motion')
   click('resume');game.frame(3)
   const driver=pilot(60)
   let last,paused=false,previews=0
   const frames=[]
   let maxCalls=0,maxTriangles=0
   for(let n=0;n<65*60&&!s.finished;n++){
    driver.play(s)
    s.tick(1/60)
    if(!paused&&s.p.action==='down'&&s.p.age>.24){
     const {time,score}=s,age=s.p.age
     game.pause();game.frame(1);click('resume');game.frame(3)
     check(tag+' suspended slide',s.time===time&&s.score===score&&s.p.age===age)
     paused=true
    }
    const upcoming=s.rows.find(q=>q.exit&&q.due>s.time)
    if(upcoming&&upcoming.due-s.time>=1.60&&upcoming.due-s.time<1.61667&&upcoming.part===1){
     previews++
     game.frame(0)
     const turn=s.rows.find(q=>q.exit&&q.due>s.time)
     const hint=document.querySelector('.lr-preview').textContent
     check(tag+' exit preview '+n,turn&&turn.due-s.time>=1.6&&hint.includes(turn.exit>0?'right':'left')&&hint.includes(turn.pit?'Jump':'Slide'))
    }
    // Time a linked passage at the cap in the live renderer.
    if(n>=1700&&n<1771){
     const now=await frame()
     if(n>=1711)frames.push(now-last)
     last=now
     game.frame(0)
     maxCalls=Math.max(maxCalls,renderer.info.render.calls)
     maxTriangles=Math.max(maxTriangles,renderer.info.render.triangles)
    }
    if(!reduced&&[17,469,525,559,590,1165,1214,1235,1663,1722,1754,1765,3102,3178,3200,3220].includes(n)){
     game.frame(0)
     if(quality==='ultra'||n===17||n===525||n===559||n===3178)await send(tag+'-'+n+'.jpg',await canvas())
    }
   }
   const missed=s.stats.missed
   const outcome=[s.score,s.lanterns,s.hearts,s.stats.collected,s.stats.crossed,s.stats.lastMinute.actions].join('/')
   baseline??=outcome
   check(tag+' replay',outcome===baseline&&s.hits===0&&s.stats.collected>0&&!s.stats.misses&&!missed&&previews>0&&frames.length===60)
   frames.sort((a,b)=>a-b)
   report.samples.push({tag,outcome,missed,maxCalls,maxTriangles,p50:frames[29],p95:frames[56],p99:frames[59],over33:frames.filter(t=>t>33.34).length,over50:frames.filter(t=>t>50).length})
  }
  game.pause();click('finish');click('exit')
 }
}

// Local playtest harness. The QA boot never opens browser storage.
export function playtest({g,resize,draw,simulate}){
 const params=new URLSearchParams(location.search)
 const choose=(key,allowed)=>allowed.find(x=>String(x)===params.get(key))??allowed[0]
 const options={
  startAt:choose('start',[480,180,0]),
  cap:choose('cap',[17,15.5,12.5]),
  rate:choose('rate',[0,30,24]),
  movement:choose('motion',[3,2,1,0]),
  rewards:choose('rewards',[3,2,1,0]),
  challenges:params.get('course')!=='old',
  expanded:params.get('tiers')!=='old',
  scenery:params.get('scenery')!=='old',
  cues:params.get('cues')!=='old'
 }
 const seed=Number(params.get('seed'))||465
 g.options.quality=choose('quality',['balanced','performance','high','ultra','anime'])
 const size=()=>resize(innerWidth,innerHeight)
 size();simulate(.016);draw()
 const game=g.lantern
 game.open()
 const restart=()=>game.start('infinite',seed,options)
 restart()
 const panel=document.querySelector('#lantern')
 panel.addEventListener('click',e=>{
  if(['retry','infinite'].includes(e.target.closest('button')?.dataset.lr))restart()
 })
 addEventListener('resize',size)
 let last=performance.now()
 function update(now){
  if(!game.active){draw();return}
  game.frame(Math.min(.12,(now-last)/1000));last=now
  requestAnimationFrame(update)
 }
 requestAnimationFrame(update)
}
