import {catalogue,availableAcorns} from '../src/tailor.js'
import {actionsForMenu} from '../src/actions.js'
export async function shopRoute({g,hero,stageAt,snap,check,send,key,hold}){
 const dialog=document.querySelector('#satchel')
 const btn=id=>dialog.querySelector('[data-run="'+id+'"]')
 const choose=id=>{
  const q=btn(id)
  if(!q||q.disabled)throw Error('Shop control unavailable: '+id+' '+dialog.innerText.slice(0,140))
  q.click()
 }
 g.mode=0;g.valley.state.hat=g.valley.state.sash=g.valley.state.light=false;g.valley.state.outfit=0
 stageAt(0,48,0,.045,0);g.zoom=6.4;g.free=false
 const options=actionsForMenu(g).map(a=>a.id)
 check('Shop immediately follows Barber in Actions',options[options.indexOf('barber')+1]==='shop')
 g.seeds=0;g.trail.clear();g.action('shop')
 check('No overdrafts with an empty wallet',btn('pay-seed').disabled&&btn('pay-acorn').disabled)
 choose('lesson')
 check('Shopping lesson explains spirit seeds without purchase controls',dialog.querySelectorAll('.shopLesson li').length===3&&dialog.innerText.includes('spirit seeds')&&!btn('pay-seed'))
 choose('sample')
 check('Moustache preview is free and opens the right price',btn('try-curl').classList.contains('active')&&btn('pay-seed').innerText.includes('4 spirit seeds')&&!g.seeds&&!g.wardrobe.owned.length)
 choose('lesson');choose('lesson')
 check('Closing the tutorial keeps the chosen accessory',btn('try-curl').classList.contains('active'))
 choose('barber');choose('wardrobe')
 check('Unpurchased clothing is unavailable',!dialog.querySelector('[data-run^="wear-"]'))
 key('Escape')
 g.seeds=300;g.trail.add(1)
 const c=document.createElement('canvas');c.width=1200;c.height=330*Math.ceil(catalogue.length/4)
 const ctx=c.getContext('2d');ctx.fillStyle='#b2d9c0';ctx.fillRect(0,0,c.width,c.height)
 const first=g.seeds
 g.action('shop')
 for(const [j,p] of catalogue.entries()){
  choose('rack-'+p.slot);choose('try-'+p.id)
  const canvas=dialog.querySelector('#portrait canvas')
  ctx.drawImage(canvas,300*(j%4),330*Math.floor(j/4),300,330)
  const seeds=g.seeds,credits=availableAcorns(g)
  choose(j===0?'pay-acorn':'pay-seed')
  check(p.name+' bought once at the listed price',g.wardrobe.owned.includes(p.id)&&!btn('pay-seed')&&!btn('pay-acorn')&&!!btn('fit')&&g.seeds===seeds-(j?p.price:0)&&availableAcorns(g)===credits-(j?0:1))
 }
 await send('shop-samples.jpg',await new Promise(r=>c.toBlob(r,'image/jpeg',.97)))
 check('Spending a mountain acorn preserves trail progress',availableAcorns(g)===0&&g.trail.has(1)&&g.trail.size===1)
 check('Previewing all items spends only their purchase price',g.seeds===first-catalogue.slice(1).reduce((sum,p)=>sum+p.price,0)&&!Object.keys(g.wardrobe.equipped).length)
 choose('fit')
 check('Try in Barber selects the purchased piece',btn('wear-'+catalogue.at(-1).id).classList.contains('active')&&btn('wardrobe').classList.contains('active'))
 dialog.style.maxHeight='440px'
 choose('wear-frog');choose('wear-hearts');choose('wear-raincoat')
 const main=dialog.querySelector('main')
 check('Scrolling to select a coat keeps the button in view',btn('wear-raincoat').getBoundingClientRect().bottom<=main.getBoundingClientRect().bottom+1)
 choose('wear-curl')
 const pane=dialog.querySelector('main')
 check('Picking a moustache in a short dialog scrolls it into view',btn('wear-curl').getBoundingClientRect().bottom<=pane.getBoundingClientRect().bottom+1)
 dialog.style.removeProperty('max-height')
 key('Escape')
 check('Dismissing a draft keeps all purchases',g.wardrobe.owned.length===catalogue.length&&!Object.keys(g.wardrobe.equipped).length)
 for(const [j,set] of [['raincoat','frog','round','curl'],['tux','topper','shade','walrus'],['stripes','toadstool','hearts','snow'],
  ['ranger','scout','aviator','duke'],['astral','wizard','twinkle','sage'],['bumble','antenna','daisy','sprig']].entries()){
  g.satchel.open('barber');choose('wardrobe')
  set.forEach(id=>choose('wear-'+id));choose('apply')
  hold(2);g.toastTime=0
  const active=[]
  hero.root.traverseVisible(o=>{if(o.name.startsWith('Tailor · '))active.push(o.name.slice(9))})
  check('Saved look '+j+' uses four matching accessories and two moving sleeves',set.every(id=>active.includes(id))&&active.length===6)
  await snap('wear-'+j)
  if(!j){
   g.heading=Math.PI;hold(2);await snap('duck')
   key('I');hold(4);check('Jacket remains visible in Orchard House',hero.root.getObjectByName('Tailor · raincoat').visible)
   key('I');stageAt(0,48,0,.045,0);g.zoom=6.4
  }
 }
 g.satchel.open('barber');choose('wardrobe');choose('off-lip');choose('apply')
 check('Removing one item leaves the other three intact',!g.wardrobe.equipped.lip&&Object.keys(g.wardrobe.equipped).length===3)
 g.satchel.open('barber');choose('wardrobe');choose('undress')
 check('Taking off all clothing stays a preview until saved',btn('undress').disabled&&Object.keys(g.wardrobe.equipped).length===3)
 choose('reset');choose('apply')
 check('Reset clears the outfit and keeps purchases',g.wardrobe.owned.length===catalogue.length&&!Object.keys(g.wardrobe.equipped).length)
 for(const face of [1,2,3,0]){
  g.satchel.open('barber');choose('pick-3-'+face);choose('apply');hold(2)
  check('Only Rainy day carries the umbrella · look '+face,g.farm.style[3]===face&&hero.root.getObjectByName('Rain umbrella').visible===(face===1))
 }
}
