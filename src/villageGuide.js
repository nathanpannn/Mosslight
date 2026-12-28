import {lots,owner} from './lots.js'

// Stable keys keep tutorial progress independent of the order of the lessons.
const lessons=[
 ['home','Build a cottage'],['sow','Plant a kitchen garden'],['bridge','Bridge the brook'],
 ['catch','Land a fish'],['pick','Harvest a crop'],['sell','Make a sale'],
 ['meal','Cook a meal'],['style','Personalise a plot'],['fair','Earn a festival stamp'],
 ['nature','Record a discovery'],['craft','Craft a workshop upgrade'],['invite','Invite a neighbour'],
 ['friend','Spend time together'],['hats','Dress a little friend'],['weather','Call the weather'],
 ['cedar','Deliver the cedar'],['loft','Climb the Heart Tree'],['passport','Collect all four stamps']
]
const known=id=>lessons.some(([key])=>key===id)
const fresh=()=>({enabled:true,track:'',marks:[]})
const valid=d=>!!d&&typeof d.enabled==='boolean'&&(d.track===''||known(d.track))&&Array.isArray(d.marks)&&
 d.marks.length<=lessons.length&&new Set(d.marks).size===d.marks.length&&d.marks.every(known)
const festival=[
 'Pick a pumpkin face. Search the three corners named in Festival for glowing treasures. Interact at each, then choose Celebrate & collect.',
 'Choose Sign up before fishing. Catch three fish, then return to Festival and choose Launch fireworks.',
 'Collect three snowballs at the corners named in Festival. Wrap a crop or fruit, then choose Celebrate & collect.',
 'Build a Wild garden on a green plot or bring a wildflower. Pick flowers in the requested order, then choose Celebrate & collect.'
]
export const villageGuide={key:'guide',fresh,valid,create(t,d){
 const {s,g}=t
 t.pages.unshift(['lesson','Tutorial'])
 const done=id=>d.marks.includes(id)
 function record(id){
  if(known(id)&&!done(id))d.marks.push(id)
  if(d.track===id)d.track=''
 }
 // Credit older saves and actions taken before a lesson is selected.
 function sync(){
  const plots=t.list(),f=s.farmstead
  const evidence={
   home:plots.some(p=>p.kind==='home'),bridge:plots.some(p=>p.kind==='bridge'),
   style:plots.some(p=>p.paint||p.rank>1||p.trim&&p.trim!=='111'||p.room?.layout?.some(Boolean)||p.room?.style.some(Boolean)),sow:f.beds.some(Boolean)||f.yields,
   pick:f.yields,catch:f.casts,meal:f.meals,craft:f.crafted,invite:t.homes().length,
   friend:s.neighbours.some(p=>p.xp),nature:s.forest.seen,hats:s.power.hats.some(Boolean),
   cedar:s.power.hauled>=0,fair:s.fair.rounds.some(Boolean),passport:s.fair.rounds.every(Boolean)
  }
  for(const [id,value] of Object.entries(evidence))if(value)record(id)
  if(done(d.track))d.track=''
 }
 sync()
 const current=()=>d.track||lessons.find(([id])=>!done(id))?.[0]||''
 const title=id=>lessons.find(([key])=>id===key)?.[1]
 const tip=()=>d.enabled&&title(current())||''
 const banner=({btn})=>tip()?btn('lesson','<b>Tutorial · '+d.marks.length+'/'+lessons.length+'</b> <span>'+tip()+' →</span>',false,'v-next'):''
 function lesson(id){
  const touch=!!g.stick,use=touch?'tap Visit':'press E',open=touch?'tap Village':'press U'
  const plots=s.plots
  function lot(blue){
   const l=lots.find(l=>l.i===(blue?23:16)&&owner(plots,l.i)===l.i&&!plots[l.i])||lots.find(l=>!l.green&&l.stream===blue&&owner(plots,l.i)===l.i&&!plots[l.i])
   return l?['plot:'+l.i,'Open plot '+l.label]:['plan','Manage plots']
  }
  function manage(i){return i===-1?['plan','Open Plan']:['plot:'+i,'Manage '+lots[i].label]}
  const house=plots.findIndex(p=>p?.kind==='home'&&p.guest<0)
  const need=(cost)=>g.farm.wood>=cost?'':' Short on logs? Buy wood in Market or chop trees in the valley.'
  const growth=(n)=>t.score()<n?'Earn '+(n-t.score())+' more growth from projects, stories or seasonal photos. ':''
  const stamps=s.fair.rounds.map((n,i)=>n?'':['Autumn','Summer','Winter','Spring'][i]).filter(Boolean)
  switch(id){
   case 'home':return ['Open a green + in Plan and choose Cottage for 5 wood. You start with 12 logs. Walk through the front door and open Room → Furniture. Pick a spot and craft with wood or buy with spirit seeds. Walk out over the doormat. After building, '+open+' to see your next lesson.'+need(5),...lot(false)]
   case 'sow':return ['Choose Plant on a free bed in Farm. Each season has its own free seeds. Close the menu and explore while they grow. Rain or snow speeds things up.','farm','Open Farm']
   case 'bridge':return ['Choose a blue square on the brook, then Footbridge for 4 wood. Walk over your new bridge or use the stone ford in the middle.'+need(4),...lot(true)]
   case 'catch':return ['Choose Cast line. When the float reaches the gold stripe, choose Reel in. Missed the first pass? Wait for it to come back.','fish','Go fishing']
   case 'pick':return ['Crops take up to 38 seconds of play. Menus pause growth. Choose Explore village, then '+open+' and return to Farm. Choose Harvest when a bed is ripe.','farm','Check beds']
   case 'sell':return ['Find Your basket in Market. Choose Sell one beside a crop or fish. Keep one crop for lunch. The trader sells wood and changes stock every two minutes of play.','market','Open Market']
   case 'meal':return ['Choose Cook & eat under Harvest lunch to speed up crops. For Fish stew, first choose Fillet for cooking in Market. An Orchard tart uses valley fruit.','kitchen','Open kitchen']
   case 'style':return ['Pick a cottage and choose Decorate. Try the four rows for free, then Save & view. Share the design number with a friend. Recolour works on any project. Moving keeps its style and level. Dismantle refunds timber once the resident has moved out.',...manage(plots.findIndex(Boolean))]
   case 'fair':return [festival[g.options.season],'fair','Open Festival']
   case 'nature':return ['In Nature, visit the Crystal grotto habitat and '+use+' at the glowing entrance. Look for quartz inside. Four discoveries open the sky island. Samples return each village day.','nature','Open Nature']
   case 'craft':return ['In Market, scroll to Workshop. Spend 8 coins and 1 wood on Pole upgrade for easier fishing. Rich compost increases yields and Lunch basket extends meals.','market','Open Market']
   case 'invite':return ['Finish any friend’s story in the valley. Return here, open an empty cottage and choose their name. Build a new cottage if every home is full.',...manage(house)]
   case 'friend':return ['Choose Spend time for a resident. Give a favourite gift, fulfil a request or share birthday cake. A day lasts two minutes of play. Level 10 unlocks a permanent perk.','friends','Open Friends']
   case 'hats':return [growth(8)+'Win hide-and-seek at Orchard House. In Heart Tree, find Little companions and choose Blue or White to cycle hats. Choose Follow me to travel together.','heart','Open Heart Tree']
   case 'weather':return [growth(24)+'At 24 growth, use the weather button in Tree gifts to call rain, snow or clear skies. Grow valley trees restores harvested trees once you collect their logs.','heart','See tree gifts']
   case 'cedar':return [growth(52)+(s.power.carrying?'Head north to the Heart Tree and '+use+' to deliver the log.':'At 52 growth, choose Visit south bank. Approach the cedar and '+use+'. Carry it north over the ford and deliver it at the Heart Tree for 6 wood and 3 coins.'),'heart','See cedar delivery']
   case 'loft':return [growth(90)+'At 90 growth, choose Climb to treehouse. Open the chronicle inside. Check Village rating in Heart Tree for your next star and try the portrait emotes.','heart','Open Heart Tree']
   case 'passport':return [(stamps.length?'Still to visit · '+stamps.join(', ')+'. ':'All four stamps collected! ')+'Leave the village and switch seasons in Settings → Landscapes. Festival keeps unfinished rounds. Each celebration earns 10 coins.','fair','See passport']
  }
 }
 function menu(ctx,op,a,b){
  if(op!=='lesson')return false
  const {btn,row,primary,show,run}=ctx
  const id=known(b)?b:current()
  if(a==='toggle'){d.enabled=!d.enabled;t.save()}
  if(a==='open'&&id){
   if(!done(id)){d.track=id;t.save()}
   run(lesson(id)[1])
   return true
  }
  const n=d.marks.length,total=lessons.length
  const [line,,action]=id?lesson(id):['Your village has a story of its own. Aim for five stars, or choose any lesson below to revisit it.']
  const directions=g.stick?'Tap the map and choose Woodland Village.':'Press M, then 7.'
  const index=lessons.map(([key,name],i)=>btn('lesson:view:'+key,(done(key)?'✓ ':i+1+' · ')+name,false,key===id?'selected':'')).join('')
  show('Village tutorial','<article class="v-lesson"><small>'+n+' of '+total+' complete</small>'+
   '<progress aria-label="Lessons completed" max="'+total+'" value="'+n+'"></progress><h3>'+
   (id?(done(id)?'✓ ':'')+title(id):'All lessons complete')+'</h3><p>'+line+'</p>'+
   row(id?primary('lesson:open:'+id,action):'',btn('lesson:toggle:'+id,d.enabled?'Hide tips':'Show tips'))+
   '</article><p>Choose any lesson to review it. Open its activity to follow that step.</p>'+
   '<div class="v-index">'+index+'</div><p><b>Finding the village</b> · '+directions+' Follow the lanterns south from Sunbell Meadow. Walk back through the arch to leave.</p>','lesson')
  return true
 }
 return {menu,tip,banner,record,sync,current}
}}
