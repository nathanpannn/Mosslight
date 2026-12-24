// Build one offline HTML file. Apply the mobile-only changes at bundle time
// so building the Windows or browser edition still uses the alpha sources.
import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {dirname,resolve,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {optimize} from './graphics.mjs'
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=file=>readFile(resolve(base,file),'utf8')
const sounds=await Promise.all(['vale','foley','rain'].map(f=>readFile(resolve(base,'assets/'+f+'.mp3'),'base64')))
const chapters={
 move:'Drag the left stick to walk. Swipe the scenery to look around.',
 smash:'Follow the paw prints to the crate. Tap Smash to gather seeds.',
 restore:'Step back and tap Regrow near the broken object.',
 orchard:'Cross the bridge east of the meadow. Tap Wake at the orchard stone.',
 meet:'Find Blue or White in the garden and tap Talk.',
 enter:'Walk to the front porch and tap Enter.',
 seek:'Tap Play to begin. Ask for a clue, then tap Tag near each Totoro.',
 dream:'Follow the trail to Dreaming Peak. Tap Rest beside the giant.',
 soar:'While resting with the giant, tap Soar to fly over the valley.',
 spirits:'Tap the minimap to find the sleeping spirits. Wake all five.'
}
function mobile(path,source){
 let s=optimize(path,source)
 function replace(from,to){
  if(typeof from==='string'?!s.includes(from):!from.test(s))throw Error('Check mobile integration in '+path+' for '+from)
  s=s.replace(from,to)
 }
 if(path==='src/main.js'){
  replace("from './hud.js'","from '../mobile/phone.js'")
  replace('const ui=makeHud(hud,g)','const ui=makeHud(hud,g,stage,interact,sound.start,()=>{painted=""})')
  replace('antialias:true','antialias:false')
  s="import {mobileStore} from '../mobile/phone.js'\nimport {detail,prepareDevice,attachQuality} from '../mobile/quality.js'\nimport {preferences} from './preferences.js'\n"+s
  // Read the saved tier before generating meshes and textures.
  replace(/ let store=null\s+if\(!qa\)\{try\{store=window.localStorage\}catch\{\}\}/,'')
  replace('const scene=new T.Scene()',[
   'let store=null; if(!qa){try{store=mobileStore(window.localStorage)}catch{}}',
   'prepareDevice(renderer)',
   "detail.set(preferences(store).options.quality==='ultra',false,1)",
   'const scene=new T.Scene()'
  ].join('\n'))
  replace('const settings=makeSettings','const quality=attachQuality(renderer,g,sky,insideKey,distant)\n const settings=makeSettings')
  replace("if(k==='quality'||k==='reset')resize(width,height)","if(k==='quality'||k==='reset'){resize(width,height);if(!g.inside)foliage.update(0,g.time,g.p)}")
  replace(/  let dpi=qa[\s\S]+?(?=  camera\.aspect=w\/h)/,"  quality.resize(w,h)\n  if(g.panel==='settings')settings.sync()\n")
  replace('const dt=clamp((now-last)','quality.frame(now);const dt=clamp((now-last)')
  replace(/ function grab\(\)[\s\S]+?(?= window.addEventListener\('resize')/,'')
  replace(/ window.addEventListener\('mousedown'[\s\S]+?(?= window.addEventListener\('blur')/,'')
  replace("window.addEventListener('blur',()=>{keys.clear();if(!g.panel)settings.open();sound.volume(false);painted=''})",
   "document.addEventListener('visibilitychange',()=>{quality.pause();if(document.hidden){keys.clear();if(!g.panel)settings.open();sound.volume(false)}painted=''})")
  replace('if(!state||painted!==state){','if(!document.hidden&&(!state||painted!==state)){')
  replace('if(!__QA__)boot()', 'if(!__QA__)requestAnimationFrame(()=>requestAnimationFrame(()=>boot()))')
  replace('g.keys.clear();g.panel=\'help\'',"g.keys.clear();ui.reset();if(!g.panel)g.panel='help'")
 }
 if(path==='src/hud.js'){
  replace('function atlas(g','export function atlas(g')
  replace('const step=2,','const step=1,')
 }
 if(path==='src/play.js'){
  replace("let dx=down('KeyD')-down('KeyA'),dz=down('KeyS')-down('KeyW')",
   "let dx=down('KeyD')-down('KeyA')+(g.stick?.x||0),dz=down('KeyS')-down('KeyW')+(g.stick?.z||0)")
  replace(/down\('ShiftLeft'\)\|\|down\('ShiftRight'\)/g,"g.stick?.sprint||down('ShiftLeft')||down('ShiftRight')")
  replace('M for your map','Tap the map to travel')
  replace('M then 6 to travel','Tap the map to travel')
 }
 if(path==='src/quest.js'){
  for(const [id,description] of Object.entries(chapters))
   replace(new RegExp("^(\\s*\\['"+id+"','[^']+',')[^']+('\\])","m"),'$1'+description+'$2')
  if(!s.includes("['meet','enter','seek']")||/\b(?:Press E|WASD)\b/.test(s.split('function tick(dt)')[0]))throw Error('Check mobile journal and returning players')
  replace('WASD   Explore the house','Use the stick to explore')
  replace('WASD   Walk    ·    Arrows   Look','Drag to walk, swipe to look')
  replace('WASD   Follow the footprints','Follow the paw prints')
  replace('E   Rest, then E to soar','Tap Rest, then Soar')
  replace('M   Find the remaining spirits','Open the map to find spirits')
  s=s.replaceAll("'E   ","'")
 }
 if(path==='src/home.js')replace('E   Hide and seek','Hide and seek')
 if(path==='src/preferences.js'){
  s="import {detail} from '../mobile/quality.js'\n"+s
  replace('high:1}', 'high:1,ultra:1}')
  replace("quality:'high'","get quality(){return detail.defaultQuality}")
 }
 if(path==='src/settings.js'){
  s="import {qualityLabel} from '../mobile/quality.js'\n"+s
  replace('Mouse and arrow key turn speed.','Adjust how fast the camera turns when you swipe.')
  replace("['performance','balanced','high']","['performance','balanced','high','ultra']")
  replace(/textContent=\{high:[^\n]*\[options.quality\]/,'textContent=qualityLabel(g,hdr)')
  replace('Choose Balanced or High to enable.','Choose Balanced, High or Ultra.')
  replace('g.settings={open,close,quality,weather,panel}', 'g.settings={open,close,quality,weather,panel,sync}')
  replace('Controls & sound','Controls')
 }
 return s
}
const compiled=await build({absWorkingDir:base,entryPoints:['src/main.js'],format:'iife',bundle:true,write:false,minify:true,target:'es2020',legalComments:'none',
 define:{__SOUNDS__:JSON.stringify(sounds),__QA__:'false'},
 plugins:[{name:'mobile',setup(b){
  b.onLoad({filter:/[\\/]src[\\/][^\\/]+\.js$/},async ({path})=>{
   const name=relative(base,path).split(sep).join('/')
   if(!name.startsWith('src/'))return
   return {contents:mobile(name,await read(path)),loader:'js'}
  })
 }}]})
const script=compiled.outputFiles[0].text.replaceAll('</script','<\\/script')
const css=(await Promise.all(['src/settings.css','mobile/phone.css','mobile/panels.css'].map(read))).join('\n')
const license=await read('node_modules/three/LICENSE')
const page=(await read('mobile/shell.html')).replace('<!--THREE-->',()=> '<!-- Three.js license\n'+license+' -->')
 .replace('/*styles*/',()=>css).replace('/*bundle*/',()=>script)
await mkdir(resolve(base,'mobile/out'),{recursive:true})
await mkdir(resolve(base,'docs'),{recursive:true})
await writeFile(resolve(base,'mobile/out/Mosslight-Mobile.html'),page)
await writeFile(resolve(base,'docs/index.html'),page)
console.log('Mosslight-Mobile.html',Buffer.byteLength(page),'bytes')
