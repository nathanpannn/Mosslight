// Local review only. The build does not import this file.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

function isolatedStorage(previous=false,sessionKey=''){
 const saved=sessionKey&&sessionStorage.getItem(sessionKey)
 const data=new Map(saved?JSON.parse(saved):[])
 const persist=()=>{if(sessionKey)sessionStorage.setItem(sessionKey,JSON.stringify([...data]))}
 // Synthetic v0.2.0 values, before the seasonal music preference.
 if(previous&&!saved){
  data.set('phone.mosslight.save.v1',JSON.stringify({valley:2,seeds:57,awakened:[1,3],trail:[2],wardrobe:{owned:['frog'],equipped:{hat:'frog'}}}))
  data.set('phone.mosslight.garden.v1',JSON.stringify({layout:2,wood:9,fences:4,fruit:[0,3,1]}))
  data.set('phone.mosslight.journal.v1',JSON.stringify({enabled:true,marks:['move','seek']}))
  data.set('phone.mosslight.valley.v1',JSON.stringify({steps:[2,1,0,0,0,0],company:'follow'}))
  data.set('phone.mosslight.options.v1',JSON.stringify({quality:'balanced',season:1,volume:27}))
  data.set('phone.mosslight.seek.seconds','32')
 }
 Object.defineProperty(window,'localStorage',{value:{
  get length(){return data.size},
  getItem:key=>data.get(String(key))??null,
  setItem:(key,value)=>{data.set(String(key),String(value));persist()},
  removeItem:key=>{data.delete(String(key));persist()},
  clear:()=>{data.clear();persist()},
  key:index=>[...data.keys()][index]??null
 }})
}

