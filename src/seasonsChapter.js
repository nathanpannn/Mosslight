import {validPrint} from './walks.js'
import {people} from './stories.js'
import {whole,listOf,spot,closest} from './wildlife.js'
import {distance,falls} from './land.js'
import {chapterLandscape} from './seasonArt.js'

// These IDs and step numbers are permanent. Expedition times, the valley's
// season and the original Guardian seals are deliberately outside this record.
export const rooms=[
 ['spring','Spring roots','Open the two channels','Snowmelt trickles along the dry fork.','A stream by the house. Sow its banks.'],
 ['summer','Summer wind','Turn the silk vanes','Pollen should travel from the footpath up to the canopy.','A meadow updraft and a canopy picnic.'],
 ['autumn','Autumn light','Align the leaf shutters','Match the cutouts on the sketch. The reflection follows the leaf shape.','Lantern windows at dusk and a maple roof.'],
 ['winter','Winter echoes','Echo the three bells','Watch the rings pulse on the ice. The sequence repeats until you finish.','Frost lanterns and tiny tracks beside the brook.'],
 ['rail','Forest railway','Restore the clock','A bell in the western wood. Look for sleepers beneath the moss.','A timetable for the orchard, forest and coast.'],
 ['grotto','Underground forest','Light the fungi','Behind the falls a thread of light follows the water.','A dry ledge to the roots after the blossom.'],
 ['coast','Coastal Village','Turn the prism','Look down from the expedition landing for a chain of white shells.','Tide pools, a sea cave and a silver wrasse sighting.'],
 ['canopy','Forest canopy','Find the overlook','Listen for chimes above the high path. Follow the pennants.','A return lift, a lookout and a tucked-away picnic.'],
 ['heart','The Ancient Heart','Light the four panels','A seed drawn in charcoal. Four tendrils stretch away from its centre.','The Eternal Valley']
]
const steps=[
 ['Open west channel','Open east channel'],
 ['Meadow vane','Bridge vane','Crown vane'],
 ['Amber oak','Red maple','Golden fan'],
 ['West bell','Crown bell','East bell'],
 ['Clear the sleepers','Wind the clock','Ring the station bell'],
 ['Raise the weir','Turn the spillway','Touch the glowing cap'],
 ['Trace the spiral shells','Find the sea cave','Turn the lighthouse prism'],
 ['Take the tree stair','Cross the rope bridge','Unfold the blanket']
]
const sketches=['Water iris','Golden moth','Maple lantern','Ice hare','Clockwork swallow','Mooncap','Silver wrasse','Cloud picnic']
const locations=['west','crown','east'],echo=[2,0,1],leaves=['Red maple','Golden fan','Amber oak']
const targets=[[0,2],[0,1,2],[0,1,2],echo,[0,1,2],[2,1,0],[0,2,1],[0,1,2]]
const vaneGoals=[1,2,1]
const seasons=['Autumn','Summer','Winter','Spring']
export const stones=[{x:-4.35,z:.55},{x:0,z:-4.3},{x:4.35,z:.55}]
const fresh=()=>({version:1,intro:false,panels:0,at:Array(8).fill(0),vanes:[0,0,0],entries:{},receipt:false,flowers:false,late:0,welcomed:0})
const valid=s=>!!s&&s.version===1&&typeof s.intro==='boolean'&&whole(s.panels,15)&&(!s.panels||s.intro)&&
 listOf(s.at,8,(n,i)=>whole(n,steps[i].length))&&s.at.every((n,i)=>i>=4||(!n||s.intro)&&!!(s.panels&1<<i)===(n===steps[i].length))&&
 listOf(s.vanes,3,n=>whole(n,3))&&s.vanes.every((n,i)=>i>=s.at[1]||n===vaneGoals[i])&&
 typeof s.receipt==='boolean'&&(!s.receipt||s.panels===15)&&typeof s.flowers==='boolean'&&(!s.flowers||s.panels&1)&&whole(s.late,63)&&whole(s.welcomed,63)&&
 !!s.entries&&typeof s.entries==='object'&&!Array.isArray(s.entries)&&Object.entries(s.entries).every(([k,p])=>{
  const i=rooms.findIndex(r=>r[0]===k)
  return i>=0&&i<8&&p&&(p.print===undefined||validPrint(p.print))&&whole(p.season,3)&&whole(p.day,1e9)&&s.at[i]===steps[i].length
 })
