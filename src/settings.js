import {defaults,preferences} from './preferences.js'
import {savePanel} from './savePanel.js'
import {clockLabel,selectTime,initCalendar,syncSeason,dateLabel} from './clock.js'

const groups=[
 ['Graphics',[
  ['quality','Graphics quality','Adjust detail and rendering resolution.',['performance','balanced','high','ultra','anime']],
  ['season','Season','Choose the season across the valley.',['autumn','summer','winter','spring']],
  ['autoSeasons','Calendar seasons','Change season every seven valley days. Turn off to keep your own choice.'],
  ['reflections','Live reflections','Reflect the valley in lakes and puddles.'],
  ['fov','Field of view','A wider view shows more of the landscape.',[45,76,'°']]
 ]],
 ['Controls & sound',[
  ['sensitivity','Look sensitivity','Mouse and arrow key turn speed.',[20,240,'%']],
  ['invert','Invert vertical look','Reverse up and down camera movement.'],
  ['shake','Camera shake','Camera movement when breaking objects.'],
  ['volume','Master volume','Music, ambience and sound effects.',[0,100,'%']],
  ['ambience','Ambience','Rain, wind and wildlife.',[0,100,'%']],
  ['effects','Effects','Footsteps and action sounds.',[0,100,'%']],
  ['soundtrack','Soundtrack','Choose your background music.',['mix','piano','waltz','seasons']],
  ['music','Music volume','Set to zero to keep only the sounds of the valley.',[0,100,'%']],
  ['mute','Mute sound','Silence all game audio.']
 ]],
 ['Adventure',[
  ['footprints','Guiding footprints','Show a path to the current objective.'],
  ['hintsRun','Lantern Run hints','External prompts only. Drills keep guidance.',['first minute','always','off']],
  ['textSize','Menu text','Scale reading text in menus.',['100%','125%','150%']],
  ['hints','Quest hints','Show the current chapter and next step.'],
  ['weather','Weather','Automatic weather changes as you play.',['auto','rain','clear']],
  ['mode','Time of day','Choose the light across the valley.',['morning','dusk','night','auto']]
 ]],
 ['Saves',[]]
]
const symbols=[
 '<path d="M3 18 10 6l4 7 2-3 5 8Z"/><circle cx="17.5" cy="5" r="2"/>',
 '<path d="M7 6h10c3 0 4 7 4 10s-2 4-5 0l-1-1H9l-1 1c-3 4-5 3-5 0s1-10 4-10ZM8 9v4m-2-2h4m5 1h.1M17 10h.1"/>',
 '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
 '<path d="M4 9v11h16V9M3 4h18v5H3zM9 13h6"/>'
]
function icon(i){return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+symbols[i]+'</svg>'}
function row([k,title,tip,values]){
 const note='<div><label id="title-'+k+'" for="opt-'+k+'">'+title+'</label><p id="note-'+k+'">'+tip+'</p></div>'
 const input='<input id="opt-'+k+'" aria-labelledby="title-'+k+'" aria-describedby="note-'+k+'" name="'+k+'"'
 let form=input+' type="checkbox" role="switch">'
 if(values&&typeof values[0]==='number'){
  form='<div class="slider">'+input+' type="range" min="'+values[0]+'" max="'+values[1]+'"><output for="opt-'+k+'"></output></div>'
 }else if(values){
  form='<div class="pills" role="group" aria-labelledby="title-'+k+'">'+values.map((v,i)=>'<label>'+input.replace('opt-'+k,'opt-'+k+(i||'')).replace(' aria-labelledby="title-'+k+'"','')+' type="radio" value="'+(k==='quality'?v:i)+'"><span>'+v[0].toUpperCase()+v.slice(1)+'</span></label>').join('')+'</div>'
 }
 return '<div class="pref" data-key="'+k+'">'+note+form+'</div>'
}

