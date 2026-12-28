import {people,resources} from './stories.js'
import {villageDay} from './routines.js'
const wishes=[
 [['Welcome the bathers','herb'],['Prepare warm towels','cloth'],['Serve a cold traveller','tea']],
 [['Set the table for two','fruit'],['Weave a cushion','thread'],['Stock the little pantry','fish']],
 [['Restore the riverbank','thread'],['Feed the herons','fish'],['Mark the river source','flower']],
 [['Dye a silk scarf','flower'],['Mend a torn brim','cloth'],['Make a hat stand','wood']],
 [['Keep a nightlight burning','wood'],['Toast a snack','fruit'],['Make the forge sparkle','star']],
 [['Pin a new constellation','star'],['Dry meadow flowers','flower'],['Share a quiet tea','tea']]
]
const keepsakes=['Steam bath','Woven awning','River charm','Floral garland','Hearth spark','Feather brooch']
const perks=['Supper lasts 30 seconds longer','Each timber purchase brings two logs','A wider fishing target','Sell each crop for an extra coin','Garden beds grow faster','Glide further in the valley']
const dayLength=120
const fresh=()=>people.map(()=>({xp:0,given:-1,helped:-1,party:-1}))
const valid=a=>Array.isArray(a)&&a.length===6&&a.every(p=>p&&Number.isInteger(p.xp)&&p.xp>=0&&p.xp<=20&&(p.year===undefined||Number.isSafeInteger(p.year)&&p.year>=0)&&
 ['given','helped','party'].every(key=>Number.isInteger(p[key])&&p[key]>=-1&&p[key]<=1e9))
