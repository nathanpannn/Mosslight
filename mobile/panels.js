import {actionsForMenu} from '../src/actions.js'
import {gate} from '../src/villageMap.js'
import {destinations, distance, lifts} from '../src/land.js'
import {home} from '../src/play.js'
import {drawFieldPins,fieldPins,pinTrail} from '../src/fieldPins.js'
import {atlas} from '../src/hud.js'

// The minimap and the large map share the same terrain artwork.
const art = new WeakMap()
export function valleyArt(g) {
  if (!art.has(g)) art.set(g, [])
  const season = g.options.season
  return art.get(g)[season] ??= atlas(g, season)
}

const drawings = {
  close: 'M6 6l12 12M6 18 18 6',
  next: 'M9 5l7 7-7 7',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  guide: 'M12 6Q7 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15',
  camera: 'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0',
  postcard: 'M2 7h5l2-3h6l2 3h5v13H2zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  fullscreen: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  actions: 'M7 11q1-8 5-8t5 8l-5 10zM2 7v4m-2-2h4m16 4v7m-3.5-3.5h7',
  move: 'M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3',
  look: 'M2 12Q12-3 22 12 12 27 2 12M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  jump: 'M2 7q6-4 10 1 4-5 10-1-1 9-10 9Q3 16 2 7M12 9v12M6 10l6 6 6-6',
  meadow: 'M3 20h18M12 20Q10 6 21 4 21 16 12 14M12 17Q1 17 2 8q9 0 10 9',
  check: 'M4 12l5 5L20 6',
  pin: 'M12 22S4 14 4 10a8 8 0 0 1 16 0q0 4-8 12M9 10a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  more: 'M4 12h.2M12 12h.2M20 12h.2',
  settings: 'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3M9 4v4m7 2v4m-1 2v4',
}
function icon(id) {
  return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id==='more'?4:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${drawings[id]}"/></svg>`
}

const button = (id, text, type='') => `<button type="button" class="${type}" data-do="${id}">${text}</button>`
const destinationsWithHome = [...destinations, home, gate]
const arrow = '<path d="M0 -11 8 8 0 5-8 8Z" fill="#fffbea" stroke="#123931" stroke-width="2.6" stroke-linejoin="round"/>'
const deg = g => g.aim * 180 / Math.PI

function actions(g) {
  const options = actionsForMenu(g)
  const body = options.map(({id,label}, i) =>
    button('action:'+id, `<span>${label}</span>${icon('next')}`, 'mp-row'+(i===g.actionFocus?' mp-active':''))).join('')
  return [
    'Actions', g.title, `<div class="mp-actions">${body}</div>`,
    button('camera', icon('camera')+'Center view') + button('guide', icon('guide')+'Field guide')
  ]
}

function journal(g) {
  const j=g.journal
  const chapters=j.chapters.map(([id,title,tip],i)=>{
    const done=j.marks.has(id), active=j.current?.[0]===id
    return `<li class="${done?'mp-done':active?'mp-current':''}"${active?' aria-current="step"':''}>
      <b class="mp-badge">${done?icon('check'):i+1}</b>
      <div><strong>${title}</strong><p>${tip}</p></div>
    </li>`
  }).join('')
  const hintLabel = g.farm.pin||j.override ? 'Follow chapter' : j.enabled ? 'Hide hints' : 'Show hints'
  return [
    'Quest journal', `${j.count} / ${j.chapters.length} chapters complete`,
    (g.inside?'':button('paths','Choose a path','mp-active'))+`<ol class="mp-steps">${chapters}</ol>`,
    button('hints', hintLabel) + button('close','Resume','mp-active')
  ]
}

function guide() {
  const screen=document.fullscreenEnabled?'<div class="mp-tools">'+button('fullscreen',icon('fullscreen')+(document.fullscreenElement?'Leave fullscreen':'Enter fullscreen'))+'</div>':''
  const hints = [
    ['move','Move & sprint','Drag the left stick in any direction. Hold it at the outer edge to run.'],
    ['look','Look & zoom','Swipe an empty patch of the scene to look around. Pinch with two fingers to zoom.'],
    ['jump','Jump & glide','Tap Jump outdoors to leap. Keep holding to glide on the way down.'],
    ['map','Woodland Village','Tap the map and choose Woodland Village. Follow the lanterns south from Sunbell Meadow, then tap Village → Tutorial inside the gate.'],
    ['guide','The Living Valley','Open Stories to track a friend, visit an encounter, give gifts or change outfits. Tap Visit nearby and Exit to leave a room.'],
    ['actions','Gather & grow','Hold Smash to chop a tree or break a berry bush. Walk over the drops. Step back from the stump and tap Replant to spend 1 spirit seed. Use Items for crafting, farm plots and the barber.'],
    ['guide','Shop & wardrobe','Open Items → Shop → How to buy accessories. Spend spirit seeds from crates and trees or one mountain acorn. Choose Try in Barber, then Save look.'],
    ['more','Place & recover','Equip a slot in Items. Tap the ground or a post, then Rotate or Place. Tap a placed item and choose Recover. Done hides the preview.'],
    ['jump','Flying','Steer with the stick. Hold Up or Down to change altitude. Tap Land to return or Cloud Orchard while riding Haku.'],
    ['actions','Interact','Tap the action beside your right thumb to talk, open doors or tag a Totoro. Hold to smash tougher objects.'],
    ['more','More actions','Tap Actions or the three dots for more choices. Indoors, tap View for first person.'],
    ['map','Find your way','Tap the quest card for your journal. Tap the minimap to pick a trail, travel or check the house plan.'],
    ['settings','Adjust controls','Tap the gear to pause, change look sensitivity or adjust graphics and sound.']
  ]
  const body=hints.map(([id,title,tip])=>
    `<li>${icon(id)}<div><strong>${title}</strong><p>${tip}</p></div></li>`).join('')
  return [
    'Field guide', 'Touch controls', `<ul class="mp-steps mp-guide">${body}</ul>
      <div class="mp-tools">${button('camera',icon('camera')+'Center view')}${button('postcard',icon('postcard')+'Save postcard')}</div>${screen}`,
    button('meadow',icon('meadow')+'Return to meadow') + button('close','Resume','mp-active')
  ]
}