export function makeSettings(g,store,apply,hdr){
 const {options,save}=preferences(store)
 g.options=options;g.weather=options.weather;g.persistOptions=save;initCalendar(g)
 const panel=document.createElement('dialog')
 panel.id='settings';panel.setAttribute('aria-labelledby','settings-title')
 panel.innerHTML=`
  <div class="settings-head">
   <div><span class="kicker">Mosslight &nbsp; / &nbsp; Paused</span><h2 id="settings-title">Settings</h2></div>
   <button type="button" class="minigames">${icon(1)}Minigames</button>
   <button type="button" class="close" aria-label="Close settings">×</button>
  </div>
  <nav aria-label="Settings sections">${groups.map(([t],i)=>'<button type="button" data-section="'+i+'">'+icon(i)+t+'</button>').join('')}</nav>
  <div class="options">${groups.map(([title,rows],i)=>'<section aria-label="'+title+'" data-section="'+i+'">'+rows.map(row).join('')+'</section>').join('')}</div>
  <footer><button type="button" class="reset">Reset section</button><span class="saved" role="status"></span><button type="button" class="done">Done</button></footer>`
 document.body.append(panel)
 const elem=q=>panel.querySelector(q)
 const bindings=document.createElement('div')
 elem('section[data-section="1"]').append(bindings)
 function keys(){
  bindings.innerHTML='<h3>Keyboard · select an action, then press a letter</h3>'
  for(const [code,label] of Object.entries({KeyW:'Forward',KeyS:'Back',KeyA:'Left',KeyD:'Right',KeyU:'Journal',KeyE:'Interact',KeyP:'Photo',KeyM:'Map'})){
   const map=options.bindings||{},key=Object.keys(map).find(k=>map[k]===code)||code
   const button=document.createElement('button')
   button.type='button';button.textContent=label+' · '+key.slice(3)
   button.onclick=()=>{
    button.textContent='Press A–Z'
    button.onkeydown=e=>{
     if(!/^Key[A-Z]$/.test(e.code)||e.ctrlKey||e.metaKey||e.altKey)return
     e.preventDefault();e.stopPropagation()
     const other=map[e.code]||e.code
     if(key!==e.code&&confirm('Swap '+key.slice(3)+' and '+e.code.slice(3)+' for all valley actions?')){
      options.bindings={...map,[e.code]:code,[key]:other};persist()
     }
     keys()
    }
    button.onblur=()=>{button.onkeydown=null;button.textContent=label+' · '+key.slice(3)}
   }
   bindings.append(button)
  }
 }
 keys()
 const resetSave=savePanel(elem('section[aria-label=Saves]'),g,store)
 let tab=0
 function select(i){
  tab=i
  const saves=groups[i][0]==='Saves'
  resetSave(saves)
  elem('.reset').hidden=saves
  elem('.saved').hidden=saves
  panel.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  panel.querySelectorAll('section').forEach((b,j)=>b.hidden=j!==i)
  elem('.options').scrollTop=0
 }
 function qualityNote(){
  if(g.preparingMaps){
   elem('#note-quality').textContent='Preparing '+options.quality[0].toUpperCase()+options.quality.slice(1)+'… You can keep playing.'
   return
  }
  elem('#note-quality').textContent={ultra:hdr?'Extended ground detail, finer bloom and reflections.':'Extended ground detail. HDR unavailable.',anime:hdr?'Painted skies, soft cel shading and fine outlines.':'Painted colours and soft shading without HDR.',high:'Full resolution, fine shadows and volumetric light.',balanced:'84% resolution with cinematic lighting.',performance:'67% resolution and simpler lighting.'}[options.quality]
 }
 function scaleText(){document.body.dataset.reading=String(options.textSize)}
 scaleText()
 function sync(){
  scaleText()
  const current={...options,hints:g.journal.enabled,mute:g.mute,mode:g.clock.auto?3:g.mode,weather:g.weather}
  elem('#note-soundtrack').textContent=['Piano, seasonal music and waltz in turn.','Orchard at Dawn · piano and woodwinds.','Lantern Waltz · strings and piano.','A different theme for each season.'][options.soundtrack]
  elem('#note-mode').textContent=g.clock.auto?'Valley time '+clockLabel(g)+' · A day lasts 24 minutes of play.':'Fixed light · '+dateLabel(g)+' · '+clockLabel(g)
  panel.querySelectorAll('input[name]').forEach(el=>{
   const v=current[el.name]
   if(el.type==='radio')el.checked=String(v)===el.value
   else if(el.type==='range'){
    el.value=v;el.nextElementSibling.value=v+(el.name==='fov'?'°':'%')
    el.style.setProperty('--level',100*(v-el.min)/(el.max-el.min)+'%')
   }else el.checked=v
  })
  const reflect=elem('#opt-reflections')
  elem('#note-season').textContent=['Amber trees and drifting maple leaves.','Lush meadows and sunlit pollen.','Snowy paths and frosted treetops.','Pink blossoms and floating petals.'][options.season]
  elem('#opt-weather1+span').textContent=options.season===2?'Snow':'Rain'
  reflect.disabled=!hdr||options.quality==='performance'
  if(reflect.disabled)reflect.checked=false
  elem('#note-reflections').textContent=!hdr?'Unavailable on this graphics device.':reflect.disabled?'Choose Balanced, High, Ultra or Anime.':'Reflect the valley in lakes and puddles.'
  qualityNote()
 }
 function persist(){
  const ok=save()
  elem('.saved').textContent=store?.flush?(store.flush()?'Changes saved':'Check Saves'):ok?'Changes saved':'For this session'
 }
 function change(k,v){
  if(k==='hints'){if(v!==g.journal.enabled)g.journal.toggle()}
  else if(k==='mode'){selectTime(g,v);g.save()}
  else if(k==='mute'){g.mute=v;g.save()}
  else if(Object.hasOwn(defaults,k)){
   options[k]=v
   if(k==='season')options.autoSeasons=false
   if(k==='autoSeasons')syncSeason(g)
   if(k==='weather'){g.weather=v;g.weatherTime=0}
   if(k==='volume'&&v&&g.mute){g.mute=false;g.save()}
  }
 }
 function open(saves=false){
  if(panel.open)return
  g.keys.clear();g.panel='settings'
  if(document.pointerLockElement)document.exitPointerLock()
  if(saves==='season')tab=0
  if(saves===true)tab=groups.findIndex(([name])=>name==='Saves')
  select(tab);sync()
  elem('.saved').textContent=store?.warning?'Check Saves':'Changes save automatically'
  panel.showModal();if(saves==='season'){const s=elem('[name=season]:checked');s.focus();s.closest('.pref').scrollIntoView({block:'center'});return}elem('nav button[aria-pressed=true]').focus({preventScroll:true})
 }
 function close(){
  if(g.panel!=='settings'||g.loadingSave)return
  resetSave(false)
  g.keys.clear();g.panel='';panel.close();apply('close')
 }
 panel.addEventListener('cancel',ev=>{ev.preventDefault();close()})
 panel.addEventListener('input',ev=>{
  const el=ev.target
  if(el.tagName!=='INPUT'||!el.name)return
  change(el.name,el.type==='checkbox'?el.checked:el.name==='quality'?el.value:Number(el.value))
  sync();persist();apply(el.name)
 })
 panel.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>select(i))
 elem('.minigames').onclick=()=>{
  if(g.loadingSave)return
  close();g.lantern.open()
 }
 elem('.done').onclick=elem('.close').onclick=close
 elem('.reset').onclick=()=>{
  if(tab===1){delete options.bindings;keys()}
  for(const [k] of groups[tab][1])change(k,defaults[k]??{mode:3,mute:false,hints:true}[k])
  sync();persist();apply('reset')
 }
 let preferred=options.quality==='performance'?'high':options.quality
 function quality(){
  if(options.quality!=='performance')preferred=options.quality
  options.quality=options.quality==='performance'?preferred:'performance'
  persist();apply('quality')
  g.message({ultra:'Ultra quality',anime:'Anime · Painted landscapes',high:'High quality',balanced:'Balanced quality',performance:'Performance mode'}[options.quality])
 }
 function weather(){options.weather=g.weather;save()}
 if(store?.attach){
  const warning=document.createElement('button')
  warning.id='save-warning';warning.hidden=true;warning.setAttribute('role','alert')
  warning.onclick=()=>{if(!g.panel)open(true)}
  document.body.append(warning)
  g.autosave=store
  store.attach(g,()=>{
   warning.hidden=!store.warning
   warning.textContent=store.warning?'Save issue · Open Saves':''
   if(g.album&&store.warning)g.album.persisted=false
   if(panel.open&&!elem('.save-panel').hidden&&!elem('.save-choices').hidden)resetSave(true)
  })
 }
 return g.settings={open,close,quality,weather,panel,qualityNote}
}
