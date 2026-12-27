import * as T from 'three'
import {assembly} from './magic.js'
import {people} from './stories.js'
import {whole,spot,closest} from './wildlife.js'

// Rotate through personal observations before sharing general valley chatter.
// Silent gestures read as captions. No named speaker is required for a walk.
const observations=[
 [
  'I folded a towel into a rabbit. It lost both ears the moment it got damp.',
  'There’s a step at the baths that squeaks before anyone knocks.',
  'The first guest this morning was a green frog. I gave him the smallest tub.',
  'A little soot came off on my sleeve. I think it was waving.',
  'Someone has been leaving oranges in the warm water.',
  'I save the quietest hour for washing the blue tiles.',
  'I counted my way over the bridge. Halfway across I forgot to be nervous.',
  'There’s enough hot water for everyone today.',
  'The buckets make a lovely hollow sound when you turn them upside down.',
  'I hung my ribbon up to dry. Now the wind keeps trying it on.',
  'The whole lantern row fits inside one drop on the window.',
  'We can sit a little longer. I finished the sweeping early.'
 ],
 [
  'A little paper boat slides across the water towards you.',
  'A long sleeve lifts to reveal a carefully folded square of linen.',
  'Two cups are set on the grass. The fuller one is nudged your way.',
  'A finger traces the shape of a bird in the air.',
  'The mask tilts towards the bridge. A small nod follows.',
  'A tiny blue button drops into your palm, then a second one to match.',
  'A quiet humming starts up in time with the loom.',
  'A shadow stretches out to meet yours on the path.',
  'A twist of green thread has been tied around the gate.',
  'A folded paper crane waits at your feet.',
  'A shy wave. Then a second, much bigger one.',
  'A space on the bench is patted dry for you.'
 ],
 [
  'Watch the reed tips. The water bends just beyond them.',
  'There’s a cold spring under the warm stones.',
  'A river can remember the shape of a tree long after it falls.',
  'The smallest fish leave the widest rings.',
  'I followed a leaf almost as far as the old sluice.',
  'There’s a quiet pocket of air on the far side of the cliff.',
  'Try listening to the falls from behind the spray.',
  'The pools turn silver just before the stars come out.',
  'I saw the whole valley in the curve of the brook.',
  'When the water rises, take the upper path.',
  'Sometimes a cloud stays with me all the way home.',
  'Call across the river. The bank will answer twice.'
 ],
 [
  'I found a pin inside a pair of gloves. That explains the complaints.',
  'I like a brim wide enough to keep the sun off a book.',
  'A good pocket should hold an apple comfortably.',
  'I’ve saved a piece of green felt for the next rainy afternoon.',
  'A hat left on the gatepost has become a very fine nest.',
  'You can mend a cuff with three neat stitches, if you catch it early.',
  'The best blue dye comes from the smallest berries.',
  'I’ve been looking for a ribbon the colour of that hill.',
  'Someone put the thimble back in the sugar bowl.',
  'A little steam will put the curl back in a crushed brim.',
  'I keep the last button from every coat I mend.',
  'I could use another pair of hands to wind this wool.'
 ]
]
// One small static batch follows the active walk. Create it on demand and
// keep it across the two stops. The ring of light works without reflections.
function walkClue(i){
 const a=assembly(),hue=walks[i][6],gold=0xffe29a,oak=0x875536
 const petal=(c,x,y,z,k=.12)=>a.add(new T.IcosahedronGeometry(),c,x,y,z,k,k*.78,k)
 if(i===0||i===10){
  for(let j=0;j<7;j++){
   const x=1.61+Math.sin(j*2.4)*.62,z=.4+Math.cos(j*2.4)*.49
   a.cylinder(0xffeac8,x,.17,z,.059,.34,.059)
   if(i===0)a.add(new T.ConeGeometry(.24,.26,7),j%2?0xd55b37:gold,x,.41,z,1,1,1)
   else for(let k=0;k<5;k++)petal(hue,x+Math.cos(k*1.26)*.14,.39,z+Math.sin(k*1.26)*.14)
  }
 }else if(i===1||i===6){
  for(let j=0;j<24;j++)petal(j%4?gold:hue,Math.cos(j*1.7)*1.49,.82+(j%7)*.22,Math.sin(j*1.7)*1.64,j%3?.048:.086)
 }else if(i===2||i===8){
  for(const side of [-1,1]){
   a.box(oak,side*2.42,.61,0,1.42,.12,1.06)
   for(const k of [-1,1])a.cylinder(oak,side*2.42+.61*k,1,0,.061,2,.061)
   for(let k=-3;k<=3;k++)a.box(k%2?hue:0xffdeb6,side*2.42+.23*k,2.04,0,.23,.13,1.41,.14)
   for(let j=0;j<7;j++)petal(j%2?gold:hue,side*2.42+Math.sin(j)*.43,.79,Math.cos(j)*.26)
  }
 }else if(i===3||i===4){
  for(let j=0;j<14;j++)a.add(new T.OctahedronGeometry(),0x624b44,Math.sin(.7*j)*.5+(j%2?.14:-.14),.076,1.64-.26*j,.097,.023,.174)
 }else if(i===5){
  for(let j=0;j<16;j++)a.add(new T.OctahedronGeometry(),j%2?hue:gold,Math.sin(j*2)*1.41,.18+.065*j,Math.cos(j*2),.23,.054,.1,j*.6)
 }else if(i===7){
  for(let j=0;j<16;j++)a.box(j%2===Math.floor(j/4)%2?0xe3664a:0xffdfc3,.71+j%4*.53,.046,-.79+Math.floor(j/4)*.53,.53,.056,.53)
  a.box(oak,1.03,.32,-.53,.63,.46,.58)
 }else for(let j=0;j<8;j++)a.box(oak,0,.048,j*.49-1.89,1.43,.075,.15)
 return a.done()
}

