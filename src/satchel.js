import {styles,swatches,crops,maxBeds,fenceCost} from './farm.js'
import {makeBarber} from './barber.js'
import {tailorMenu} from './tailorMenu.js'
import {saveWardrobe} from './tailor.js'
import {distance} from './land.js'

import {stampsForBag,counts,titles} from './slots.js'
const button=(id,label,selected=false)=>`<button type="button" data-run="${id}" class="${selected?'active':''}">${label}</button>`
const tabs={bag:'Inventory',craft:'Crafting',garden:'Farm plots',barber:'Barber',shop:'Shop'}

export function makeSatchel(g,hero,presence){
 const f=g.farm,tailor=tailorMenu(g),barber=makeBarber(hero,presence,g),dialog=document.createElement('dialog')
 dialog.id='satchel';dialog.setAttribute('aria-label','Inventory, farm plots, barber and Acorn Shop')
 document.body.append(dialog);barber.apply(f.style,g.wardrobe.equipped)
 let tab,draft,turn=0,selected=0,made=false
 const icons=stampsForBag()
 const picture=i=>`<img src="${icons[i].url}" alt="" draggable="false">`
 function inventory(){
  const values=counts(g),i=selected,c=i%3,chosen=f.chosen===c
  const hint=i===0?'Spend 1 spirit seed to replant a stump. Buy accessories at the Acorn Shop, call the wind for 5 seeds, or right-click to place a glowing acorn.':
   i===1?'Hold left-click to chop a tree. Craft 4 wood into 4 fence sections, or right-click to place a log pile.':
   i===2?'Right-click open ground to place one fence section. Aim at a post to join it. A gold ring marks the join. Press Z to rotate.':
   i<6?'Left-click a berry bush, then pick up the seed pouch. Right-click an empty plot to plant.':
   'Right-click to set down a fruit basket. Left-click the basket to pick it back up.'
  const actions=i===0?button('shop','Acorn Shop',true):i===1?button('wood','Find tree')+button('craft','Crafting',true):
   i===2?button('craft','Crafting')+button('new','New plot',true):
   i<6?button('bush'+c,'Find bush')+button('seed'+c,chosen?'Selected':'Use seeds',true):
   button('slot'+(i-3),'View seeds')+button('garden','Farm plots',true)
  return `<div class="bagGrid"><div class="slotGrid">${titles.map((name,n)=>`
   <button class="packSlot ${n===i?'viewing':''}" data-run="slot${n}" aria-pressed="${n===i}" aria-label="${name}, ${values[n]}">
   <span class="tile">${picture(n)}<b>${values[n]}</b></span><span>${name}</span></button>`).join('')}</div>
   <section class="itemView">${picture(i)}<h2>${titles[i]}</h2><strong>In inventory · ${values[i]}</strong><p>${hint}</p>
   <div class="links">${actions}${i===3||i===4||i===5?'':button('equip','Equip')}</div></section></div>
   <div class="row bottom"><span>Planting · <strong>${crops[f.chosen].name}</strong></span>${button('new','+ New plot')}</div>`
 }
 function crafting(){
  const can=f.wood>=fenceCost
  return `<div class="row"><h2>Cedar fences</h2><span>Owned · <strong>${f.fences}</strong></span></div>
   <div class="workbench">
    <div><div class="recipe">${Array.from({length:fenceCost},(_,i)=>`<span class="tile ${i>=f.wood?'missing':''}">${picture(1)}</span>`).join('')}</div>
     <strong>${f.wood} / ${fenceCost} wood</strong></div>
    <span class="recipeArrow" aria-hidden="true">→</span>
    <div><div class="tile result">${picture(2)}</div><strong>4 sections</strong></div>
   </div>
   <p role="status">${made?'Four fence sections are ready in slot 3.':can?'You have enough wood for four fence sections.':'Gather '+(fenceCost-f.wood)+' more wood. Hold left-click on a tree and walk up to the logs.'}
   Select slot 3. Right-click to place one section on open ground. Aim at an end post to snap. Z rotates the preview. Left-click a placed piece to reclaim it.</p>
   <div class="links">${button('wood','Find tree')}<button data-run="make" class="active" ${can?'':'disabled'}>Craft 4 fences</button>${button('done',made?'Back to valley':'Close')}</div>`
 }
 function garden(){
  return `<div class="row"><h2>Your plots · ${f.beds.length} / ${maxBeds}</h2>${button('new','+ New plot',true)}</div>
   <p>Choose open grass and press E to place your plot. Plant with E or right-click with seeds selected. Place individual fences on open ground using slot 3. Water or rain doubles growth.</p>
   ${f.beds.map((b,i)=>`<div class="plotRow">
    <span><strong>Plot ${i+1}</strong> · ${f.status(b)}<br><em>${b.fenced?'Original fence':'Garden bed'}${b.water?' · Watered':''}${g.inside?'':' · '+Math.round(distance(g.p,b))+' m'}</em></span>
    ${button('plot'+i,'Track plot')}</div>`).join('')}
   ${!f.beds.length?'<div class="empty">Your first plot is free. Bring a berry seed to get started.</div>':''}
   <div class="row bottom">${!g.journal.marks.has('farm')?button('lesson',f.later?'Resume garden lesson':'Save garden lesson for later'):''}
    ${f.pin?button('clear','Stop tracking'):''}</div>`
 }
 function studio(){
  const parts=['Fur','Hair','Accessory','Look']
  return tailor.barberPane(`${[3,0,1,2].map(i=>`<fieldset><legend>${parts[i]} ${i===0?' · '+styles[i][draft[i]]:''}</legend>
   <div class="choice ${i===0?'swatches':''}">${styles[i].map((s,j)=>i===0?
    `<button data-run="pick-${i}-${j}" class="${draft[i]===j?'active':''}" aria-label="${s}" title="${s}" style="--fur:${swatches[j]}"></button>`
    :button('pick-'+i+'-'+j,s,draft[i]===j)).join('')}</div></fieldset>`).join('')}
   `)
 }
 function render(focus=tab){
  const scroll=focus in tabs?0:dialog.querySelector('main')?.scrollTop||0
  dialog.innerHTML=`<header><nav>${Object.keys(tabs).map(k=>button(k,tabs[k],tab===k)).join('')}</nav>
   <button data-run="close" aria-label="Close without saving look">×</button></header>
   <main>${tab==='bag'?inventory():tab==='craft'?crafting():tab==='garden'?garden():tab==='shop'?tailor.shop():studio()}</main>
   <footer>Tab or arrows to browse &nbsp; · &nbsp; E to choose &nbsp; · &nbsp; Esc to close</footer>`
  if(tab==='barber'||tab==='shop')dialog.querySelector('#portrait').append(barber.show(draft,turn,tailor.preview(tab==='shop')))
  const target=dialog.querySelector('[data-run="'+focus+'"]')
  dialog.querySelector('main').scrollTop=scroll
  target?.focus({preventScroll:true})
  if(target?.closest('main'))target.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function open(id='bag',index=f.slot){
  if(g.panel||f.placing)return
  g.panel='satchel';g.keys.clear()
  if(document.pointerLockElement)document.exitPointerLock()
  tailor.reset();draft=[...f.style];tab=id;turn=0;selected=index;made=false
  dialog.showModal();render(id==='craft'&&f.wood>=fenceCost?'make':id)
 }
 function close(){
  dialog.close();g.keys.clear();g.panel=''
 }
 function pin(q){
  close()
  if(!q){g.message('None available yet. Try again after regrowth.');return}
  f.pin=q;g.journal.override=false
  g.message(g.inside?'Step outside to follow your marker':'Tracking   ·   K then E to return to the quest')
 }
 function run(id){
  if(id in tabs){tab=id;made=false;return render(id==='craft'&&f.wood>=fenceCost?'make':id)}
  if(id==='close'||id==='done')return close()
  if(tab==='shop'||tab==='barber'){
   const result=tailor.handle(id)
   if(result){
    if(result.barber)tab='barber'
    return render(result.focus)
   }
  }
  if(id.startsWith('slot')){selected=+id.slice(4);return render(id)}
  if(id==='make'){
   if(f.craft()){made=true;render('done')}
   return
  }
  if(id==='new'){close();f.pin=null;return f.begin()}
  if(id==='wood')return pin(f.nearest(g.items,o=>o.tree&&!o.felled))
  if(id.startsWith('bush'))return pin(f.nearest(f.wild,o=>!o.felled&&o.crop===+id[4]))
  if(id.startsWith('plot'))return pin(f.beds[+id.slice(4)])
  if(id==='lesson'){f.later=!f.later;f.pin=null;g.journal.override=false;f.change();g.journal.tick(0);return close()}
  if(id==='clear'){f.pin=null;return close()}
  if(id==='equip'||id.startsWith('seed')){f.equip(selected);close();return}
  if(id.startsWith('pick')){
   const [,a,b]=id.split('-').map(Number)
   draft[a]=b
   if(a===3)draft[2]=(b===1||b===2)?4:0
  }
  if(id==='left'||id==='right')turn+=id==='left'?-.58:.58
  if(id==='reset'){draft=[0,0,0,0];turn=0;tailor.handle('undress')}
  if(id==='apply'){
   f.style=[...draft];saveWardrobe(g,tailor.gear);barber.apply(draft,g.wardrobe.equipped);f.change();close();g.message('New look saved');return
  }
  render(id)
 }
 function key(k){
  if(k==='Escape')return close()
  if(k==='KeyE'||k==='Enter'){document.activeElement?.click();return}
  if(!k.startsWith('Arrow'))return
  const buttons=Array.from(dialog.querySelectorAll('button:not(:disabled)'))
  const current=document.activeElement?.dataset?.run
  const step=(k==='ArrowLeft'||k==='ArrowUp'?-1:1)*(current?.startsWith('slot')&&(k==='ArrowUp'||k==='ArrowDown')?3:1)
  buttons[(buttons.indexOf(document.activeElement)+step+buttons.length)%buttons.length].focus()
 }
 dialog.addEventListener('click',e=>{const id=e.target.closest('button')?.dataset.run;if(id)run(id)})
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 g.satchel={open,close,key,barber}
 return g.satchel
}
