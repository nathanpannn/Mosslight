// Build with node build.mjs --qa. Requires Chrome and Playwright. Use a fresh browser profile.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright')
const cycles=Number(process.argv[2]||50)
if(!Number.isSafeInteger(cycles)||cycles<1)throw Error('Expected a positive cycle count')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-precise-memory-info','--enable-webgl']})
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const faults=[]
 page.on('pageerror',e=>{faults.push(e.message);console.error(e)})
 await page.exposeFunction('sample',data=>console.log(JSON.stringify(data)))
 const marker='if (location.hash === "#speed") {'
 const src=readFileSync(new URL('./runtime.html',import.meta.url),'utf8')
 if(!src.includes(marker))throw Error('QA runtime is missing its benchmark hook')
 const html=src.replace(marker,'window.soak={app,report,stageAt};return;'+marker)
 await page.route('http://localhost:42371/**',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost:42371/')
 await page.waitForFunction(()=>window.soak,null,{timeout:90000})
 await page.evaluate(async cycles=>{
  const {app,report,stageAt}=window.soak
  const {g,resize,simulate,draw,renderer}=app
  const v=g.valley,t=g.village,gl=renderer.getContext()
  resize(960,540);stageAt(0,48)
  await window.sample({device:report.device,quality:g.options.quality,cycles})
  const frame=()=>new Promise(r=>requestAnimationFrame(r))
  const start=await frame()
  let last=start
  for(let bin=0;bin<cycles*8;bin++){
   const frames=[]
   g.options.season=Math.floor(bin/8)%4
   if(v.zone)v.leave()
   if(bin%8<6&&!t.journeys.enter(bin%8))throw Error('Expedition unavailable')
   if(bin%8===6&&!t.estate.enter())throw Error('Home unavailable')
   let elapsed=0
   do{
    const now=await frame(),dt=now-last;last=now
    elapsed=(now-start)/1000
    if(dt>0)frames.push(dt)
    g.keys.clear()
    if(v.zone){g.keys.add(elapsed%9<5?'KeyW':'KeyS');g.keys.add(Math.sin(elapsed*1.4)>0?'KeyD':'KeyA')}
    else g.aim=elapsed*.3
    simulate(Math.min(.1,dt/1000));draw()
   }while(elapsed<(bin+1)*9)
   frames.sort((a,b)=>a-b)
   const percentile=p=>+frames[Math.floor(frames.length*p)].toFixed(2)
   const m=renderer.info.memory,error=gl.getError()
   await window.sample({sec:Math.round(elapsed),bin,zone:v.zone||'valley',season:g.options.season,
    frames:frames.length,median:percentile(.5),p95:percentile(.95),heap:performance.memory?.usedJSHeapSize,
    geometry:m.geometries,textures:m.textures,programs:renderer.info.programs.length,errors:report.errors.length,gl:error})
   if(gl.isContextLost()||error||report.errors.length)throw Error(JSON.stringify(report.errors)||'WebGL failure')
  }
 },cycles)
 if(faults.length)throw Error(faults.join('\n'))
}finally{await browser.close()}