const walks=[
 ['After the shower',23,41,'Photograph the rainbow','The light split into seven bands on the brook.','a little picture of the brook',0x69b6d0],
 ['Firefly gathering',8,72,'Wait for the last light','The lights settled on the reeds, one by one.','a jar of paper fireflies',0xf1ce58],
 ['Night market',43,73,'Sample a honey cake','The last stall smelled of toasted rice.','a striped stall pennant',0xf67f41],
 ['Winter migration',-55,-50,'Sketch the hoofprints','The smallest tracks led all the way to the lookout.','a sketch of the stag',0x90d3fa],
 ['Lost kit',-61,65,'Follow the little calls','Two sets of ears rose over the ferns.','a drawing of the family',0xe3914a],
 ['Windfall harvest',-33,59,'Search under fallen leaves','A seedling had taken root inside an acorn cap.','a pressed leaf',0x9cb942],
 ['Meteor pond',56,-75,'Trace the constellation','One star lingered on the water.','a folded star chart',0x9990e7],
 ['Picnic beneath the trees',-49,59,'Share a lunch','We left the blanket out until dusk.','a square of picnic cloth',0xde655a],
 ['The travelling craftsman',48,66,'Try the visitor’s pattern','We took turns weaving the border.','a braided sample',0xe0bb61],
 ['The mist train',-70,44,'Listen for a bell','It rang twice, then the fog closed in.','a hand-drawn timetable',0x78ab90],
 ['Midnight bloom',-70,-52,'Press a fallen petal','The petals shone even with our eyes closed.','a moonflower print',0xe8a9e5]
]
export const validPrint=p=>p===null||typeof p==='string'&&p.length<=26000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p)
const fresh=()=>({seen:0,delay:0,offer:-1,friend:-1,stage:0,wet:false,memory:people.map(()=>-1),visits:0})
const valid=s=>!!s&&(s.lines===undefined||Array.isArray(s.lines)&&s.lines.length===6&&s.lines.every(n=>whole(n,999999)))&&whole(s.seen,2047)&&whole(s.visits)&&Number.isFinite(s.delay)&&s.delay>=0&&s.delay<=90&&
 (s.prints===undefined||Array.isArray(s.prints)&&s.prints.length===6&&s.prints.every(validPrint))&&typeof s.wet==='boolean'&&whole(s.offer+1,11)&&whole(s.friend+1,6)&&whole(s.stage,2)&&
 Array.isArray(s.memory)&&s.memory.length===6&&s.memory.every(i=>whole(i+1,11))&&(!s.stage||s.friend>=0&&s.offer>=0)
