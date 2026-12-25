import {regions} from './regionList.js'
export const racks={coat:'Clothes',hat:'Hats',eyes:'Glasses',lip:'Moustaches'}
export const catalogue=[
 ['raincoat','coat','Puddle jumper',12,'A buttercup rain jacket with a duck on the back.'],
 ['stripes','coat','Berry sailor',8,'A raspberry jumper with cream stripes and a sailor collar.'],
 ['tux','coat','Very important guest',15,'Midnight velvet, brass buttons and a cherry bow tie.'],
 ['frog','hat','Frog in a fog',9,'Two extra eyes for spotting puddles.'],
 ['toadstool','hat','Mushroom cap',7,'A spotty red roof for two pointy ears.'],
 ['topper','hat','Tiny tycoon',10,'A very small top hat for a very big head.'],
 ['round','eyes','Professor Acorn',5,'Round brass frames for serious woodland research.'],
 ['shade','eyes','Midnight snack',8,'Dark lenses for covert trips to the berry patch.'],
 ['hearts','eyes','Heart eyes',7,'Rose-coloured frames for the hopeless romantic.'],
 ['curl','lip','Sir Whiskers',4,'Two mighty curls with a mind of their own.'],
 ['walrus','lip','Walrus deluxe',6,'A bushy ginger moustache with room for crumbs.'],
 ['snow','lip','Snow grandpa',9,'A frosty moustache and a beard as soft as a cloud.'],
 ['ranger','coat','Trail ranger',13,'A spruce field jacket with a leather rucksack and a rolled blanket.'],
 ['astral','coat','Moon weaver',14,'A midnight robe with a gold crescent and a sky full of embroidered stars.'],
 ['bumble','coat','Honey bee',11,'Honey stripes and a pair of little wings on your back.'],
 ['scout','hat','Pine scout',9,'A broad felt brim, a leather band and a jay feather.'],
 ['wizard','hat','Wish wizard',12,'A crooked violet hat with a dangling wishing star.'],
 ['antenna','hat','Busy buzzer',8,'A honeycomb cap with two velvet antennae.'],
 ['aviator','eyes','Cloud pilot',8,'Copper goggles with deep teal lenses and gleaming rims.'],
 ['twinkle','eyes','Star gazer',7,'A pair of little golden suns to frame your eyes.'],
 ['daisy','eyes','Daisy days',6,'Pink petal frames fresh from the village flower show.'],
 ['duke','lip','Chestnut duke',6,'A pair of long chestnut braids bound with brass.'],
 ['sage','lip','Moon sage',7,'Wisps of silver curled up towards the stars.'],
 ['sprig','lip','Mr Sprout',4,'Two fresh green leaves, still growing under your nose.']
].map(([id,slot,name,price,line])=>({id,slot,name,price,line}))
// Earned accessories belong to the wardrobe and never appear for sale.
export const outfits=[...catalogue,{id:'finch',slot:'hat',name:'Goldfinch beret'},{id:'starcap',slot:'hat',name:'Starlight cap'},...regions.map((r,i)=>({id:'trail'+i,slot:'hat',name:r.ore+' cap'}))]
export const byId=new Map(outfits.map(p=>[p.id,p]))
export function outfitFor(owned,draft){
 const equipped={}
 for(const k of Object.keys(racks)){
  const id=draft?.[k]
  if(owned.includes(id)&&byId.get(id)?.slot===k)equipped[k]=id
 }
 return equipped
}
export function readWardrobe(raw){
 const owned=outfits.filter(p=>Array.isArray(raw?.owned)&&raw.owned.includes(p.id)).map(p=>p.id)
 const redeemed=Number.isInteger(raw?.redeemed)?Math.max(0,Math.min(7,raw.redeemed,owned.length)):0
 return {owned,redeemed,equipped:outfitFor(owned,raw?.equipped)}
}
// A stamp is a one-use allowance. It never removes a marker from the trail.
export const availableAcorns=g=>Math.max(0,g.trail.size-g.wardrobe.redeemed)
export function purchase(g,id,currency){
 const w=g.wardrobe,p=byId.get(id)
 if(!p||!catalogue.includes(p)||w.owned.includes(id))return false
 if(currency==='seed'){
  if(g.seeds<p.price)return false
  g.seeds-=p.price
 }else if(currency==='acorn'){
  if(!availableAcorns(g))return false
  w.redeemed++
 }else return false
 w.owned.push(id)
 // Save the wallet and its corresponding purchase together.
 g.save()
 return true
}
export function saveWardrobe(g,draft){
 g.wardrobe.equipped=outfitFor(g.wardrobe.owned,draft)
 g.save()
}