async function exercise(){
 const report=document.createElement('div')
 report.id='mobile-check'
 report.setAttribute('role','status')
 report.style.cssText='position:fixed;z-index:2147483647;top:0;left:0;right:0;background:#0b3933;color:white;font:600 13px/1.4 system-ui;padding:5px;text-align:center;pointer-events:none'
 document.body.append(report)
 const completed=[]
 const note=msg=>{report.textContent=msg}
 const pass=label=>{completed.push(label);note('Checking · '+completed.join(' · '))}
 const $=selector=>document.querySelector(selector)
 const visible=selector=>{
  const el=$(selector)
  return !!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'
 }
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 let fault=''
 addEventListener('error',e=>{fault=e.message||'Unhandled game error'})
 addEventListener('unhandledrejection',e=>{fault=String(e.reason)})
 async function until(test,what,ms=12000){
  const deadline=performance.now()+ms
  while(!test()){
   if(fault)throw Error(fault)
   if(performance.now()>deadline)throw Error('Timed out waiting for '+what)
   await frame()
  }
 }
 async function click(selector){
  await until(()=>visible(selector),selector)
  $(selector).click()
  await frame()
 }
 function pointer(selector,type,id,dx=0,dy=0){
  const target=$(selector),r=target.getBoundingClientRect()
  const up=type==='up'||type==='cancel'
  target.dispatchEvent(new PointerEvent('pointer'+type,{
   pointerId:id,pointerType:'touch',bubbles:true,cancelable:true,button:0,buttons:up?0:1,
   clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2+dy
  }))
 }
 const idle=()=>assert(!$('#ml-stick[data-active],#ml-stick[data-sprint],#ml-action[data-active],#ml-jump[data-active]'),'A touch control stayed active')
 async function close(){
  await click('#ml-panels .mp-dismiss')
  await until(()=>!visible('#ml-panels'),'panel dismissal')
  idle()
 }
 async function mapPose(){
  await click('#ml-map')
  const selector='#ml-panels .mp-chart svg g[transform]'
  await until(()=>!!$(selector),'outdoor map marker')
  const pose=$(selector).getAttribute('transform').match(/-?[\d.]+(?:e[-+]?\d+)?/gi).map(Number)
  await close()
  return pose
 }
 try{
  note('Checking · loading the meadow')
  await until(()=>$('#splash')?.hidden&&visible('#ml-stick'),'game boot',90000)
  await until(()=>visible('#ml-action'),'action button')
  pass('Boot')
  pointer('#ml-action','down',101)
  pointer('#ml-action','up',101)
  await until(()=>visible('#ml-panels[data-panel="actions"]'),'context actions')
  await close()
  await click('#ml-quest')
  await until(()=>visible('#ml-panels[data-panel="journal"]'),'quest journal')
  await close()
  pass('Actions & quests')

  await click('#ml-settings')
  await until(()=>visible('#settings[open]'),'settings dialog')
  const preset=async name=>{
   const option='#settings input[name=quality][value='+name+']'
   await click(option)
   assert($(option).checked&&JSON.parse(localStorage.getItem('phone.mosslight.options.v1')).quality===name,'Preset persistence')
   assert(!fault&&$('#world').height>0,'Rendering '+name)
   return $('#world').width
  }
  const low=await preset('performance'),balanced=await preset('balanced'),high=await preset('high')
  assert(low<balanced&&balanced<high,'Fixed preset resolutions')
  const anime=await preset('anime')
  assert(anime===high&&$('#note-quality').textContent.includes('Painted'),'Anime opens at phone High resolution')
  const ultra=await preset('ultra')
  assert(ultra>low&&$('#note-quality').textContent.includes('Adaptive resolution'),'Ultra resolution')
  assert($('#note-quality').textContent.includes(ultra+' × '+$('#world').height),'Adaptive resolution readout')
  assert(!$('#opt-reflections').disabled||$('#note-reflections').textContent.includes('Unavailable'),'Reflection support')
  pass('Ultra & presets')
  for(const i of [2,3,1,0]){
   const choice='#settings input[name=season][value="'+i+'"]'
   await click(choice)
   assert($(choice).checked&&JSON.parse(localStorage.getItem('phone.mosslight.options.v1')).season===i,'Season selection '+i)
   assert($('#opt-weather1+span').textContent===(i===2?'Snow':'Rain'),'Weather label for season '+i)
  }
  assert($('#opt-music').value==='45','Seasonal music level')
  pass('Four seasons & music')
  for(const index of [0,1,2]){
   const selector='#settings nav [data-section="'+index+'"]'
   await click(selector)
   assert($(selector).getAttribute('aria-pressed')==='true'&&visible('#settings section[data-section="'+index+'"]'),'Settings section '+index)
  }
  await click('#settings .done')
  await until(()=>!$('#settings').open,'resume after settings')
  pass('Settings ×3')

  // Walk to the first crate using only thumbstick input. Stop as soon as
  // the contextual action appears, so this works at different frame rates.
  pointer('#ml-stick','down',120)
  pointer('#ml-stick','move',120,-27,-79)
  await until(()=>$('#ml-action').getAttribute('aria-label')==='Smash crate','first crate',15000)
  pointer('#ml-stick','up',120)
  idle()
  pointer('#ml-action','down',121)
  pointer('#ml-action','up',121)
  await until(()=>$('#ml-quest').textContent.includes('Pick up')||$('#ml-action').textContent==='Regrow','loot drop')
  if($('#ml-action').textContent!=='Regrow'){
   await until(()=>Number($('.ml-place b').textContent)>0,'collecting seeds',7000)
   pointer('#ml-stick','down',124)
   pointer('#ml-stick','move',124,8,31)
   await until(()=>$('#ml-action').textContent==='Regrow','regrowth prompt')
   pointer('#ml-stick','up',124)
  }
  pointer('#ml-action','down',122)
  pointer('#ml-action','up',122)
  await until(()=>$('#ml-quest').textContent.includes('A little garden'),'completed regrowth')
  pass('Crate & regrowth')

  const before=await mapPose()
  pointer('#ml-stick','down',102)
  pointer('#ml-stick','move',102,100,0)
  assert($('#ml-stick[data-active][data-sprint]'),'Stick did not reach the sprint ring')
  pointer('#world','down',103)
  pointer('#world','move',103,40,8)
  pointer('#world','up',103,40,8)
  const started=performance.now()
  let frames=0
  do{await frame();frames++}while(frames<4||performance.now()-started<280)
  pointer('#ml-stick','cancel',102)
  idle()
  const after=await mapPose()
  assert(Math.hypot(after[0]-before[0],after[1]-before[1])>.01,'Stick did not move the map marker')
  assert(Math.abs(after[2]-before[2])>1,'Camera swipe did not rotate the map marker')
  pass('Move, sprint & swipe')
  pointer('#ml-jump','down',104)
  assert($('#ml-jump[data-active]'),'Jump did not activate')
  await frame()
  pointer('#ml-jump','cancel',104)
  idle()
  pass('Jump & cancel')

  await until(()=>$('#ml-jump').textContent==='Jump','landing')
  if(visible('#ml-more'))await click('#ml-more')
  else{
   pointer('#ml-action','down',105)
   pointer('#ml-action','up',105)
  }
  await click('#ml-panels [data-do="action:invite"]')
  await until(()=>visible('#ml-count')&&$('#ml-count').textContent.trim(),'hide-and-seek countdown')
  pass('Countdown')
  await until(()=>!visible('#ml-count')||!$('#ml-count').textContent.trim(),'start of seek',90000)
  await click('#ml-map')
  await until(()=>visible('#ml-panels .mp-plan [aria-label="Ground floor plan"]'),'ground floor plan')
  assert(visible('#ml-panels [data-do="clue"]'),'Seek mode is missing its clue button')
  await click('#ml-panels [data-do="floor:1"]')
  await until(()=>visible('#ml-panels .mp-plan [aria-label="Upstairs plan"]'),'upstairs plan')
  await click('#ml-panels [data-do="floor:0"]')
  await until(()=>visible('#ml-panels .mp-plan [aria-label="Ground floor plan"]'),'return to ground floor')
  await close()
  pass('Seek & both floors')
  if(fault)throw Error(fault)
  report.dataset.result='pass'
  note('PASS · '+completed.join(' · '))
 }catch(error){
  report.style.background='#852923'
  report.dataset.result='fail'
  note('FAIL · '+error.message+' · '+(fault||$('#loading')?.innerText||completed.join(' · ')))
 }
}

createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/favicon.ico'){res.writeHead(204);res.end();return}
 if(!['/','/check','/journey','/living','/village','/album','/upgrade','/desktop','/transfer','/transfer-desktop'].includes(path)){res.writeHead(404);res.end();return}
 try{
  const review=path==='/living'||path==='/journey'||path==='/village'||path==='/upgrade'||path==='/album'
  const file=review?'./out/checks.html':path.endsWith('desktop')?'../Mosslight.html':'./out/Mosslight-Mobile.html'
  let html=await readFile(new URL(file,import.meta.url),'utf8')
  if(review)html=html.replace('<body>',()=>'<body><script>('+isolatedStorage+')('+(path==='/upgrade')+')</script>')
  if(path.startsWith('/transfer')){
   const script=await readFile(new URL('./transfer-check.js',import.meta.url),'utf8')
   html=html.replace('<body>',()=>'<body><script>('+isolatedStorage+')(true,"transfer-data")</script>')
            .replace('</body>',()=>'<script type="module">'+script+'</script></body>')
  }
  if(path==='/check'){
   html=html.replace('<body>',()=>'<body><script>('+isolatedStorage+')()</script>')
            .replace('</body>',()=>'<script>('+exercise+')()</script></body>')
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(html)
 }catch{
  res.writeHead(503,{'Content-Type':'text/plain'})
  res.end('Build the mobile edition with node mobile/build.mjs first.')
 }
}).listen(47037,'127.0.0.1')
