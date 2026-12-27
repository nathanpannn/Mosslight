import {lanternScene} from './lanternArt.js'
import {modes,newRun,stroke,recordRun,recordKey,until,powerNames} from './lanternRun.js'

const actions={KeyW:'up',ArrowUp:'up',Space:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'}
const rules=[
 'Run for 60 seconds. Finish once to earn a paper lantern.',
 'Miss a move and the game rewinds so you can try again.',
 'Three hearts. Chase your best as the road gets faster.'
]
const btn=(id,title,main=false)=>'<button type="button" data-lr="'+id+'" class="'+(main?'primary':'')+'">'+title+'</button>'
const pad=[['left','Left','M15 4l-8 8 8 8'],['right','Right','M9 4l8 8-8 8'],['down','Slide','M4 8l8 8 8-8'],['up','Jump','M4 16l8-8 8 8']]
const controls=pad.map(([id,label,path])=>btn(id,'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span>')).join('')
const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const title=mode=>modes.find(m=>m.toLowerCase()===mode)
const numbers=new Intl.NumberFormat()
const pretty=n=>numbers.format(n)
export function lanternGame(g,renderer,hero,halo,store,presence,sound){
 const dialog=document.createElement('dialog')
 dialog.id='lantern';dialog.setAttribute('aria-label','Lantern Run')
 document.body.append(dialog)
 const $=s=>dialog.querySelector(s)
 let fromFestival=false,warned=-1
 const returnLabel=()=>fromFestival?'Return to festival':'Back to game'
 let scene,run,records,ui,phase='',best=0,count=0,reduced=motion(),gesture,pointer,checkpoint=0,failed=false,reward=false,dirty=false
 const show=(content,name)=>{
  clear()
  phase=name;dialog.dataset.stage=name
  dialog.innerHTML=content+'<div class="lr-error" role="alert" hidden>Record not saved '+btn('save','Retry save')+'</div>'
  $('.lr-error').hidden=!failed
  if(!dialog.open)dialog.showModal()
  if(name==='play'||name==='ready')dialog.focus({preventScroll:true})
  else $('button')?.focus({preventScroll:true})
  dirty=true
 }
 function clear(){pointer=null;gesture=null;if(run)run.p.queued=null}
 function save(force=false){
  if(!run||g.loadingSave)return
  if(run.mode!=='infinite'&&!run.finished&&!failed)return
  const changed=run.score>records[recordKey(run.mode)]||run.mode==='festival'&&run.finished&&!records.lantern
  if(!changed&&!failed)return
  if(!force&&run.time<checkpoint)return
  checkpoint=run.time+5
  reward=recordRun(records,run)||reward
  g.valley.save()
  failed=!!store&&!store.flush()
  if($('.lr-error'))$('.lr-error').hidden=!failed
 }
 const motionButton=()=>btn('motion','Camera motion · '+(reduced?'Reduced':'Normal'))
 function menu(){
  sound.volume(false)
  show('<section><small>'+(fromFestival?'Woodland festival':'Minigames')+'</small><h1>Lantern Run</h1>'+
   '<div class="lr-modes">'+modes.map((m,i)=>btn(m.toLowerCase(),'<b>'+m+'</b><em>Best '+pretty(records[recordKey(m.toLowerCase())])+'</em><span>'+rules[i]+'</span>')).join('')+
   '</div>'+(records.infinite?'<p class="lr-classic">Classic Infinite best · '+pretty(records.infinite)+'</p>':'')+
   '<p>Swipe or use arrows. Jump logs, slide under arches and dodge carts. Down in midair lands you early.</p>'+
   '<footer>'+motionButton()+btn('exit',returnLabel())+'</footer></section>','menu')
 }
 function open(f){
  if(phase)return
  fromFestival=!!f
  records=f??g.village.s.fair.run
  g.panel='lantern';g.keys.clear()
  document.body.classList.add('lr-running')
  if(document.pointerLockElement)document.exitPointerLock()
  run=newRun('practice')
  menu()
  scene=lanternScene(renderer,hero,g.options.quality,halo)
  draw()
 }
 function exit(){
  save(true)
  if(failed)g.village.notice='Record pending. Use Settings → Saves to retry.'
  clear();phase='';dialog.close();dialog.replaceChildren();scene.dispose();scene=run=ui=null
  document.body.classList.remove('lr-running')
  g.keys.clear();g.panel=''
  if(fromFestival)g.valley.open('town','fair')
  else if(failed)g.message('Record pending · Check Settings → Saves')
 }
 function start(mode,seed=mode==='practice'?1:Date.now(),options){
  reward=false;checkpoint=5
  run=newRun(mode,seed,options)
  best=records[recordKey(mode)];warned=-1
  ready()
 }
 function ready(){
  count=3
  show('<header><div><small>'+title(run.mode)+'</small><b class="lr-score">0</b><span class="lr-best"></span></div>'+
   '<div class="lr-centre"><b class="lr-goal"></b><span class="lr-lights"></span></div>'+
   btn('pause','<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14"/></svg>Pause')+'</header>'+
   '<div class="lr-signs"><div class="lr-cue" role="status"></div><div class="lr-effect"></div></div><div class="lr-count"></div><nav>'+controls+'</nav>','ready')
  ui=Object.fromEntries(['count','score','best','goal','lights','cue','effect'].map(key=>[key,$('.lr-'+key)]))
  ui.down=$('[data-lr=down] span')
  hud()
 }
 function pause(){
  if((phase!=='play'&&phase!=='ready')||run.finished)return
  save(true);sound.volume(false)
  show('<section><small>'+title(run.mode)+' · '+pretty(run.score)+' points</small><h1>Paused</h1><p>Jump with ↑ or Space. Press ↓ or S to slide on the ground or drop straight down during a jump. Swipe sideways or use A / D to change lanes.</p>'+
   (run.mode==='infinite'?'<p>★ Double base lantern points · 5 s<br>⊃ Pull nearby lanterns · 5 s<br>❧ Block one hit · 8 s</p>':'')+
   '<footer>'+btn('resume','Resume',true)+motionButton()+btn('finish','Finish run')+'</footer></section>','pause')
 }
 function finish(){
  run.finished=true;save(true);sound.volume(false)
  show('<section><small>'+title(run.mode)+' · '+(run.score>best?'★ New best':'Run complete')+'</small><h1>'+pretty(run.score)+' points</h1>'+
   '<p>Previous best '+pretty(best)+' · '+Math.floor(run.metres)+' m · '+run.lanterns+' lanterns</p>'+
   (run.mode==='infinite'?'<p>'+run.stats.collected+' boosts · '+run.stats.extra+' bonus points · '+run.stats.prevented+' hits blocked</p>':'')+
   (reward?'<p>Paper lantern earned! Find it hanging on the festival stand.</p>':'')+
   '<footer>'+btn('retry','Retry',true)+btn('menu','Change mode')+btn('exit',returnLabel())+'</footer></section>','result')
 }
 function input(key){
  if(phase==='play'&&!run.finished)run.input(key)
 }
 function hud(){
  const s=run
  function put(id,text){
   const el=ui[id]
   if(el.textContent!==text)el.textContent=text
  }
  put('count',count>0?String(Math.ceil(count)):'')
  put('score',pretty(s.score))
  put('best','Best '+pretty(Math.max(best,s.mode==='infinite'?s.score:0)))
  put('down',s.p.action==='up'?'Drop':'Slide')
  put('goal',s.mode==='infinite'?'♥'.repeat(s.hearts)+'♡'.repeat(3-s.hearts):s.mode==='festival'?Math.ceil(60-s.time)+' s':Math.floor(s.metres)+' m')
  put('lights','◆ '+s.lanterns+'  ·  '+s.streak+' streak')
  const next=s.rows.find(o=>!o.bypass&&!o.hit&&until(o,s)>=0)
  const left=next?until(next,s):Infinity
  const effect=s.effect
  put('effect',effect?powerNames[effect]+' · '+Math.ceil(s.expires-s.time)+' s':
   next?.offer&&left<2.4?powerNames[next.offer]+' · '+(next.lane<0?'left':'right'):'')
  const warning=s.rows.find(o=>o.motion&&!o.hit&&!o.bypass&&until(o,s)>=0&&until(o,s)<=2.25&&o.index>warned)
  if(warning&&count===0){
   warned=warning.index
   if(!g.mute)sound.trigger('warning')
  }
  let cue=''
  let go=false
  if(s.impact&&s.flash>0)cue=s.impact.guarded?'Leaf guard broke':'−1 ♥  ·  '+({cart:'Cart',log:'Log',arch:'Arch'})[s.impact.kind]
  else if(s.noticeTime>0)cue=s.notice
  else if(count>0)cue='Follow the gold lanterns'
  else if(next?.type){
   const {type,lane,combo}=next,dir=lane<s.p.lane?'← Left':lane>s.p.lane?'Right →':''
   const action=type==='log'?'↑ Jump':type==='arch'?'↓ Slide':''
   const timing=combo&&dir?.55:.49
   const across=Math.abs(lane-s.p.lane)===2
   if(left<2.4){
    const cart=next.motion==='cross',safe=cart&&s.p.lane!==0
    if(next.alternate!==undefined&&s.p.lane===0)cue='Centre clear · '+(lane<0?'←':'→')+' jump optional'
    else if(safe)cue='Cart '+(next.direction<0?'←':'→')+' centre'
    else if(across&&(combo||!action))cue=dir+' twice'
    else if(action&&s.p.action===(type==='log'?'up':'down'))cue=combo?dir:''
    else cue=action+(combo&&dir?' then ':'')+(combo||!action?dir:'')
    if(next.motion==='roll'&&cue)cue='Roll · '+cue
    if(next.motion==='banner'&&cue)cue='Banner · '+cue
    go=left<(across||!action?1.04:timing)
   }
  }
  ui.cue.classList.toggle('go',go)
  put('cue',cue)
  dialog.classList.toggle('lr-hit',s.flash>0)
 }
 function draw(){
  // The world camera may have faded the shared coat in first person.
  const opacity=presence.value
  presence.value=1
  try{scene.draw(run,reduced);dirty=false}finally{presence.value=opacity}
 }
 function frame(dt){
  if(!phase)return false
  if(g.panel!=='lantern')g.panel='lantern'
  if(document.hidden)return true
  if(phase==='ready'||phase==='play'){
   sound.volume(!g.mute,g.options.volume)
   if(phase==='ready'){
    count=Math.max(0,count-dt)
    if(!count){phase='play';dialog.dataset.stage=phase}
   }else{
    // Leave the final contact visible before the result covers the road.
    if(run.finished)run.flash=Math.max(0,run.flash-dt)
    else{
     run.tick(dt)
     if(run.finished&&run.mode==='infinite')save(true)
    }
    if(run.finished){
     if(run.mode==='infinite'&&run.flash>0){hud();draw();return true}
     finish();draw();return true
    }
    if(run.mode==='infinite'&&run.time>=checkpoint)save()
   }
   hud();draw()
  }else if(dirty)draw()
  return true
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(phase==='menu'||phase==='result')exit();else pause()})
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(phase==='pause')ready();else if(phase==='menu'||phase==='result')exit();else pause()}return}
  if(actions[e.code]&&['ready','play'].includes(phase)){e.preventDefault();if(!e.repeat)input(actions[e.code])}
 })
 for(const k of ['keyup','mousedown','mouseup','wheel'])dialog.addEventListener(k,e=>e.stopPropagation())
 dialog.addEventListener('click',e=>{
  const id=e.target.closest('button')?.dataset.lr
  if(!id)return
  if(title(id))start(id)
  else if(id==='save')save(true)
  else if(id==='motion'){reduced=!reduced;e.target.textContent='Camera motion · '+(reduced?'Reduced':'Normal');dirty=true}
  else if(id==='pause')pause()
  else if(id==='resume')ready()
  else if(id==='finish')finish()
  else if(id==='menu')menu()
  else if(id==='retry')start(run.mode)
  else if(id==='exit')exit()
  else if(e.detail===0)input(id)
 })
 dialog.addEventListener('pointerdown',e=>{
  if(phase!=='play'||e.button!==0)return
  const b=e.target.closest('button')
  if(b){if(b.closest('nav'))input(b.dataset.lr);return}
  if(pointer!==null)return
  pointer=e.pointerId;dialog.setPointerCapture(pointer)
  gesture=stroke(e.clientX,e.clientY,input)
 })
 dialog.addEventListener('pointermove',e=>{if(e.pointerId===pointer)gesture(e.clientX,e.clientY)})
 for(const name of ['pointerup','pointercancel','lostpointercapture'])dialog.addEventListener(name,e=>{
  if(e.pointerId!==pointer)return
  if(name==='pointerup')gesture(e.clientX,e.clientY)
  pointer=gesture=null
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('blur',pause);window.addEventListener('pagehide',pause)
 window.addEventListener('resize',()=>{dirty=true})
 return g.lantern={...(__QA__?{start}:{}),open,frame,pause,draw,get active(){return !!phase},get playing(){return phase==='play'},get run(){return run}}
}
