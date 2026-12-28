import {journalHome} from './journalHome.js'
import {roomMenu} from './dwelling.js'
import {fieldMenu} from './fieldMenu.js'
import {villageMenu} from './villageUI.js'
import {areas,people,resources,stories,puzzles,work,finale} from './stories.js'
import {realms} from './valley.js'
const portraits=__GUESTS__
const tip={wood:'Hold left-click on a tree, then walk over the logs.',fruit:'Pick ripe berries on your farm or trade in Lantern Village.',herb:'Pick mint in the garden near the baths.',cloth:'Weave reeds at the cottage loom.',fish:'Catch a fish at the riverbank.',star:'Catch stars in Stardust Hollow.',thread:'Cut reeds near the red bridge.',flower:'Gather flowers near Sophie.',tea:'Brew tea in the baths.'}
const options={choice:['I’ll help','Tell me more'],shelter:['Offer your umbrella','Sit a little distance away'],giftChoice:['Leave the gold and stay','Accept three coins'],dye:['Rose red','River blue','Marigold'],tidy:['Sort the ribbons','Open the shutters']}
const levels=['','Stranger','Acquaintance','Friend','Close friend','Best friend']
const keys=['Rose','Blue','Amber']
const text=o=>Object.entries(o||{}).map(([k,n])=>n+' '+resources[k].toLowerCase()).join(' · ')
const action=(key,title,cls='',disabled=false)=>'<button data-act="'+key+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
const b=(a,t,d)=>action(a,t,'main',d)
export function makeValleyUI(g){
 const v=g.valley,s=v.state
 const d=document.createElement('dialog')
 d.id='valley';d.setAttribute('aria-labelledby','valley-title');document.body.append(d);v.dialog=d
 const portrait=i=>{
  const img=new Image();img.decoding='async';img.src=portraits[i];img.alt='';img.className='portrait p'+i;return img
 }
 let key,act,owner,repeat,timer,seq=[],start=0
 const heading=(small,title)=>'<header><div><small>'+small+'</small><h2 id="valley-title">'+title+'</h2></div>'+action('back','×','close')+'</header>'
 const roomPage=roomMenu(g,{render,heading,action,close})
 const field=fieldMenu(g,{render,heading,close,action})
 const townMenu=villageMenu(g,{render,heading,close,action})
 const artAt=i=>'<span class="cameo" data-photo="'+i+'"></span>'
 const variant=i=>i===3&&v.steps[3]>=5?7:i===2&&v.done(2)?6:i===5&&v.steps[5]===5?8:i
 const desk=journalHome(g,{action,render,heading,close})
 const level=i=>g.village.neighbours.level(i)
 const hearts=i=>'<span class="hearts">♥ '+level(i)+'/10</span>'
 const supplies=()=>'<div class="supplies">'+Object.keys(resources).filter(k=>v.count(k)||k==='coin').map(k=>'<span>'+resources[k]+' <strong>'+v.count(k)+'</strong></span>').join('')+'</div>'
 function render(content,focus){
  clearInterval(timer)
  d.innerHTML=content
  for(const item of d.querySelectorAll('[data-photo]'))item.append(portrait(+item.dataset.photo))
  const btn=d.querySelector('[data-act="'+focus+'"]:enabled')||d.querySelector('section button:enabled')||d.querySelector('button')
  btn?.focus({preventScroll:true})
 }
 function close(){
  clearInterval(timer);d.close();g.panel='';g.keys.clear();seq=[];act=null
 }
 function open(k='book',sub='plan'){
  if(k.startsWith('wild:'))return g.village.forest.observe(+k.slice(5))
  if(document.pointerLockElement)document.exitPointerLock()
  g.keys.clear();g.panel='valley';g.greeting=null
  if(!d.open){d.showModal();requestAnimationFrame(controller)}
  key=k;act=null;seq=[]
  if(k==='read')return render(heading('Heart Tree library','The chronicle')+'<section><p>In the beginning there was a single seed. Then came the sound of a hammer, and a light in the first window.</p><p>Today, '+g.village.homes().length+' neighbours call the woodland home. They have planted '+g.village.list().length+' projects among these roots. Your tree remembers every one of its '+g.village.score()+' points of growth.</p><footer>'+(g.village.s.guardian.bloom?b('field/seasons:enter:8','Follow the roots'):'')+b('back','Close book')+'</footer></section>')
  if(k==='room')return roomPage(sub==='plan'?'':sub)
  if(k.startsWith('field:'))return field(k.slice(6))
  if(k==='town')return townMenu(sub)
  if(k==='paths')return paths()
  if(k==='book')return desk.home()
  if(k==='stories')return book()
  if(k==='companions')return friends()
  if(k==='pack')return pack()
  if(k==='market')return shop()
  talk()
 }
 function friends(){
  const mode=v.company()
  const item=(i,name,line)=>action('company/'+i,'<b>'+(mode===i&&v.unlocked()?'✓ ':'')+name+'</b><span>'+line+'</span>',mode===i?'selected':'',!v.unlocked())
  render(heading('Orchard House','Little companions')+'<section><p>'+(v.unlocked()?'Blue and White will remember your choice. They always come back for a new round of hide-and-seek.':'Find Blue and White in a round of hide-and-seek at Orchard House to unlock companions.')+'</p><div class="friends">'+
  item('roam','Roam freely','Live in the orchard garden')+item('follow','Follow me · Visible','Come along outside and indoors')+item('hidden','Hidden','Hide both companions')+'</div><footer>'+action('book','Back to stories')+'</footer></section>','company/'+mode)
 }
 function paths(){
  const j=g.journal,active=j.enabled||j.override?j.guidance().title:'Free explore'
  const option=(id,title,line)=>action('path/'+id,'<b>'+title+'</b><span>'+line+'</span>')
  const choices=option('guide','Guided walk','Follow the paw prints. Learn one action at a time.')+
   option('free','Free explore','Hide directions. Keep all discoveries and progress.')+
   option('garden',j.marks.has('farm')?'Tend your garden':'Grow berries',j.marks.has('farm')?'Check your plots and crops.':'Find seeds, build a fence and pick fruit.')+
   option('village','Woodland Village','Walk south and build a cottage with 12 starter logs.')+
   option('stories','Meet a friend','Choose a story to follow through the valley.')+
   option('photos','Take a photo','Find a seasonal subject and keep a postcard.')
  render(heading(j.count+' of '+j.chapters.length+' chapters   ·   '+g.village.score()+' Heart Tree growth','Choose a path')+
   '<section><p class="line">Now · '+active+' &nbsp; · &nbsp; '+g.seeds+' spirit seeds</p><div class="friends paths">'+choices+'</div><footer>'+
   action('book','All stories')+b('back','Resume')+'</footer></section>','path/guide')
 }
 function book(){
  const saved=people.filter(p=>v.done(p.i)).length
  let html=heading('The Forgotten Spirits   ·   '+saved+' of 6 stories complete','The Living Valley')+'<section>'
  html+='<div class="row">'+action('book','Journal')+(!g.inside&&!v.zone?b('paths','Choose a path'):'')+b('minigames','Minigames')+
   (!g.inside&&!v.zone?'<span>'+(g.journal.enabled||g.journal.override?'Now · '+g.journal.guidance().title:'Free explore')+'</span>':'')+'</div>'
  html+='<div class="row">'+(!v.zone&&!g.inside?action('walkVillage','Walk to village')+b('village','Visit Woodland Village'):'')+(!g.inside&&(!v.zone||v.zone==='village')?action('field/wildlife','Living world','main'):'')+action('pack','Supplies & outfits')+action('companions','Little Totoros')+(v.done(2)&&!v.zone&&!g.inside?b('dragon','Ride Haku'):'')+(v.done(4)&&!g.inside?b('castle','Summon castle'):'')+(v.done(5)&&!g.inside?b('portals','Colour door'):'')+(s.active!==-1?action('pause','Return to valley guide'):'')+'</div>'
  html+='<p class="line">'+(g.inside?'Step outside Orchard House to travel.':s.festival?'The valley is awake. Open Living world for expeditions and the Guardian path.':v.ready()?'All six lights are shining. The mountain is calling.':'Choose a story. Follow the paw prints or travel straight to the next stop.')+'</p>'
  const next=g.journal.guidance()
  if(next.story&&next.index>=0){ // Pin the current objective above the character list.
   const i=next.index
   html+='<article class="focus"><small>'+next.chapter+(i<6?' · '+people[i].title:'')+'</small><h3>'+next.title+'</h3><p>'+next.tip.replace(/^E   /,'Interact · ').replace(/^Tab   /,'')+'</p>'+
    (i<6?'<div class="row">'+action('track/'+i,'Follow the trail','main')+b('visit/'+i,'Travel now',g.inside)+'</div>':'')+'</article>'
  }
  if(v.ready())html+='<div class="row">'+b('peak',s.festival?'Relight the festival':finale[1],g.inside)+(s.festival?b('sky','Cloud Orchard',g.inside):'')+'</div>'
  html+='<div class="cards">'
  for(const p of people){
   const {i,name,title,home}=p,active=s.active===i
   html+='<article class="'+(active?'focus':'')+'"><div class="pair">'+artAt(variant(i))+'<div><small>'+home+'</small><h3>'+name+'</h3>'+hearts(i)+'</div></div><strong>'+title+'</strong><p>'+(v.step(i)?.[1]||'Story complete · '+p.prize)+'</p><div class="row">'+
   (!v.done(i)?action('watch/'+i,g.village.s.desk.watch.includes(i)?'Unwatch':'Watch'):'')+(v.done(i)?action('info/'+i,'Rewards'):action('track/'+i,active?'Tracking':'Track',active?'selected':''))+b('visit/'+i,'Visit',g.inside)+'</div></article>'
  }
  render(html+'</div></section>',next.story&&next.index===6?'peak':s.active>=0?'visit/'+s.active:'track/'+(next.index??0))
 }
 function pack(){
  let html=heading('Your travelling pack','Supplies & outfits')+'<section>'+supplies()+'<p>Gather materials in the valley. Share a favourite item when you meet a friend.</p><div class="row">'
  for(const k of ['reeds','fish','flowers','meteor','mint','market','castleGate'])if(k!=='market'||v.done(0))html+=action('goto/'+k,v.points[k].name,'',g.inside)
  html+='</div><h3>Wardrobe</h3><div class="row">'+action('barber','Barber')+action('shop','Acorn Shop')+'</div>'
  if(g.wardrobe.equipped.hat||g.wardrobe.equipped.coat)html+='<p class="line">Shop hats cover the straw hat. Clothes cover the sash and scarf. Remove them in the Barber to show story rewards.</p>'
  html+='<div class="row">'
  if(v.done(0))html+=action('sash',s.sash?'Remove red sash':'Wear red sash')
  if(v.steps[3]>=6)html+=action('hat',s.hat?'Remove straw hat':'Wear straw hat')+['No scarf','Rose','River','Marigold'].map((c,i)=>action('dye/'+i,c,s.outfit===i?'selected':'')).join('')
  if(!v.done(0)&&v.steps[3]<6)html+='<p>Help Sophie and Chihiro to unlock story outfits.</p>'
  if(v.bag.lamp)html+=action('light',s.light?'Put away lantern':'Carry lantern')
  if(v.bag.meal)html+=b('eat','Eat supper · +5 seeds')
  render(html+'</div><footer>'+action('book','Back to stories')+'</footer></section>')
 }
 function shop(){
  let html=heading('Lantern Village   ·   '+v.bag.coin+' coins','Spirit market')+'<section>'+supplies()
  for(const k of ['fruit','wood','herb','fish','cloth','star']){
   html+='<div class="trade"><strong>'+resources[k]+'</strong>'+action('sell/'+k,'Sell for 1','',!v.count(k))+b('buy/'+k,'Buy for 2',v.bag.coin<2)+'</div>'
  }
  render(html+'</section>')
 }
 function doors(){
  const stage=v.steps[5]
  render(heading('Howl’s workshop','The colour door')+'<section><p>Choose a colour on the dial. Use Tab to come back.</p><div class="row">'+realms.map((a,i)=>b('enter/'+a,keys[i]+' · '+areas[a],stage<2+i)).join('')+'</div>'+(stage<2?'<p>Talk to Howl first and inspect his door.</p>':'')+'</section>','enter/'+v.points[v.step(5)?.[0]]?.area)
 }
 const jobs=Object.fromEntries(Object.entries(work).map(([k,r])=>[k,[k,...r]]))
 function talk(){
  const q=v.points[key],i=v.peopleKeys.indexOf(key)
  if(!q)return close()
  owner=v.step()?.[0]===key?s.active:stories.findIndex((_,i)=>v.step(i)?.[0]===key)
  if(owner<0&&key==='peak'&&v.ready()&&!s.festival)owner=6
  if(owner>=0)v.track(owner)
  repeat=owner<0
  act=repeat?jobs[key]:v.step()
  const who=people[owner]||people[i]
  const face=key==='storm'?8:who?variant(who.i):key==='castleGate'?10:key==='peak'?9:key==='dive'?6:-1
  const pic=face>=0?artAt(face):''
  const title=act?.[1]||q.name
  let h=heading(who?who.name+' · '+'Level '+level(who.i):areas[q.area]||'The Living Valley',title)+'<section><div class="scene">'+pic+'<div>'
  const chat=i>=0&&v.done(i)&&!act&&!v.step()&&(g.village.sanctuaries.greet(i)||g.village.walks.greeting(i))
  if(chat)h+='<p>'+chat+'</p>'
  if(i>=0)h+=hearts(i)+'<p class="line">'+people[i].routine[g.mode]+'</p>'
  if(act){
   const [,,line,mode,cost,yieldItems]=act
   const lack=v.missing(cost)
   const detail=mode==='giftChoice'&&s.choice===1?'He sits down beside you, leaving a little gap. ':mode==='finish'&&owner===1&&s.gold?'This time his hands are empty. ':mode==='repair'&&owner===4&&g.rain>.2?'You’re dripping all over my grate! ':''
   h+='<p>'+detail+line+'</p>'+(cost?'<p class="line">Needs '+text(cost)+'</p>':'')+(yieldItems?'<p class="line">Receive '+text(yieldItems)+'</p>':'')
   if(lack)h+='<p class="need">'+(cost[lack]-v.count(lack))+' more '+resources[lack].toLowerCase()+'. '+tip[lack]+'</p>'
   if(mode==='harvest'&&Date.now()<s.mint)h+='<p id="sprout">Growing…</p>'
   else if(options[mode])h+='<div class="row">'+options[mode].map((x,j)=>b('choose/'+j,x)).join('')+'</div>'
   else h+=b('begin',puzzles[mode]?'Try the puzzle':mode==='soar'?'Take flight':mode==='fish'?'Cast a line':mode==='meteor'?'Watch the stars':mode==='festival'?'Light the sky':mode==='finish'?'Seal this friendship':mode==='repair'?'Use materials':mode==='grow'?'Plant mint':mode==='harvest'?'Gather leaves':mode==='bathe'?'Offer a warm bath':mode==='gather'?title:'Continue',!!lack)
  }else if(i>=0){
   if(!chat)h+='<p>'+(v.done(i)?['The lanterns stay lit all night now. Will you have tea?','He unfolds a cloth. Six tiny lanterns are woven into its edge.','The river has its name again. Let’s fly!','Have you tried that ribbon in another colour?','You brought me a star. Now I can go anywhere!','I like it here. The door can stay open.'][i]:people[i].blurb)+'</p>'
   if(!v.done(i))h+=b('track/'+i,'Track · '+v.step(i)[1])
  }
  const offer=i>=0&&v.giftOffer(i)
  if(offer&&!offer.used)h+='<p>'+action('gift/'+i,'Give '+resources[people[i].gift].toLowerCase()+' · '+offer.coins+' coins'+(v.done(i)?' · '+offer.xp+' XP':''),'',v.count(people[i].gift)<1)+'</p>'
  h+='</div></div><footer>'
  if(v.zones[key]&&(!act||repeat)&&!(key==='bathgate'&&v.steps[0]<3))h+=b('enter/'+v.zones[key],'Enter '+areas[v.zones[key]])
  if(key==='bathgate'&&v.steps[0]<3&&!act)h+='<p>Meet Chihiro and restore the spring first.</p>'
  if(!act&&i===-1&&['spring','scale','sluice','sluice2','sluice3','storm','tablet','pearl','red','blue','amber','bench'].includes(key)){
   const story=stories.findIndex(path=>path.some(row=>row[0]===key))
   h+='<p>'+(v.done(story)?'The light here is steady again.':people[story].blurb)+'</p>'
   if(!v.done(story))h+=b('track/'+story,'Track '+people[story].name)
  }
  if(key==='portal'&&!act)h+=b('portals','Turn the dial')
  if(key==='exit')h+=b('leave','Return to the valley')
  if(key==='porch')h+=b('deck','Step out onto the hills')
  if(key==='stall'&&v.done(3))h+=b('pack','Try on clothes')
  if(key==='bed'&&!act)h+=b('decor','Furnish room · 1 cloth',s.decor>=3||!v.bag.cloth)
  if(key==='reception')h+='<p>'+ (v.done(0)?'The next guests will leave two coins in '+Math.ceil(90-s.income)+' seconds.':'Help Chihiro welcome the first guest.')+'</p>'
  if(key==='peak'&&s.festival)h+=b('relight','Release lanterns again')
  if(key==='haku'&&v.done(2))h+=b('dragon','Ride Haku')
  if(key==='cabin'&&v.steps[1]>=4&&!act)h+='<p>The loom is ready. Cut fresh reeds beside the red bridge.</p>'
  if(key==='castleGate')h+='<p>Ring the bell to board. Follow the gold light to your next stop, then use Tab to return.</p>'
  if(key==='porch')h+='<p>From the brass balcony, you can see the paths running down to the bell in the hills.</p>'
  if(key==='peak'&&s.festival)h+='<p>Every light in the valley has found its way home. Come back to the summit for another festival whenever you like.</p>'
  if(chat&&g.village.walks.memory(i)&&g.village.neighbours.home(i)>=0&&!g.village.social.away(i))
   h+=action('cottageVisit/'+i,'Visit cottage')+action('back','Later')
  if(!act&&i===0&&v.done(0))h+=action('goto/market','Visit the market')
  h+=action('book','Stories')
  render(h+'</footer></section>',act?'begin':'enter/'+v.zones[key])
  if(d.querySelector('#sprout'))timer=setInterval(()=>{
   const n=Math.ceil((s.mint-Date.now())/1000)
   if(n<=0)talk()
   else d.querySelector('#sprout').textContent='New leaves in '+n+' seconds'
  },180)
 }
 function finish(value){
  const i=s.active
  if(!v.complete(act,value,repeat)){talk();return}
  if(!repeat&&i<6&&v.done(i))return info(i)
  close()
 }
 function info(i){
  render(heading(people[i].name+' · Level '+level(i),'A gift to keep')+'<section><div class="scene">'+artAt(variant(i))+'<div>'+hearts(i)+'<p>'+people[i].prize+'</p><p>'+(v.ready()?'The mountain is ready for the lantern festival.':'Your friendship has restored a light to the valley.')+'</p>'+b('book','See stories')+'</div></div></section>')
 }
 function puzzle(wrong=false){
  const [name,hint,labels,answer]=puzzles[act[3]]
  render(heading(act[1],name)+'<section><p>'+hint+'</p><p class="line" aria-live="polite">'+(wrong?'Try again from the beginning.':seq.length?seq.map(i=>labels[i]).join(' → '):'Choose in order. You can use a piece more than once.')+'</p><progress value="'+seq.length+'" max="'+answer.length+'"></progress><footer>'+labels.map((l,i)=>b('piece/'+i,l)).join('')+'</footer></section>','piece/'+seq.at(-1))
 }
 function catchGame(){
  const fish=act[3]==='fish'
  render(heading(act[1],fish?'Watch the float':'A shower of stars')+'<section><p>Wait for the gold band. Press E while the light is inside it.</p><div class="meter"><i></i></div><footer>'+b('catch',fish?'Pull the line':'Catch the star')+'<span aria-live="polite">Get ready…</span></footer></section>')
  start=performance.now()
 }
 function handle(id){
  const [name,val]=id.split('/'),i=Number(val)
  switch(name){
   case 'desk':case 'watch':case 'star':case 'screen':return desk.handle(name,val,handle)
   case 'stories':return open('stories')
   case 'season':close();return g.settings.open('season')
   case 'minigames':close();return g.lantern.open()
   case 'paths':return open('paths')
   case 'path':
    if(val==='stories')return open('stories')
    close()
    if(val==='photos')return g.photos.open()
    if(val==='garden'&&g.journal.marks.has('farm'))return g.satchel.open('garden')
    g.journal.follow(val)
    if(val!=='village')g.message(val==='free'?'Free explore · Choose a path to resume':g.journal.guidance().title)
    return
   case 'walkVillage':close();return g.select(7)
   case 'cottageVisit':{
    const t=g.village,home=t.neighbours.home(i)
    if(home>=0&&t.enter()&&t.dwelling.enter(home))close()
    return
   }
   case 'village':close();if(g.village.enter())open('town');return
   case 'room':return roomPage(val)
   case 'field':return open('field:'+val)
   case 'town':return townMenu(val)
   case 'back':return close()
   case 'barber':case 'shop':close();return g.satchel.open(name)
   case 'book':case 'pack':case 'companions':return open(name)
   case 'company':v.setCompany(val);return friends()
   case 'info':return info(i)
   case 'pause':g.journal.follow('guide');return close()
   case 'track':v.track(i);close();g.message('Follow the prints   ·   '+v.step()[1]);return
   case 'visit':close();return v.visit(i)
   case 'goto':close();return v.go(v.points[val])
   case 'gift':if(v.gift(i)){g.message(people[i].name+' loved your gift');talk()}return
   case 'buy':v.pay({coin:2},{[val]:1});return shop()
   case 'sell':v.pay({[val]:1},{coin:1});return shop()
   case 'decor':if(s.decor<3&&v.pay({cloth:1})){s.decor++;v.save()}return close()
   case 'dye':s.outfit=i;v.save();return pack()
   case 'hat':case 'sash':case 'light':s[name]=!s[name];v.save();return pack()
   case 'eat':if(v.pay({meal:1})){g.seeds+=5;g.save()}return pack()
   case 'portals':return doors()
   case 'enter':close();return v.enter(val)
   case 'deck':case 'leave':close();return v.leave()
   case 'castle':close();return v.enter('castle')
   case 'dragon':close();return v.fly('dragon')
   case 'sky':close();return v.enter('sky')
   case 'peak':if(!s.festival)v.track(6);close();return v.go(v.points.peak)
   case 'relight':s.festivalCount++;v.save();g.mode=2;g.save();close();g.message('Lanterns over Dreaming Peak');return
   case 'choose':if(act[3]==='choice'&&i===1){
    render(heading(people[owner].name,people[owner].title)+'<section><p>'+people[owner].blurb+'</p>'+b('choose/0','I’ll help')+'</section>');return
   }return finish(i)
   case 'begin':if(puzzles[act[3]])return puzzle()
    if(['fish','meteor'].includes(act[3]))return catchGame()
    if(act[3]==='soar'){close();v.fly('storm');return}
    return finish()
   case 'piece':{
    const answer=puzzles[act[3]][3]
    if(answer[seq.length]!==i){seq=[];return puzzle(true)}
    seq.push(i);return seq.length===answer.length?finish():puzzle()
   }
   case 'catch':{
    const motion=d.querySelector('.meter i').getAnimations?.()[0]
    const f=((motion?.currentTime??(performance.now()-start))%2400)/2400
    if(f>=.43&&f<=.84)return finish()
    d.querySelector('footer span').textContent='Almost! Try the next pass.';return
   }
  }
 }
 let padKey=''
 function controller(){
  if(!d.open){padKey='';return}
  const pad=navigator.getGamepads?.()?.[0]
  const key=pad&&[[0,'KeyE'],[1,'Escape'],[12,'ArrowUp'],[13,'ArrowDown'],[14,'ArrowLeft'],[15,'ArrowRight']].find(([id])=>pad.buttons[id]?.pressed)?.[1]
  if(key&&key!==padKey)press(key)
  padKey=key;requestAnimationFrame(controller)
 }
 d.addEventListener('click',e=>{const btn=e.target.closest('button');if(btn&&!btn.disabled)handle(btn.dataset.act)})
 d.addEventListener('cancel',e=>{e.preventDefault();close()})
 function press(code){
  if(g.panel==='valley'){
   if(code==='Escape'||code==='KeyU')close()
   else if(code==='KeyE')d.querySelector(':focus')?.click()
   else if(code.startsWith('Arrow')){
    const buttons=[...d.querySelectorAll('button:enabled')],n=buttons.indexOf(document.activeElement)
    buttons[(n+(code==='ArrowUp'||code==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]?.focus()
   }
   return true
  }
  if(g.panel||g.farm.placing||g.home.game.state==='count')return false
  if(code==='F2'){g.lantern.open();return true}
  if(v.zone==='dwelling'){
   if(code==='KeyU')open('room')
   if(code==='KeyE'&&v.near())v.near().key==='out'?v.leave():open('room',v.near().key)
   if(code==='Tab'||code==='Escape')v.leave()
   return true
  }
  if(v.zone==='village'){
   if(code==='Space')return false
   if(code==='KeyU')open('town')
   if(code==='KeyE'&&v.near())open('town',v.near().key)
   if(code==='Tab'||code==='Escape')v.leave()
   return true
  }
  if(v.zone==='sanctuary'&&code==='KeyU'){open('field:seasons:look');return true}
  if(v.zone==='expedition'&&code==='KeyU'){open('field:journeys');return true}
  if(v.zone==='estate'&&code==='KeyU'){open('field:estate');return true}
  if(v.zone==='loft'&&code==='KeyU'){open('read');return true}
  if(code==='KeyU'&&!v.flight){open();return true}
  if(v.flight){
   if(['KeyE','Escape','Tab'].includes(code))v.land(g.p.x,g.p.z)
   if(code==='KeyU'&&v.flight==='dragon'){v.land(g.p.x,g.p.z);v.enter('sky')}
   return true
  }
  if(v.zone){
   if(code==='KeyE'&&v.near())open(v.near().key)
   if(code==='Tab'||code==='Escape')v.leave()
   return true
  }
  return false
 }
 Object.assign(v,{open,close,press})
}
