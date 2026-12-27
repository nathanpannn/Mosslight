import {bridges} from './land.js'
export const people=[
 ['Chihiro','The forgotten bathhouse','Lantern Village','An abandoned inn, a broken spring and a visitor too shy to come inside.','An open bathhouse, a red sash and a spirit market','tea','Wash the bath tiles','Collect fresh herbs','Welcome night guests'],
 ['No-Face','A place to belong','Vermilion Bridge','A silent stranger at the bridge keeps leaving gold in the rain.','Woodland cottage, a loom and woven decorations','cloth','Watch the stream','Visit the meadow','Wait under the lantern'],
 ['Haku','The river that forgot its name','Whispering River','A dragon’s reflection points upstream. What was here before the lake?','Dragon riding, river ruins and the sky garden','fish','Read the current','Patrol the falls','Guard the river'],
 ['Sophie','The hatmaker’s secret','Flower Valley','An old hatmaker remembers who she was, one stitch at a time.','Straw hats, dyed scarves and a furnished bedroom','flower','Sort the ribbons','Walk the flowerbeds','Sew by lamplight'],
 ['Calcifer','A star that fell to earth','The moving castle','A weary flame needs help before the castle takes its next step.','Cooking, a lantern forge and a castle summons','wood','Toast breakfast','Run the engines','Watch for meteors'],
 ['Howl','The wizard’s broken heart','The moving castle','A door with three colours opens onto three parts of a missing memory.','Wings, a magical door and a secret meadow','star','Study the star charts','Inspect the door','Look for a way home']
].map(([name,title,home,blurb,prize,gift,...routine],i)=>({i,name,title,home,blurb,prize,gift,routine}))
export const areas={sanctuary:'Beyond the Heart Tree',expedition:'Valley expeditions',estate:'Homestead',dwelling:'Village cottage',loft:'Heart Tree library',grotto:'Crystal grotto',isle:'Sky island',village:'Woodland Village',castle:'The moving castle',bath:'Moonwater Baths',deep:'The drowned shrine',sky:'Cloud Orchard',rose:'Flower Valley',ice:'Glasswinter',sun:'Ember Cliffs',cottage:'The weaving cottage'}
export const resources={wood:'Cedar wood',fruit:'Fruit',herb:'Mint',flower:'Wildflowers',tea:'Herbal tea',fish:'River fish',cloth:'Handwoven cloth',star:'Star pieces',meal:'Hot supper',thread:'Reeds',lamp:'Star lanterns',coin:'Spirit coins'}
const b=bridges[1]
export const sites={
 chihiro:[47,80,'Chihiro'],spring:[55,86,'Spring gate'],mint:[58,59,'Mint garden'],market:[41,78,'Spirit market'],bathgate:[48,77.2,'Bathhouse door'],
 noface:[b.x-2,92,'No-Face'],bench:[b.x-7,91,'Covered bench'],cabin:[-75,51,'Cottage clearing'],reeds:[b.x-6,87,'River reeds'],
 haku:[51,-21,'Haku'],scale:[54,-9,'Dragon scale'],dive:[49,1,'Dive at the blue stone'],sluice:[10,5,'Willow shrine'],sluice2:[16,19,'Moon shrine'],sluice3:[35,20,'Reed shrine'],fish:[21,24,'Fishing bank'],
 sophie:[91,75,'Sophie'],flowers:[82,67,'Wildflowers'],stall:[92,72.7,'Hat shop'],castleGate:[-39,87,'Castle boarding bell'],meteor:[-53,92,'Stardust hollow'],storm:[62,-72,'Sky lookout'],peak:[-10,-102,'Great Totoro'],
 calcifer:[-8,-5,'Calcifer','castle'],howl:[7,-4,'Howl','castle'],engine:[0,-5,'Brass engine','castle'],kitchen:[-8,3.5,'Kitchen','castle'],bed:[8,4,'Your bedroom','castle'],porch:[0,7,'Observation deck','castle'],portal:[9,-6.5,'Colour door','castle'],exit:[0,8.6,'Return to the valley','castle'],
 basin:[-4,-3,'Herbal bath','bath'],patient:[4,-2,'A muddy guest','bath'],reception:[0,3,'Guest book','bath'],
 loom:[-3,-1,'Loom','cottage'],meal:[3,-1,'Tea table','cottage'],
 tablet:[-5,-4,'Stone inscription','deep'],pearl:[5,0,'Pearl lantern','deep'],cloud:[1,-4,'Sky orchard','sky'],
 red:[-2,-4,'Petal mirror','rose'],blue:[4,-3,'Frost mirror','ice'],amber:[-4,2,'Fire mirror','sun']
}
export const puzzles={
 stream:['Turn the stream','Follow the carved channels from the high spring to the low pool.',['High spring','Mill race','Low pool'],[0,1,2]],
 tea:['Brew the infusion','Warm the water before adding mint. Finish with a little berry juice.',['Mint','Water','Berries'],[1,0,2]],
 weave:['Under and over','The reed crosses above twice, dips below, then rises once more.',['Over','Under'],[0,0,1,0]],
 name:['Read the water','Begin at the cloud. Follow a raindrop all the way to the sea.',['River','Cloud','Sea','Spring'],[1,3,0,2]],
 river:['Open the channels','Follow the leaf. Left fork, right fork, then the lower pool.',['Right','Pool','Left'],[2,0,1]],
 moon:['Follow the moon','The carving begins in darkness, grows round and fades to a sliver.',['Full','New','Crescent'],[1,2,0,2]],
 reed:['Read the reeds','The tallest bends first. The shortest bends last.',['Middle','Short','Tall'],[2,0,1]],
 sew:['The travelling stitch','Thread the needle, fold the brim, stitch it twice and tie off.',['Stitch','Thread','Tie','Fold'],[1,3,0,0,2]],
 gear:['Set the pressure','Prime with air. Add fire, turn the wheel, vent the steam.',['Fire','Vent','Air','Wheel'],[2,0,3,1]],
 cook:['A supper for two','Heat the pan, turn the fish, scatter herbs, then serve.',['Pan','Serve','Herbs','Fish'],[0,3,2,1]],
 fire:['Feed the furnace','Lay down wood, let the star catch, and fan it twice.',['Fan','Star','Wood'],[2,1,0,0]],
 rose:['A summer memory','Order the flower’s life from the beginning.',['Bloom','Seed','Bud','Sprout'],[1,3,2,0]],
 ice:['A reflected memory','The ice reverses the marks on the door. The marks read moon, leaf, star, sun.',['Moon','Sun','Leaf','Star'],[1,3,2,0]],
 sun:['A hearth memory','The largest light gives way to the smallest.',['Lantern','Sun','Spark','Bonfire'],[1,3,0,2]],
 heart:['Put the door back together','Set the dial to the colours of the meadow, the frost and the flame, in that order.',['Amber','Rose','Blue'],[1,2,0]]
}
// Location, action, dialogue, activity, cost, yield. Stories can be tracked independently.
export const stories=[
 [
 ['chihiro','Meet Chihiro','The water stopped running. I promised the last guest a warm bath. Would you stay to help?','choice'],
 ['bathgate','Mend the bathhouse steps','Two cedar planks should hold. Chop a tree and collect the logs.','repair',{wood:2}],
 ['spring','Restore the spring','The stones used to guide the water down to the village.','stream'],
 ['mint','Plant a bed of mint','Tuck a cutting into this wet soil. Come back when it has leaves.','grow'],
 ['mint','Gather fresh mint','The new leaves smell like rain. Take them to the bathhouse.','harvest',null,{herb:3}],
 ['basin','Prepare a healing bath','The little guest needs something gentle. Let’s try the mint.','tea',{herb:1},{tea:2}],
 ['patient','Help the guest','Through the mud you see two frightened eyes. Will you give it room to climb in?','bathe'],
 ['chihiro','Welcome the first guests','You can see the windows glowing from the bridge! I saved you a place at the counter.','finish']
 ],
 [
 ['noface','Meet the masked stranger','He stands in the drizzle. When you take a step back, he lifts one hand.','shelter'],
 ['bench','Share the covered bench','A pile of gold appears. He watches your face instead of the coins.','giftChoice'],
 ['reeds','Cut river reeds','He turns one reed over and over, trying to make a pattern.','gather',null,{thread:4}],
 ['cabin','Build a quiet cottage','Two pieces of wood, some reeds and a window facing the trees.','repair',{wood:2,thread:1}],
 ['loom','Weave a little runner','He sits at the far end of the loom. For once you can work together.','weave',{thread:2},{cloth:2}],
 ['meal','Share a simple meal','He slides half the fruit back across the table. There is a place set for you.','finish',{fruit:1}]
 ],
 [
 ['haku','Meet Haku at the falls','A white shape keeps circling the lake. It knows my shadow but I cannot remember its path.','choice'],
 ['scale','Trace a fallen scale','A glint of turquoise drifts south towards a blue stone.','gather'],
 ['tablet','Read the sunken tablet','There was a river here long before there was a lake. Where does a river begin?','name'],
 ['pearl','Light the pearl lantern','Three channels on the lake shore begin to shine. Follow them upstream.','gather'],
 ['sluice','Wake the willow shrine','A leaf circles the still water.','river'],
 ['sluice2','Wake the moon shrine','There is a reflection even in the daytime.','moon'],
 ['sluice3','Wake the reed shrine','The breeze returns to the riverbank.','reed'],
 ['haku','Return the river’s memory','I remember the bends beneath the orchards. Come with me. I want to show you where the clouds grow.','finish']
 ],
 [
 ['sophie','Meet the hatmaker','I brought a trunk of hats across the hills. My workroom seems to have walked away without me.','choice'],
 ['bed','Tidy the guest bedroom','The floor is under there somewhere. Sort the old ribbons from the dust.','tidy'],
 ['flowers','Gather meadow dyes','Choose the brightest petals. Colour lasts longer when it carries a memory.','gather',null,{flower:4}],
 ['stall','Build a little hat shop','We can hang a sign here where everyone can find it.','repair',{wood:2}],
 ['sophie','Sew a straw hat','A small brim for the sun, a small bow for the breeze.','sew',{flower:1}],
 ['sophie','Choose a ribbon','When I see this hat, I remember making things because I loved them. Shall we try a colour?','dye'],
 ['sophie','Open the shop','I look different some mornings. You always recognise me. That means rather a lot.','finish']
 ],
 [
 ['calcifer','Meet the hearth keeper','No wonder the castle keeps stopping. You try walking on four legs before breakfast!','choice'],
 ['calcifer','Feed the hearth','Cedar, please. No damp twigs. I have standards.','repair',{wood:2}],
 ['engine','Repair the walking gears','See that dial? The red bit means we’ve done it wrong.','gear'],
 ['fish','Catch a river fish','Try the quiet pool below the lake. Wait for a tug before you pull.','fish',null,{fish:1}],
 ['kitchen','Cook a hot supper','I’ll handle the heat. You handle the timing.','cook',{fish:1},{meal:2}],
 ['meteor','Catch a falling star','A little shower of stars. Hold your paws out when one glows.','meteor',null,{star:3}],
 ['calcifer','Relight the walking furnace','A spark of starlight and a puff of air. Now those are proper travelling legs!','fire',{star:1},{lamp:2}]
 ],
 [
 ['howl','Visit the wandering wizard','Three doors have forgotten where they lead. You may find bits of me on the other side.','choice'],
 ['portal','Inspect the colour door','Three memories are missing. The first one smells of summer.','gather'],
 ['red','Cross the flower meadow','When I was small I thought a garden could keep the whole world safe.','rose'],
 ['blue','Read the winter mirror','Look carefully. Even the order of things is reversed here.','ice'],
 ['amber','Find the last ember','Even a tiny light can tell someone where home is.','sun'],
 ['storm','Follow the winged shadow','Use the rising air and follow the feathers above the observatory.','soar'],
 ['howl','Return the missing memories','I kept looking for a safe place to hide. I think we’ve made a home instead.','heart']
 ]
]
export const finale=['peak','The night of a thousand lanterns','Six little lights travel up the mountain. A great pair of eyes begins to open.','festival']
export const work={
 mint:['Pick mint','A fresh handful of leaves.','gather',null,{herb:2}],
 flowers:['Gather wildflowers','A handful of fresh colour.','gather',null,{flower:3}],
 reeds:['Gather reeds','Leave enough for the nesting birds.','gather',null,{thread:3}],
 fish:['Fish in the river','Watch the float. Wait for the bite.','fish',null,{fish:1}],
 loom:['Weave cloth','Two reeds make one sheet.','weave',{thread:2},{cloth:1}],
 kitchen:['Make supper','Pan-fry your catch in the castle kitchen.','cook',{fish:1},{meal:2}],
 basin:['Brew herbal tea','A sprig of mint warms the whole pot.','tea',{herb:1},{tea:2}],
 meteor:['Catch starlight','Watch the night sky.','meteor',null,{star:2}],
 engine:['Forge star lanterns','Turn a star piece and a log into two lanterns.','fire',{wood:1,star:1},{lamp:2}],
 cloud:['Pick cloud berries','These berries grow above the valley.','gather',null,{fruit:3}]
}