export const sanctuaries={key:'sanctuaries',fresh,valid,create(t,s){
 const {g,v}=t
 const points=[[-70,44],[falls.x,falls.z+7],[80,33],[55,-78]].map(([x,z],i)=>spot(t,x,z,'seasons:sign:'+(i+4),rooms[i+4][1]))
 const orchard=spot(t,72,25,'seasons:sign:4','Orchard platform')
 const meadow=spot(t,4,43,'seasons:sign:7','Canopy updraft')
 const bank=spot(t,6,6,'seasons:bank','Iris bank')
 const lowMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const inside=()=>v.zone==='sanctuary'
 const outside=()=>closest(g,[...points,complete(4)&&orchard,(s.panels&2||complete(7))&&meadow,s.panels&1&&bank],3)
 const roots=()=>t.s.guardian.bloom
 const observed=()=>inside()&&index<8&&s.entries[rooms[index][0]]
 const available=i=>whole(i,8)&&(i>=4&&i<=7||roots())
 const complete=i=>i===8?s.receipt:s.at[i]===steps[i].length
 const order=i=>targets[i]?.[s.at[i]]
 const guests=()=>people.filter(p=>t.neighbours.home(p.i)>=0)
 const tide=()=>Math.floor((g.clock.time??g.clock.hour)*2)%2===1
 let flight=null
 let index=8,heard=-1,showHint=false,ceremony=0,ride=0,destination=0,pulse=0,last=-1,back,landing=0
 const title=()=>rooms[index][1]
 const stone=()=>stones.findIndex(q=>distance(v.pos,q)<2.22)
 const hint=()=>index===8?'Open the seed drawing':complete(index)?rooms[index][4]:rooms[index][2]+' · '+s.at[index]+' / '+steps[index].length
 const near=()=>({key:'field:seasons:look',name:index===8?'Read the seed drawing':complete(index)?'Field notes':stone()<0?'View clues':index===3?steps[3][stone()]:locations[stone()]+' · '+rooms[index][2]})
 function enter(i){
  if(!available(i)||g.inside||v.flight||g.farm.placing)return false
  const from=inside()?back:v.zone==='expedition'?{region:t.s.journeys.area}:v.zone==='village'||v.zone==='loft'?{tree:true}:{x:g.p.x,z:g.p.z}
  if(!v.enter('sanctuary'))return false
  flight=null;back=from;index=i;showHint=false;landing=ride=ceremony=pulse=0;last=-1
  if(i<4||i===8)s.intro=true
  if(i===7&&s.at[7])moveTo(Math.min(2,s.at[7]-1))
  t.save();g.message(title()+' · '+hint(),4)
  return true
 }
 function leave(){
  if(!inside())return false
  flight=null;ride=ceremony=0
  if(back?.tree&&v.enter('village')){v.pos.set(0,0,-5.7);t.route.arrived();return true}
  if(back?.region!==undefined)return t.journeys.enter(back.region)
  return v.land(back?.x??g.p.x,back?.z??g.p.z)
 }
 function moveTo(j){
  if(!inside()||!whole(j,2))return false
  const q=stones[j]
  flight=null;v.pos.set(q.x,0,q.z+1.4);g.speed=0;landing=j;return true
 }
 function glide(j){
  if(!inside()||index!==7||!whole(j,2))return false
  if(lowMotion())return moveTo(j)
  flight={from:v.pos.clone(),to:j,time:0};return true
 }
 function use(j,choice){
  const i=index
  if(!inside()||i===8||complete(i)||j!==stone()||!whole(j,2))return false
  const k=s.at[i]
  if(j!==order(i)){
   if(i===3){s.at[i]=0;pulse=0;t.save();g.message('Listen again · the ice repeats the pattern.')}
   else g.message('Try another junction. Open the drawing for a hint.')
   return false
  }
  if(i===1){
   s.vanes[j]=(s.vanes[j]+1)%4
   if(s.vanes[j]!==vaneGoals[j]){t.save();g.message('Turn again · let the ribbon follow the pollen.');return false}
  }
  if(i===2&&leaves[choice]!==steps[i][k]){g.message('Look at the shape on the shutter again.');return false}
  s.at[i]++
  if(complete(i)){
   if(i<4)s.panels|=1<<i
   s.entries[rooms[i][0]]??={day:Math.floor(g.clock.date??0),season:[3,1,0,2][i]??g.options.season}
   g.message(rooms[i][4],5);g.chapterCue?.('find')
  }else g.message(steps[i][k]+' · '+s.at[i]+' / '+steps[i].length)
  t.save();return true
 }
 function finish(){
  if(!inside()||index!==8||s.panels!==15||s.receipt)return false
  s.receipt=true
  for(const p of guests())if(t.social.away(p.i))s.late|=1<<p.i
  t.save();return true
 }
 function celebrate(skip){
  if(!inside()||index!==8||s.panels!==15)return false
  finish();ceremony=skip||lowMotion()?0:10;last=-1
  g.message('The Eternal Valley · The arch has taken root.',5);g.cheer=3;return true
 }
 function greet(i){
  if(!whole(i,5)||!(s.late&1<<i)||s.welcomed&1<<i||t.social.away(i))return ''
  s.welcomed|=1<<i;t.save();return 'I saw the arch on my way home. I saved a leaf from the celebration for you.'
 }
 function travel(){
  if(!inside()||index!==4||!complete(4))return false
  ride=0
  if(destination===2)return enter(6)
  return v.go(destination===1?points[0]:orchard)
 }
 function tick(dt){
  if(dt<=0||g.panel)return
  if(!v.zone){
   const near=points.findIndex(p=>distance(p,g.p)<8)
   if(near!==heard&&near>=0)g.chapterCue?.(near===1||near===2?'splash':'bell',near===0?0:2)
   heard=near
  }
  if(!inside())return
  if(flight){
   const f=flight,q=stones[f.to],u=Math.min(1,f.time+=dt/1.35)
   if(g.speed>.2){moveTo(landing);g.message('Back at the last platform. Try the lift for a direct crossing.')}
   else if(u>=1)moveTo(f.to)
   else v.pos.set(f.from.x+(q.x-f.from.x)*u,0,f.from.z+(q.z+1.4-f.from.z)*u)
  }
  if(index===7&&Math.hypot(v.pos.x,v.pos.z)>6.41){
   moveTo(landing);g.message('The lift brought you back to the last platform.')
  }
  if(index===7&&!flight){const loc=stone();if(loc>=0)landing=loc}
  if(ride>0&&(ride-=dt)<=0){travel();return}
  if(ceremony>0){
   const n=Math.floor((10-ceremony)/1.2)
   if(last!==n){last=n;g.chapterCue?.('bloom',n)}
   ceremony=Math.max(0,ceremony-dt)
  }
  pulse=(pulse+dt)%4
  if(index===3&&!complete(3)&&last!==Math.floor(pulse)){
   last=Math.floor(pulse)
   if(last<3)g.chapterCue?.('bell',echo[last])
  }
 }
 function page({row,card,button,primary,btn,close,visit},op,a,b){
  const j=Number(a),i=index
  if(op==='enter'&&enter(j)){close();return}
  if(op==='visit'&&points[j-4]&&visit(points[j-4]))return
  if(op==='bank'&&(s.panels&1)&&!s.flowers){
   if(distance(g.p,bank)<3.5&&!v.zone){s.flowers=true;t.save();t.notice='Water irises will grow here every spring.'}
   else if(visit(bank))return
  }
  if(op==='hint')showHint=!showHint
  if(op==='print'&&observed()&&g.walkPhoto){
   try{
    const p=g.walkPhoto()
    if(p&&validPrint(p)){observed().print=p;t.save();t.notice='Print added to Field sketches.'}
   }catch{t.notice='The sketch is safe. Try taking the photo again.'}
   op='lookout'
  }
  if(op==='erase'&&whole(j,7)&&s.entries[rooms[j][0]]){
   delete s.entries[rooms[j][0]].print;t.save();op='lookout'
  }
  if(inside()){
   if(op==='leave'&&leave()){close();return}
   if(op==='glide'&&glide(j)){close();return}
   if(op==='go'&&moveTo(j)){close();return}
   if(op==='act'){use(j,Number(b));close();return}
   if(op==='gather'&&celebrate(a==='skip')){close();return}
   if(op==='ride'&&i===4&&complete(4)&&whole(j,2)){
    destination=j
    if(b==='skip'||lowMotion())travel()
    else ride=5
    close();return
   }
   if(op==='arrive'&&ride>0&&travel()){close();return}
  }
  let html=''
  if(inside()){
   const n=stone(),exit=btn('leave','Return to valley')
   if(i===8){
    const invited=guests()
    html+=card(s.receipt?'The Eternal Valley':'The seed drawing',rooms[8][3]+' '+(s.panels.toString(2).split('1').length-1)+' of 4 panels glow.',
     row(...rooms.slice(0,4).map((r,k)=>btn('enter:'+k,(complete(k)?'✓ ':'')+r[1])),exit))
    if(s.panels===15){
     html+=card('A gathering under the arch',invited.map(p=>p.name+' · '+(t.social.away(p.i)?'A leaf will be waiting when they return.':t.walks.memory(p.i)||'We planted the first seed together.')).join('<br>')||'The tree has kept a place for you.',
      row(primary('gather:play',s.receipt?'Replay gathering':'Invite the village'),btn('gather:skip','Skip to the arch')))
     if(s.receipt)html+=card('A new clearing','A new site opens across the ford. Choose D5 on the village plan to build a home.',row(button('seasons:clearing','Visit the clearing')))
    }
   }else{
    const k=s.at[i],done=complete(i),which=order(i)
    const instruction=i===3?'Ring east, west, then crown.':i===1?'Point the silk '+['east','south','east'][k]+'.':'Look '+locations[which]+'.'
    const clue=i===0?'“That branch is still dry. See where the ripples stop?”':i===2?'The drawing shows '+steps[i][k]+'.':i===6?(tide()?'Rising tide · use the upper path.':'Low tide · shells shine below the cliff.'):rooms[i][3]
    const here=n<0?'Walk up to a marker or use a path below.':i===2?'Choose the leaf shape on this shutter.':i===3?steps[i][n]:i===1?'Silk points '+['north','east','south','west'][s.vanes[n]]+'.':'You are at the '+locations[n]+' marker.'
    html+=card(title()+' · '+k+' / '+steps[i].length,done?rooms[i][4]:clue+' '+here+(showHint?' '+instruction:''),
     row(!done&&n>=0?(i===2?leaves.map((leaf,h)=>primary('act:'+n+':'+h,leaf)).join(''):primary('act:'+n,i===1?'Turn vane':i===3?'Ring bell':steps[i][k])):'',
      !done?btn('hint',showHint?'Hide hint':'Another hint'):'',btn('lookout','Field notes'),exit))
    if(!done)html+=card(i===7?'Platform lift':'On foot','Choose a stop or walk there freely.',row(...locations.map((l,k)=>btn('go:'+k,(i===7?'Lift · ':i===6&&tide()?'Upper path · ':'Path · ')+l,n===k))))
    if(i===7&&!done)html+=card('Catch the wind','Glide to a pennant. Move the stick to return to your last platform.',row(...locations.map((l,k)=>btn('glide:'+k,'Glide · '+l,n===k))))
    if(done&&g.walkPhoto)html+=row(btn('print',observed()?.print?'Replace print':'Photograph this place'))
    if(i===4&&done)html+=card('Station timetable',ride>0?'The carriage is on its way.':'Choose a destination. Fast travel stays available.',ride>0?row(primary('arrive','Skip ride')):['Orchard · fruit trees','Forest · western wood','Coast · lighthouse'].map((d,k)=>row(primary('ride:'+k,d),btn('ride:'+k+':skip','Fast travel'))).join(''))
    if(i===5&&done&&s.intro&&roots())html+=row(primary('enter:8','Follow the root passage'))
    if(i===7&&(done||s.panels&2))html+=row(btn('down','Ride down to the meadow'))
   }
  }
  if(op==='down'&&inside()&&i===7&&(complete(7)||s.panels&2)&&visit(meadow))return
  if(op==='clearing'&&s.receipt&&(back?.tree?v.enter('village'):t.enter())){v.pos.set(0,0,10.7);t.route.arrived();close();return}
  if(!inside()||index!==8)html+=card('Beyond the Heart Tree',roots()?(s.intro?'The panels remember each visit.':'A neighbour left an old drawing of a seed in the library. Pale roots lead below the tree.'):'The last page opens after the Guardian blossom.',
   row(roots()?primary('enter:8',s.intro?'Return to the roots':'Follow the pale roots'):'',button('guardian','Guardian'),s.panels&1&&!s.flowers?btn('bank','Grow bank flowers'):''))
  if(op==='sign'&&j>=4&&j<=7)html+=card(rooms[j][1],rooms[j][3],row(primary('enter:'+j,'Explore')))
  html+=rooms.slice(4,8).map(([id,name,,clue],k)=>card(name,s.entries[id]?rooms[k+4][4]:clue,
   row(btn('visit:'+(k+4),'Find the entrance'),btn('enter:'+(k+4),complete(k+4)?'Return':'Explore')))).join('')
  html+=card('Field sketches','Your first sighting stays in the book when you remove a photo.',row(btn('lookout','Read discoveries')))
  if(op==='lookout')html=(Object.entries(s.entries).map(([id,p])=>{
   const k=rooms.findIndex(r=>r[0]===id)
   return card(sketches[k],rooms[k][1]+' · '+seasons[p.season]+' · Day '+(p.day+1)+(p.print?'<br><img width="192" style="max-width:100%" src="'+p.print+'" alt="A field photograph">':''),row(btn('enter:'+k,'Visit again'),p.print?btn('erase:'+k,'Remove print'):''))
  }).join('')||'<p>No sketches yet.</p>')+html
  return html
 }
 const feature={id:'seasons',label:'Beyond',page,enter,near,leave,title,hint,use,complete,finish,celebrate,moveTo,glide,travel,outside,tick,greet,
  entrances:points,orchard,meadow,bank,tide,art:scene=>chapterLandscape(scene,t,feature),get index(){return index},get landing(){return landing},
  get height(){return flight?Math.sin(Math.PI*flight.time)*1.73:0},get signal(){return index===3?echo[Math.floor(pulse)]:order(index)},get ride(){return ride},get ceremony(){return ceremony}}
 return feature
}}
