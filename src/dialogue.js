// Keys survive reordering and translation. Speaker order follows stories.js.
// The masked guest speaks in gestures.
const rows=[
['rain','Come in under the eaves. I have a dry towel.|A sleeve lifts to shelter a sparrow.|The raindrops are travelling faster than the brook.|I shall put a waterproof lining in my next hat.|Quick, lend me a lid! The sky is leaking.|If you see my umbrella floating by, catch it.'],
['wet','The paving stones smell like the baths after a scrub.|A finger traces a circle in the last puddle.|The little springs are waking up under our feet.|That wet hem will take all afternoon to dry.|The logs can dry out beside me.|Look down. We have a second sky for a little while.'],
['morning','I like the first shift. Everyone is still yawning.|A cup of tea is pushed towards the sunny side of the bench.|Look for the sun in the tips of the reeds.|Daylight is best for matching thread.|Who is making breakfast? I am ready to help.|I got up before the birds. A personal triumph.'],
['dusk','One lantern left to light before supper.|The mask turns a soft peach in the fading light.|Evening turns every bend in the river to copper.|Hold still. I want to remember that shade of pink.|This is when a little flame really gets noticed.|Give the sky five minutes and it will change its mind again.'],
['night','I left a light in the window for the night guests.|A moth settles on the outstretched tip of a finger.|The moon takes the slow way downstream.|A candle and a good needle will see me through tonight.|Keep close. I can light the next few steps.|Which star do you think will move first?'],
['spring','There are petals in every bucket this week.|A pale blossom is tucked into a fold of black cloth.|The roots are drinking the last of the snow.|I can finally air out my cottons.|The new twigs keep popping like tiny fireworks.|The first flower always chooses the least convenient place.'],
['summer','I put the melon in the coldest pool to chill.|A fan made of rushes stirs the still air.|Try the shaded bank. The stones there stay cool.|A straw brim will keep the glare out of your eyes.|Even the stones are doing my job today.|I would gladly exchange this heat for a small cloud.'],
['autumn','We swept the leaves into a pile and someone jumped in.|A russet leaf spins slowly on one fingertip.|The river is carrying a fleet of gold boats.|That red leaf belongs on a brown felt hat.|These dry leaves go up in a flash.|One maple has decided to outshine the sunset.'],
['winter','I warm my socks on the lid of the boiler.|Two wide prints appear beside yours in the snow.|Watch the dark water under the ice.|One more row and this scarf will reach the ground.|The whole valley wants a seat beside me now.|A snowflake landed on my sleeve. I almost kept it.'],
['water','Shall we take our shoes off and wade a little?|A paper boat drifts from a black sleeve.|There is a quiet current close to this bank.|That ripple would make a fine embroidery stitch.|I like the sound much better from this distance.|The brook is wearing my reflection rather well.'],
['village','The path to the baths is easy to find from here.|The mask turns from one lit window to the next.|I can hear the ford from the middle of the square.|I know almost every curtain on this street.|Is anyone using that chimney yet?|The village looks quite splendid from the gate.'],
['outside','Let’s see where that narrow path leads.|Two hands gently part the tall grass.|I can tell which way the wind is turning.|I should have brought my good walking boots.|A flat stone in the sun would suit me fine.|Shall we take a turn about the valley?'],

['fish','I still jump when the line goes tight.|Two fingers measure a very small fish.|You noticed the ripple before I did.|Next time I shall bring a bigger basket.|You catch the next one. I will do the cooking.|You made landing that fish look easy.'],
['flower','That flower we kept has dried almost white.|A pressed petal slips from a little book.|The flowers grew right down to the water where we walked.|I used our flower to match a length of silk.|I kept my distance from that bouquet.|I put a charm on the last petal we found.'],
['market','The stallholder remembered us this morning.|A neat parcel is tied with the same market ribbon.|I recognised our market by the smell of oranges.|We chose well. That cloth cuts beautifully.|The market smells best when the ovens open.|I should have bought both of those parcels.'],
['picnic','I saved a corner of the picnic cake.|A checked cloth is carefully smoothed flat.|That picnic tree has grown another branch.|The picnic blanket came home covered in seeds.|Toasting crumbs was the best part of lunch.|We must have lunch outside again soon.'],
['embers','My apple tasted of woodsmoke for hours.|A small twig is laid beside the cold ashes.|I saw the smoke of our fire from the far bank.|That smoky scent still clings to my shawl.|Remember those apples? Perfectly done.|I kept one of the bright embers from supper.'],
['shelter','We talked so long the whole path dried out.|A hand points to the place where you waited out the rain.|The rain eased as soon as we found shelter.|My hat kept us both dry that day.|I appreciated the trouble you took to keep me dry.|Our shelter was only just big enough.'],
['hearth','I would like a seat by the hearth next time.|A marshmallow is offered on the end of a stick.|I could smell the toast from outside.|We ought to sweep the grate after that last supper.|Next time, turn the marshmallow sooner.|I think the fire enjoyed supper as much as I did.'],
['home','My key fits a little better every day.|A tiny house key is held up to the light.|It feels good to have a place to return to.|I have a proper drawer for buttons now.|A hearth of my very own. Imagine that.|I take the ordinary door when I come home here.'],
['birthday','I was hoping you would remember today.|A small birthday candle is set between you.|Will you walk with me on my birthday?|I picked out my best ribbon for today.|I get to light my own candles!|I thought I might have a birthday picnic.'],
['close','I can always tell your footsteps from the others.|A second place has been set before you arrive.|You know these paths as well as I do now.|You are the first person I show a new design.|I keep the warmest spot for you.|I had a feeling you would come by.'],

['own','I can run a whole shift by myself now.|A scrap of woven cloth is laid over your knees.|I know the sound of my own river again.|I can see myself in the mirror without a surprise.|I can leave the grate and still find my way back.|I had forgotten how loud a heartbeat is.'],
['baths','There is steam in the rafters again.|A clean bath token glints in an open palm.|I followed the warm spring all the way to the inn.|The baths have ordered a hundred linen ties.|That boiler could use a little help from me.|There is a new light at the bathhouse door.'],
['loom','The softest towels come from that little loom.|A shuttle passes through a row of taut threads.|I hear the loom clicking across the water.|That new weave will hold a sharp fold.|Keep the new cloth well away from sparks.|The first cloth from the loom deserves a frame.'],
['river','It is easier to cross the river when you know its name.|Two sleeves lift like wings over the river.|Have you seen the old stones beneath the lake?|I drew a dragon on the lining of my coat.|A flying river! Now I have seen everything.|The dragon knows a shortcut even I missed.'],
['hats','I tried on three hats before I could choose.|A straw hat is turned carefully in both hands.|That ribbon catches even the faintest wind.|The hat stand is full again.|Straw and sparks. I shall admire the hats from here.|I have been promised something with a particularly long feather.'],
['fire','The stove lights on the first try these days.|A small toast rack is nudged closer to the fire.|The castle leaves a little smoke trail wherever it goes.|Having a willing fire makes ironing much easier.|The engines are humming along nicely.|The fire has been taking requests for breakfast.'],
['door','I peeked through the coloured door just once.|One finger turns an imaginary dial.|The meadow beyond that door has a different sky.|I can visit the flower field before breakfast.|I can tell which door opens by the draught.|Today I would choose the door to the meadow.'],
['festival','My lantern got caught on a branch and lit the whole tree.|Hands rise slowly, following an invisible lantern.|From above, the festival looked like a new constellation.|I tucked the last paper star into my sewing box.|I lit so many lanterns I lost count.|The mountain is quiet again after all those lights.'],

['photo','Did you keep a picture of the porch?|The corners of a little print are patted flat.|Water is difficult to hold still for a picture.|I have a spare frame if you need one.|Did I come out too bright in the picture?|I hope you caught my good side.'],
['field','I like to check the beds before the guests wake up.|A little clod of earth is brushed from a sleeve.|The roots will take only the water they need.|We can dye cloth with the skins after the harvest.|Send me a pumpkin when the harvest comes in.|What do you think will come up first?'],
['rail','I keep a timetable in my pocket now.|A folded ticket appears from the depths of a sleeve.|I like the long curve where the rails meet the orchard.|I shall take the train to buy thread next time.|A working engine again! How is its firebox?|I rather enjoy travelling by train for a change.'],
['arch','I still look up every time I walk under the flowers.|A fallen petal from the arch rests in a small envelope.|The two sides of the arch grew towards each other.|I counted four shades of green in that arch.|The arch is lovely. I shall mind the leaves.|It took a whole valley to grow that doorway.'],
['bloom','The library stairs are covered in blossom.|The mask lifts towards the flowering crown.|I can feel the roots stirring below the stream.|I think the tree has outdone every hat I ever made.|Those blossoms glow right through the night.|We shall have to show the tree its own postcard.'],
['workshop','I ordered a stool so I can reach the top shelf.|A little curl of wood is held up like a ring.|The workshop smells of fresh cedar.|A peg rail from the workshop would do nicely.|Save me a handful of the shavings.|I asked the carpenter for a table that could walk.'],
['cafe','The café has a window seat big enough for two.|A spoon taps the rim of a café cup.|I recommend the fish stew at the café.|The café chairs could use a few cushions.|Did you smell that tart coming out of the café?|I would happily spend an afternoon at that café.'],
['stall','I buy herbs at the new hall on my way to work.|A coin rolls slowly along the market counter.|Look for the catch of the day at the market hall.|The new stalls have a good selection of thread.|I like the end stall with the firewood.|The hall has quite the collection of curiosities.'],

['hat','Mind that low doorway with your hat on.|A fingertip traces the outline of your hat.|Your hat catches the breeze like a sail.|That hat sits just right between your ears.|Keep that brim out of the sparks.|A hat with presence. I approve.'],
['coat','Your coat looks warm enough for an early shift.|The edge of your coat is gently straightened.|That coat should turn a little spray.|The seams on that coat are very tidy.|Can you feel my heat through that coat?|A coat that good deserves an outing.'],
['eyes','My glasses would fog up in the baths.|A small cloth is offered for your lenses.|Can you see the pebbles better through those?|Those frames suit the shape of your face.|Two little fires reflected in your glasses!|Those spectacles give you a scholarly air.'],
['lip','You have a crumb in your moustache.|A finger curls beneath an imaginary moustache.|Your whiskers tell me which way the wind blows.|I know a good comb for that moustache.|Mind the ends of that moustache near the stove.|An impressive flourish under the nose.'],
['outfit','Did you dress up especially for our walk?|A small bow acknowledges your choice of clothes.|You look ready to travel today.|I like what you chose to wear today.|All dressed up for supper, are we?|I see you have been visiting the barber.'],
['bare','You look ready to roll in the moss.|A loose leaf is picked from your fur.|The wind goes straight through your fur today.|I would leave that soft fur just as it is.|You have enough fluff to keep yourself warm.|Some days call for leaving the whole wardrobe at home.'],

['hello','Oh, there you are. How was the walk?|A shy hand rises in greeting.|I wondered which path you would take.|Come in, I was just putting the kettle on.|Pull up a stool.|I was just thinking of you.'],
['quiet','Can we sit quietly for a minute?|The mask turns towards you and waits.|Take a moment and listen.|There is time enough for a rest.|A quiet spell suits me.|I left the afternoon free.'],
['tea','Would you like an orange with your tea?|An empty cup is placed beside your hand.|A little cool water would be welcome.|I saved the last biscuit for you.|Put the kettle on me if you like.|Shall I pour?'],
['later','Which way are you heading next?|A gentle wave follows the bend of the path.|I will walk with you as far as the bend.|Call again when you have a moment.|Come back before I burn down to a coal.|I shall leave the door open for you.']
]