export const walksFeature={key:'walks',fresh,valid,create(t,s){
 const {g,v}=t
 s.prints??=people.map(()=>null)
 const sites=walks.map(([title,x,z])=>[spot(t,x,z,'walks:meet',title,2),spot(t,x+5,z-4,'walks:meet',title,2)])
 const target=()=>sites[s.offer]?.[s.stage===2?1:0]
 const eligible=()=>v.step()?[]:people.filter(p=>p.i<4&&v.done(p.i)&&t.neighbours.home(p.i)>=0)
 const resident=()=>{
  const choices=eligible()
  return choices.length?choices[s.visits%choices.length].i:-1
 }
 const outside=()=>s.stage&&target()?closest(g,[target()],3):null
 const memory=i=>s.memory[i]===-1?'':walks[s.memory[i]][4]+' I kept '+walks[s.memory[i]][5]+'.'
 s.lines??=people.map(()=>0)
 function greeting(i){
  const lines=[
   'I saw the windmill turn before I felt the breeze.',
   'Will you stay for tea? The cups are still warm.',
   'I have been taking the long way home. There are tiny flowers by the fence.',
   'Do you ever follow the shadows of the clouds?',
   'Someone left a smooth stone on the doorstep. I think it looks like a sleeping bird.',
   'We should head to the brook again when the rain stops.',
   'The path looks different when you walk it backwards.',
   'Let’s save a place for you at the next picnic.',
   'I can tell who is arriving by the sound of their steps.',
   'There was a line of ants all the way across the bridge this morning.',
   'I tied a ribbon on the gate so you could find me.',
   'Did you see how the hill changes colour before sunset?'
  ]
  const n=s.lines[i],k=(n+3*i)%lines.length
  const weather=g.rain>.2?'Come under the eaves. There is room for two.':g.mode===2?'Can you hear the crickets behind the house?':'The breeze smells of cedar today.'
  const personal=observations[i]?.[Math.floor(n/2)%12]
  const line=n%7===0&&memory(i)||n%9===1&&weather||n%2===0&&personal||lines[k]
  s.lines[i]=(n+1)%999999;v.save()
  return line
 }
 const release=()=>{
  if(t.s.guardian.trail==='walk')t.guardian.clear()
  s.stage=0;s.offer=s.friend=-1;s.delay=90;t.social.tick();t.save()
 }
 const offer=i=>{
  if(!sites[i]||s.delay||s.stage||resident()===-1)return false
  s.offer=i;s.friend=resident();t.save();return true
 }
 function tick(dt){
  if(g.clock?.date===undefined||g.panel)return
  if(!s.stage&&s.offer>=0&&t.neighbours.home(s.friend)<0){release();return}
  if(s.stage&&t.neighbours.home(s.friend)<0){release();return}
  if(s.delay){s.delay=Math.max(0,s.delay-dt);return}
  if(g.rain>.3)s.wet=true
  if(s.offer>=0||g.inside||v.zone||v.flight||v.step()||!t.s.plots.some(p=>p?.guest>=0))return
  const storm=s.wet&&g.rain<.08
  const possible=[g.options.season===2?3:g.mode===1?1:g.mode===2?2:7,4,5,6,8,9,10]
  const i=storm?0:possible.find(k=>!(s.seen&1<<k)&&closest(g,[sites[k][0]],15))
  if(i!==undefined&&offer(i)){
   if(storm)s.wet=false
   g.message(people[s.friend].name+' · '+walks[i][0]+' · Living world → Walks',5)
  }
 }
 function accept(){
  if(s.stage||s.offer<0||t.neighbours.home(s.friend)<0||v.step())return false
  s.stage=1;t.social.tick();t.save();return true
 }
 function share(){
  if(!outside()||!s.stage||g.inside||v.zone||v.step())return false
  if(s.stage===1){s.stage=2;t.social.tick();t.save();return true}
  if(s.offer===0&&g.walkPhoto){
   try{const p=g.walkPhoto();if(validPrint(p))s.prints[s.friend]=p}catch{/* A mounted sketch is available without capture. */}
  }
  s.memory[s.friend]=s.offer;s.seen|=1<<s.offer;s.visits=Math.min(999999,s.visits+1)
  t.notice=walks[s.offer][4]+' Visit '+people[s.friend].name+' at home.'
  release();return true
 }
 function page({row,btn,primary,card,visit,button},op,arg){
  if(op==='choose')offer(Number(arg))
  if(op==='friend'&&!s.stage&&s.offer>=0&&eligible().some(p=>p.i===+arg)){s.friend=+arg;t.save()}
  if(op==='accept')accept()
  if(op==='stop')release()
  if(op==='go'&&s.stage&&visit(target()))return
  if(op==='share')share()
  if(s.offer<0)return card('Take a short walk',s.delay?'Let your friends rest for '+Math.ceil(s.delay)+'s.':resident()===-1?'Finish your current story trail and invite a friend to a cottage.':'Follow local clues or arrange a walk together.',row(...walks.map(([name],i)=>btn('choose:'+i,(s.seen&1<<i?'✓ ':'')+name,!!s.delay||resident()===-1))))
  const [title,,,action]=walks[s.offer]
  return card(title+' · '+people[s.friend].name,v.step()?'Resume after your story trail.':s.stage===2?'A little farther, beside the last lantern.':s.stage?'Find the paper lantern. The walk waits for you.':'Shall we go together? You can leave at any time.',
   (!s.stage?row(...eligible().map(p=>btn('friend:'+p.i,p.name,p.i===s.friend))):'')+
   row(!s.stage?primary('accept','Accept walk',!!v.step()):outside()?primary('share',s.stage===1?'Walk together':action,!!v.step()):button('guardian:pin:walk','Follow trail')+primary('go','Resume here'),btn('stop',s.stage?'End walk':'Later')))
 }
 function art(scene){
  const a=assembly(),paper=0xffde85
  a.cylinder(0x664022,0,1.26,0,.05,2.52,.05)
  a.box(0x75452c,.32,2.5,0,.96,.09,.1)
  a.ball(paper,.62,2.05,0,.28,.42,.28)
  for(let i=0;i<4;i++)a.cylinder(0x9e4524,.62,1.8+i*.16,0,.257,.024,.257)
  const root=a.done();scene.add(root)
  let clue=-1,detail
  const arc=new T.Group();scene.add(arc)
  for(const [i,color] of [0xf8816c,0xffd865,0x97d89a,0x82bfee,0xb694ec].entries()){
   const band=new T.Mesh(new T.TorusGeometry(2.25-.12*i,.067,5,32,Math.PI),new T.MeshBasicMaterial({color,transparent:true,opacity:.68,depthWrite:false}))
   arc.add(band)
  }
  return ()=>{
   root.visible=s.stage>0&&!v.step();arc.visible=root.visible&&s.offer===0
   if(!root.visible)return
   if(clue!==s.offer){
    if(detail){root.remove(detail);detail.geometry.dispose()}
    clue=s.offer;detail=walkClue(clue);root.add(detail)
   }
   const p=target();root.position.copy(p);arc.position.set(p.x,p.y+1.06,p.z)
   arc.rotation.y=Math.atan2(g.p.x-p.x,g.p.z-p.z)
  }
 }
 return {id:'walks',label:'Walks',page,tick,offer,accept,share,release,target,outside,art,memory,greeting,get reserved(){return s.stage&&!v.step()?s.friend:-1}}
}}
