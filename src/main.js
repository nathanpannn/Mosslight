import * as T from 'three'
import {makeTerrain,drawLand,shrineSolids,sleeperSolids,clamp} from './land.js'
import {woods,fallenLeaves} from './woods.js'
import {horizon} from './distance.js'
import {makeSky,noiseTex,haloTexture} from './sky.js'
import {makeFoliage} from './foliage.js'
import {makeTotoro} from './totoro.js'
import {makePlaces} from './places.js'
import {makeWater} from './water.js'
import {scenery,magic} from './magic.js'
import {makePlay,follow} from './play.js'
import {audioSystem} from './audio.js'
import {makeParty} from './party.js'
import {makeBreeze} from './breeze.js'
import {makeRidge} from './ridge.js'
import {makeHollow} from './hollow.js'
import {makeLens} from './light.js'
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
import {makeHud} from './hud.js'
const stage=document.querySelector('#world'),hud=document.querySelector('#hud'),splash=document.querySelector('#splash')
export function boot(qa=false){
 const renderer=new T.WebGLRenderer({canvas:stage,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:qa})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.067,708)
 const distant=horizon(scene)
 const season=scene.userData.autumn={value:1}
 const terrain=makeTerrain(),tex=noiseTex(),pose=drawLand(scene,terrain,tex),halo=haloTexture()
 woods(scene,terrain);const leaves=fallenLeaves(scene,terrain)
 const sky=makeSky(scene,tex),places=makePlaces(scene,terrain),water=makeWater(scene,terrain,tex)
 const foliage=makeFoliage(scene,terrain),hero=makeTotoro()
 const hollow=makeHollow(scene,terrain);makeRidge(scene,terrain)
 const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,hollow.solids)
 const items=scenery(scene,terrain,foliage.trees,solids)
 solids.push(...places.lamps(items,solids,halo))
 const magicFx=magic(scene,terrain,items,halo),sound=audioSystem()
 let store=null
 if(!qa){try{store=window.localStorage}catch{}}
 const g=makePlay(terrain,items,solids,store,(name,data)=>{magicFx.notify(name,data);sound.trigger(name,data)})
 const damp=wetSurfaces(scene)
 const rain=makeRain(scene,terrain,tex)
 const pool={mirrorVP:{value:new T.Matrix4()},mirrorMap:{value:null},mirrorPixel:{value:new T.Vector2()},mirrorOn:{value:0},planeY:{value:0}}
 const puddlePass=makeReflection(rain.root,pool,true)
 const indoors=new T.Scene(),house=makeHouse(indoors),insideKey=lightHouse(indoors,house)
 connectHouse(g,house,store,n=>sound.trigger(n))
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
     outgoingLight+=sunTint*pow(grazing,2.1)*(.073+.54*facing*facing);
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
 const ui=makeHud(hud,g),lens=makeLens(renderer,camera,sky,tex)
 renderer.info.autoReset=false
 let painted='',width=innerWidth,height=innerHeight
 const settings=makeSettings(g,store,k=>{
  if(k==='quality'||k==='reset')resize(width,height)
  if(k==='fov'){camera.fov=resizeFov(camera.aspect);camera.updateProjectionMatrix()}
  painted=''
 },!!lens)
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
  const t=g.time,room=g.inside,world=room?indoors:scene
  if(hero.root.parent!==world){
   world.add(hero.root,...party.friends.map(q=>q.root))
   hero.root.scale.setScalar(room?.79:1)
   camera.fov=resizeFov(camera.aspect);camera.updateProjectionMatrix()
  }
  hero.root.position.copy(g.p);hero.root.rotation.y=g.heading
  if(g.swim)hero.root.position.y+=.049*Math.sin(t*4)
  g.vy=g.v.y;hero.update(dt,g);pose.copy(g.p)
  follow(g,camera,dt,snap)
  presence.value=room?(g.home.first?0:clamp((g.arm-1.76)/.34,0,1)):clamp((g.arm-1.96)/1.35,0,1)
  sound.weather(g)
  if(room){
   insideKey.update(g);house.update(dt,g)
   party.local(dt,camera,true)
   return
  }
  season.value=1-g.options.season
  leaves.visible=!!season.value
  damp(g);rain.update(dt,g,camera)
  sky.update(t,g.p,camera,g.mode,g.cloud);water.update(t,g.p,g.mode,sky.solar);places.update(dt,t);foliage.update(dt,t,g.p)
  hollow.update(dt,t);party.update(dt,camera)
  const [a,b]=party.friends.map(f=>f.root.position)
  foliage.tracks.value.set(a.x,a.z,b.x,b.z)
  foliage.viewDepth.value=g.arm
  magicFx.update(dt,g);breeze.update(dt,g,camera)
 }
 function draw(){
  renderer.info.reset()
  const world=g.inside?indoors:scene
  const full=!!lens&&g.options.quality!=='performance'
  const mirrors=full&&g.options.reflections
  prints.update()
  if(!g.inside){
   distant(renderer,sky.sun,g,foliage.trees)
   const visible=rain.root.visible
   rain.root.visible=false
   water.reflect(renderer,scene,camera,mirrors&&(!qa||!g.testNoReflection))
   rain.root.visible=visible
   pool.mirrorOn.value=0
   if(mirrors&&visible&&g.wet>.019&&!g.swim&&(!qa||!g.testNoPools)){
    pool.planeY.value=rain.plane(g)
    puddlePass(renderer,scene,camera)
   }
   rain.mirror(pool.mirrorMap.value,pool.mirrorVP.value,pool.mirrorOn.value)
  }
  prints.show()
  if(full)lens(world,stage.width,stage.height,g,g.inside?insideKey:sky)
  else renderer.render(world,camera)
  ui.draw(camera);splash.hidden=true
 }
 g.search();resize();simulate(.016,true);draw()
 stage.addEventListener('webglcontextlost',event=>{
  event.preventDefault();g.keys.clear();g.panel='help'
  splash.textContent='The graphics device paused. Waiting for the browser to reconnect…';splash.hidden=false
 })
 stage.addEventListener('webglcontextrestored',()=>{distant.invalidate();resize();painted=''})
 if(qa)return {prints,settings,renderer,scene,indoors,rain,pool,house,g,camera,stage,hud,simulate,draw,resize,hero,terrain,ui,foliage,items,water,places,party,hollow}
 const keys=g.keys
 function interact(k){
  if(k==='KeyO'&&!g.panel){
   draw()
   const a=document.createElement('a')
   a.download='Mosslight - '+g.title+'.jpg';a.href=stage.toDataURL('image/jpeg',.96);a.click()
   g.message('Postcard captured');return
  }
  g.press(k);if(g.panel&&document.pointerLockElement)document.exitPointerLock();painted=''
 }
 function grab(){
  if(stage.requestPointerLock&&!document.pointerLockElement)try{stage.requestPointerLock()?.catch(()=>g.message('Drag to look around'))}catch{}
 }
 window.addEventListener('resize',()=>resize())
 // Some virtual keyboards send the key name without a physical scan code.
 // Keep physical bindings on all layouts when a code is available.
 function keyCode(e){
  if(e.code&&e.code!=='Unidentified')return e.code
  if(/^[a-z]$/i.test(e.key))return 'Key'+e.key.toUpperCase()
  if(/^[0-9]$/.test(e.key))return 'Digit'+e.key
  if(e.key===' ')return 'Space'
  if(e.key==='Shift')return e.location===2?'ShiftRight':'ShiftLeft'
  return e.key
 }
 window.addEventListener('keydown',e=>{
  const code=keyCode(e)
  if(g.panel==='settings'){
   if(code==='Escape'){e.preventDefault();settings.close()}
   return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Tab','Escape'].includes(code))e.preventDefault()
  if(e.repeat)return
  sound.start()
  if(!g.panel)keys.add(code)
  interact(code)
 })
 window.addEventListener('keyup',e=>keys.delete(keyCode(e)))
 window.addEventListener('contextmenu',e=>e.preventDefault())
 window.addEventListener('wheel',e=>{if(!g.panel)g.zoom=clamp(g.zoom+e.deltaY*.0052,g.inside?3.2:4.6,g.inside?7.25:14.6)},{passive:true})
 window.addEventListener('mousedown',e=>{
  if(g.panel==='settings')return
  sound.start()
  if(e.button===0&&!document.pointerLockElement&&ui.click(e.clientX,e.clientY)){painted='';return}
  if(g.panel)return
  if(e.button===0){keys.add('Mouse0');interact('Mouse0');grab()}
  if(e.button===2)grab()
 })
 window.addEventListener('mouseup',e=>keys.delete('Mouse'+e.button))
 window.addEventListener('mousemove',e=>{if(document.pointerLockElement||e.buttons!==0)g.look(e.movementX,e.movementY)})
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement){keys.clear();if(!g.panel)settings.open();painted=''}})
 window.addEventListener('blur',()=>{keys.clear();if(!g.panel)settings.open();sound.volume(false);painted=''})
 let last=performance.now()
 function frame(now){
  if(renderer.getContext().isContextLost()){last=now;requestAnimationFrame(frame);return}
  const dt=clamp((now-last)*.001,0,.12);last=now
  if(g.panel&&document.pointerLockElement)document.exitPointerLock()
  const state=g.panel?[g.panel,g.focus,g.mute,g.marker,g.home.plan,g.journal.enabled,g.actionFocus].join('/'):''
  if(!state||painted!==state){
   sound.volume(!g.mute&&!g.panel,g.options.volume);simulate(dt);draw();painted=state
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
if(!__QA__)boot()