function outdoor(g) {
  let pins='', rows=''
  destinationsWithHome.forEach((dest,i)=>{
    const awake=i===6 || (i===5 ? g.found : g.activated.has(i))
    const on=i===g.focus, n=i===6?0:i===7?7:i+1
    const cls=(awake?' mp-awake':'')+(on?' mp-focus':'')
    const badge=`<b class="mp-badge">${n}</b>`
    const name=dest.name
    const task=awake?'Travel':'Follow'
    const pos=`left:${50+dest.x/3.2}%;top:${50+dest.z/3.2}%`
    pins+=`<button type="button" class="mp-pin${cls}" data-do="go:${i}" style="${pos}" aria-label="${task} to ${name}">${badge}</button>`
    const detail=awake?'Travel':`${Math.round(distance(dest,g.p))} m`
    rows+=button('go:'+i,`${badge}<span>${name}</span><small>${detail}</small>`,'mp-row'+cls)
  })
  for(const {symbol,id,q,combined} of fieldPins(g,destinationsWithHome)){
    const title=combined?'Homestead ★':symbol==='H'?'Homestead':g.village.guardian.guide()?.target?'Current trail':q.name
    rows+=button('pin:'+id,`<b class="mp-badge">${symbol}</b><span>${title}</span><small>Follow</small>`,'mp-row')
  }
  const updrafts=lifts.map(l=>`<circle cx="${l.x}" cy="${l.z}" r="4.7" fill="#47c6d9" stroke="#fffbea" stroke-width="2"/>`).join('')
  return [
    'Map of the Vale', `${g.activated.size} / 5 spirits awake`,
    `<div class="mp-map">
      <div class="mp-figure">
        <div class="mp-chart"><canvas width="320" height="320"></canvas>
          <svg viewBox="-160 -160 320 320" aria-hidden="true">${updrafts}</svg>
          ${pins}
          <svg viewBox="-160 -160 320 320" aria-hidden="true"><g transform="translate(${g.p.x} ${g.p.z}) rotate(${deg(g)})">${arrow}</g></svg>
          <b class="mp-north">N</b>
        </div>
        <p>H · Homestead<br>★ · Current trail or event<br>Choose a place below to follow it.</p>
      </div>
      <div class="mp-places">${rows}</div>
    </div>`
  ]
}

