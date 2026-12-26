import {prototypeWindow} from './poolBounds.js'
import {mapStats,sideFor} from '../src/detail.js'
import {renderProfile} from '../src/renderProfile.js'

function summary(values){
 const a=values.slice().sort((a,b)=>a-b)
 const p=q=>a[Math.ceil(q*a.length)-1]
 return {samples:a.length,p50:p(.5),p95:p(.95),p99:p(.99),over33:a.filter(x=>x>100/3).length,over50:a.filter(x=>x>50).length}
}

// Instrument one diagnostic draw outside the rAF samples. CPU times are
// inclusive. The shadow submission nested inside main colour is also listed.
async function passes({renderer,draw,camera,scene},frame){
 const gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const records=[],queries=[],stats=renderer.info.render,shadows=renderer.shadowMap
 const render=renderer.render,shadow=shadows.render
 let nesting=0
 function measure(pass,fn,self,args){
  const target=renderer.getRenderTarget(),calls=stats.calls,tri=stats.triangles
  const q=timer&&!nesting?gl.createQuery():null
  const item={pass,target:target?[target.width,target.height]:[gl.drawingBufferWidth,gl.drawingBufferHeight],gpuMs:null}
  if(target?.scissorTest)item.window=target.scissor.toArray()
  if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
  const start=performance.now()
  nesting++
  try{return fn.apply(self,args)}
  finally{
   nesting--;item.cpuMs=performance.now()-start
   if(q){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push({q,item})}
   item.calls=stats.calls-calls;item.triangles=stats.triangles-tri
   if(item.calls)records.push(item)
  }
 }
 renderer.render=function(world,cam){
  const target=this.getRenderTarget(),label=target?.texture.name||''
  const pass=label.startsWith('Mirror Lake')?'water':label.startsWith('Shower')?'pools':
   cam===camera?(world===scene?'main':'direct'):target?.width===2048&&cam.isOrthographicCamera?'atlas':
   target?'glow or mask':'composition'
  return measure(pass,render,this,arguments)
 }
 shadows.render=function(){return measure('near shadows',shadow,this,arguments)}
 try{draw()}finally{renderer.render=render;shadows.render=shadow}
 if(queries.length){
  for(let i=0;i<16&&queries.some(({q})=>!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE));i++)await frame()
  const valid=!gl.getParameter(timer.GPU_DISJOINT_EXT)
  for(const {q,item} of queries){
   if(valid&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))item.gpuMs=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   gl.deleteQuery(q)
  }
 }
 return records
}

