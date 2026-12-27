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
   game.start('infinite',465,{startAt:480})
   const s=game.run
   game.pause()
   if(document.querySelector('[data-lr=motion]').textContent.includes('Reduced')!==reduced)click('motion')
   click('resume');game.frame(3)
   let action=-1,shift=0,last,missed=0,paused=false
   const frames=[]
   let maxCalls=0,maxTriangles=0
   for(let n=0;n<65*60&&!s.finished;n++){
    const row=s.rows.find(q=>q.due>s.time)
    const eta=row.due-s.time,d=row.lane-s.p.lane,combo=row.combo&&Math.abs(d)===1
    if(row.type!=='cart'&&action!==row.index&&eta<=(combo?.49:.39)){
     if(!s.input(row.type==='log'?'up':'down'))missed++
     action=row.index;shift=n+18
    }
    if(d&&!s.p.changing&&(combo?action===row.index&&n>=shift:eta<=.96)){
     if(!s.input(d<0?'left':'right'))missed++
    }
    s.tick(1/60)
    if(!paused&&s.p.action==='down'&&s.p.age>.24){
     const {time,score}=s,age=s.p.age
     game.pause();game.frame(1);click('resume');game.frame(3)
     check(tag+' suspended slide',s.time===time&&s.score===score&&s.p.age===age)
     paused=true
    }
    // Include a crossing cart, the following reward fork and its lanterns.
    if(n>=2290&&n<2361){
     const now=await frame()
     if(n>=2301)frames.push(now-last)
     last=now
     game.frame(0)
     maxCalls=Math.max(maxCalls,renderer.info.render.calls)
     maxTriangles=Math.max(maxTriangles,renderer.info.render.triangles)
    }
    if(!reduced&&[322,398,770,1720,2410,3210,3638].includes(n)){
     game.frame(0)
     if(quality==='ultra'||w===390&&n===322)await send(tag+'-'+n+'.jpg',await canvas())
    }
   }
   const outcome=[s.score,s.lanterns,s.hearts,s.stats.collected,s.stats.crossed,s.stats.lastMinute.actions].join('/')
   baseline??=outcome
   check(tag+' replay',outcome===baseline&&s.hits===0&&s.stats.collected>0&&!missed&&frames.length===60)
   frames.sort((a,b)=>a-b)
   report.samples.push({tag,outcome,missed,maxCalls,maxTriangles,p50:frames[29],p95:frames[56],over50:frames.filter(t=>t>50).length})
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
  rewards:choose('rewards',[3,2,1,0])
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
