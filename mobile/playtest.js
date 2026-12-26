// Test-only entry point. Served on /journey with an isolated save.
// The production build never imports this module or the desktop review route.
import {valleyRoute} from '../qa/valleyRoute.js'
import {afterAwakening} from '../qa/postgameRoute.js'
import {livingRoute} from '../qa/livingRoute.js'
import {villageRoute} from '../qa/villageRoute.js'
import {catalogue} from '../src/tailor.js'
import {end} from '../src/building.js'
import {V} from '../src/land.js'
import {exportSave,parseSave} from '../src/saveFile.js'

export async function exerciseValley({g,party,simulate,paint,camera}){
 const report=document.createElement('output')
 report.style.cssText='position:fixed;top:0;left:0;z-index:9999;background:#073732;color:#fff;padding:6px;pointer-events:none'
 document.body.append(report)
 const $=s=>document.querySelector(s),frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 let count=0
 function check(label,result){
  if(!result)throw Error(label)
  report.textContent='Checking · '+(++count)+' · '+label
 }
 const render=()=>{simulate(.017,true);paint()}
 if(location.pathname==='/controls'){
  try{
   g.panel='';g.keys.clear();render()
   const resize=()=>new Promise(r=>window.addEventListener('resize',()=>requestAnimationFrame(()=>requestAnimationFrame(r)),{once:true}))
   for(let i=0;i<4;i++){
    await frame()
    const active=[...document.querySelectorAll('#ml button,#ml-stick')].filter(el=>el.getClientRects().length)
    for(const key of ['screen','postcard']){
     const el=$('#ml-'+key),r=el.getBoundingClientRect()
     check(key+' reachable',r.width>=48&&r.height>=48&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5)
     for(const other of active){
      if(other===el)continue
      const b=other.getBoundingClientRect()
      check(key+' clear of '+other.id+' at '+innerWidth,b.bottom<=r.top||b.top>=r.bottom||b.left>=r.right||b.right<=r.left)
     }
    }
    if(i<3){const next=resize();report.textContent='Rotate '+i;await next}
   }
   report.textContent='Actions'
   while(!$('#scene-print img'))await frame()
   check('one tap JPG without panel',!g.panel&&!g.free)
   $('#scene-print button').click()
   const start=g.p.clone()
   $('#ml-settings').click()
   $('#settings .minigames').click()
   check('Minigames from Settings',g.lantern.active&&!$('#settings').open)
   $('[data-lr="exit"]').click()
   render()
   check('Back in meadow',!g.panel&&start.distanceTo(g.p)<.01)
   $('#ml-stories').click()
   $('[data-act="minigames"]').click()
   check('Minigames from Stories',g.lantern.active&&!g.valley.dialog.open)
   $('[data-lr="exit"]').click()
   render()
   g.valley.open('town','fair')
   $('[data-act="town/fair:run"]').click()
   report.textContent='Choose Practice'
   while(!g.lantern.run?.time)await frame()
   while(g.lantern.run.p.lane!==-1)await frame()
   check('two strokes',g.lantern.run.p.action==='up')
   g.lantern.pause()
   $('[data-lr="finish"]').click();$('[data-lr="exit"]').click()
   check('returned to stand',g.panel==='valley'&&!g.lantern.active)
   report.textContent='PASS · '+count+' control checks'
  }catch(e){report.textContent='FAIL · '+e.message}
  return
 }
 if(location.pathname==='/upgrade'){
  try{
   check('Spirits and inventory',g.seeds===57&&g.activated.has(3)&&g.trail.has(2))
   check('Shop and equipped hat',g.wardrobe.owned.includes('frog')&&g.wardrobe.equipped.hat==='frog')
   check('Garden supplies',g.farm.wood===9&&g.farm.fences===4&&g.farm.fruit[1]===3)
   check('Quest log and hide-and-seek',g.journal.marks.has('seek')&&g.home.game.best===32)
   check('Stories and companions',g.valley.steps[0]===2&&g.valley.steps[1]===1&&g.valley.company()==='follow')
   check('Retained options and new default',g.options.season===1&&g.options.volume===27&&g.options.music===45)
   g.seeds++;g.save();await Promise.resolve()
   check('Next autosave',JSON.parse(localStorage.getItem('phone.mosslight.save.v1')).seeds===58)
   report.textContent='PASS · '+count+' mobile save upgrade checks'
  }catch(e){report.textContent='FAIL · mobile upgrade · '+e.message}
  return
 }
 function touch(id,type='down',dx=0,dy=0,n=37){
  const el=$('#ml-'+id)
  if(type==='down'&&!el.getClientRects().length)throw Error('Hidden '+id+' in '+g.panel+' '+g.valley.zone)
  const b=el.getBoundingClientRect()
  el.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:n,pointerType:'touch',button:0,bubbles:true,cancelable:true,
   clientX:b.left+b.width/2+dx,clientY:b.top+b.height/2+dy}))
 }
 const tap=id=>{touch(id);touch(id,'up')}
 function click(sel){
  const el=$(sel)
  if(!el?.getClientRects().length||el.disabled)throw Error('Missing or disabled '+sel)
  el.click()
 }
 function bag(id){click('#satchel [data-run="'+id+'"]')}
 function key(k){
  render()
  if(k==='U')click('#ml-stories')
  else if(k==='E')tap('action')
  else if(k==='Tab')tap('jump')
  else if(k==='Escape')click('#valley .close')
  else if(k==='X'){click('#ml-map');paint();click('[data-do="go:6"]')}
  else if(k==='I'&&g.inside)g.home.leave()
  else if(k==='I'||k==='J'){
   if(!$('#ml-more').hidden)tap('more')
   else tap('action')
   paint()
   click('[data-do="action:'+(k==='I'?'porch':'invite')+'"]')
  }else throw Error('Unhandled review control '+k)
 }
 function hold(frames,dir){
  render()
  if(g.valley.flight==='dragon'&&dir){
   const height=g.valley.alt
   touch('jump')
   for(let i=0;i<10;i++)simulate(1/60)
   touch('jump','up')
   check('Climb',g.valley.alt>height)
   touch('more')
   for(let i=0;i<12;i++)simulate(1/60)
   touch('more','up')
   check('Descend',g.valley.alt<height&&!g.keys.has('ShiftLeft'))
  }
  if(dir){touch('stick');touch('stick','move',0,-96)}
  for(let i=0;i<frames;i++)simulate(1/60)
  if(dir)touch('stick','up')
  paint()
 }
 function stageAt(x,z){g.valley.land(x,z);render()}
 const snap=async()=>{render();await frame()}
 const f=g.farm,v=g.valley
 if(location.pathname==='/village'||location.pathname==='/living'){
  try{
   await (location.pathname==='/living'?livingRoute:villageRoute)({g,click,key,snap,check,hold})
   report.textContent='PASS · '+count+' village checks'
  }catch(e){report.textContent='FAIL · '+e.message;console.error(e.stack)}
  return
 }
 if(location.pathname==='/album'){
  try{
   const assignments=[
    [[0,48,0,.21],[-34,11,0,-.2],[73,38,0,-.1]],
    [[0,48,0,.17],[73,37,0,.18],[73,37,0,-.04]],
    [[-6,49,-.87,-.07],[-10,-101,0,-.12],[73,36,0,-.11]],
    [[0,48,0,.15],[-86,-56,0,.02],[73,38,0,-.06]]
   ]
   const press=(what,view=false)=>click((view?'#ph-view':'#ph-book')+' [data-ph="'+what+'"]')
   for(const [season,stops] of assignments.entries())for(const [i,[x,z,yaw,pitch]] of stops.entries()){
    g.options.season=season;g.weather=2;g.mode=season===2?1:0
    g.p.set(x,g.terrain.floor(x,z),z);g.pitch=pitch;g.aim=yaw;g.heading=0;g.zoom=8.2
    render();click('#ml-photos');press('card'+i);render()
    if(!season&&!i){
     press('zoom',true);press('zoom',true)
     check('Optical zoom',camera.view?.enabled&&camera.view.width*4===camera.view.fullWidth)
    }
    press('snap',true)
    check('Camera found subject '+season+' / '+i,$('#ph-book [data-ph=keep]')&&$('.ph-proof img').src.startsWith('data:image/jpeg'))
    press('keep');press('exit')
    check('Stored unique photo and reset zoom',g.album.count===season*3+i+1&&!camera.view?.enabled&&!g.free)
   }
   const file=parseSave(exportSave(g))
   check('All pictures saved',Object.keys(file.photos).length===12)
   for(const id of ['finch','starcap']){
    render();click('#ml-items');bag('barber');bag('wardrobe');bag('wear-'+id);bag('apply')
    check('Equipped '+id,g.wardrobe.equipped.hat===id)
   }
   report.textContent='PASS · '+count+' photo journal checks'
  }catch(e){report.textContent='FAIL · '+count+' · '+e.message;console.error(e)}
  return
 }
 try{
  await frame()
  click('#ml-stories');click('[data-act="paths"]');click('[data-act="path/free"]')
  check('Explore without a trail',!g.journal.enabled&&!g.panel)
  render();click('#ml-stories');click('[data-act="paths"]');click('[data-act="path/guide"]')
  check('Resume the guide without losing progress',g.journal.enabled&&!g.panel)
  render();click('#ml-items');bag('shop')
  check('Shop protects an empty wallet',$('[data-run="pay-seed"]').disabled&&$('[data-run="pay-acorn"]').disabled)
  bag('lesson')
  check('Shop lesson lists three steps on touch',document.querySelectorAll('.shopLesson li').length===3&&!$('[data-run="pay-seed"]'))
  bag('sample')
  check('Free preview with no spirit seeds',$('[data-run="try-curl"]').classList.contains('active')&&!g.seeds&&!g.wardrobe.owned.length)
  g.seeds=240;g.trail.add(1)
  for(const [i,p] of catalogue.entries()){
   bag('rack-'+p.slot);bag('try-'+p.id)
   const before=g.seeds
   bag(i?'pay-seed':'pay-acorn')
   check('Buy '+p.name,g.wardrobe.owned.includes(p.id)&&g.seeds===before-(i?p.price:0)&&g.trail.has(1))
  }
  bag('fit');bag('wear-frog');bag('wear-hearts');bag('wear-raincoat');bag('apply')
  check('Saved outfit',g.wardrobe.equipped.hat==='frog'&&g.wardrobe.equipped.coat==='raincoat')
  render();click('#ml-items');bag('barber');bag('wardrobe');bag('undress');bag('apply');render()
  check('Removing gear keeps purchases',!Object.keys(g.wardrobe.equipped).length&&g.wardrobe.owned.length===catalogue.length)
  f.wood=8;f.seeds[0]=3;g.home.game.best=55
  click('#ml-items');bag('craft');bag('make');bag('close')
  check('Crafted four sections',f.fences===4)
  render()
  click('#ml-items');bag('barber');bag('pick-0-1');bag('right');bag('apply')
  check('Barber saves look',f.style[0]===1)
  render()
  click('#ml-items');bag('garden');bag('new');render()
  check('Plot mode',f.placing)
  tap('jump');render();check('Cancel placement',!f.placing)
  // Use a buildable clearing away from the protected starting landmark.
  for(let x=6;x<42;x+=3){
   stageAt(x,54)
   if(!f.blocked({x:Math.round(2*g.p.x)/2,z:Math.round(2*(g.p.z-3.4))/2})&&!v.near())break
  }
  click('#ml-items');bag('garden');bag('new');render()
  tap('action');render();check('Placed plot '+f.error,f.beds.length===1)
  tap('action');render();check('Planted',f.beds[0].crop===0)
  tap('action');render();check('Watered',f.beds[0].water)
  for(let i=0;i<180;i++)g.tick(.1)
  render();tap('action');render();check('Harvested',f.fruit[0]===3)
  click('#ml-items');bag('slot2');bag('equip');render()
  for(let i=0;f.proposal?.error&&i<30;i++){g.aim+=.21;render()}
  const turn=f.turn
  click('#ml-rotate');render();check('Rotated fence',f.turn!==turn)
  for(let i=0;f.proposal?.error&&i<30;i++){g.aim+=.21;render()}
  click('#ml-put');render()
  check('Placed fence',f.pieces.length===1)
  const post=end(f.pieces[0],1)
  function tapPost(){
   camera.updateMatrixWorld()
   const pt=new V(post.x,g.terrain.floor(post.x,post.z)+.82,post.z).project(camera)
   const dx=pt.x*innerWidth/2,dy=-pt.y*innerHeight/2
   for(const type of ['down','up'])$('#world').dispatchEvent(new PointerEvent('pointer'+type,{
    pointerId:78,pointerType:'touch',button:0,bubbles:true,cancelable:true,clientX:innerWidth/2+dx,clientY:innerHeight/2+dy}))
   render()
  }
  tapPost()
  check('Post selected for recovery',!$('#ml-recover').hidden)
  click('#ml-stow');render();check('Stowed item',!f.equipped)
  tapPost();click('#ml-recover');render()
  check('Recovered fence',!f.pieces.length&&f.fences===4)
  const tree=g.items.find(o=>o.tree&&o.x===-11.4)
  stageAt(tree.x,tree.z+2.7);g.heading=Math.PI;g.aim=0;hold(5)
  touch('action');hold(180);touch('action','up');hold(60)
  const balance=g.seeds
  check('Sprouting stump and replant cost on touch',tree.stump?.visible&&$('#ml-action').getAttribute('aria-label').includes('1 spirit seed'))
  tap('action');hold(50)
  check('Replant consumes one spirit seed on touch',!tree.felled&&g.seeds===balance-1)
  await valleyRoute({g,party,simulate,check,snap,hold,key,stageAt})
  const finished=parseSave(exportSave(g))
  check('Completed stories, farm and purchases export together',finished.valley.festival&&finished.progress.wardrobe.owned.length===catalogue.length&&finished.garden.beds.length>0)
  await afterAwakening({g,snap,check})
  report.textContent='PASS · '+count+' checks · Guardian, Shop, outfits, garden, crafting, barber, companions, six stories, flight, market & festival'
 }catch(e){
  report.style.background='#782423'
  report.textContent='FAIL · '+count+' · '+e.message+' · '+v.step()?.[1]+' · '+g.panel+' '+v.zone
  console.error(report.textContent,e.stack)
 }
}
