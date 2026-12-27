import {dateLabel,clockLabel} from './clock.js'
import {chapters,seasons} from './album.js'
import {people,resources} from './stories.js'
import {destinations} from './land.js'

export function journalHome(g,{action,render,heading,close}){
 const t=g.village,v=g.valley,s=t.s,j=g.journal
 const pages={stories:'Stories',plan:'Village',map:'Map',friends:'Friends',garden:'Garden',walks:'Walks',wildlife:'Activities',collection:'Collection',pack:'Wardrobe',skills:'Skills',photos:'Photo',calendar:'Calendar',catalog:'Search',kitchen:'Kitchen',fair:'Festivals',journeys:'Regions',estate:'Homestead',events:'Events',minigames:'Minigames'}
 const ids=Object.keys(pages)
 const saved=s.desk=Object.fromEntries(['recent','favourites','watch'].map(k=>[k,Array.isArray(s.desk?.[k])?[...new Set(s.desk[k])].filter(id=>k==='watch'?Number.isInteger(id)&&people[id]&&!v.done(id):ids.includes(id)).slice(0,3):[]]))
 const tile=(id,star=false)=>action('desk/'+id,(star?'★ ':'')+pages[id])
 const row=html=>'<div class="row">'+html+'</div>'
 let last='',offset=0
 function home(){
  const active=j.enabled||j.override,q=j.guidance()
  const pinned=j.override||s.guardian.trail||s.active>=0||g.farm.pin
  const name=!active?'Free explore':j.override&&destinations[g.marker]?destinations[g.marker].name:q.title
  const line=active?(j.override?'Follow your paw prints to the marked destination.':q.tip):'Choose a story or wander without directions.'
  const status=dateLabel(g)+' · '+clockLabel(g)+' · '+(g.rain>.1?(g.options.season===2?'Snow':'Rain'):'Fair')
  const watched=saved.watch.filter(i=>!v.done(i)).map(i=>action('track/'+i,people[i].name+' · '+v.step(i)[1])).join('')
  let html='<div class="desk-top"><article class="focus"><small>'+(pinned&&active?'Pinned trail':'Your walk')+'</small><h3>'+name+'</h3><p>'+line+'</p>'+row(action('back',active?'Follow trail':'Resume','main')+action('paths','Choose a path')+action('field/guardian','Open plan'))+'</article><div class="desk-grid">'+ids.slice(0,13).map(id=>tile(id)).join('')+'</div></div>'
  html+=row(action('minigames','Minigames','main')+action('companions','Little Totoros')+action('field/estate','Homestead')+action('field/wildlife','Living world')+(document.fullscreenEnabled?action('screen','Full screen'):''))
  html+=row(action('field/seasons',s.guardian.bloom?'Beyond the Heart Tree':'Explore side paths'))
  if(s.walks.offer>=0)html+=row(action('field/walks',people[s.walks.friend].name+(s.walks.stage?' · Resume walk':' · Invitation'),'main'))
  if(watched)html+='<h3>Watching</h3>'+row(watched)
  if(saved.favourites.length)html+='<h3>Favourites</h3>'+row(saved.favourites.map(i=>tile(i,true)).join(''))
  if(saved.recent.length)html+='<h3>Recent</h3>'+row(saved.recent.map(i=>tile(i)).join(''))
  if(g.inside||v.zone)html+='<p>Step outside to travel.</p>'
  else html+=row(action('walkVillage','Walk to village')+action('village','Visit Woodland Village'))
  render(heading(status,'The Living Valley')+'<section class="desk-home">'+html+'</section>',last||'paths')
  const body=v.dialog.querySelector('section')
  body.scrollTop=offset
  if(!last)body.querySelector('button')?.focus({preventScroll:true})
 }
 function page(title,body){
  render(heading(dateLabel(g),title)+'<section>'+body+'<footer>'+action('book','Journal')+'</footer></section>')
 }
 function catalogue(){
  const entries=ids.map(id=>[pages[id],'desk/'+id,id])
  for(const [k,n] of Object.entries(resources))entries.push([n+' · '+v.count(k),'pack'])
  for(const [i,p] of people.entries())entries.push([p.name+' · '+resources[p.gift]+' · '+(v.done(i)?p.prize:'Story reward'),'stories'])
  for(const [dish,cost] of [['Orchard tart','fruit'],['Fish stew','fish'],['Harvest lunch','one crop']])entries.push([dish+' · '+cost,'desk/kitchen'])
  for(const {id,title,season} of chapters.flat())entries.push([(g.album.photos[id]?'✓ ':'Photo · ')+title+' · '+seasons[season],'path/photos'])
  page('Find in the valley','<input aria-label="Search the valley" type="search" placeholder="Item, recipe, photo or friend"><div class="desk-results">'+entries.map(([name,id,k])=>row(action(id,name)+(k?action('star/'+k,saved.favourites.includes(k)?'★ Remove':'☆ Save'):' '))).join('')+'</div>')
  const input=v.dialog.querySelector('input')
  input.oninput=()=>{for(const r of v.dialog.querySelectorAll('.desk-results .row'))r.style.display=r.textContent.toLocaleLowerCase().includes(input.value.toLocaleLowerCase())?'':'none'}
  input.onkeydown=e=>{if(e.code!=='Escape')e.stopPropagation()}
  input.focus()
 }
 function handle(name,id,go){
  if(name==='watch'||name==='star'){
   const list=name==='watch'?saved.watch:saved.favourites,key=name==='watch'?+id:id
   const i=list.indexOf(key)
   if(i>=0)list.splice(i,1)
   else {list.unshift(key);list.splice(3)}
   v.save()
   return name==='watch'?go('stories'):catalogue()
  }
  if(name==='screen')return (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>g.message('Full screen unavailable'))
  if(!ids.includes(id))return
  last='desk/'+id;offset=v.dialog.querySelector('section').scrollTop
  saved.recent=[id,...saved.recent.filter(i=>i!==id)].slice(0,3);v.save()
  if(id==='catalog')return catalogue()
  if(id==='calendar'){
   const n=t.neighbours
   return page('Valley calendar','<p>'+clockLabel(g)+' · New requests in '+Math.ceil(120-s.clock%120)+'s of village play</p>'+people.map(p=>'<p>'+p.name+' · '+(n.birthday(p.i)?n.paid(p.i)?'Celebrated':'Birthday today':'Birthday in '+n.nextBirthday(p.i)+' days')+'</p>').join('')+row(tile('events')+tile('fair')+action('season','Graphics → Season')))
  }
  if(id==='collection')return page('Your collection',row(action('path/photos','Photo journal')+tile('journeys')+tile('fair')+action('field/guardian','Guardian'))+'<p>'+j.marks.size+' discoveries · '+g.album.count+' journal photos · '+s.fair.rounds.filter(Boolean).length+'/4 stamps · '+t.guardian.rank()+'/7 seals</p>'+chapters.flat().map(({id,title,season})=>action('path/photos',(g.album.photos[id]?'✓ ':'○ ')+title+' · '+seasons[season])).join(''))
  if((g.inside||v.zone&&v.zone!=='village')&&!['stories','pack','minigames'].includes(id))return page(pages[id],'<p>Leave this room to continue. Your trail will be waiting outside.</p>')
  if(['plan','friends','kitchen','fair'].includes(id)){
   if(v.zone!=='village'&&!t.enter())return home()
   return go('town/'+id)
  }
  if(id==='map'){close();return g.press('KeyM')}
  if(id==='photos'){close();if(!v.zone&&!g.inside)g.photos.enter();else g.message('Step outside to use the camera.');return}
  go(id==='garden'?'path/garden':['pack','stories','minigames'].includes(id)?id:'field/'+id)
 }
 return {home,handle}
}
