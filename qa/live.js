import {overlooks} from '../src/regionalArt.js'
import {stories} from '../src/stories.js'
import {rushReview,playtest} from './rush.js'
import {checkFits} from './postcardFit.js'
import {profile} from './profile.js'
import {castReview} from './cast.js'
import {reviewAnime} from './animeReview.js'
import {checkEyes} from './eyes.js'
import {mapStats} from '../src/detail.js'
import {shopRoute} from './shopRoute.js'
import {audioSystem} from '../src/audio.js'
import {valleyRoute} from './valleyRoute.js'
import {makeWalker} from './walk.js'
import {boot,loadLettering} from '../src/main.js'
import {beacons,lifts,distance,bridges} from '../src/land.js'
const send=async(title,data)=>{const r=await fetch('/'+title,{method:'POST',body:data});if(!r.ok)throw Error('Capture failed: '+title)}
const errors=[]
const log=console.error
console.error=(...a)=>{errors.push(a.map(String).join(' ').slice(0,4000));log(...a)}
const frame=()=>new Promise(r=>requestAnimationFrame(r))
async function route(){
 if(location.hash==='#cast')return castReview(send,errors)
 if(location.hash==='#eyes')return checkEyes(send)
 await loadLettering()
 const start=performance.now(),app=boot(true)
 const {g,camera,stage,hud,simulate,draw,resize,renderer,foliage,terrain,hero,ui,party}=app
 if(location.hash==='#playtest')return playtest(app)
 const report={errors,init:Math.round(performance.now()-start),checks:[],frames:[],trees:foliage.trees.length,breakables:g.items.length}
 const c=document.createElement('canvas'),ctx=c.getContext('2d'),gl=renderer.getContext()
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 report.device=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'Unknown'
 report.softwareRendering=info?/SwiftShader|llvmpipe|Microsoft Basic Render|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):null
 const check=(name,v)=>{report.checks.push({name,pass:!!v});if(!v)errors.push(name)}
 const key=k=>g.press(k.length===1?'Key'+k:k)
 const hold=(n,...keys)=>{
  g.keys.clear();keys.forEach(k=>g.keys.add(k))
  for(let i=0;i<n;i++)simulate(1/60)
  g.keys.clear()
 }
 function stageAt(x,z,yaw=0,pitch=.135,heading=Math.PI){
  g.greeting=null
  g.panel='';g.groupPhoto=g.cheer=0;g.keys.clear();g.buffer=g.hit=g.wave=g.swing=g.launch=g.airPitch=g.shake=0
  g.grounded=true;g.free=g.slam=g.swim=g.glide=false;g.heading=heading;g.aim=yaw;g.pitch=pitch;g.zoom=8.25
  g.p.set(x,Math.max(-.57,terrain.floor(x,z)),z);g.v.set(0,0,0);g.toastTime=0
  hold(15)
 }
 resize(1920,1080);c.width=1920;c.height=1080
 if(location.hash==='#overlooks'){
  for(const quality of ['performance','balanced','high','ultra','anime']){
   g.options.quality=quality
   for(const [i,[x,z,title]] of overlooks.entries()){
    const portrait=i%2===1
    resize(portrait?360:640,portrait?640:360)
    g.weather=i===1?1:2;g.options.season=i===3?2:3
    stageAt(x,z,i===2?Math.PI:i===1?.31:0,.16)
    draw();await frame();draw()
    const pixel=gl.getError()
    check(quality+' · '+title,pixel===gl.NO_ERROR&&renderer.info.render.calls>0)
    report.frames.push({quality,title,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
    await send(quality+'-'+i+'.jpg',await new Promise(resolve=>stage.toBlob(resolve,'image/jpeg',.85)))
   }
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#seasons'){
  const t=g.village,v=g.valley,h=t.sanctuaries,s=t.s.sanctuaries,season=g.options.season
  g.mute=true;g.farm.wood=100;stageAt(0,48)
  const act=k=>{const el=v.dialog.querySelector('[data-act="field/seasons:'+k+'"]:enabled');if(!el)throw Error('Missing '+k);el.click()}
  check('Early gate closed',!h.enter(8))
  t.enter();t.s.guardian.seals=127;t.s.guardian.bloom=true
  for(let j=0;j<3;j++){v.steps[j]=stories[j].length;t.build(j,'home');t.change(j,'invite',j)}
  v.open('field:guardian');act('enter:8')
  const shot=async i=>{
   hold(3);draw();await frame();draw()
   check('Draw '+i,gl.getError()===gl.NO_ERROR&&renderer.info.render.calls>0)
   report.frames.push({room:i,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
   await send('room'+i+'.jpg',await new Promise(resolve=>stage.toBlob(resolve,'image/jpeg',.88)))
  }
  for(const [i,seq] of [[0,[0,2]],[1,[0,1,1,2]],[2,[0,1,2]],[3,[2,0,1]],[4,[0,1,2]],[5,[2,1,0]],[6,[0,2,1]],[7,[0,1,2]]]){
   g.options.quality=i%2?'performance':'high';resize(i%2?360:768,i%2?740:480)
   if(i>0&&i<4){v.open('field:seasons');act('enter:8')}
   v.open('field:seasons');act('enter:'+i)
   await shot(i)
   for(const j of seq){
    h.moveTo(j);v.open('field:seasons:look')
    act('act:'+j+(i===2?':'+[2,0,1][j]:''))
   }
   check('Discovery '+i,h.complete(i)&&g.options.season===season)
   if(i===6){
    v.open('field:seasons');act('print')
    check('Optional photo',s.entries.coast.print?.startsWith('data:image/jpeg'))
    act('erase:6');check('Keep sketch',s.entries.coast&&!s.entries.coast.print);v.close()
   }
   if(i===4){v.open('field:seasons');act('ride:2');h.tick(6);check('Coastal train',h.index===6)}
  }
  v.open('field:seasons');act('enter:8')
  v.open('field:seasons');act('gather:play')
  h.tick(5);await shot(8)
  check('Celebration',s.receipt&&s.panels===15&&Object.keys(s.entries).length===8)
  const receipt=JSON.stringify(s)
  g.lantern.open();g.lantern.frame(.1);document.querySelector('#lantern [data-lr=exit]').click()
  check('Minigame return',v.zone==='sanctuary'&&receipt===JSON.stringify(s))
  v.open('field:seasons');act('gather:skip')
  check('Replay',receipt===JSON.stringify(s)&&v.leave()&&v.zone==='village')
  check('New clearing',t.build(31,'home')&&t.change(31,'finish','1411'))
  hold(3);draw()
  v.open('field:guardian');check('Original ending',v.dialog.innerText.includes('Watch the blossom'));v.close()
  v.leave();hold(6);check('Exit returns outside the village',!v.zone)
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#homes'){
  const t=g.village,v=g.valley
  g.options.quality='balanced';resize(480,720);g.farm.wood=100
  const act=id=>{const el=v.dialog.querySelector('[data-act="'+id+'"]:enabled');if(!el)throw Error('Missing '+id);el.click()}
  t.enter();t.build(16,'home');v.open('town','plot:16')
  for(const id of ['front:16:1','porch:16:2','border:16:1'])act('town/'+id)
  v.close();hold(6);draw()
  check('Keep path open',!t.blocked(0,3.5))
  v.open('town','plot:16');act('town/workroom:16')
  act('room/furnish:craft');act('room/furnish:adjust:right');act('room/furnish:commit:keep')
  check('Quarter metre move',t.dwelling.room().layout[0].x===-4.44||t.dwelling.room().layout[0].x===-4.5)
  act('room/furnish:template');act('room/furnish:undo')
  check('Undo in place',t.dwelling.room().layout[0].x===undefined)
  act('room/furnish:restore')
  t.s.fair.run.badges=15;act('room/styleMenu');act('room/shelf');act('room/fire')
  v.close();hold(6);draw()
  check('Cottage accessories',t.dwelling.room().shelf&&t.dwelling.room().fire===false)
  t.dwelling.leave();v.leave();t.estate.enter()
  t.s.estate.plots.splice(0,5,1,2,3,4,7);t.s.estate.grove=true;t.s.estate.hive=2
  for(const k of Object.keys(t.s.skills))t.s.skills[k]=190
  hold(6);draw();v.open('field:skills')
  check('Seven master emblems',v.dialog.innerText.split('Master emblem').length===8)
  v.close();v.open('field:estate:lot:1')
  check('Flower patch has pollen',v.dialog.innerText.includes('pollen'))
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#streets'){
  const t=g.village,v=g.valley,s=t.s.walks,w=t.walks
  const click=id=>{
   const b=v.dialog.querySelector('[data-act="'+id+'"]:enabled')
   if(!b)throw Error('No enabled '+id+' in '+v.dialog.innerText.slice(-430))
   b.click()
  }
  const action=id=>click('field/walks:'+id)
  const shot=async name=>{
   hold(5);draw();await frame();draw()
   check('Draw '+name,gl.getError()===gl.NO_ERROR)
   await send(name+'.jpg',await new Promise(resolve=>stage.toBlob(resolve,'image/jpeg',.88)))
  }
  g.mute=true;g.options.quality='high';resize(900,540);stageAt(0,48)
  for(let i=0;i<6;i++)v.steps[i]=stories[i].length
  t.enter();g.farm.wood=200;v.bag.fish=5;v.bag.coin=12
  for(const [i,kind] of [[0,'workshop'],[4,'cafe'],[7,'stall'],[11,'seat']]){
   v.open('town','plot:'+i);click('town/build:'+i+':'+kind)
   check(kind+' built',t.s.plots[i]?.kind===kind)
   if(kind!=='seat'){
    t.approach(i);hold(2)
    check('Accessible '+kind,t.near()?.key==='plot:'+i)
    await shot(kind)
   }
  }
  for(let i=0;i<6;i++){
   const j=[2,6,12,14,15,16][i]
   check('Resident '+i,t.build(j,'home')&&t.change(j,'invite',i))
  }
  hold(3);draw()
  v.open('town','plan');check('Both ends owned',v.dialog.querySelectorAll('[data-act="town/plot:0"]').length===2)
  click('town/plot:0');click('town/bench:0');click('town/bench:0:chair')
  check('Workbench storage',t.s.furniture?.chair===1)
  v.open('town','plot:5');click('town/table:4')
  const guest=[0,1,2,3,4,5].find(i=>!t.social.away(i))
  click('town/table:4:'+guest+':1');check('Café and kitchen share ingredients',s.meals[guest]===1&&v.bag.fish===4)
  v.open('town','friend:'+guest);click('town/friend:'+guest+':talk')
  check('Speak with the cook',s.history[guest].length===1&&!!v.dialog.querySelector('.v-note'))
  v.open('town','plot:8');click('town/market')
  check('Market hall links to trade',v.dialog.innerText.includes('Market')||v.dialog.innerText.includes('market'))
  v.close();v.leave();resize(360,740);g.options.quality='performance'
  const route=['dye','photo','awning','sketch','pattern:0 pattern:0 pattern:1','photo','pattern:2 pattern:0 pattern:1','photo','pattern:1 pattern:0 pattern:1','pattern:0 pattern:0','photo','cast','choose:2','choose:2','apply:3','choose:1','choose:2','photo']
  for(const [i,seq] of route.entries()){
   if(s.offer>=0)w.release()
   w.tick(91)
   v.open('field:walks');action('choose:'+i)
   const who=i===7?guest:[11,13].includes(i)?4:i%6
   if(s.friend!==who)action('friend:'+who)
   action('accept')
   if(i===12)t.s.farmstead.harvest[0]=1
   for(let step=1;step<=2;step++){
    if(!w.outside())action('go')
    else v.close()
    hold(i===1?105:5);draw()
    check('Reach '+i+' · '+step,!!w.outside()&&t.social.current.walk&&w.reserved===who)
    check('Walk action '+i+' · '+step,['walkMeet','field:walks:meet'].includes(v.near()?.key))
    if(step===2&&[1,7,11,16].includes(i))await shot('stop'+i)
    v.open('field:walks:meet')
    if(step===2&&i===17){
     action('sit');await shot('sunset')
     check('Pose for sunset print',!!g.walkSeat)
     v.open('field:walks:meet')
    }
    if(step===1)action('share'+({12:':choose:0',13:':choose:1',14:':choose:3',16:':choose:2'}[i]||''))
    else for(const part of seq.split(' '))action('share'+(part==='photo'?'':':'+part))
   }
   if(i===11){
    check('Interactive meter',v.dialog.querySelector('.v-cast'))
    await new Promise(resolve=>setTimeout(resolve,1190))
    action('share:reel')
   }
   check('Completed route '+i,s.stage===0&&s.diary[0]?.what===i&&w.reserved===-1)
   v.close()
  }
  v.open('field:walks');action('diary')
  check('Diary kept all walks',s.diary.length===19&&v.dialog.innerText.includes('Willow Brook'))
  v.close();t.enter();t.dwelling.enter(15);resize(860,540)
  await shot('keepsakes')
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#living'){
  const t=g.village,v=g.valley
  g.options.quality='performance';resize(360,740);stageAt(0,48)
  v.steps[0]=stories[0].length;g.farm.wood=16
  check('Resident at home',t.build(0,'home')&&t.change(0,'invite',0))
  v.steps[1]=stories[1].length
  check('Second resident invited',t.build(1,'home')&&t.change(1,'invite',1))
  v.setCompany('hidden')
  g.rain=.6;t.tick(.1);g.rain=0;t.tick(.1)
  v.open('field:walks')
  const choose=j=>v.dialog.querySelector('[data-act="field/walks:friend:'+j+'"]').click()
  choose(1);check('Select another walking companion',t.s.walks.friend===1);choose(0);v.close()
  check('Shower opens walk',t.s.walks.offer===0&&t.walks.accept())
  hold(2);check('Only one resident reserved',t.social.current.walk&&t.social.current.ids.length===1)
  check('Brook arrival',v.go(t.walks.target()))
  hold(6);draw()
  check('Second stop',t.walks.share()&&t.s.walks.stage===2)
  const before=JSON.stringify(t.s.walks)
  g.lantern.open();g.lantern.frame(.1);document.querySelector('#lantern [data-lr=exit]').click()
  check('Minigame preserved meeting',before===JSON.stringify(t.s.walks))
  check('Reach photo stop',v.go(t.walks.target()))
  hold(8);simulate(.02,true);draw();await send('brook.jpg',await new Promise(resolve=>stage.toBlob(resolve,'image/jpeg',.85)))
  check('Keep picture',t.walks.share()&&t.s.walks.prints?.[0]?.startsWith('data:image/jpeg'))
  check('Returned home',t.enter()&&t.dwelling.enter(0))
  hold(6);draw();await frame();draw()
  await send('cottage.jpg',await new Promise(resolve=>stage.toBlob(resolve,'image/jpeg',.85)))
  v.open('room')
  check('Friend remembers the walk',v.dialog.innerText.includes('brook'))
  v.close();v.leave();v.leave()
  for(let i=1;i<11;i++){
   t.walks.tick(91)
   check('Start local encounter '+i,t.walks.offer(i)&&t.walks.accept()&&v.go(t.walks.target()))
   hold(2);draw()
   check('Draw local clue '+i,gl.getError()===gl.NO_ERROR)
   t.walks.release()
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#residency'){
  const v=g.valley,t=g.village
  g.options.quality='anime';resize(1280,720);stageAt(0,48);draw()
  t.s.estate.rank=3;t.s.estate.plots.splice(0,12,1,2,3,4,5,6,7,8,9,5,10,8)
  report.circuits=[]
  // The GPU sees eyelids and wings only when they become visible. Count
  // distinct geometry IDs across every scene, including hidden poses.
  const seen=new Set(),render=renderer.render
  renderer.render=function(scene,cam){
   scene.traverse(o=>{if(o.geometry)seen.add(o.geometry.id)})
   return render.call(this,scene,cam)
  }
  for(let n=0;n<10;n++){
   async function visit(){
    hold(8);draw()
    // Stay past the 110 ms model-detail delay on the first visit.
    if(!n)await new Promise(resolve=>setTimeout(resolve,125))
    await frame();draw()
    v.leave()
   }
   v.land(0,48)
   for(let i=0;i<6;i++){t.journeys.enter(i);await visit()}
   t.estate.enter();await visit()
   for(const room of ['cottage','castle']){v.enter(room);await visit()}
   v.land(0,48);hold(8);draw();await frame()
   report.circuits.push({...renderer.info.memory,models:seen.size,programs:renderer.info.programs.length})
   check('Round trip '+(n+1),gl.getError()===gl.NO_ERROR)
  }
  renderer.render=render
  for(const key of ['textures','models','programs']){
   check('Stable '+key,report.circuits.slice(2).every(m=>m[key]===report.circuits[2][key]))
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#rush'){
  await rushReview(app,report,check,send,frame)
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#lantern'){
  report.runs=[]
  const click=id=>document.querySelector('[data-lr="'+id+'"]').click()
  const lr=g.lantern,v=g.valley
  const saved=g.village.s.fair.run
  Object.assign(saved,{flight:4000,surge:4000,v084:17})
  lr.open()
  check('Best and earlier tie',document.querySelector('[data-lr=infinite] em').textContent==='Best 17'&&document.querySelector('.lr-classic').textContent.includes('v0.8.2'))
  click('infinite');lr.frame(3)
  const old=document.querySelector('.lr-old')
  check('Earlier best on HUD',old.textContent.includes('v0.8.2'))
  lr.run.score=4000;lr.frame(0)
  check('A live tie hides the earlier record',!old.textContent)
  app.runStore.flush=()=>false
  lr.pause()
  check('Failed save retains live record',saved.v084===4000&&!document.querySelector('.lr-error').hidden)
  click('finish');click('menu')
  check('Reopening after failure keeps one best',!document.querySelector('.lr-classic')&&saved.v084===4000)
  app.runStore.flush=()=>true;click('save')
  check('Retry save clears the warning',document.querySelector('.lr-error').hidden)
  click('exit')
  for(const quality of ['performance','balanced','high','ultra','anime']){
   g.options.quality=quality;g.panel='';resize(1280,720)
   const pos=g.p.clone(),eye=camera.position.clone(),clock=g.time,quest=v.state.active
   const panel=document.querySelector('#lantern')
   g.press('F2')
   check('Minigames shortcut '+quality,lr.active&&panel.querySelector('small').textContent==='Minigames')
   click('exit')
   v.open('book')
   document.querySelector('[data-act=minigames]').click()
   click('infinite');lr.frame(3)
   click('up');lr.frame(.25)
   check('Drop label '+quality,panel.querySelector('[data-lr=down]').textContent==='Drop')
   click('down');lr.frame(.15)
   check('Drop lands standing '+quality,!lr.run.p.action&&panel.querySelector('[data-lr=down]').textContent==='Slide')
   for(let i=0;i<250&&lr.run.hearts===3;i++)lr.run.tick(1/60)
   lr.frame(.01)
   check('First contact '+quality,lr.run.hearts===2&&panel.classList.contains('lr-hit')&&panel.querySelector('.lr-lights').textContent.includes('−1'))
   lr.run.tick(20);lr.frame(.01)
   check('Last contact '+quality,lr.run.hearts===0&&panel.dataset.stage==='play'&&panel.querySelector('.lr-goal').textContent==='♡♡♡')
   lr.frame(.5);click('exit')
   check('Minigames return '+quality,!lr.active&&!g.panel&&g.p.equals(pos)&&camera.position.equals(eye)&&g.time===clock&&v.state.active===quest)
   v.open('town','fair')
   document.querySelector('[data-act="town/fair:run"]').click()
   click('practice')
   lr.frame(3)
   lr.run.tick(1.7)
   for(const [w,h] of [[1280,720],[390,844]]){
    resize(w,h);lr.draw()
    await send('course-'+quality+'-'+w+'.jpg',await new Promise(r=>stage.toBlob(r,'image/jpeg',.95)))
    const frames=[]
    for(let i=-15,last=0;i<91;i++){
     const now=await frame()
     if(i>0)frames.push(now-last)
     last=now;lr.frame(1/60)
    }
    frames.sort((a,b)=>a-b)
    report.runs.push({quality,w,buffer:[stage.width,stage.height],p50:frames[44],p95:frames[85],p99:frames[89],over50:frames.filter(x=>x>50).length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
   }
   lr.pause();const frozen=lr.run.time;lr.frame(1)
   check('pause '+quality,lr.run.time===frozen)
   click('resume');lr.frame(2.99);check('count-in '+quality,lr.run.time===frozen)
   lr.frame(.02);lr.pause();click('finish');click('menu');click('infinite')
   for(let i=0;i<10;i++){lr.frame(3);lr.run.tick(24);lr.frame(.5);if(!lr.run.finished){lr.pause();click('finish')}click('retry')}
   lr.pause();click('finish');click('menu');click('festival');lr.frame(3);lr.run.tick(60);lr.frame(.02)
   check('first finish '+quality,g.village.s.fair.run.lantern)
   click('exit')
   check('restore '+quality,g.panel==='valley'&&g.p.equals(pos)&&camera.position.equals(eye)&&g.time===clock&&v.state.active===quest&&gl.getError()===gl.NO_ERROR)
   v.close()
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#speed'){
  // A short comparison on one camera path, with the same detail and save.
  const results=[report.softwareRendering?'Software':'Hardware']
  for(const quality of ['high','balanced','performance','ultra','high']){
   g.options.quality=quality
   resize(1920,1080)
   stageAt(0,48,0,.018,0)
   const times=[]
   for(let i=0,last=0;i<24;i++){
    const t=await frame()
    if(i>=5)times.push(t-last)
    last=t
    g.aim=Math.sin(i*.14)*.24;simulate(.016);draw()
   }
   times.sort((a,b)=>a-b)
   results.push(quality+' '+Math.round(1000*times.length/times.reduce((a,b)=>a+b))+' fps ('+times[9].toFixed(1)+' ms median)')
   document.title=results.join(' / ')
  }
  document.title+=' / completed'
  return
 }
 async function snap(name,dt=.033){
  if(dt)simulate(dt,true)
  draw()
  ctx.clearRect(0,0,c.width,c.height)
  ctx.drawImage(stage,0,0,c.width,c.height);ctx.drawImage(hud,0,0,c.width,c.height)
  let e=gl.getError();if(e)errors.push(name+': GL error '+e)
  if(!camera.matrixWorld.elements.every(Number.isFinite)||(!g.inside&&g.p.y<terrain.floor(g.p.x,g.p.z)-.012))errors.push(name+': camera or floor error')
  report.frames.push({name,preset:g.options.quality,width:stage.width,height:stage.height,...g.detailStats,maps:mapStats(app.scene),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,arm:+g.arm.toFixed(2)})
  await send(name+'.jpg',await new Promise(r=>c.toBlob(r,'image/jpeg',.951)))
  await frame()
 }
 const opt=id=>g.settings.panel.querySelector('#opt-'+id)
 if(location.hash==='#surfaces'){
  const capture=async name=>{
   draw()
   await send(name+'.jpg',await new Promise(r=>stage.toBlob(r,'image/jpeg',.94)))
   check(name,!gl.getError()&&camera.matrixWorld.elements.every(Number.isFinite))
  }
  for(const quality of ['ultra','anime']){
   g.options.quality=quality;g.options.season=0;g.clock.hour=10;resize(960,540)
   g.weather=2;stageAt(0,48,0,.15);hold(30)
   await capture(quality+'-meadow')
   await snap(quality+'-hud')
   stageAt(31,1,.09,.1);g.free=true;hold(3)
   camera.position.set(19,21,24);camera.lookAt(37,5,-22);camera.updateMatrixWorld()
   await capture(quality+'-flight')
   stageAt(35,-17,0,.18);hold(10);await capture(quality+'-foam')
   g.weather=1;stageAt(73,37,-.28,.13,.1);hold(280);await capture(quality+'-rain')
   g.home.enter();hold(5)
   camera.position.set(-11.63,2.43,10.75);camera.lookAt(-13.54,1.49,8.47);camera.updateMatrixWorld()
   await capture(quality+'-desk')
   camera.position.set(12.29,2.33,2.99);camera.lookAt(14,1.04,0);camera.updateMatrixWorld()
   await capture(quality+'-hearth')
   g.home.leave()
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#highlands'){
  const views=[['approach',-5,7,20],['workshops',.5,7.75,19],['stacks',-5,13,-16],['twilight',10,6,18],['bell',0,0,0]]
  const w=c.width=1440,h=c.height=900
  for(const [name,x,y,z] of views){
   g.options.quality=name==='approach'||name==='twilight'?'anime':'ultra'
   g.options.season=name==='bell'?0:name==='twilight'?3:1;g.mode=name==='twilight'?1:0
   resize(w,h);stageAt(-39,96,0,-.21);g.free=!!z
   if(!z)check('Boarding route is reachable',g.valley.go(g.valley.points.castleGate))
   hold(150)
   const q=g.valley.castle
   if(z){
    camera.position.set(q.x+x,q.base+y,q.z+z)
    camera.lookAt(q.x,q.base+7.68,q.z)
    camera.updateMatrixWorld()
    draw()
    ctx.drawImage(stage,0,0,w,h)
    await send(name+'.jpg',await new Promise(r=>c.toBlob(r,'image/jpeg',.96)))
   }else await snap(name,0)
   check(name+' renders with valid shadows and depth',!gl.getError()&&camera.matrixWorld.elements.every(Number.isFinite))
   await frame()
  }
  key('E')
  const board=g.valley.dialog.querySelector('[data-act="enter/castle"]:enabled')
  check('E at the bell offers boarding',g.valley.dialog.open&&!!board)
  board?.click();hold(36)
  check('Bell opens the moving house',g.valley.zone==='castle')
  if(g.valley.zone==='castle'){
   g.free=true;hold(2)
   camera.position.set(-5.15,3.15,.16);camera.lookAt(-8,2.13,-5.42);camera.updateMatrixWorld()
   draw();ctx.drawImage(stage,0,0,w,h)
   await send('hearth.jpg',await new Promise(r=>c.toBlob(r,'image/jpeg',.96)))
   check('Castle interior renders',gl.getError()===gl.NO_ERROR)
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#sections'){
  const v=g.valley,t=g.village,gl=renderer.getContext()
  t.s.estate.rank=3;t.s.estate.plots.splice(0,12,1,2,3,4,5,6,7,8,9,5,10,8)
  report.sections=[]
  for(const quality of ['ultra','anime','balanced','performance','high']){
   g.options.quality=quality;resize(960,540);stageAt(0,48);draw()
   const buffer=stage.width+'x'+stage.height
   async function review(name){
    hold(8)
    const targets=new Set(),render=renderer.render
    let shadows=false
    try{
     renderer.render=function(world,cam){
      if(cam===camera){
       if(renderer.getRenderTarget())targets.add(renderer.getRenderTarget())
       if(world.children.some(o=>o.isDirectionalLight&&o.castShadow&&o.shadow.map))shadows=true
      }
      return render.call(this,world,cam)
     }
     draw();await frame();draw()
    }finally{renderer.render=render}
    const hdr=renderer.extensions.has('EXT_color_buffer_float')&&quality!=='performance'
    check(quality+' · '+name,(targets.size>0||!hdr)&&(quality==='performance'||shadows)&&gl.getError()===gl.NO_ERROR&&stage.width+'x'+stage.height===buffer&&camera.matrixWorld.elements.every(Number.isFinite))
    report.sections.push({name,quality,buffer,hdr:targets.size>0,shadows,...renderer.info.memory})
    if(quality==='anime'||quality==='ultra'){
     await send('section-'+quality+'-'+name+'.jpg',await new Promise(r=>stage.toBlob(r,'image/jpeg',.94)))
    }
   }
   await review('valley')
   g.home.enter();await review('house');g.home.leave()
   for(const zone of ['village','castle','bath','deep','cottage','sky','rose','ice','sun','loft','grotto','isle']){
    v.enter(zone);await review(zone)
   }
   t.estate.enter();v.pos.set(-3.5,0,2.85);await review('estate')
   t.dwelling.enter(-2);await review('dwelling')
   for(let i=0;i<6;i++){t.journeys.enter(i);await review('region'+i)}
   v.land(0,48);await review('return')
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#postcards'){
  const v=g.valley,t=g.village,plan=t.s.estate,click=selector=>{
   const el=document.querySelector(selector)
   if(!el||el.disabled)throw Error('Missing '+selector)
   el.click()
  }
  const choose=key=>click('[data-act="field/estate:'+key+'"]'),pc=key=>click('[data-pc="'+key+'"]')
  const album=JSON.stringify(g.album.photos)
  g.options.quality='ultra';g.panel=''
  plan.rank=3
  check('Entered homestead',t.estate.enter())
  hold(2);draw();key('U');choose('gallery');await frame()
  check('Empty estate still has its gallery',document.querySelector('#postcards .pc-grid')&&g.panel==='postcards')
  pc('exit')
  plan.plots.splice(0,12,1,2,3,4,5,6,7,8,9,5,10,8)
  v.pos.set(-10.5,0,-4.25)
  for(const [index,season] of [[0,3],[5,1],[7,2],[4,0],[2,0],[3,3],[6,3],[8,1],[1,3],[10,1],[11,0],[9,0]]){
   g.options.quality=index%2?'anime':'ultra'
   g.options.season=season;resize(1280,720);hold(3);draw()
   const position=v.pos.clone(),origin=camera.position.clone(),fov=camera.fov
   if(index===0)key('E')
   else{key('U');choose('lot:'+index)}
   choose('postcard:'+index)
   const angle=document.querySelector('[data-pc-range=orbit]')
   angle.value=32;angle.dispatchEvent(new Event('input',{bubbles:true}));await frame()
   check('Orbit '+index,Math.abs(camera.position.x-((index%4-1.5)*7+Math.sin(32*Math.PI/180)*6.8))<.001)
   let clean=false
   const render=renderer.render
   try{
    renderer.render=function(scene,cam){
     if(index===0&&scene.userData.lots&&!clean)checkFits(scene,plan.plots,check)
     if(scene.userData.harvestMarkers)clean=!hero.root.visible&&scene.userData.harvestMarkers.every(o=>!o.visible)
     return render.call(this,scene,cam)
    }
    pc('snap')
   }finally{renderer.render=render}
   const proof=document.querySelector('.pc-proof img')
   await proof.decode()
   check('No markers or player, full resolution '+index,clean&&hero.root.visible&&proof.naturalWidth>stage.width&&proof.naturalHeight>stage.height)
   if(index===2||index===3)await send('pen-'+index+'.jpg',await (await fetch(proof.src)).blob())
   pc('save');await frame()
   pc('gallery');await frame()
   check('Saved '+index,document.querySelectorAll('.pc-grid img').length===([0,5,7,4,2,3,6,8,1,10,11,9].indexOf(index)+1))
   pc('view-0');pc('delete');pc('cancel');pc('exit')
   check('Exit restores exact player, lens and journal '+index,v.zone==='estate'&&v.pos.equals(position)&&camera.position.equals(origin)&&camera.fov===fov&&!g.panel&&album===JSON.stringify(g.album.photos)&&gl.getError()===gl.NO_ERROR)
  }
  resize(390,844);g.postcards.open(2);draw();pc('snap')
  const draft=()=>document.querySelector('.pc-proof img')?.src
  const original=draft()
  pc('save');await frame()
  check('thirteenth print full',document.querySelector('#postcards footer').textContent.includes('12 of 12'))
  pc('replace');await frame();pc('view-1');pc('pending')
  check('comparison cancelled',draft()===original)
  pc('gallery');await frame();pc('view-0');pc('delete');pc('confirm');await frame();pc('pending')
  check('draft survived deletion',draft()===original)
  pc('save');await frame();pc('gallery');await frame()
  check('original bytes saved',document.querySelector('.pc-grid img').src===original)
  pc('exit')
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#profile'){
  await profile({app,report,frame,stageAt,hold,check,snap,c})
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#anime'){
  await reviewAnime({app,frame,snap,stageAt,hold,check,report,c,opt,key})
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 // node build.mjs --qa, then node qa/server.mjs. Open /#visual for
 // repeatable landscape captures and a short, synchronized preset benchmark.
 if(location.hash==='#visual'){
  c.width=1000;c.height=610;resize(c.width,c.height)
  const sectors=app.scene.children.filter(o=>o.name==='Valley floor')
  const base=sectors[0].geometry.attributes
  check('Terrain tiles share positions and normals',sectors.length>1&&sectors.every(o=>
   o.geometry.attributes.position===base.position&&o.geometry.attributes.normal===base.normal))
  check('Every ground cell has two triangles',sectors.reduce((n,o)=>n+o.geometry.index.count,0)===6*(Math.sqrt(base.position.count)-1)**2)
  const blades=app.scene.children.filter(o=>o.name==='Wild grasses'&&o.visible)
  const detailed=blades.map(o=>o.geometry)
  app.scene.userData.mirrorMeadow(true)
  check('Reflection uses simpler blades',blades.some((o,i)=>o.geometry!==detailed[i]))
  app.scene.userData.mirrorMeadow(false)
  check('Reflection restores all close grass',blades.every((o,i)=>o.geometry===detailed[i]))
  const views=[[0,48,0,.1],[25,30,1.39,.19],[-11,48,.28,.19],[69,36,.24,.13],[0,48,-.35,.11],[-13,99,3.14,.18],[-8,-95,3.14,.17]]
  for(const [i,[x,z,a,b]] of views.entries()){
   g.mode=i===3?1:i===5?2:0
   g.options.season=[0,1,3,1,2,3,1][i]
   g.weather=i===4?1:2
   stageAt(x,z,a,b);g.free=true;hold(130)
   await snap('outlook'+i)
  }
  key('Escape');opt('quality3').click();key('Escape')
  check('Desktop settings select Ultra',g.options.quality==='ultra'&&!g.panel)
  key('L');key('L')
  check('Quick quality toggle returns to Ultra',g.options.quality==='ultra')
  g.mode=0
  for(const [name,x,z,yaw] of [['rain-bridge',25,30,1.39],['rain-house',79,30,-.64]]){
   g.weather=1;g.options.season=1;stageAt(x,z,yaw,.09);g.free=true;hold(195)
   await snap(name)
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 if(location.hash==='#presets'){
  report.presets=[]
  const pixel=new Uint8Array(4)
  for(const mode of ['performance','balanced','high','ultra']){
   g.options.quality=mode
   resize(1000,610);stageAt(25,30,1.39,.19)
   g.weather=2;g.options.season=1;hold(125)
   const times=[]
   // Include GPU completion to avoid measuring the CPU submission queue.
   for(let j=0;j<26;j++){
    const startFrame=performance.now()
    simulate(1/60);draw()
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(j>=6)times.push(+(performance.now()-startFrame).toFixed(2))
   }
   times.sort((a,b)=>a-b)
   const {calls,triangles}=renderer.info.render
   report.presets.push({mode,width:stage.width,height:stage.height,medianMs:+((times[9]+times[10])*.5).toFixed(2),p95Ms:times[18],calls,triangles,...g.detailStats,maps:mapStats(app.scene),textures:renderer.info.memory.textures})
   check(mode+' has a valid frame buffer',gl.getError()===0&&stage.width>0&&stage.height>0)
  }
  await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
  return
 }
 // Verify the embedded files and real gain ramps without streaming test audio
 // to the player's speakers. The offline graph uses the normal game mixer.
 const mix=new OfflineAudioContext(2,48000,24000),score=audioSystem(()=>mix)
 await score.start()
 score.volume(true,65)
 const playSeason=season=>score.weather({rain:0,mode:0,options:{season,music:45}})
 for(const [i,name] of ['Autumn','Summer','Winter','Spring'].entries()){
  const src=await playSeason(i)
  check(name+' music decodes and loops',src?.loop&&src.buffer.duration>35)
 }
 const [earlier,later]=await Promise.all([playSeason(2),playSeason(1)])
 check('Rapid season switches discard stale track requests',!earlier&&later?.loop)
 const selectScore=soundtrack=>score.weather({rain:0,mode:0,options:{season:1,music:45,soundtrack}})
 for(const [mode,seconds] of [[1,84],[2,60],[3,later?.buffer.duration],[0,84]]){
  const track=await selectScore(mode)
  check('Soundtrack '+mode+' loops the correct recording',track?.loop&&Math.abs(track.buffer.duration-seconds)<.2)
 }
 const song=await mix.startRendering(),wave=song.getChannelData(0)
 check('Seasonal mix plays at a finite level',wave.every(Number.isFinite)&&wave.some(x=>Math.abs(x)>.002))
 key('Escape');opt('season1').click();key('Escape')
 await snap('summer')
 check('Summer switch changes foliage',app.scene.userData.autumn.value===0)
 const air=app.scene.getObjectByName('Snow, blossom petals and pollen')
 const soil=app.scene.getObjectByName('Valley floor').material
 check('Terrain uses normal, roughness and occlusion maps',soil.normalMap?.isTexture&&soil.roughnessMap?.isTexture&&soil.aoMap?.isTexture)
 check('Summer pollen appears',air.visible&&air.geometry.drawRange.count<=380)
 key('Escape');opt('season2').click()
 check('Winter changes the weather control to snow',opt('weather1').nextElementSibling.textContent==='Snow')
 key('Escape');await snap('winter')
 check('Winter snow replaces pollen',app.scene.userData.calendar.value===2&&air.visible&&air.geometry.drawRange.count>500)
 g.rain=g.weather=g.cloud=g.wet=1
 await snap('snowfall')
 check('Snowfall intensifies without rain pools',g.wet===0&&air.geometry.drawRange.count>=2500)
 g.rain=g.weather=g.cloud=g.wet=0
 key('Escape');opt('season3').click()
 check('Spring restores the rain control',opt('weather1').nextElementSibling.textContent==='Rain')
 key('Escape');await snap('spring')
 check('Spring petals replace snow',app.scene.userData.calendar.value===3&&air.visible&&air.geometry.drawRange.count<=640)
 key('Escape');opt('season').click();key('Escape')
 await snap('meadow')
 check('The first task outlines only the marked crate',app.glow.target===g.journal.destination().root)
 check('Autumn switch restores warm landscape',app.scene.userData.autumn.value===1)
 check('Footprints appear immediately and lead to the first crate',app.prints.mesh.visible&&app.prints.route.length>4&&distance(app.prints.route.at(-1),g.journal.destination())<2.5)
 key('Escape');check('Esc pauses in Settings',g.settings.panel.open&&g.panel==='settings')
 key('Escape');check('Esc resumes from Settings',!g.panel&&!g.settings.panel.open)
 key('Escape');opt('quality').click()
 check('Performance uses smaller targets and disables mirrors',stage.width===Math.round(1920*.67)&&opt('reflections').disabled)
 key('Escape');await snap('performance')
 key('Escape');opt('quality1').click()
 check('Balanced uses 84% resolution',stage.width===Math.round(1920*.84)&&!opt('reflections').disabled)
 opt('quality2').click()
 check('High restores the full viewport',stage.width===1920&&g.options.reflections)
 opt('footprints').click();key('Escape');draw()
 check('Footprint visibility can be changed independently',!app.prints.mesh.visible&&g.journal.enabled)
 key('Escape');opt('footprints').click();key('Escape');draw()
 check('Re-enabling the trail restores the path',app.prints.mesh.visible)
 // At 1920 × 1080 the context prompt sits 77 logical pixels above the bottom.
 const promptHit=()=>ui.over(hud.clientWidth/2,hud.clientHeight*(1-77/720))
 g.journal.enabled=false;ui.draw(camera)
 check('Idle meadow has no centre Actions button or invisible hit area',!promptHit()&&!hud.getContext('2d').getImageData(950,951,20,22).data.some(v=>v))
 g.journal.enabled=true
 key('E');check('E without a target never opens a menu',!g.panel)
 key('Tab');await snap('actions');check('Tab opens Actions and pauses the scene',g.panel==='actions');key('Escape')
 const paths=party.routes
 for(const [i,route] of paths.entries()){
  let clear=true
  for(let n=0;n<route.length;n++){
   const [x0,z0]=route[n],[x1,z1]=route[(n+1)%route.length]
   for(let k=0;k<50;k++){
    const x=x0+(x1-x0)*k/50,z=z0+(z1-z0)*k/50
    if(g.touching({x,z,y:terrain.floor(x,z)},i?.288:.465))clear=false
   }
  }
  check((i?'White':'Blue')+' garden route clears every obstacle',clear)
 }
 check('Both NPCs start in the orchard garden',party.friends.length===2&&party.friends.every(q=>distance(q.root.position,beacons[1])<9))
 g.pitch=.018;key('P');g.zoom=6;await snap('portrait')
 check('The glow disappears in photo mode',!app.glow.target)
 check('Photo mode clears the overlay',g.free&&!hud.getContext('2d').getImageData(0,0,200,200).data.some(n=>n))
 const choose=id=>document.querySelector('#satchel [data-run="'+id+'"]').click()
 g.satchel.open('barber')
 choose('pick-3-1');choose('apply');await snap('umbrella')
 check('New rainy-day preset equips umbrella outdoors',hero.root.getObjectByName('Rain umbrella').visible)
 g.satchel.open('barber');choose('pick-3-2');choose('pick-0-2');choose('pick-1-3');choose('apply')
 await snap('laugh')
 g.satchel.open('barber');choose('pick-3-3');choose('pick-0-1');choose('pick-1-0');choose('apply')
 await snap('grin')
 g.satchel.open('barber');choose('reset');key('Escape')
 check('Unsaved barber choices are discarded',g.farm.style.join() === '1,0,0,3')
 g.satchel.open('barber');choose('reset');choose('apply');g.toastTime=0
 key('B');hold(44);await snap('family');hold(84);key('P');g.zoom=8.25
 key('H');await snap('guide')
 const clickAt=(x,y)=>ui.click(hud.clientWidth*x/1920,hud.clientHeight*y/1080)
 clickAt(1470,940);check('Click Resume closes guide',!g.panel);if(g.panel)key('Escape')
 key('M');await snap('map')
 clickAt(1320,405);check('Click sleeping spirit on map',g.marker===1&&!g.panel)
 if(g.panel)key('Digit2')
 if(g.journal.override){key('K');key('E')}
 g.marker=0;g.toastTime=0;hold(102,'KeyW');await snap('run')
 const crate=g.attention;check('First path reaches a crate',crate?.kind==='wood')
 key('E');check('E does not smash a crate',!g.swing&&!crate.felled);if(g.panel)key('Escape')
 key('Mouse0');hold(16);await snap('shatter')
 check('Crate removed with no instant reward',crate?.felled&&!crate?.root.parent&&g.seeds===0&&g.drops.all.size===1)
 hold(45);await snap('acorn-drop')
 check('Acorn lands before collection',g.seeds===0&&app.lootArt.active.size===1)
 hold(47);check('Approach to collect spirit seeds once',g.seeds===2&&g.drops.all.size===0)
 key('E');await snap('regrow')
 check('Regrow restores visible crate and collider',!crate?.felled&&crate?.root.parent&&g.touching({x:crate.x,z:crate.z,y:crate.base},.42))
 const garden=g.farm
 const approach=q=>stageAt(q.x,q.z+2.7,0,.36)
 const meadowStart=g.p.clone()
 const wild=g.journal.destination()
 check('Wild berry trail starts after regrowth',garden.task==='bush'&&wild?.kind==='berry')
 approach(wild);await snap('wild-berries')
 check('Glow follows wild berries',app.glow.target===wild.root)
 key('Mouse0');hold(47);await snap('seed-drop')
 check('Dropped pouch has not been collected yet',garden.seeds[wild.crop]===0&&app.lootArt.active.size===1)
 hold(58)
 check('Berry gives planting seeds',garden.seeds[wild.crop]===3&&garden.task==='wood')
 const timber=g.journal.destination()
 approach(timber);await snap('tree-task')
 check('Glow moves to the wood source',app.glow.target===timber.root)
 key('Mouse0');hold(111,'Mouse0');await snap('log-drop')
 check('Logs land before inventory increases',garden.wood===0&&app.lootArt.active.size===1)
 hold(63);await snap('craft-hint')
 check('Timber makes a recipe available',garden.wood===4&&garden.fences===0&&garden.task==='craft')
 key('E')
 check('Crafting opens without spending wood',g.panel==='satchel'&&garden.wood===4&&!!document.querySelector('#satchel [data-run="make"]'))
 choose('make')
 check('Crafting makes four individual fence sections',garden.wood===0&&garden.fences===4&&garden.slot===2&&garden.task==='plot'&&document.querySelector('#satchel [data-run="make"]').disabled)
 choose('done');hold(8);await snap('kit')
 key('E');hold(20);await snap('plot-preview')
 check('Placement preview on clear grass',garden.placing&&!garden.error)
 key('E');hold(12)
 const bed=garden.beds[0]
 function aimAtGround(x,z,h=0){
  simulate(.016,true)
  const p=g.p.clone().set(x,terrain.floor(x,z)+h,z).project(camera)
  app.pointer.aim(.5+p.x/2,.5-p.y/2)
  return Math.abs(p.x)<1&&Math.abs(p.y)<1
 }
 key('Digit4');hold(12);aimAtGround(bed.x,bed.z);hold(3)
 check('A seed selected with 4 plants at the pointer',app.pointer.place()&&bed.crop===wild.crop)
 garden.scroll(-1);hold(12)
 check('Scrolling selects the previous slot',garden.slot===2)
 const tx=bed.x,tz=bed.z-2.25
 check('Fence target is in view',aimAtGround(tx,tz));hold(3)
 await snap('single-preview',0)
 check('Ghost on open ground is valid',app.buildArt.ghost.visible&&!garden.proposal.error)
 check('One click uses just one fence',app.pointer.place()&&garden.fences===3&&!bed.fenced)
 hold(6);await snap('single-fence')
 check('Overlapping placement spends nothing',!app.pointer.place()&&garden.fences===3)
 const firstPiece=garden.pieces[0]
 aimAtGround(tx,tz,.43)
 check('The placed section is selectable',!!firstPiece&&app.pointer.hitPiece()===firstPiece)
 check('Left-click returns a single fence',garden.recover(firstPiece)&&garden.fences===4)
 hold(5);aimAtGround(tx,tz);app.pointer.place();hold(4)
 aimAtGround(tx-1,tz,1.07);hold(3)
 check('Aiming high on the end post snaps the next preview',garden.proposal?.joined===1&&!garden.proposal?.error&&app.buildArt.joins.filter(j=>j.visible).length===1)
 await snap('gold-join',0)
 app.pointer.place();hold(4)
 check('Two sections share an end post',garden.pieces.length===2&&garden.pieces[1].x===tx-2&&garden.pieces[1].z===tz)
 key('Digit3');hold(4)
 check('Reselecting a slot hides its preview',!garden.equipped&&!app.buildArt.ghost.visible)
 key('E');hold(14)
 check('Plant, fence and water independently',bed?.water&&!bed.fenced&&garden.wood===0&&garden.fences===2)
 await snap('fenced-plot');hold(976);await snap('berries')
 check('Harvest glow follows the planted plot',app.glow.target===app.garden.models.get(bed)?.group)
 check('Ripe fruit and four visible bushes',bed?.age===32&&app.garden.models.get(bed).plants.every(o=>o.visible))
 key('E');hold(10)
 check('Collect berries and replanting seed',garden.fruit[wild.crop]===3&&garden.seeds[wild.crop]===3&&g.journal.marks.has('farm'))
 g.restore();hold(20)
 stageAt(meadowStart.x,meadowStart.z,1.12,.26);g.zoom=9.35;hold(95);await snap('lanterns')
 check('After harvest, prints retarget the orchard',app.prints.mesh.visible&&distance(app.prints.route.at(-1),beacons[1])<3.45)
 stageAt(-2.12,46.4,-1.02,.38);key('Space');hold(15);key('F');hold(9);await snap('slam')
 check('Ground pound destroys a rock',g.items.some(a=>a.felled&&a.kind==='rock'))
 hold(110);g.restore();hold(120)
 stageAt(bridges[0].x-13.34,30,1.565,.297,Math.PI/2)
 g.journal.override=false;await snap('paw-bridge')
 check('Tutorial trail stays on the bridge above the brook',app.prints.route.some(q=>terrain.deck(q.x,q.z)>0)&&app.prints.route.every(q=>q.y>=0))
 const gem=g.items.find(a=>a.kind==='crystal')
 stageAt(gem.x-2,gem.z+1.45,.39,.161,2.22)
 key('Mouse0');hold(14);await snap('fracture')
 check('Chip off a section of the crystal',gem.hp===1&&gem.root.geometry===gem.fracture)
 hold(28);key('Mouse0');hold(105);key('R')
 check('Regrow all crystal points',gem.hp===2&&gem.root.geometry===gem.original)
 const tree=g.items[0];stageAt(tree.x+1.6,tree.z+2.38,-.55,.12)
 key('Mouse0');hold(86,'Mouse0');hold(17);await snap('timber')
 check('Held smash fells a choppable tree',tree.felled)
 hold(77);check('Toppled tree detached',!tree.root.parent)
 key('R');hold(8)
 check('Regrow leaves an intact stump for replanting',tree.felled&&tree.stump?.parent===app.scene)
 const beforeReplant=g.seeds
 key('E');hold(48)
 check('Felled tree returns upright after replanting',g.seeds===beforeReplant-1&&!tree.felled&&!tree.stump&&tree.root.parent===app.scene&&tree.root.rotation.z===0&&tree.root.scale.y===1)
 stageAt(-17.5341,39.5772,2.77249,.29752,0);await snap('canopy')
 const seeds=g.seeds
 key('Q');hold(81,'Space');check('Wind call spends five seeds',g.seeds===seeds-5&&g.glide)
 stageAt(0,48,.41,.25,-.28);g.free=true;await snap('pond')
 key('T');await snap('evening');key('T');await snap('night');key('T')
 stageAt(43,-1,-1.57,.094,Math.PI/2);hold(40)
 g.free=true;g.testNoReflection=true
 await snap('no-mirror')
 check('Residents stay in the orchard while Totoro swims',party.friends.every(a=>distance(a.root.position,beacons[1])<12))
 const waterBefore=ctx.getImageData(0,540,1920,540)
 g.testNoReflection=false
 await snap('mirror',0)
 const waterAfter=ctx.getImageData(0,540,1920,540)
 let changed=0
 for(let k=0;k<waterBefore.data.length;k+=4){
  let delta=0
  for(let n=0;n<3;n++)delta+=Math.abs(waterBefore.data[k+n]-waterAfter.data[k+n])
  if(delta>22)changed++
 }
 const light=app.scene.userData.waterLight,energy=light.waterPower.value
 light.waterPower.value=0
 await snap('plain-water',0)
 light.waterPower.value=energy
 const plain=ctx.getImageData(0,540,1920,540).data
 let refracted=0
 for(let k=0;k<plain.length;k+=4)if(Math.abs(plain[k+1]-waterAfter.data[k+1])>2)refracted++
 report.causticPixels=refracted
 check('Sunlight patterns brighten shallow water at a fixed camera',refracted>200)
 report.reflectionPixels=changed
 check('Reflected scene affects the lake with a fixed camera and frozen time',changed>9000)
 stageAt(29,3,.25,.096,Math.PI);hold(40,'KeyW');await snap('lake')
 check('Swim across Mirror Lake',g.swim&&!g.grounded)
 key('T');g.free=true;g.aim=-.74;g.pitch=.045;hold(29);await snap('afterglow');key('T');key('T')
 stageAt(bridges[0].x-5,bridges[0].z,1.54,.23,1.57);hold(34,'KeyW');await snap('bridge')
 check('Player supported on cedar bridge',g.grounded&&g.p.y>=1.13)
 stageAt(lifts[0].x,lifts[0].z,.98,.08,2.2);await snap('updraft')
 check('The wind lift has a clickable context prompt',promptHit())
 hold(4,'KeyW');ui.draw(camera)
 check('Walking past an updraft hides the E button while the lift is still in range',g.lift===0&&g.speed>.35&&!promptHit())
 stageAt(lifts[0].x,lifts[0].z,.98,.08,2.2)
 key('E');hold(87,'KeyW','Space');await snap('glide')
 check('Wind lift deploys leaf',g.glide&&g.p.y>11&&hero.root.visible)
 stageAt(68.6,36.8,.29,-.121,2.86);g.free=true;await snap('farm')
 for(let [i,s] of beacons.entries()){
  stageAt(s.x+1.88,s.z+2.21,-.045,i===0?-.21:-.113,Math.PI+.2)
  g.marker=i;await snap(['mill','house','gate','stars','grove'][i])
  key('E');hold(21);check('Awaken '+s.name,g.activated.has(i))
  if(i===0)await snap('awake')
  if(i===1){
   stageAt(69.83,39.3,.28,-.114,2.86);g.zoom=9.45;g.free=true;await snap('homecoming')
  }
 }
 await snap('complete')
 key('M');await snap('fast-travel');key('Digit4');hold(28)
 check('Fast travel stops in front of the pedestal',distance(g.p,beacons[3])>2&&distance(g.p,beacons[3])<3&&!g.touching(g.p,.61))
 const paid=g.seeds
 key('Q');hold(87,'Space');g.aim=-2.74;g.free=true;g.pitch=.19;await snap('summit')
 g.aim=-2.94;g.pitch=.52;g.zoom=12.8;await snap('valley-flight')
 check('Five spirits unlock free gusts',g.glide&&g.seeds===paid)
 key('X');hold(125)
 check('Return home',distance(g.p,{x:0,z:48})<.02&&g.grounded)
 stageAt(-1,-54,-.08,-.11,Math.PI);key('G');await snap('mountain')
 stageAt(0,-63);g.keys.add('KeyW')
 const path=terrain.routes.at(-1)
 let n=0
 for(let i=0;i<1200&&n<path.length;i++){
  while(n<path.length&&distance(g.p,path[n])<1.41)n++
  if(n>=path.length)break
  const q=path[n]
  g.aim=Math.atan2(q.x-g.p.x,g.p.z-q.z)
  simulate(1/60)
  if(i===225)await snap('acorns')
  if(i===548)await snap('trail')
 }
 g.keys.clear();hold(30)
 check('Walk the winding trail without warping',n===path.length&&g.p.y>57)
 check('Collect all seven mountain acorns',g.trail.size===7)
 g.aim=0;g.pitch=.03;g.heading=Math.PI;hold(43);await snap('guardian')
 key('E');hold(91);await snap('dream')
 check('Meet the sleeping giant',g.rest&&g.found)
 key('P');await snap('nap');key('T');key('T');await snap('moon');key('T');key('P')
 key('E');hold(98,'KeyW','Space');await snap('soar')
 check('Dream launch over valley',g.glide&&g.p.y>74&&!g.rest)
 g.free=true;g.pitch=.585;g.aim=-3.02;g.zoom=13.1
 await snap('high-flight')
 g.free=false;key('M');key('Digit6');hold(14)
 check('Return to summit by map',g.nearGiant&&g.grounded&&g.p.y>57)
 check('Neither NPC teleports with the player',party.friends.every(o=>distance(o.root.position,g.p)>98&&distance(o.root.position,beacons[1])<12))
 key('X');hold(22)
 key('K');await snap('journal')
 check('Quest journal records earlier actions',g.journal.count>=7&&g.panel==='journal')
 key('K')
 const white=party.friends[1].root.position
 stageAt(white.x-1.7,white.z+1.58,-.21,.19);g.zoom=5.95;key('E');hold(29);await snap('white-garden')
 check('White has a separate greeting and hide invitation',g.greeting?.i===1&&g.greeting.text.includes('hide')&&g.arm>3.7)
 stageAt(73,29.75,0,-.094,Math.PI);await snap('porch')
 key('E');hold(27)
 check('Clear entry camera',g.arm>3.3)
 check('Enter the house using the porch',g.inside&&g.title==='Entry Hall')
 await snap('entry')
 key('M');await snap('plan');key('ArrowUp');await snap('upstairs');key('M')
 check('Indoor M selects both floors and closes',g.home.plan===1&&!g.panel)
 const walk=makeWalker(g)
 if(!g.inside)key('I')
 g.aim=0;hold(118,'KeyW');await snap('stairs')
 check('Staircase transom no longer shortens the default climb view',g.arm>4.1&&g.home.stairsNow)
 hold(160,'KeyW');await snap('landing')
 g.aim=Math.PI;hold(62,'KeyW');await snap('descending')
 check('Walk straight up the actual staircase',g.home.level===1&&g.p.y>4.71)
 key('Z');g.pitch=.145
 for(const r of g.home.rooms){
  const ok=walk.room(r)
  check('Walk to '+r.name,ok)
  if(!ok){errors.push(walk.error);continue}
  g.toastTime=0;g.free=true
  await snap('room-'+r.name.replace(/[^a-z ]/gi,'').toLowerCase().replaceAll(' ','-'))
 }
 walk.to(-12.32,10.6,0);g.aim=-.28;g.pitch=.125
 key('Y');hold(332);await snap('window-rain')
 key('Escape');opt('season2').click();key('Escape');await snap('window-frost')
 key('Escape');opt('season').click();key('Escape')
 key('T');key('T');await snap('lamplight')
 key('T');key('Y')
 check('All house rooms explored',g.home.visited.size===g.home.rooms.length)
 // Start in the entry hall. From a far corner the random upstairs hiding
 // spot can outrank the ground-floor one, which correctly hides its outline.
 g.free=false
 check('Walk to the entry hall to start hide-and-seek',walk.to(0,8.2,0))
 key('Z');key('E');await snap('countdown');hold(201)
 const gg=g.home.game
 check('One hide per floor',gg.state==='seek'&&gg.targets[0].level!==gg.targets[1].level)
 draw();check('Hide-and-seek keeps targets secret until a clue',!app.glow.target)
 key('E');draw();hold(18);await snap('clue')
 check('An active clue highlights the nearest hidden Totoro',app.glow.target===party.friends[gg.targets.indexOf(g.home.nearest())]?.root)
 check('E reveals a temporary indoor trail',gg.clue>0&&app.prints.mesh.visible)
 key('M');g.home.plan=g.home.nearest().level;await snap('clue-map');key('M')
 const reward=g.seeds,bonus=g.journal.marks.has('reward')?0:30
 for(const [i,h] of gg.targets.entries()){
  check('Find '+h.who+' by walking',walk.to(h.x,h.z,h.level)&&g.home.canTag()===h)
  if(!g.home.first)key('Z')
  g.pitch=i?.965:.71;g.toastTime=0
  await snap(i?'tag-white':'tag-blue')
  key('E');hold(17)
  if(i===0){
   key('E');draw()
   check('An upstairs clue does not outline a visitor through the ceiling',
    gg.clue>0&&g.home.nearest()?.level===1&&g.home.level===0&&!app.glow.target)
  }
 }
 await snap('won')
 check('Both found and bonus awarded',gg.state==='won'&&g.seeds===reward+12+bonus&&gg.best>0)
 check('All 12 chapters and valley bonus complete',g.journal.count===12&&g.journal.marks.has('reward'))
 const first=gg.targets;key('J');hold(192)
 check('Replay rotates hides',gg.targets.every(h=>first.every(o=>o.name!==h.name)))
 key('I');hold(20)
 check('Outside threshold unblocked',!g.inside&&!g.touching(g.p,.62))
 key('J');hold(17)
 check('J resumes unfinished game',g.inside&&gg.state==='seek')
 for(const h of gg.targets){walk.to(h.x,h.z,h.level);key('E')}
 check('Repeat win grants exactly the round bonus',g.seeds===reward+24+bonus&&gg.count===2)
 key('I');hold(12)
 stageAt(69.3,35.62,.22,.085);hold(34)
 const q=party.friends[0].root.position
 stageAt(q.x+1.59,q.z+1.5,.29,.195);g.zoom=5.3;key('N');hold(28);await snap('gardener')
 check('NPC stops for a greeting',g.neighbor===0&&party.friends[0].greeting>0&&g.greeting?.i===0&&g.arm>3.7)
 key('N');check('NPC dialogue advances',party.friends[0].talks===2&&!!g.greeting)
 g.weather=0;g.weatherTime=0;g.rain=g.wet=g.cloud=0
 stageAt(71,37,.204,.056,2.9)
 key('Y');hold(357);await snap('shower')
 check('Y forces rain and puddles',g.rain>.99&&g.wet>.95&&app.rain.root.visible&&app.pool.mirrorOn.value===1)
 stageAt(71.32,31.81,.085,.18,.08);g.free=true
 g.testNoPools=true;await snap('dry-mirror')
 const dry=ctx.getImageData(0,430,1920,650)
 g.testNoPools=false;await snap('rain-mirror',0)
 const wet=ctx.getImageData(0,430,1920,650)
 let mirrors=0
 for(let i=0;i<dry.data.length;i+=4)if(Math.abs(wet.data[i]-dry.data[i])+Math.abs(wet.data[i+1]-dry.data[i+1])+Math.abs(wet.data[i+2]-dry.data[i+2])>17)mirrors++
 report.puddleReflectionPixels=mirrors
 check('Frozen-time pool mirror matches a visible patch of the road',mirrors>3500)
 stageAt(73.7,37.4,-.28,.13,.1);g.free=true;await snap('orchard-rain')
 stageAt(0,48,.04,.193,0);g.free=true;await snap('downpour')
 key('T');await snap('wet-evening')
 stageAt(1.1,41.7,-.46,.23,.02);g.zoom=6;g.free=true;await snap('puddle')
 stageAt(-33,4,.08,.21,.21);g.free=true;await snap('rain-mill')
 key('T');await snap('rain-night')
 key('T');key('Y');hold(87);await snap('drying')
 check('Water remains after the shower',g.rain<.2&&g.wet>.75)
 hold(810);await snap('sunbreak')
 check('Puddles evaporate',g.wet===0&&!app.rain.root.visible)
 key('Y');key('X')

 stageAt(0,48,0,.018,0)
 const times=[],startRun=performance.now()
 for(let i=0,last=0;i<84;i++){
  const t=await frame()
  if(i>13)times.push(t-last)
  last=t
  g.aim=Math.sin(i*.04)*.24
  simulate(.016);draw()
 }
 times.sort((a,b)=>a-b)
 report.benchmark={size:[stage.width,stage.height],frames:times.length,medianMs:+times[35].toFixed(2),p95Ms:+times[66].toFixed(2),meanFPS:Math.round(1000*times.length/times.reduce((a,b)=>a+b))}
 report.benchmark.wallTimeMs=Math.round(performance.now()-startRun)
 check('No WebGL error after camera sweep',gl.getError()===0)
 await valleyRoute({g,party,simulate,check,snap,hold,key,stageAt})
 await shopRoute({g,hero,stageAt,snap,check,send,key,hold})
 await send('report.json',JSON.stringify(report,null,2));document.title='Mosslight · Finished'
}
route().catch(e=>{document.title='Mosslight · Test error';send('error.txt',String(e.stack||e))})
