import {lots,plans,levels,colors,ages} from './village.js'
import {wide,owner,footprintFits,lotName} from './lots.js'
import {furniture,craftForStorage,timberFor} from './cottageFurniture.js'
import {dishes} from './agriculture.js'
import {designer} from './cottage.js'
import {people} from './stories.js'

export function villageMenu(g,{render,heading,close,action}){
 const t=g.village,{v,s}=t
 const btn=(id,title,disabled=false,cls='')=>action('town/'+id,title,cls,disabled)
 const primary=(id,label,off)=>btn(id,label,off,'main')
 const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
 const card=(title,line,buttons='')=>'<article><h3>'+title+'</h3><p>'+line+'</p>'+buttons+'</article>'
 const stats=()=>'<div class="v-stats"><b>'+('★'.repeat(t.stars())+'☆'.repeat(5-t.stars()))+'</b><span>'+g.farm.wood+' wood</span><span>'+v.bag.coin+' coins</span><span>'+t.score()+' growth</span></div>'
 const decorate=designer(t,{btn,primary,row,render,heading,close},colors)
 const ctx={g,t,v,s,btn,primary,row,card,show,run,close}
 function show(title,content,focus='plan'){
  const note=t.notice;t.notice=''
  const nav=[['plan','Plan'],['heart','Heart Tree'],...t.pages]
  render(heading('Woodland Village',title)+'<section class="v-desk">'+stats()+
   '<nav>'+nav.map(([id,label])=>btn(id,label,false,id===focus?'selected':'')).join('')+action('field/wildlife','Living world')+'</nav>'+
   (note?'<p class="v-note" role="status">'+note+'</p>':'')+content+
   '<footer>'+action('book','Journal')+primary('walk','Explore village')+btn('leave','Return to valley')+'</footer></section>','town/'+focus)
  v.dialog.querySelector('section').scrollTop=0
 }
 function map(from=-1){
  let html='<div class="v-map">'
  for(const l of lots){
   const anchor=owner(s.plots,l.i),p=s.plots[anchor],kind=p?.kind,water=l.stream
   const reserved=l.green&&!(l.i===31&&s.sanctuaries.receipt)
   const act=reserved?'heart':from>=0?'move:'+from+':'+l.i:'plot:'+anchor
   const icon=anchor!==l.i?'↤':reserved?l.i===10?'♣':l.i===24?'≋':'·':p?plans[kind][2]:water?'≈':'+'
   const text=anchor!==l.i?'with '+lots[anchor].label:reserved?'':p?plans[kind][0]:l.label
   html+=btn(act,'<strong>'+icon+'</strong><small>'+text+'</small>',from>=0&&(l.i===from||!footprintFits(s,l.i,s.plots[from].kind,from)),
    (wide(kind)?'joined ':'')+(water?'river ':'')+(p?'occupied ':'')+(p?.guest>=0?'lived':''))
  }
  return html+'</div>'
 }
 function plan(from=-1){
  show(from<0?'Your village':'Choose a new plot', (from<0?t.guide.banner(ctx):'')+'<p>'+(from>=0?wide(s.plots[from].kind)?'Select the left end of a free pair. Both tiles move together.':'Select an empty plot of the same type.':!t.list().length?
   'Start with a cottage. Pick a green + to build, or a blue square for a bridge.':
   'Pick a plot to build, improve or move it. The central lane and stone ford stay open.')+'</p>'+map(from)+
   (from<0&&t.homes().length?card('Request round '+(t.neighbours.day()+1),t.neighbours.today(),row(btn('friends','See requests'))):'')+
   '<p>Need timber? Chop trees in the valley and collect the logs. Wood is shared with your farm.</p>')
 }
 function plot(i){
  i=owner(s.plots,i)
  const l=lots[i],p=s.plots[i],wood=g.farm.wood
  if(!p){
   const picks=Object.entries(plans).filter(([k])=>(k==='bridge')===l.stream)
   show('Plot '+l.label,'<p>Building uses your timber. Dismantling returns it in full. Workshops, cafés and market halls extend one tile to the right. Choose two adjoining lots on the same bank, clear of the central lane.</p><div class="v-recipes">'+picks.map(([k,[label,n,icon]])=>btn('build:'+i+':'+k,
    '<strong>'+icon+'</strong>'+label+' · '+n+' wood'+(wide(k)?'<small>'+ (footprintFits(s,i,k)?lotName(i,k):'Needs a free pair')+'</small>':''),wood<n||!footprintFits(s,i,k))).join('')+'</div>'+row(btn('go:'+i,'Visit plot'),btn('plan','Back to plan')))
   return
  }
  const n=3*p.rank,level=p.rank===3?'Fully upgraded':n+' wood to upgrade'
  let html=(wide(p.kind)||p.kind==='bridge'?'':card('Plot edge','The main path stays clear.',row(...['Open','Hedge','Fence','Curved path'].map((name,j)=>btn('border:'+i+':'+j,name,(p.border||0)===j)))))+card(plans[p.kind][0]+' · '+lotName(i,p.kind),'Level '+p.rank+' of 3 · '+level+' · '+colors[p.paint],
   row(primary('upgrade:'+i,'Upgrade',p.rank===3||wood<n),p.kind==='home'?primary('decorate:'+i,'Decorate'):'',btn('paint:'+i,'Recolour'),btn('go:'+i,'Visit'),btn('relocate:'+i,'Move'),btn('remove:'+i,'Dismantle',p.guest>=0)))
  if(p.kind==='workshop')html=card('Workshop','Craft into shared storage. Place the piece in any cottage or at your homestead.',row(primary('bench:'+i,'Use the workbench'),btn('market','Tools & upgrades')))+html
  if(p.kind==='stall')html=card('Open market hall','Sell your harvest, fill local orders or browse today’s cart.',row(primary('market','Trade at the counter')))+html
  if(p.kind==='cafe')html=card('Village café','Invite a resident to share your meal. The café uses your kitchen ingredients and boosts.',row(primary('table:'+i,'Choose a guest'),btn('kitchen','Eat alone')))+html
  if(p.kind==='home'){
   html=card('Walk inside','Walk straight through the front door or enter here. Use Room inside for finishes and furniture.',row(primary('enterHome:'+i,'Enter cottage')))+html
   html+=card('Cottage frontage','Keep the doorway open. Services use the same kitchen, market and furniture stock.',
    row(...['Residential','Workshop','Café','Stall'].map((name,j)=>btn('front:'+i+':'+j,name,(p.front||0)===j)),
     p.front===1?primary('workroom:'+i,'Open workshop'):p.front===2?primary('kitchen','Cook at café'):p.front===3?primary('market','Trade here'):'')+
    row(...['Clear porch','Flower pot','Lamp','Sign'].map((name,j)=>btn('porch:'+i+':'+j,name,(p.porch||0)===j)),
     p.porch?btn('offset:'+i+':'+(p.offset-1),'← 25 cm',!p.offset)+btn('offset:'+i+':'+(p.offset+1),'25 cm →',p.offset===6):''))
   if(p.guest>=0)html+=card(people[p.guest].name+' lives here','You can invite them back any time.',row(btn('release:'+i,'Move out')))
   else html+=card('Invite a resident','Finish a friend’s story to invite them. Each friend needs their own cottage.',
    row(...people.map(q=>btn('invite:'+i+':'+q.i,q.name,!v.done(q.i)||t.homes().some(p=>p.guest===q.i)))))
  }
  show('Manage plot',html)
 }
 function heart(){
  const rank=t.stars(),stage=t.age(),n=t.score()
  const aims=['Build your first project','Fill four plots','Build four different kinds of project','Upgrade a plot to level 3 and invite a friend','Fill twelve plots and invite three residents','Your village has five stars!']
  show('The Heart Tree',card(ages[stage],stage===4?'Your tree is in full bloom.':(levels[stage+1]-n)+' growth until '+ages[stage+1].toLowerCase()+
    '<progress max="'+levels[stage+1]+'" value="'+n+'"></progress>')+
    '<p>Grow the tree with new buildings, improvements, residents, farm beds, stories and seasonal photos. The tree remembers your best total even after you move or dismantle a project.</p>'+
    card('Village rating',aims[rank],row(primary('tree','Visit the tree'),btn('plan','Village plan')))+t.extras.map(e=>e.heart?.(ctx)||'').join(''),'heart')
 }
 function run(id){
  const [op,a,b,c]=id.split(':'),i=Number(a)
  if(op==='walkMeet')return v.open('field:walks:meet')
  if(op==='walk'||op==='leave'||op==='go'||op==='tree'){
   close()
   if(op==='leave')v.leave()
   if(op==='go')t.approach(i)
   if(op==='tree')v.pos.set(0,0,-5.7)
   return
  }
  if(['decorate','pick','apply'].includes(op))return decorate(op,i,b,c)
  if(['front','porch','offset','border'].includes(op)){t.change(i,op,+b);return plot(i)}
  if(op==='workroom'&&s.plots[i]?.front===1&&t.dwelling.enter(i)){v.open('room','furnish');return}
  if(op==='enterHome'){
   if(t.dwelling.enter(i))close()
   return
  }
  if(op==='bench'&&s.plots[i]?.kind==='workshop'){
   if(b)t.notice=craftForStorage(t,b)?furniture[b].name+' added to storage.':'Check timber and storage space.'
   return show('Workshop · '+lotName(i,'workshop'),'<div class="v-recipes">'+Object.entries(furniture).map(([kind,item])=>{
    const cost=timberFor(t,item)
    return btn('bench:'+i+':'+kind,item.name+' · '+cost+' wood<small>Stored × '+(s.furniture?.[kind]||0)+'</small>',cost>g.farm.wood)
   }).join('')+'</div>'+row(btn('plot:'+i,'Back to building')))
  }
  if(op==='table'&&s.plots[i]?.kind==='cafe'){
   if(c!==undefined)t.notice=t.walks.serve(+b,+c,i)?people[+b].name+' will bring '+dishes[+c].toLowerCase()+' to your next picnic.':'Check the ingredients, active boosts and guest availability.'
   const guests=people.filter(q=>t.neighbours.home(q.i)>=0&&v.done(q.i))
   return show('Café · '+lotName(i,'cafe'),card('Lunch for two','Each dish costs one ingredient and grants the usual kitchen boost. Guests on an outing will be back later.',row(btn('kitchen','Check pantry'),btn('plot:'+i,'Back')))+
    (guests.map(q=>card(q.name,t.neighbours.info(q.i),row(...dishes.map((name,k)=>btn('table:'+i+':'+q.i+':'+k,name+' · '+['fruit','fish','crop'][k],!!s.farmstead.buffs[k]||t.social.away(q.i)||!!v.step()))))).join('')||'<p>Invite a friend to live in a cottage first.</p>'))
  }
  if(op==='heart')return heart()
  if(op==='plot')return plot(i)
  if(op==='relocate')return plan(i)
  if(op==='remove')return show('Dismantle '+lotName(i,s.plots[i].kind)+'?',card(plans[s.plots[i].kind][0],'All timber will be returned. Cottage furniture goes into shared storage.',row(btn('plot:'+i,'Cancel'),primary('clear:'+i,'Dismantle'))))
  if(op==='build'){
   if(t.build(i,b)){close();return}
   t.notice=t.canPlace(i,b)?'You need more wood for that project.':'Keep both plots and every doorway clear.';return plot(i)
  }
  if(['invite','paint','upgrade','release','clear','move'].includes(op)){
   if(!t.change(i,op,Number(b)))t.notice='That change is unavailable.'
   else if(['upgrade','paint','move','invite'].includes(op)){
    if(op!=='move')t.approach(i)
    close();return
   }
   if(s.plots[i])return plot(i)
  }
  for(const e of t.extras)if(e.menu?.(ctx,op,a,b,c))return
  plan()
 }
 return run
}
