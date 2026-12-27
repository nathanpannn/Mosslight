import {bestScores,chainTarget,tier} from './lanternScore.js'
import {lanternScene} from './lanternArt.js'
import {finishStats,modes,newRun,stroke,recordRun,recordKey,until,powerNames,recover,labels,seedFor,dayKey,dailyTheme,dailySeed,practiceLast,replayGhost,validGhost,revision} from './lanternRun.js'

const actions={KeyW:'up',ArrowUp:'up',Space:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'}
const rules=[
 'Run for 60 seconds. Finish once to earn a paper lantern.',
 'Miss a move and the game rewinds so you can try again.',
 'Chain lanterns for up to 8× points. Three hearts.'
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
 let hintUntil=60
 let fromFestival=false,warned=-1,repeat,ghost,hidden=false,tempo=1,preBadges=0
 const dailyBest=day=>records.daily?.day===day?records.daily.best:0
 const heading=()=>run.day?'Daily':run.unranked?'Drill':ghost?'Ghost race':title(run.mode)
 const awards=['Gilded lantern','Festival pennant','Postcard frame','Star charm']
 const treasures=mask=>awards.filter((_,i)=>mask&(1<<i)).join(' · ')
 const laneName=n=>['left','centre','right'][n+1]
 const returnLabel=()=>fromFestival?'Return to festival':'Back to game'
 let scene,run,records,ui,phase='',best=0,count=0,reduced=motion(),gesture,pointer,checkpoint=0,failed=false,reward=false,dirty=false
 const show=(content,name)=>{
  clear()
  phase=name;dialog.dataset.stage=name;dialog.classList.remove('lr-hit')
  dialog.innerHTML=content+'<div class="lr-error" role="alert" hidden>Record not saved '+btn('save','Retry save')+'</div>'
  $('.lr-error').hidden=!failed
  if(!dialog.open)dialog.showModal()
  if(name==='play'||name==='ready')dialog.focus({preventScroll:true})
  else $('button')?.focus({preventScroll:true})
  dirty=true
 }
 function clear(){pointer=null;gesture=null;if(run?.p.queued)run.input('clear')}
 function save(force=false){
  if(!run||run.unranked||g.loadingSave)return
  if(run.mode!=='infinite'&&!run.finished&&!failed)return
  const changed=finishStats(records,run)||run.score>(run.day?dailyBest(run.day):records[recordKey(run.mode)]??0)||(!run.day&&run.bestChain>=20&&!(records.badges&(run.bestChain>=500?8:run.bestChain>=200?4:run.bestChain>=100?2:1)))||run.mode==='festival'&&run.finished&&!records.lantern
  if(!changed&&!failed)return
  if(!force&&run.time<checkpoint)return
  checkpoint=run.time+5
  reward=recordRun(records,run)||reward
  g.valley.save()
  failed=!!store&&!store.flush()
  if($('.lr-error'))$('.lr-error').hidden=!failed
 }
 const motionButton=()=>btn('motion','Camera motion · '+(reduced?'Reduced':'Normal'))
 function bestLabel(mode,live=0){
  if(run?.unranked&&live)return '<em>Unranked practice</em>'
  if(run?.day&&live)return '<em>'+run.day+' UTC · Best '+pretty(dailyBest(run.day))+'</em>'
  const {current,older,version}=mode==='infinite'?bestScores(records,live):{current:records[mode]}
  return '<em>Best '+pretty(current)+'</em>'+(older?'<span class="lr-classic">All-time best '+pretty(older)+' · '+version+'</span>':'')
 }
 function menu(){
  sound.run?.('menu',g)
  show('<section><small>'+(fromFestival?'Woodland festival':'Minigames')+'</small><h1>Lantern Run</h1>'+
   '<div class="lr-modes">'+modes.map((m,i)=>btn(m.toLowerCase(),'<b>'+m+'</b>'+bestLabel(m.toLowerCase())+'<span>'+rules[i]+'</span>')).join('')+
   '</div><footer class="lr-more">'+btn('daily','Daily · '+(dailyTheme(dayKey())?dailyTheme(dayKey())[0]+' · ':'')+pretty(dailyBest(dayKey())))+btn('drills','Drills')+
   (validGhost(records.ghost)&&records.ghost.revision===revision?btn('race','Race best'): '')+'</footer>'+
   '<p>Swipe or use arrows. Jump logs and gaps, slide under arches and steer toward the exit arrow. Down in midair lands you early. Diamonds are optional.</p>'+
   (records.badges?'<small>'+treasures(records.badges)+'</small>':'')+
   '<footer>'+btn('stats','Records')+motionButton()+btn('exit',returnLabel())+'</footer></section>','menu')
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
  scene=lanternScene(renderer,hero,g.options.quality,halo,g.options.season)
  draw()
 }
 function exit(){
  save(true);sound.run?.('exit',g)
  if(failed)g.village.notice='Record pending. Use Settings → Saves to retry.'
  clear();phase='';dialog.close();dialog.replaceChildren();scene.dispose();scene=run=ui=null
  document.body.classList.remove('lr-running')
  g.keys.clear();g.panel=''
  if(fromFestival)g.valley.open('town','fair')
  else if(failed)g.message('Record pending · Check Settings → Saves')
 }
 function drills(){
  const choices=list=>list.map(([v,name])=>'<option value="'+v+'">'+name+'</option>').join('')
  show('<section><small>Unranked · No saves</small><h1>Drills</h1>'+
   '<label>Sequence<select id="lr-drill">'+choices(Object.entries(labels))+'</select></label>'+
   '<label>Speed<select id="lr-speed">'+choices([[.7,'70%'],[.85,'85%'],[1,'100%']])+'</select></label>'+
   '<label>Trial boost<select id="lr-lab">'+choices([['','None'],...Object.entries(powerNames).slice(3)])+'</select></label>'+
   '<p>Try the same moves at a slower pace. One experimental boost can be tested per run.</p>'+
   '<footer>'+btn('train','Start drill',true)+btn('menu','Change mode')+'</footer></section>','drills')
 }
 function launch(next,options={}){
  reward=false;run=next;run.runId=Date.now()+'-'+performance.now();checkpoint=run.time+5;warned=-1
  // Drills and section replays start partway through the course. Count
  // their own play time. Pause and resume never restart this window.
  hintUntil=run.unranked||g.options.hintsRun===1?Infinity:g.options.hintsRun===2?0:60
  run.badges=preBadges=records.badges||0
  ghost=options.race?replayGhost(options.race):null
  hidden=false;tempo=options.tempo||1
  best=run.day?dailyBest(run.day):records[recordKey(run.mode)]??0
  sound.run?.('start',g,run.speed)
  ready()
 }
 function start(mode,seed=mode==='practice'?1:Date.now(),options={}){
  const special=options.day||options.race||options.drill
  let attempt=0
  repeat=()=>special?start(mode,seed,options):launch(newRun(mode,mode==='practice'?1:seedFor(seed+'/'+ ++attempt),{retry:true,record:true}))
  launch(newRun(mode,seed,{record:!options.startAt,...options}),options)
 }
 function review(original){
  const replay=practiceLast(original)
  if(!replay)return start('infinite',original.seed,{startAt:180,drill:labels[original.impact.pattern]?original.impact.pattern:'jump'})
  repeat=()=>review(original)
  launch(replay)
 }
 function ready(){
  count=3; sound.run?.('ready',g,run.speed,count)
  show('<header><div><small>'+heading()+'</small><b class="lr-score">0</b><span class="lr-best"></span><span class="lr-old"></span></div>'+
   '<div class="lr-centre"><b class="lr-goal"></b><span class="lr-lights"></span><span class="lr-chain"></span></div>'+
   btn('pause','<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14"/></svg>Pause')+'</header>'+
   '<div class="lr-signs"><div class="lr-cue" role="status"></div><div class="lr-preview"></div><div class="lr-effect"></div></div><div class="lr-count"></div><nav>'+controls+'</nav>','ready')
  ui=Object.fromEntries(['count','score','best','old','goal','lights','chain','cue','preview','effect'].map(key=>[key,$('.lr-'+key)]))
  ui.down=$('[data-lr=down] span')
  hud()
 }
 function pause(){
  if((phase!=='play'&&phase!=='ready')||run.finished)return
  save(true);sound.run?.('pause',g)
  show('<section><small>'+heading()+' · '+pretty(run.score)+' points</small><h1>Paused</h1><p>Hints · '+(run.unranked?'Drill guidance':[ 'First minute','Always','Off'][g.options.hintsRun||0])+' · Settings → Adventure</p>'+bestLabel(run.mode,run.score)+'<p>Jump with ↑ or Space. Press ↓ or S to slide on the ground or drop straight down during a jump. Swipe sideways or use A / D to change lanes.</p>'+
   (run.mode==='infinite'?'<p>Break the chain only by missing a lantern.<br>★ +10 per lantern · 5 s<br>⊃ Pull lanterns from all lanes · 5 s<br>❧ Block one hit · 8 s</p>':'')+
   '<footer>'+btn('resume','Resume',true)+(ghost?btn('hide',hidden?'Show ghost':'Hide ghost'):'')+motionButton()+btn('finish','Finish run')+'</footer></section>','pause')
 }
 function finish(){
  run.finished=true;save(true)
  const s=run,delta=s.score-best,newBest=!s.unranked&&delta>0
  sound.run?.(newBest?'best':'finish',g)
  const beats=s.lanterns+s.stats.misses,unlocked=treasures(records.badges&~preBadges)
  const accuracy=beats?Math.round(100*s.lanterns/beats)+'%':'—'
  const last=s.impact
  show('<section><small>'+heading()+' · '+(newBest?'★ New best':s.unranked?'Unranked':'Run complete')+'</small><h1>'+pretty(s.score)+' points</h1>'+
   (s.unranked?'':bestLabel(s.mode,s.score)+'<p>'+(delta>0?'+':'')+pretty(delta)+' vs previous best</p>')+
   (g.village.s.sanctuaries?.receipt?'<p class="valley-finish">✧ The Eternal Valley ✧</p>':'')+
   (dailyTheme(s.day)?'<p>'+dailyTheme(s.day)[0]+' · '+s.day+' UTC</p>':'')+
   '<p>'+pretty(Math.floor(s.metres-s.initial))+' m · '+s.lanterns+' lanterns</p>'+
   (s.mode==='infinite'?'<p>Longest chain '+pretty(s.bestChain)+' · '+tier(s.bestChain)+'× peak · '+s.longestTop.toFixed(1)+' s at 8×<br>'+
    pretty(s.lanternPoints-s.goldPoints)+' lantern points · +'+pretty(s.bonusPoints+s.goldPoints)+' bonus · '+accuracy+' accuracy<br>'+
    s.combos+' combinations · '+s.stats.collected+' boosts · '+s.stats.prevented+' hits blocked</p>'+
    (last?'<p>Last hit · '+(labels[last.pattern]||last.kind)+' · '+last.action+'</p>':''):'')+
   (unlocked?'<p>Unlocked · '+unlocked+'</p>':'')+
   (reward?'<p>Paper lantern earned! Find it hanging on the festival stand.</p>':'')+
   '<footer>'+btn('retry','Retry',true)+(s.journal&&last?btn('review','Practice last section'):'')+btn('menu','Change mode')+btn('exit',returnLabel())+'</footer></section>','result')
 }
 function input(key){
  if(phase==='play'&&!run.finished){
   const ok=run.input(key)
   if(__QA__&&run.audit)run.audit.push({tick:run.ticks,key,ok,queued:run.p.queued?.key,pose:run.p.action,lane:run.p.lane})
  }
 }
 function hud(){
  const s=run
  function put(id,text){
   const el=ui[id]
   if(el.textContent!==text)el.textContent=text
  }
  put('count',count>0?String(Math.ceil(count)):'')
  put('score',pretty(s.score))
  const infinite=s.mode==='infinite'
  const {current,older,version}=s.day?{current:Math.max(best,s.score)}:infinite?bestScores(records,s.score):{current:best}
  put('best',s.unranked?(labels[s.drill]||'Practice'):'Best '+pretty(current))
  put('old',s.unranked?'':older?'All-time best '+pretty(older)+' · '+version:'')
  put('down',s.p.action==='up'?'Drop':'Slide')
  put('goal',s.mode==='infinite'?'♥'.repeat(s.hearts)+'♡'.repeat(3-s.hearts):s.mode==='festival'?Math.ceil(60-s.time)+' s':Math.floor(s.metres)+' m')
  put('lights',s.impact&&s.recoil>0?s.impact.guarded?'Guard broke':'−1 ♥':'◆ '+pretty(s.lanterns)+(infinite?(s.time-s.awardTime<.4?'  +'+s.award:''):' · '+s.streak+' streak'))
  const nextTier=chainTarget(s.chain)
  put('chain',infinite?'Chain '+pretty(s.chain)+' · '+s.multiplier+'×'+(nextTier?' · '+(nextTier-s.chain)+' to '+(s.multiplier+1)+'×':''):'')
  ui.chain.classList.toggle('lr-tier',s.time-s.tierTime<.65)
  const hints=s.time<hintUntil
  const pending=o=>!o.bypass&&!o.hit&&until(o,s)>=(o.exit?-.32:0)
  let next=ui.next
  if(!hints)next=undefined
  else if(!next||next.index!==ui.nextIndex||!pending(next))next=s.rows.find(pending)
  ui.next=next;ui.nextIndex=next?.index
  const left=next?until(next,s):Infinity
  const effect=s.effect
  const pct=effect?Math.ceil(100*(s.expires-s.time)/(s.expires-(s.effectStart??s.time))):0
  if(pct!==ui.pct){ui.pct=pct;ui.effect.style.setProperty('--fill',pct+'%');ui.effect.classList.toggle('active',!!effect)}
  if(!g.mute&&s.multiplier>=7&&ui.tier!==s.multiplier)sound.trigger('find')
  ui.tier=s.multiplier
  put('effect',effect?powerNames[effect]+' · '+Math.ceil((s.expires-s.time)/(effect==='time'?.8:1))+' s':s.time-s.expired<.4?'Boost ended':
   next?.offer&&left<2.4?powerNames[next.offer]+' · '+(next.lane<0?'left':'right'):'')
  const warning=s.rows.find(o=>o.motion&&!o.hit&&!o.bypass&&until(o,s)>=0&&until(o,s)<=2.25&&o.index>warned)
  if(warning&&count===0){
   warned=warning.index
   if(!g.mute)sound.trigger('warning')
  }
  dialog.classList.toggle('lr-hit',s.flash>0)
  if(!hints){
   put('cue',s.mode==='practice'&&s.noticeTime>0?'Try again':'')
   put('preview','')
   ui.cue.classList.remove('go')
   return
  }
  let cue=''
  let go=false
  let preview=''
  if(s.noticeTime>0&&(!infinite||left>1.2))cue=s.notice
  else if(count>0)cue='Follow the gold lanterns'
  else if(next?.exit&&left<2.4){
   const right=next.exit>0,turn=right?'Right →':'← Left'
   const acted=s.p.action===(next.pit?'up':'down')&&left+s.p.age<.54&&!s.p.drop
   if(acted||left<=0){
    cue=s.p.lane===next.destination?'':turn
    go=!!cue
   }else{
    const prepare=left>.46&&s.p.lane!==next.lane
    cue=prepare?'Enter '+laneName(next.lane):(next.pit?'↑ Jump':'↓ Slide')+' then '+(right?'right →':'left ←')
    preview=prepare?(next.pit?'Jump':'Slide')+' then '+turn:'Exit · '+turn
    go=left<=(prepare?.92:s.cues?.37:.35)
   }
  }
  else if(next?.type&&left<2.4){
   const here=s.p.lane,alternate=here===next.alternate
   const stay=next.pit&&next.lanes[here+1]!=='cart'
   const lane=stay||alternate?here:next.lane,type=next.lanes[lane+1]
   const dir=lane<here?'← Left':lane>here?'Right →':'',across=Math.abs(lane-here)===2
   const action=type==='pit'?'↑ Jump gap':type==='log'?'↑ Jump':type==='arch'?'↓ Slide':''
   const covered=action&&s.p.action===(type==='arch'?'down':'up')&&left+s.p.age<(type==='pit'?.51:type==='log'?.59:.69)&&!s.p.drop
   if(next.pit)cue=covered?'':dir?dir:action||'Stay'
   else if(next.pattern==='moving'&&dir)cue=dir+' then ↑ Jump'
   else if(next.slalom)cue=dir?dir+(across?' twice':''):'Through the gate'
   else if(next.split&&here===0)cue=next.alternate<0?'← Left':'Right →'
   else if(across&&(next.combo||!action))cue=dir+' twice'
   else if(covered)cue=next.combo?dir:''
   else if(alternate&&!action)cue=next.motion==='branch'?'Stay clear':'Stay · jump optional'
   else cue=action+(next.combo&&dir?' then ':'')+(next.combo||!action?dir:'')
   if(!cue&&!dir&&!action&&['charge','gates'].includes(next.motion))cue='Stay'
   const moving=next.hazards?.find(o=>o?.motion)
   if(labels[next.motion]&&cue)cue=labels[next.motion]+' · '+cue
   else
   if(moving&&cue&&!next.pit&&cue!=='Stay · jump optional'){
    const name=next.split?'Split':moving.path==='bank'?'Bank':moving.path==='diagonal'?'Crossing':moving.path==='accelerate'?'Fast roll':moving.motion==='box'?('Crate '+(moving.direction>0?'→':'←')):moving.motion==='stop'?'Cart':moving.motion==='roll'?'Roll':'Banner'
    cue=name+' · '+cue
   }
   go=left<(next.pit?(dir?.7:.35):across||!action?.65:next.combo&&dir?(s.cues?(type==='arch'?.56:.53):.54):.4)
   const after=s.rows.find(o=>o.index>next.index&&!o.bypass)
   if(s.mode==='infinite'&&after&&(left<1.4||next.alternate!==undefined)){
    const direction=['Left','Centre','Right'][after.lane+1]
    if(next.slalom&&next.part<3)preview=(after.lane<next.lane?'← Left':'Right →')+(next.part===1?' twice':'')+' on foot'
    else if(after.pit&&!after.exit)preview=after.lanes[lane+1]==='pit'?'Next · ↑ Jump gap':after.lanes[lane+1]?'Next · '+direction:'Next · Stay'
    else if(after.exit)preview='Next · '+(after.pit?'Jump':'Slide')+' then '+(after.exit>0?'right →':'left ←')
    else preview='Next · '+direction+(after.type==='pit'?' ↑ Gap':after.type==='log'?' ↑':after.type==='arch'?' ↓':'')
   }
  }
  const turn=s.rows.find(o=>o.exit&&!o.hit&&!o.bypass&&until(o,s)>0&&until(o,s)<=1.65)
  if(turn&&(next!==turn||left>=.46))preview=(next===turn?'Exit · ':'Next · ')+(turn.pit?'Jump':'Slide')+' then '+(turn.exit>0?'right →':'left ←')
  if(__QA__&&s.audit&&ui.cue.textContent!==cue)s.audit.push({tick:s.ticks,row:next?.index,cue,preview,eta:left,hit:s.impact?.id})
  put('preview',preview)
  ui.cue.classList.toggle('go',go)
  put('cue',cue)
 }
 function draw(){
  // The world camera may have faded the shared coat in first person.
  const opacity=presence.value
  presence.value=1
  try{scene.draw(run,reduced,run.time<hintUntil,dailyTheme(run.day)?.[1],g.village.s.sanctuaries?.receipt);dirty=false}finally{presence.value=opacity}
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
    if(run.finished)recover(run,dt)
    else{
     run.tick(dt*tempo)
     if(ghost){const rival=ghost(run.ticks);run.ghost=hidden?null:rival}
     if(run.finished&&run.mode==='infinite')save(true)
    }
    if(run.finished){
     if(run.mode==='infinite'&&run.flash>0){hud();draw();return true}
     finish();draw();return true
    }
    if(run.mode==='infinite'&&run.time>=checkpoint)save()
   }
   sound.run?.('tick',g,run.speed,count,run)
   hud();draw()
  }else{
   if(dirty)draw()
  }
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
  if(id)sound.start?.()
  if(!id)return
  if(title(id))start(id)
  else if(id==='save')save(true)
  else if(id==='motion'){reduced=!reduced;e.target.textContent='Camera motion · '+(reduced?'Reduced':'Normal');dirty=true}
  else if(id==='pause')pause()
  else if(id==='resume')ready()
  else if(id==='finish')finish()
  else if(id==='menu')menu()
  else if(id==='stats'){
   const log=records.career
   show('<section><small>Lantern Run</small><h1>Records</h1>'+(log?'<p>Since '+new Date(log.since).toLocaleDateString()+' · '+pretty(log.metres)+' m<br>Longest chain · '+pretty(log.chain)+'<br>Daily attempts · '+log.daily+'</p><p>Best accuracy<br>'+modes.map((m,i)=>m+' · '+log.accuracy[i]+'%').join('<br>')+'</p>':'<p>Finish a run to start recording distance, chain and accuracy.</p>')+'<footer>'+btn('menu','Back')+'</footer></section>','stats')
  }
  else if(id==='daily'){const day=dayKey();start('infinite',dailySeed(day),{day})}
  else if(id==='race')start('infinite',records.ghost.seed,{retry:records.ghost.retry,race:records.ghost})
  else if(id==='hide'){hidden=!hidden;e.target.textContent=hidden?'Show ghost':'Hide ghost'}
  else if(id==='drills')drills()
  else if(id==='train')start('infinite',Date.now(),{drill:$('#lr-drill').value,startAt:180,tempo:Number($('#lr-speed').value),lab:$('#lr-lab').value})
  else if(id==='review')review(run)
  else if(id==='retry')repeat()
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
