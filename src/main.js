import {regionalArt} from './regionalArt.js'
import {contacts} from './contacts.js'
import {lanternGame} from './lanternUI.js'
import {scenePostcard} from './scenePostcard.js'
import {openSlots} from './valleySlots.js'
import {protect} from './autosave.js'
import * as T from 'three'
import {makePainter} from './anime.js'
import {detailPass,updateMaps,cancelMaps} from './detail.js'
import {renderProfile} from './renderProfile.js'
import {daylight} from './daylight.js'
import {makeTerrain,drawLand,shrineSolids,sleeperSolids,clamp} from './land.js'
import {woods,fallenLeaves} from './woods.js'
import {horizon} from './distance.js'
import {makeSky,noiseTex,haloTexture} from './sky.js'
import {groundLife} from './groundLife.js'
import {makeFoliage} from './foliage.js'
import {makeTotoro} from './totoro.js'
import {makePlaces} from './places.js'
import {makeWater} from './water.js'
import {scenery,magic} from './magic.js'
import {makePlay,follow} from './play.js'
import {audioSystem} from './audio.js'
import {makeParty} from './party.js'
import {makeBreeze} from './breeze.js'
import {seasonalAir} from './seasons.js'
import {makeFieldLife} from './fieldLife.js'
import {christmas} from './christmas.js'
import {homesteadCamera} from './postcards.js'
import {photoBook} from './photoBook.js'
import {makeRidge} from './ridge.js'
import {makeHollow} from './hollow.js'
import {makeLens,destinationLighting} from './light.js'
import {makeHouse} from './interior.js'
import {connectHouse} from './home.js'
import {lightHouse} from './houseLight.js'
import {makeRain} from './rain.js'
import {makeReflection} from './reflection.js'
import {wetSurfaces} from './weather.js'
import {makeJournal} from './quest.js'
import {makeSettings} from './settings.js'
import {presets} from './preferences.js'
import {makeGuidance} from './footprints.js'
import {makeLootArt} from './lootArt.js'
import {makeBuildArt,placementPointer} from './buildArt.js'
import {makeFarm} from './farm.js'
import {makeGardenArt,plantWildBerries} from './gardenArt.js'
import {makeTaskGlow} from './taskGlow.js'
import {makeSatchel} from './satchel.js'
import {makeVillage} from './village.js'
import {makeSpace} from './villageMap.js'
import {makeValley} from './valley.js'
import {makeValleyUI} from './valleyUI.js'
import {valleyArt} from './valleyArt.js'
import {makeHud} from './hud.js'
const stage=document.querySelector('#world'),hud=document.querySelector('#hud'),splash=document.querySelector('#splash')
export function boot(qa=false){
 const renderer=new T.WebGLRenderer({canvas:stage,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:qa})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.067,708)
 const distant=horizon(scene)
 const season=scene.userData.autumn={value:1}
 const illustration=scene.userData.illustration={value:0}
 const calendar=scene.userData.calendar={value:0}
 const air=seasonalAir(scene)
 const terrain=makeTerrain(),tex=noiseTex(),halo=haloTexture()
 woods(scene,terrain);const leaves=fallenLeaves(scene,terrain)
 const sky=makeSky(scene,tex),places=makePlaces(scene,terrain),water=makeWater(scene,terrain,tex)
 const foliage=makeFoliage(scene,terrain),hero=makeTotoro()
 const hollow=makeHollow(scene,terrain);makeRidge(scene,terrain)
 const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,hollow.solids)
 const items=scenery(scene,terrain.original,foliage.trees,solids)
 const pose=drawLand(scene,terrain,tex,foliage.trees,items)
 solids.push(...places.lamps(items,solids,halo))
 const species=plantWildBerries(scene,terrain.original,items,solids)
 for(let i=solids.length-1;i>=0;i--)if(solids[i].replaced)solids.splice(i,1)
 makeSpace(terrain,items,solids)
 const life=makeFieldLife(scene,terrain,items,halo),holiday=christmas(scene,terrain,foliage.trees,halo)
 const magicFx=magic(scene,terrain,items,halo),sound=audioSystem()
 let store=null
 if(!qa){try{store=window.localStorage}catch{}}
 const slots=!qa&&store?openSlots(store):null
 if(!qa)store=protect(slots?.raw||store)
 let contact
 const g=makePlay(terrain,items,solids,store,(name,data)=>{magicFx.notify(name,data);if(contact&&['step','land','splash'].includes(name))contact.add(name,data);else sound.trigger(name,data)})
 contact=contacts(scene,g,sound)
 g.slots=slots
 const understory=groundLife(scene,terrain,foliage.trees,items.concat(solids))
 const damp=wetSurfaces(scene)
 const rain=makeRain(scene,terrain,tex)
 const pool={mirrorVP:{value:new T.Matrix4()},mirrorMap:{value:null},mirrorPixel:{value:new T.Vector2()},mirrorOn:{value:0},planeY:{value:0}}
 const puddlePass=makeReflection(rain.root,pool,true)
 const indoors=new T.Scene(),house=makeHouse(indoors),insideKey=lightHouse(indoors,house)
 g.chapterCue=(type,n)=>{if(!g.mute)sound.trigger(type,n)}
 connectHouse(g,house,store,n=>sound.trigger(n))
 makeFarm(g,store,(p,restore)=>{
  if(restore)magicFx.notify('restore',p)
  else{magicFx.notify('find',new T.Vector3(p.x,p.y,p.z));sound.trigger('find')}
 })
 const lootArt=makeLootArt(scene,g,halo)
 const buildArt=makeBuildArt(scene,g,halo),pointer=placementPointer(g,camera,buildArt)
 const garden=makeGardenArt(scene,g,foliage,species)
 scene.add(hero.root)
 // A wall behind Totoro can push the lens into his coat. Fade in the last
 // metre and keep the shadow, so the player can still see the way out.
 const presence={value:1}
 hero.root.traverse(node=>{
  if(!node.isMesh)return
  node.material.onBeforeCompile=shader=>{
   shader.uniforms.presence=presence
   if(node.material.map){
    shader.uniforms.sunVector={value:sky.solar}
    shader.uniforms.sunTint={value:sky.sun.color}
    shader.fragmentShader='uniform vec3 sunVector,sunTint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     float facing=clamp(dot(normal,mat3(viewMatrix)*sunVector)+.66,.0,1.);
     vec3 coatLight=mat3(viewMatrix)*sunVector;
     float edge=pow(grazing,3.1);
     float back=pow(max(0.,dot(-normalize(vViewPosition),coatLight)),3.);
     float fiber=clamp(texture2D(map,vMapUv).g*2.8,0.,1.);
     float sheen=pow(max(0.,dot(normal,normalize(coatLight+normalize(vViewPosition)+vec3(.0001)))),6.);
     outgoingLight+=sunTint*(edge*(.071+.54*facing*facing+.27*back)*(.79+.41*fiber)
       +sheen*fiber*sqrt(max(diffuseColor.rgb,vec3(.0)))*.206);
     outgoingLight+=sunTint*sqrt(max(diffuseColor.rgb,vec3(.0)))*vec3(1.,.76,.49)*back*grazing*.28;
     #include <opaque_fragment>`)
   }
   shader.fragmentShader='uniform float presence;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(presence<1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>=presence)discard;
   `)
  }
 })
 items.forEach(e=>{if(e.felled)scene.remove(e.root)})
 const party=makeParty(scene,g,halo),breeze=makeBreeze(scene,terrain)
 makeJournal(g,store,party)
 const valley=makeValley(g,store)
 makeVillage(g)
 if(g.farm.movedBeds||g.farm.returnedPieces){
  g.message('Village lane cleared · '+(g.farm.movedBeds||0)+' plots moved · '+(g.farm.returnedPieces||0)+' items returned',7)
  g.farm.save()
 }
 makeValleyUI(g)
 const guests=valleyArt(scene,g,hero,halo,party,tex)
 const regions=regionalArt(scene,g,tex,halo)
 const fieldArt=g.village.extras.map(e=>e.art?.(scene,halo)).filter(Boolean)
 const satchel=makeSatchel(g,hero,presence)
 const glow=makeTaskGlow(renderer,g,party,magicFx,garden,hero)
 const ui=makeHud(hud,g),lens=makeLens(renderer,camera,sky,tex)
 g.walkPhoto=()=>{
  draw()
  const c=document.createElement('canvas'),w=stage.width,h=stage.height
  c.width=192;c.height=112
  const scale=Math.max(c.width/w,c.height/h)
  c.getContext('2d').drawImage(stage,(192-w*scale)/2,(112-h*scale)/2,w*scale,h*scale)
  return c.toDataURL('image/jpeg',.78)
 }
 g.treePhoto=()=>{
  simulate(0);draw()
  const link=document.createElement('a');link.download='Mosslight - Heart Tree.jpg'
  link.href=stage.toDataURL('image/jpeg',.96);link.click()
 }
 const photos=photoBook({g,scene,store,stage,draw,life,holiday,magic:magicFx,party,hero,camera})
 renderer.info.autoReset=false
 const postcards=homesteadCamera({g,stage,draw,hero,party,camera,qa,prepare:()=>guests.room(0,camera)})
 const runStore=qa?{flush:()=>true}:store
 const lantern=lanternGame(g,renderer,hero,halo,runStore,presence,sound)
 const mapsReady=()=>{painted=''}
 let completeQuality,request=0,resizePending=false
 function selectQuality(){
  const id=++request,quality=g.options.quality
  cancelMaps(scene)
  resizePending=true;g.preparingMaps=quality!==completeQuality
  g.selection={id,quality,intent:performance.now()}
  settings.qualityNote()
  requestAnimationFrame(()=>{if(g.selection.id===id)g.selection.feedback=performance.now()})
 }
 function applySize(){
  resizePending=false;resize(width,height)
 }
 let painted='',width=innerWidth,height=innerHeight
 const settings=makeSettings(g,store,k=>{
  if(k==='quality'||k==='reset')selectQuality()
  if(k==='fov'){camera.fov=resizeFov(camera.aspect);camera.updateProjectionMatrix()}
  painted=''
 },!!lens)
 completeQuality=g.options.quality
 if(qa)g.clock.auto=false
 else if(g.landmark==='village'&&g.village.s.claimed)g.village.enter()
 else if(g.landmark==='estate'&&g.village.s.estate.rank)g.village.estate.enter()
 daylight(g,0)
 const prints=makeGuidance(g,scene,indoors,foliage.lane)
 const resizeFov=aspect=>Math.min(83,g.options.fov+(g.inside?13:0))+clamp((1.25-aspect)*16,0,14)
 function resize(w=innerWidth,h=innerHeight){
  width=w=Math.max(1,w);height=h=Math.max(1,h)
  let dpi=qa?1:Math.min(devicePixelRatio||1,1.6,2310/Math.max(w,h)),f=presets[g.options.quality]
  renderer.setSize(Math.round(w*dpi*f),Math.round(h*dpi*f),false)
  hud.width=Math.round(w*dpi);hud.height=Math.round(h*dpi)
  camera.aspect=w/h;camera.fov=resizeFov(camera.aspect);camera.updateProjectionMatrix();painted=''
 }
 function simulate(dt,snap=false){
  if(g.panel)return
  // Subdivide slow frames for collision stability. A high-refresh display
  // still gets an actual movement and animation update on every frame.
  const substeps=Math.max(1,Math.ceil(dt*90))
  if(dt>0)for(let i=0;i<substeps;i++)g.tick(dt/substeps)
  daylight(g,dt)
  if(valley.zone&&valley.zone!=='village'){
   presence.value=1;guests.room(dt,camera);satchel.barber.update(g);sound.weather(g);return
  }
  const t=g.time,room=g.inside,world=room?indoors:scene
  if(hero.root.parent!==world){
   world.add(hero.root,...party.friends.map(q=>q.root))
   hero.root.scale.setScalar(room?.79:1)
   camera.fov=resizeFov(camera.aspect);camera.updateProjectionMatrix()
  }
  guests.wear()
  hero.root.position.copy(g.p);hero.root.rotation.y=g.heading
  if(g.swim)hero.root.position.y+=.049*Math.sin(t*4)
  g.vy=g.v.y;hero.update(dt,g);satchel.barber.update(g);pose.copy(g.p)
  follow(g,camera,dt,snap)
  presence.value=room?(g.home.first?0:clamp((g.arm-1.76)/.34,0,1)):clamp((g.arm-1.96)/1.35,0,1)
  sound.weather(g)
  if(room){
   insideKey.update(g);house.update(dt,g)
   party.local(dt,camera,true)
   return
  }
  calendar.value=g.options.season
  season.value=Number(calendar.value===0)
  leaves.visible=!!season.value
  air.update(g,dt)
  life.update(dt,g);holiday.update(g);understory(g)
  damp(g);rain.update(dt,g,camera)
  sky.update(t,g.p,camera,g.mode,g.cloud,g.sunPath)
  water.update(t,g.p,g.mode,g.options.quality==='anime'?sky.keyRay:sky.solar,g.cloud,g.options.season===2?0:g.rain,g.swim||g.grounded&&terrain.wet(g.p.x,g.p.z)&&terrain.deck(g.p.x,g.p.z)<-1)
  places.update(dt,t,g.mode,g.cloud);foliage.update(dt,t,g.p,g.options.quality)
  garden.update();lootArt.update();pointer.update()
  contact.update();regions.update()
  for(const update of fieldArt)update(dt,camera)
  hollow.update(dt,t);party.update(dt,camera);guests.update(dt,camera)
  const [a,b]=party.friends.map(f=>f.root.position)
  foliage.tracks.value.set(a.x,a.z,b.x,b.z)
  foliage.viewDepth.value=g.free?0:g.arm
  magicFx.update(dt,g);breeze.update(dt,g,camera)
 }
 const details=detailPass(),localLight=destinationLighting()
 const paint=makePainter([hero.root,...party.friends.map(q=>q.root)])
 // Prepare visible painted variants while the old maps are still live.
 // Use the actual HDR target, lights and fog. Do not reparent live nodes
 // or compile hidden interiors. Nothing is installed by the async callback.
 let warming
 function warmPaint(trace){
  if(warming===trace||trace.quality!=='anime'||!renderer.extensions.has('KHR_parallel_shader_compile'))return
  warming=trace
  setTimeout(()=>{
   if(g.mapTrace!==trace||trace.cancelled||trace.bound||lantern.active||renderer.getContext().isContextLost())return
   const world=valley.zone&&valley.zone!=='village'&&guests.current||(g.inside?indoors:scene)
   const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const visible=new T.Group()
   visible.traverse=visit=>world.traverseVisible(o=>{
    if(o.isMesh&&o.layers.test(camera.layers)&&(!o.frustumCulled||frustum.intersectsObject(o)))visit(o)
   })
   trace.warmStart=performance.now()
   if(world===scene)sky.paint(g.lightPhase)
   const target=renderer.getRenderTarget()
   try{
    if(lens)renderer.setRenderTarget(lens.target)
    paint(world,()=>{
     renderer.compileAsync(visible,camera,world).then(()=>{trace.warmEnd=performance.now()}).catch(()=>{trace.warmFailed=true})
    })
   }finally{renderer.setRenderTarget(target)}
  },125)
 }
 function draw(){
  renderer.info.reset()
  photos.update()
  const preparing=updateMaps(scene,g,qa&&!g.testLiveMaps?null:mapsReady)
  if(!!g.preparingMaps!==preparing){
   g.preparingMaps=preparing
   photos.progress()
   settings.qualityNote()
  }
  // Do not build interim shader/material variants for an obsolete preset.
  // The selected preference stays persisted while each draw uses the last
  // complete set. Restore it even if a graphics context is interrupted.
  const requested=g.options.quality
  if(preparing){warmPaint(g.mapTrace);g.options.quality=completeQuality}
  else{
   completeQuality=requested
   if(resizePending)applySize()
  }
  try{drawComplete()}finally{g.options.quality=requested}
  if(!preparing&&g.mapTrace?.bound&&!g.mapTrace.drawn)g.mapTrace.drawn=performance.now()
 }
 function drawComplete(){
  postcards.position(guests.current)
  const activeScene=valley.zone&&valley.zone!=='village'&&guests.current|| (g.inside?indoors:scene)
  const trace=g.mapTrace
  g.detailStats=details(activeScene,camera,g)
  if(trace?.bound&&!trace.drawn)trace.details=performance.now()
  illustration.value=Number(g.options.quality==='anime')
  if(illustration.value){
   if(activeScene===scene)sky.paint(g.lightPhase)
   paint(activeScene,()=>{
    if(trace?.bound&&!trace.drawn)trace.paint=performance.now()
    drawWorld()
   })
  }
  else drawWorld()
 }
 function drawWorld(){
  const profile=renderProfile(g),full=!!lens&&profile.glow>0
  if(valley.zone&&valley.zone!=='village'&&guests.current){
   const room=guests.current,light=localLight(room,g)
   const renderRoom=()=>full&&light?lens(room,stage.width,stage.height,g,light):renderer.render(room,camera)
   if(postcards.active)postcards.render(room,renderRoom)
   else renderRoom()
   ui.draw(camera);splash.hidden=true;return
  }
  const world=g.inside?indoors:scene
  const mirrors=full&&g.options.reflections
  if(g.panel)buildArt.ghost.visible=false
  prints.update()
  if(!g.inside){
   distant(renderer,sky.sun,g,foliage.trees)
   const visible=rain.root.visible
   rain.root.visible=false
   water.reflect(renderer,scene,camera,mirrors&&(!qa||!g.testNoReflection),profile)
   rain.root.visible=visible
   pool.mirrorOn.value=0
   if(mirrors&&visible&&g.wet>.019&&!g.swim&&(!qa||!g.testNoPools)){
    pool.planeY.value=rain.plane(g)
    puddlePass(renderer,scene,camera,profile)
   }
   rain.mirror(pool.mirrorMap.value,pool.mirrorVP.value,pool.mirrorOn.value)
  }
  prints.show()
  if(full)lens(world,stage.width,stage.height,g,g.inside?insideKey:sky)
  else renderer.render(world,camera)
  if(!valley.flight)glow.draw(camera,stage.width,stage.height)
  ui.draw(camera);splash.hidden=true
 }
 g.search();resize();simulate(.016,true);draw()
 stage.addEventListener('webglcontextlost',event=>{
  lantern.pause();cancelMaps(scene)
  g.options.quality=completeQuality;resizePending=false;g.preparingMaps=false
  settings.qualityNote()
  event.preventDefault()
  if(!g.panel){g.keys.clear();g.panel='help'}
  splash.textContent='The graphics device paused. Waiting for the browser to reconnect…';splash.hidden=false
 })
 stage.addEventListener('webglcontextrestored',()=>{distant.invalidate();resize();painted='';splash.hidden=true;if(lantern.active)lantern.draw()})
 if(qa)return {runStore,life,holiday,buildArt,pointer,lootArt,glow,garden,prints,settings,renderer,scene,indoors,rain,pool,house,g,camera,stage,hud,simulate,draw,resize,hero,terrain,ui,foliage,items,water,places,party,hollow}
 // The outgoing session must never overwrite newly imported plots or quests.
 // Flush after staging the last farm and story records. Mobile browsers
 // may suspend a hidden tab before another frame or pagehide is delivered.
 function saveSession(){
  if(g.loadingSave)return
  g.farm.save();valley.save()
  if(store.pending)store.flush()
 }
 window.addEventListener('pagehide',saveSession)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSession()})
 const keys=g.keys
 const captureView=scenePostcard(stage,draw,g)
 function interact(k){
  if(!g.panel&&!g.inside&&g.free&&k==='KeyO'){photos.snap();return}
  if(!g.panel&&k==='KeyP'&&!g.inside&&!valley.zone&&!valley.flight&&!g.farm.placing){
   if(g.free)photos.exit();else photos.enter()
   return
  }
  if(k==='KeyO'&&!g.panel)return captureView()
  g.press(k);if(g.panel&&document.pointerLockElement)document.exitPointerLock();painted=''
 }
 function grab(){
  if(stage.requestPointerLock&&!document.pointerLockElement)try{stage.requestPointerLock()?.catch(()=>g.message('Drag to look around'))}catch{}
 }
 window.addEventListener('resize',()=>resize())
 window.addEventListener('keydown',e=>{
  if(g.panel==='postcards'||lantern.active)return
  if(g.panel==='album'){
   if(e.code==='Escape'){e.preventDefault();photos.exit()}
   return
  }
  if(g.panel==='valley'){
   if(e.code==='KeyE'||e.code==='Escape'||e.code==='KeyU'||e.code.startsWith('Arrow')){
    e.preventDefault();if(!e.repeat)valley.press(e.code)
   }
   return
  }
  if(g.panel==='satchel'){
   if(e.code==='Escape'||e.code==='KeyE'||e.code.startsWith('Arrow')){
    e.preventDefault();if(!e.repeat)satchel.key(e.code)
   }
   return
  }
  if(g.panel==='settings'){
   if(e.code==='Escape'){e.preventDefault();settings.close()}
   return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Tab'].includes(e.code))e.preventDefault()
  if(e.code==='Escape')e.preventDefault()
  if(e.repeat)return
  sound.start()
  if(g.free&&!g.panel&&!g.inside){
   if(e.code==='Escape'){photos.exit();return}
   if(e.code==='KeyK'){photos.open();return}
   if(!['KeyO','KeyP','KeyA','KeyW','KeyS','KeyD','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
  }
  if(!g.panel&&e.code.startsWith('Arrow'))pointer.center()
  const code=g.options.bindings?.[e.code]||e.code
  if(!g.panel)keys.add(code)
  interact(code)
 })
 window.addEventListener('keyup',e=>keys.delete(g.options.bindings?.[e.code]||e.code))
 window.addEventListener('contextmenu',e=>e.preventDefault())
 let right=null,wheel=0
 function aimAt(e){
  if(document.pointerLockElement||ui.over(e.clientX,e.clientY)){pointer.center();return}
  const r=stage.getBoundingClientRect()
  pointer.aim((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 }
 window.addEventListener('wheel',e=>{
  if(valley.flight||valley.zone||g.panel||e.ctrlKey||e.metaKey||!e.deltaY)return
  e.preventDefault()
  if(e.shiftKey||g.free){
   g.zoom=clamp(g.zoom+e.deltaY*.0052,g.inside?3.2:4.6,g.inside?7.25:14.6);return
  }
  const d=e.deltaMode?e.deltaY*40:e.deltaY
  wheel=wheel*d<0?d:wheel+d
  if(Math.abs(wheel)>=32){
   aimAt(e);g.farm.scroll(wheel);wheel=0
  }
 },{passive:false})
 window.addEventListener('mousedown',e=>{
  if(g.panel==='settings'||g.panel==='valley'||g.panel==='satchel'||g.panel==='album')return
  sound.start()
  if(g.free&&!g.inside&&e.button!==2)return
  if(e.button===0&&!document.pointerLockElement&&ui.click(e.clientX,e.clientY)){painted='';return}
  if(g.panel||valley.zone&&valley.zone!=='village')return
  if(valley.flight||valley.zone==='village'){if(e.button===2)right={x:e.clientX,y:e.clientY,drag:false};return}
  aimAt(e)
  if(e.button===0){
   const b=pointer.hitPiece()
   if(b&&g.farm.recover(b))return
   keys.add('Mouse0');interact('Mouse0')
  }else if(e.button===2){
   if(!document.pointerLockElement&&ui.over(e.clientX,e.clientY))return
   right={x:e.clientX,y:e.clientY,drag:false}
  }else if(e.button===1){e.preventDefault();pointer.center();grab()}
 })
 window.addEventListener('mouseup',e=>{
  keys.delete('Mouse'+e.button)
  if(e.button!==2||!right)return
  const click=!right.drag&&Math.hypot(e.clientX-right.x,e.clientY-right.y)<6
  right=null
  if(!valley.zone&&!valley.flight&&!g.panel&&!g.free&&!g.inside){
   aimAt(e)
   if(click&&(document.pointerLockElement||!ui.over(e.clientX,e.clientY)))pointer.place()
  }
 })
 window.addEventListener('mousemove',e=>{
  if(g.panel||valley.zone&&valley.zone!=='village')return
  if(document.pointerLockElement){
   if(right&&Math.abs(e.movementX)+Math.abs(e.movementY)>2)right.drag=true
   pointer.center();g.look(e.movementX,e.movementY);return
  }
  if(right&&(e.buttons&2)){
   if(!right.drag&&Math.hypot(e.clientX-right.x,e.clientY-right.y)<6)return
   right.drag=true;pointer.center();g.look(e.movementX,e.movementY);return
  }
  aimAt(e)
 })
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement){keys.clear();if(!g.panel&&!g.free)settings.open();painted=''}})
 window.addEventListener('blur',()=>{right=null;keys.clear();if(!g.panel)settings.open();sound.volume(false);painted=''})
 let last=performance.now()
 function frame(now){
  if(renderer.getContext().isContextLost()){last=now;requestAnimationFrame(frame);return}
  const dt=clamp((now-last)*.001,0,.12);last=now
  if(g.panel&&document.pointerLockElement)document.exitPointerLock()
  if(lantern.frame(dt)){painted='';requestAnimationFrame(frame);return}
  const state=g.panel?[g.panel,g.focus,g.mute,g.marker,g.home.plan,g.journal.enabled,g.actionFocus].join('/'):''
  if(!state||painted!==state){
   sound.volume(!g.mute&&!g.panel,g.options.volume);simulate(dt);draw();painted=state
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
export async function loadLettering(){
 await Promise.allSettled(['700 22px Fraunces','700 16px Nunito'].map(s=>document.fonts.load(s)))
}
if(!__QA__)loadLettering().then(()=>boot())