function floorPlan(g) {
  const a=g.home, floor=a.plan, pin=a.game.clue>0?a.nearest():null
  const here=a.level===floor
  const rect=(x,z,w,d,color)=>`<rect x="${(x-w/2)*10}" y="${(z-d/2)*10}" width="${w*10}" height="${d*10}" fill="${color}"/>`
  let rooms='', labels='', walls=''
  for (const r of a.rooms) {
    if (r.level!==floor) continue
    const clue=r.name===pin?.room
    const color=clue?'#ffda79':a.visited.has(r.name)?'#c7e9cc':'#87a99a'
    rooms+=rect(r.x,r.z,r.w-.15,r.d-.15,color)
    const lines=r.name.length>10 ? r.name.split(' ') : [r.name]
    let y=r.x===0 && r.name!=='Entry Hall' ? -103 : r.z*10
    if(here && Math.abs(r.x-g.p.x)<r.w/2 && Math.abs(y-g.p.z*10)<16){
      y+=g.p.z*10>y?-20:20
    }
    lines.forEach((line,i)=>{
      labels+=`<text x="${r.x*10}" y="${y+5+(i-(lines.length-1)/2)*16}">${line}</text>`
    })
  }
  for(const b of a.blocks) if(b.level===floor && b.h>=4) walls+=rect(b.x,b.z,b.w,b.d,'#634b3c')
  for(let i=0;i<19;i++) walls+=rect(a.stairs.x,a.stairs.z1+.5*i,3.5,.32,'#a67b4c')
  const player=here?`<g transform="translate(${g.p.x*10} ${g.p.z*10}) rotate(${deg(g)})">${arrow}</g>`:''
  const hint=pin?`<p class="mp-clue">${icon('pin')} ${pin.level?'Upstairs':'Ground floor'} · ${pin.room}</p>`:''
  return [
    'Orchard House', `${a.visited.size} / ${a.rooms.length} rooms explored`,
    `<div class="mp-plan">
      <svg role="img" aria-label="${floor?'Upstairs':'Ground floor'} plan" viewBox="-187 -137 374 274" text-anchor="middle">
        ${rooms}${walls}<path d="M0 12V-55m-10 10L0-55l10 10" stroke="white" stroke-width="4" fill="none"/>${labels}${player}
      </svg>
      <div class="mp-key">
        <strong>${here?'You are here':'You are '+(a.level?'upstairs':'downstairs')}</strong>
        <p>${g.title}</p>
        <div><span>Visited</span><span>Unexplored</span></div>
        ${hint}
        ${a.game.state==='seek'?button('clue','Ask for a clue'):''}
      </div>
    </div>`,
    ['Ground floor','Upstairs'].map((name,i)=>button('floor:'+i,name,i===floor?'mp-active':'')).join('')
  ]
}

const renderers = {actions,journal,help:guide,map:g=>g.inside?floorPlan(g):outdoor(g)}

export function makePanels(g, press, refresh) {
  const el=document.createElement('div')
  el.id='ml-panels'
  el.hidden=true
  document.body.append(el)
  let previous=''
  function plot(canvas) {
    const p=canvas.getContext('2d')
    p.drawImage(valleyArt(g),0,0,canvas.width,canvas.height)
    const scale=(canvas.clientWidth||240)/320
    drawFieldPins(p,fieldPins(g,destinationsWithHome,scale),160,160,1,1/scale)
  }
  const mapSize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{
    for(const {target} of entries)if(el.contains(target)&&target.clientWidth)plot(target)
  })
  function sync() {
    const id=g.panel
    if(!Object.hasOwn(renderers,id)) {
      if(previous){ mapSize?.disconnect(); previous=''; el.hidden=true; el.replaceChildren(); delete el.dataset.panel }
      return
    }
    // Paused frames should not rebuild the DOM or interrupt a touch scroll.
    const key=id+':'+(id==='map'?(g.inside?'in'+g.home.plan:g.focus):id==='actions'?g.actionFocus:'')
    if(key===previous) return
    mapSize?.disconnect()
    const changing=el.dataset.panel!==id
    previous=key
    el.dataset.panel=id
    const [title,sub,content,footer]=renderers[id](g)
    el.innerHTML=`<section class="mp-card" role="dialog" aria-modal="true" aria-labelledby="mp-title">
      <header><div><h2 id="mp-title">${title}</h2><p>${sub}</p></div>
        <button type="button" data-do="close" class="mp-dismiss" aria-label="Close ${title}">${icon('close')}</button>
      </header>
      <div class="mp-scroll">${content}</div>
      ${footer?`<footer>${footer}</footer>`:''}
    </section>`
    el.hidden=false
    const canvas=el.querySelector('canvas')
    if(canvas){plot(canvas);mapSize?.observe(canvas)}
    const current=el.querySelector('.mp-current, .mp-actions .mp-active')
    if(current) {
      const scroller=el.querySelector('.mp-scroll')
      scroller.scrollTop=Math.max(0,current.offsetTop-(changing?12:scroller.clientHeight*.5))
    }
  }
  // Prevent compatibility mouse events from reaching the world beneath a sheet.
  for(const name of ['mousedown','mouseup','wheel']) el.addEventListener(name,e=>e.stopPropagation())
  el.addEventListener('click',e=>{
    const target=e.target.closest('button[data-do]')
    if(!target && e.target!==el)return
    const [kind,arg]=(target?.dataset.do||'close').split(':')
    if(kind==='fullscreen'){
      g.panel=''
      const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
      change.catch(()=>{g.message('Fullscreen unavailable in this browser');refresh()})
    }
    else if(kind==='paths'){g.panel='';sync();g.valley.open('paths');return}
    else if(kind==='action') g.action(arg)
    else if(kind==='go') g.select(arg==='6'?-1:Number(arg))
    else if(kind==='pin') pinTrail(g,arg)
    else if(kind==='floor') g.home.plan=Number(arg)
    else if(kind==='hints') press('Enter')
    else {
      g.keys.clear()
      g.panel=''
      const code={camera:'KeyC',guide:'KeyH',postcard:'KeyO',meadow:'KeyX',clue:'KeyQ'}[kind]
      if(kind==='meadow')g.journal.override=false
      if(code) press(code)
    }
    sync()
    refresh()
  })
  return {sync}
}