const topics=['place','friendship','story','change','clothing','greeting']
const category=n=>n<12?0:n<22?1:n<30?2:n<38?3:n<44?4:5
export const lines=Array.from({length:6},(_,speaker)=>rows.map(([key,text],n)=>{
 const k=category(n)
 return {speaker,id:speaker+'.'+key,topic:topics[k],requires:key,excludes:key==='wet'?'rain':key==='outside'?'village':null,
  cooldown:[7,9,10,11,8,6][k],priority:[4,5,2,6,3,1][k],gesture:k===1?'nod':k===0?'look':null,text:text.split('|')[speaker]}
}))
export const validHistory=history=>Array.isArray(history)&&history.length===6&&history.every((list,i)=>Array.isArray(list)&&list.length<=12&&list.every(id=>lines[i].some(r=>r.id===id)||['memory','meeting','follow'].includes(id)))
const meetings=['fish','flower','market','picnic','embers','shelter','hearth']
export function facts(t,i){
 const {g,v,s}=t,gear=g.wardrobe?.equipped||{},known=new Set(['hello','quiet','tea','later','outside','own'])
 known.add(['spring','summer','autumn','winter'][[2,1,3,0][g.options.season]])
 known.add(['morning','dusk','night'][g.mode])
 if(g.rain>.2)known.add('rain')
 if(g.wet>.15)known.add('wet')
 if(g.swim||Math.hypot(g.p.x-23,g.p.z-41)<10)known.add('water')
 if(v.zone==='village'||v.zone==='dwelling')known.add('village')
 if(t.neighbours.home(i)>=0)known.add('home')
 if(t.neighbours.birthday(i))known.add('birthday')
 if(t.neighbours.level(i)>=8)known.add('close')
 for(const [pair,n] of s.social.memory.entries())if(n&&(pair===16?i>=4:Math.floor(pair/4)===i||pair%4===i))known.add(meetings[n-1])
 ;['baths','loom','river','hats','fire','door'].forEach((key,j)=>{if(v.done(j))known.add(key)})
 if(v.state.festival)known.add('festival')
 if(g.album?.count)known.add('photo')
 if(s.farmstead.beds.some(Boolean))known.add('field')
 if(s.sanctuaries.entries.rail)known.add('rail')
 if(s.sanctuaries.receipt)known.add('arch')
 if(s.guardian.bloom)known.add('bloom')
 for(const p of t.list())if(['workshop','stall','cafe'].includes(p.kind))known.add(p.kind)
 const worn=['hat','coat','eyes','lip'].filter(k=>gear[k])
 known.add(worn.length?'outfit':'bare')
 for(const k of worn)known.add(k)
 return known
}
export function converse(t,i,memory,meeting){
 const s=t.s.walks
 if(!lines[i]||!t.v.done(i)||t.v.step())return ''
 const history=s.history[i],n=s.lines[i],seen=id=>history.slice(-6).includes(id)
 let chosen
 if(s.follow&(1<<i)&&memory&&!seen('follow')){
  chosen={id:'follow',text:memory,gesture:'nod'};s.follow&=~(1<<i)
 }else if(meeting&&!seen('meeting'))chosen={id:'meeting',text:meeting}
 else if(memory&&!seen('memory')&&!seen('follow')&&n%4===0)chosen={id:'memory',text:memory}
 else {
  const has=facts(t,i)
  let score=-Infinity
  for(const [index,r] of lines[i].entries()){
   if(!has.has(r.requires)||has.has(r.excludes)||seen(r.id))continue
   const age=history.length-history.lastIndexOf(r.id)
   const rank=r.priority-(history.includes(r.id)&&age<=r.cooldown?9:0)+((index*17+n*7+i*11)%47)/47
   if(rank>score){score=rank;chosen=r}
  }
 }
 if(!chosen)return ''
 history.push(chosen.id);if(history.length>12)history.shift()
 s.lines[i]=(n+1)%999999
 t.g.conversation={speaker:i,gesture:chosen.gesture,until:t.g.time+1.4}
 t.v.save()
 return chosen.text
}