// #profile defaults to 1,000 intervals. Use ?frames=48#profile for a smoke
// test, ?isolate=1#profile for the wet mirror matrix. Keep warmup separate.
export async function profile({app,report,frame,stageAt,hold,check,snap,c}){
 const {g,renderer,draw,simulate,stage,hud,resize,camera}=app
 const opts=new URLSearchParams(location.search)
 if(opts.has('switch')){
  g.options.quality='performance';resize(1280,720);stageAt(25,30,1.39,.095,0);hold(30);draw()
  g.testLiveMaps=true
  const jobs=report.switches=[],tasks=[]
  const observer=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes.includes('longtask')?new PerformanceObserver(list=>tasks.push(...list.getEntries())):null
  observer?.observe({type:'longtask'})
  try{
   for(const sequence of [['high'],['performance'],['balanced','ultra','performance','anime']]){
    await frame()
    const start=performance.now(),change={sequence}
    for(const quality of sequence){g.options.quality=quality;resize(1280,720);draw()}
    check('preparing '+sequence,g.preparingMaps)
    await frame();change.firstFrame=performance.now()-start
    if(!jobs.length){
     const shutter=performance.now()
     g.photos.enter();g.photos.snap()
     change.earlyPhoto=!!document.querySelector('.ph-proof img')&&g.preparingMaps
     change.shutter=performance.now()-shutter
     check('Indoor-free first shutter during preparation',change.earlyPhoto)
     check('Loading cue protects recapture',document.querySelector('[data-ph=recapture]')?.disabled)
    }
    while(g.preparingMaps&&performance.now()-start<30000){await frame();draw()}
    change.settled=performance.now()-start
    if(!jobs.length){
     const image=()=>document.querySelector('.ph-proof img')?.src
     const first=image()
     document.querySelector('[data-ph=recapture]')?.click()
     check('Full quality recapture available',image()&&document.querySelector('[data-ph=first]'))
     document.querySelector('[data-ph=first]')?.click()
     check('First photo survives comparison',image()===first)
     g.photos.exit()
    }
    const {sizes}=mapStats(app.scene)
    change.sizes=sizes
    await frame();await frame()
    change.longestTask=observer?Math.max(0,...tasks.filter(t=>t.startTime>=start).map(t=>t.duration)):null
    check('atomic switch '+sequence,!g.preparingMaps&&Object.keys(sizes).length===9&&Object.entries(sizes).every(([key,n])=>n===sideFor(key,sequence.at(-1))))
    jobs.push(change)
   }
  }finally{observer?.disconnect();delete g.testLiveMaps}
  return
 }
 if(opts.has('pairs')||opts.has('bounds'))app.pool.testWindow=prototypeWindow(app)
 app.pool.fullCapture=opts.has('fullPools')
 const n=Math.min(5000,Math.max(12,Math.floor(+opts.get('frames')||1000)))
 const w=c.width=1280,h=c.height=720,gl=renderer.getContext()
 report.agent=navigator.userAgent;report.delivery=[]
 g.clock.auto=false;g.mode=0;g.options.season=1;g.options.reflections=true
 const sets=opts.has('isolate')?['wet']:['meadow','bridge','wet']
 const modes=opts.has('isolate')?['ultra','anime']:['performance','balanced','high','ultra','anime']
 try{
  for(const quality of modes){
   const scale={performance:.67,balanced:.84}[quality]||1
   const begin=performance.now()
   g.options.quality=quality;resize(w,h);draw()
   const firstDraw=performance.now()-begin
   check(quality+' native buffer and HUD',stage.width===Math.round(w*scale)&&stage.height===Math.round(h*scale)&&hud.width===w&&hud.height===h)
   for(const place of sets){
    const bridge=place!=='meadow',wet=place==='wet',yaw=bridge?1.39:0
    g.weather=wet?1:2;g.rain=g.cloud=g.wet=wet?1:0
    stageAt(bridge?25:0,bridge?30:48,yaw,.095,0)
    hold(260);g.toastTime=0
    const origin=camera.position.clone()
    for(const variant of opts.has('isolate')?['all','no-water','no-pools','neither']:['all']){
     g.testNoReflection=['no-water','neither'].includes(variant)
     g.testNoPools=['no-pools','neither'].includes(variant)
     const samples=[],cpu=[]
     const fixed=!opts.has('follow')
     for(let i=-24,last=0;i<=n;i++){
      const now=await frame()
      if(i>0)samples.push(now-last)
      last=now
      const start=performance.now()
      g.aim=yaw+.24*Math.sin(Math.PI*i/24)
      simulate(1/60)
      if(fixed){
       camera.position.copy(origin)
       camera.rotation.set(-.095,-g.aim,0,'YXZ');camera.updateMatrixWorld()
      }
      draw()
      if(i>=0&&i<n)cpu.push(performance.now()-start)
     }
     const record={place,quality,variant,fixed,firstDraw,delivery:summary(samples),cpu:summary(cpu),buffer:[stage.width,stage.height],
      wet:g.wet,profile:renderProfile(g),maps:mapStats(app.scene),memory:{...renderer.info.memory,programs:renderer.info.programs.length}}
     record.passes=await passes(app,frame)
     if(opts.has('pairs')&&variant==='all'){
      const pixels=new Uint8Array(stage.width*stage.height*4),reference=pixels.slice()
      const read=dst=>gl.readPixels(0,0,stage.width,stage.height,gl.RGBA,gl.UNSIGNED_BYTE,dst)
      const samples=record.pairs=[]
      for(const pitch of [.095,.015,.41,-.72]){
       camera.rotation.x=-pitch;camera.updateMatrixWorld()
       app.pool.fullCapture=true;draw();read(reference)
       for(const full of [true,false,false,true,true,false,false,true]){
        app.pool.fullCapture=full
        const pass=(await passes(app,frame)).find(p=>p.pass==='pools')
        draw();read(pixels)
        let diff=0,max=0
        for(let i=0;i<pixels.length;i++)if(pixels[i]!==reference[i]){
         diff++;max=Math.max(max,Math.abs(pixels[i]-reference[i]))
        }
        samples.push({pitch,full,pass,diff,max})
       }
      }
      app.pool.fullCapture=opts.has('fullPools')
      camera.rotation.x=-.095;camera.updateMatrixWorld()
     }
     report.delivery.push(record)
     check([quality,place,variant].join(' '),gl.getError()===gl.NO_ERROR&&samples.length===n&&camera.matrixWorld.elements.every(Number.isFinite))
     await snap(['bench',quality,place,variant].join('-'),0)
    }
   }
  }
 }finally{delete app.pool.testWindow;delete app.pool.fullCapture;g.testNoReflection=false;g.testNoPools=false}
}