export const neighbours={key:'neighbours',fresh,valid,create(t,data){
 const {s,g,v}=t
 t.pages.push(['friends','Friends'])
 const day=()=>Math.floor(s.clock/dayLength)
 const home=i=>s.plots.findIndex(p=>p?.guest===i)
 const level=i=>Math.min(10,v.friends(i)+Math.floor(data[i].xp/4))
 const bond=i=>level(i)===10
 const date=()=>g.clock?.date??0
 const year=()=>Math.floor(date()/28)
 const birthday=i=>date()%28===i*4
 const nextBirthday=i=>(i*4-date()%28+28)%28
 const paid=i=>data[i].year===year()||data[i].year===undefined&&data[i].party===day()
 const task=i=>wishes[i][(day()+i)%3]
 const at=villageDay(t)
 const info=i=>{
  if(t.social?.away(i))return 'On an outing · Living world → Friends'
  if(t.walks?.memory(i))return t.walks.memory(i)
  const route=at(i)
  return route?route.label+' · '+(route.moving?'On the village lanes':people[i].routine[(g.mode+day())%3]):'Away from the village'
 }
 function today(){
  const residents=people.filter(p=>home(p.i)>=0)
  if(!residents.length)return 'Invite a friend to a cottage. Residents visit village projects and walk home each evening.'
  const tasks=residents.filter(p=>data[p.i].helped!==day()).length
  const birthdayFriend=residents.find(p=>birthday(p.i))
  return (birthdayFriend?birthdayFriend.name+'’s birthday · ':'')+(tasks?tasks+' open request'+(tasks===1?'':'s'):'All requests filled')+
   ' · '+residents.map(p=>p.name+' — '+((t.social?.away(p.i)?'On an outing · scheduled for ':'')+at(p.i).label)).join(' · ')
 }
 function help(i,kind){
  if(!people[i]||home(i)<0||!v.done(i))return false
  const d=data[i],before=level(i),key=kind==='gift'?'given':kind==='task'?'helped':'party'
  if(kind==='celebrate'?paid(i):d[key]===day())return false
  if(kind==='celebrate'){
   if(!birthday(i)||!v.roomFor({},{coin:4})||!v.pay({},{coin:4}))return false
   d.year=year();g.cheer=1
  }else if(kind==='gift'||kind==='task'){
   const cost=kind==='gift'?people[i].gift:task(i)[1]
   if(kind==='gift'&&d.xp>=20||!v.roomFor({[cost]:1},{coin:kind==='gift'?1:3})||!v.pay({[cost]:1},{coin:kind==='gift'?1:3}))return false
  }else return false
  d[key]=day()
  const xp=kind==='celebrate'?3:kind==='gift'?2:1
  d.xp=Math.min(20,d.xp+xp)
  t.notice=people[i].name+(before<10&&bond(i)?' gave you the '+keepsakes[i]+'!':before<level(i)?' reached level '+level(i)+'!':
    kind==='celebrate'?' shared a birthday cake with you.':kind==='gift'?' loved your gift.':' finished today’s project with you.')
  t.save();return true
 }
 const targets=()=>t.residents.filter(r=>!t.social?.away(r.id)).map(r=>({key:'friend:'+r.id,name:people[r.id].name,x:r.position.x,z:r.position.z,r:2.15}))
 function menu({show,row,card,btn,primary,close},op,a,b){
  if(op!=='friends'&&op!=='friend')return false
  const i=Number(a)
  if(op==='friends'){
   show('Neighbours',card('Today in the village',today())+'<p>New requests in '+Math.ceil(dayLength-s.clock%dayLength)+'s of play.</p>'+
    people.map(({i,name})=>card(name+' · '+level(i)+'/10'+(birthday(i)?' ✦ Birthday':' · Birthday in '+nextBirthday(i)+' days'),
     home(i)>=0?info(i):!v.done(i)?'Complete this story to invite them.':'Choose a cottage on the plan to invite them.',
     row(btn('friend:'+i,'Spend time',home(i)<0),home(i)>=0?btn('go:'+home(i),'Visit cottage'):'',bond(i)?keepsakes[i]:''))).join(''),'friends')
   return true
  }
  if(home(i)<0)return menu({show,row,card,btn,primary,close},'friends')
  const busy=!!v.step()||t.social.away(i)
  if(b==='talk')t.notice=busy?'Visit again after the current outing or story.':t.sanctuaries.greet(i)||t.walks.greeting(i)
  else if(b&&!help(i,b))t.notice='Try again with the supplies shown below.'
  const p=people[i],d=data[i],[request,item]=task(i)
  const offer=(key,type,used)=>btn('friend:'+i+':'+type,used?'Done this round':(type==='gift'?'Give ':'Bring ')+resources[key]+' ('+v.count(key)+')',used||!v.count(key))
  show(p.name+' · '+level(i)+'/10','<p>'+('♥'.repeat(level(i))+'♡'.repeat(10-level(i)))+' · '+info(i)+'</p>'+
   card('A day together','Today’s walk · '+at(i).visit+'. Help with a project to light the porch lanterns for the day.',row(primary('friend:'+i+':talk',busy?'Away on a visit':'Talk',busy),btn('go:'+home(i),'Visit cottage'),btn('walk','Later')))+
   (birthday(i)?card('A birthday picnic','Sit together under the Heart Tree.',row(primary('friend:'+i+':celebrate',paid(i)?'Celebrated':'Share cake',paid(i)))):'')+
   card('Favourite gift',resources[p.gift]+' · '+Math.min(2,20-d.xp)+' XP · 1 coin',d.xp===20?'Mastered':row(offer(p.gift,'gift',d.given===day())))+
   card(request,'Today’s request · 1 friendship point and 3 coins',row(offer(item,'task',d.helped===day())))+
   card(keepsakes[i],(bond(i)?'Active · ':'At level 10 · ')+perks[i]+(bond(i)?'':'. '+(4-d.xp%4)+' points to the next level.'),
    row(btn('friends','All friends'),btn('plot:'+home(i),'Manage cottage'))),'friends')
  return true
 }
 return {level,bond,home,birthday,nextBirthday,paid,day,task,help,info,today,at,targets,menu,points:()=>data.reduce((n,d)=>n+Math.floor(d.xp/4),0)}
}}
