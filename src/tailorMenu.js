import {catalogue,outfits,racks,byId,availableAcorns,purchase} from './tailor.js'

const art={
 ranger:'<path fill="#42735e" d="M14 8h20l12 20-8 5-4-8 2 17H12l2-17-4 8-8-5Z"/><path fill="#dda76c" d="m14 8 6-3 4 9 4-9 6 3-10 12z"/><path d="M24 20v22M14 27h7v7h-7zm13 0h7v7h-7z"/>',
 astral:'<path fill="#51488e" d="m16 7 8 5 8-5 13 25-10 4-2-6 2 12H13l2-12-2 6-10-4Z"/><path fill="#ffdc75" d="M26 16a9 9 0 1 0 5 15q-14 0-5-15Z"/><path stroke="#ffda65" d="M30 19v6m-3-3h6M14 39h20"/>',
 bumble:'<path fill="#ffc64d" d="M24 10C4 10 4 42 24 43 44 42 44 10 24 10Z"/><path stroke="#432e28" stroke-width="5" d="M12 25h24M14 35h20"/><path fill="#c9f6ef" d="M23 19Q-1 28 4 9q6-9 19 10Zm2 0q24 9 19-10-6-9-19 10Z"/>',
 scout:'<ellipse fill="#936238" cx="24" cy="30" rx="22" ry="8"/><path fill="#c89358" d="m10 29 4-16q5-6 10-1 11-7 12 4l2 13q-12 5-28 0Z"/><path stroke-width="4" d="M13 24q10 4 23 0"/><path fill="#64bccc" d="M32 22Q32 5 44 4q-1 11-12 18Z"/>',
 wizard:'<path fill="#665597" d="M8 32Q21-6 40 11q-14-3 0 21Z"/><path fill="#ffbf5e" d="M11 25h25l2 6H9Z"/><ellipse cx="24" cy="34" rx="22" ry="5" fill="#55417c"/><path fill="#ffdc80" d="m40 9 4 6-4 6-4-6z"/>',
 antenna:'<path fill="#fabb32" d="M6 35q0-33 18-24 18-9 18 24Z"/><path stroke-width="5" d="M11 23h26M7 35h34"/><path d="M18 15 9 6m21 9 9-9"/><g fill="#483328"><circle cx="9" cy="6" r="4"/><circle cx="39" cy="6" r="4"/></g>',
 aviator:'<path stroke-width="5" d="M3 24h42"/><g fill="#257887" stroke="#ad612a" stroke-width="4"><circle cx="12" cy="24" r="9"/><circle cx="36" cy="24" r="9"/></g><path stroke="#dcfffb" d="m7 23 5-4m19 4 5-4"/>',
 twinkle:'<path d="M20 24q4-6 8 0"/><path fill="#ffd35f" d="m12 12 4 8 8 1-6 6 1 9-7-5-7 5 1-9-5-6 8-1Zm24 0 4 8 7 1-5 6 1 9-7-5-7 5 1-9-6-6 8-1Z"/>',
 daisy:'<path d="M18 24h12"/><g stroke="#cb5471" stroke-width="7" stroke-dasharray="1 6"><circle cx="12" cy="24" r="8"/><circle cx="36" cy="24" r="8"/></g><g stroke="#e29a25" fill="#fff1b4"><circle cx="12" cy="24" r="6"/><circle cx="36" cy="24" r="6"/></g>',
 duke:'<path fill="#874529" d="M24 21q-9 0-9 19L6 36Q4 7 24 12q20-5 18 24l-9 4q0-19-9-19Z"/><path stroke="#ffcb69" stroke-width="4" d="M6 30h9m18 0h9"/>',
 sage:'<path fill="#e5f4ff" d="M24 23Q16 13 4 9q0 25 20 20Q44 34 44 9 32 13 24 23Z"/><path d="M24 25Q10 26 7 17m17 8q14 1 17-8"/>',
 sprig:'<path fill="#87b645" d="M24 27Q24 11 2 14q3 23 22 13 19 10 22-13-22-3-22 13Z"/><path d="m10 20 14 7 14-7"/>',
 finch:'<path fill="#e7a338" d="M3 28Q2 14 20 12q17-4 25 10l-5 9H8Z"/><path fill="#91502a" d="M10 30h28v6H10z"/><path fill="#f8d971" d="M30 23Q31 8 43 7 43 18 30 23Z"/>',
 starcap:'<path fill="#274166" d="M6 32Q12 9 24 8q12 1 18 24z"/><path fill="#f9f1e6" d="M5 32h38v7H5z"/><path fill="#ffcd53" d="m24 15 2 5h5l-4 4 2 6-5-4-5 4 2-6-4-4h5z"/>',
 raincoat:'<path fill="#f5b126" d="m12 10 7-4h10l7 4 10 19-8 4-4-6 2 15H12l2-15-4 6-8-4z"/><path fill="#ffe59a" d="M13 10Q24-6 35 10L24 18Z"/><path d="M24 17v24m-9-12h5m8 0h5M24 21h2m-2 6h2m-2 6h2"/>',
 stripes:'<path fill="#ca524c" d="m15 8 9 6 9-6 13 21-7 4-5-7v15H14V26l-5 7-7-4z"/><path stroke="#fff1cf" stroke-width="4" d="M15 22h18M15 29h18M15 36h18"/><path fill="#38516a" d="M12 10l5-5 7 6 7-6 5 5-12 11z"/>',
 tux:'<path fill="#344461" d="m16 6-8 6-6 21 8 2 3-9-1 16h24l-1-16 3 9 8-2-6-21-8-6z"/><path fill="#fff8dc" d="m16 6 8 22 8-22z"/><path fill="#dc4147" d="m16 8 8 4 8-4v9l-8-3-8 3z"/><path stroke="#efb74e" d="M23 32h2m-2 5h2"/>',
 frog:'<path fill="#8cb859" d="M9 28Q9 8 24 9t15 19Q24 41 9 28Z"/><path fill="#bcdb70" d="M8 25Q24 31 40 25L46 33Q24 43 2 33Z"/><g fill="#fff8db"><circle cx="16" cy="13" r="7"/><circle cx="32" cy="13" r="7"/></g><g fill="#302823"><circle cx="17" cy="13" r="2.6"/><circle cx="31" cy="13" r="2.6"/></g><path d="M20 22q4 4 8 0"/>',
 toadstool:'<ellipse fill="#ffebb4" cx="24" cy="31" rx="22" ry="7"/><path fill="#d94937" d="M2 30C4-2 44-2 46 30Q24 39 2 30Z"/><g stroke="none" fill="#fff3ce"><circle cx="13" cy="24" r="4"/><circle cx="24" cy="14" r="4.6"/><circle cx="34" cy="26" r="5"/></g>',
 topper:'<ellipse fill="#312840" cx="24" cy="36" rx="21" ry="6"/><path fill="#494060" d="M10 7Q24 2 38 7l-3 28q-11 5-22 0z"/><path fill="#eb5e58" d="M12 26q12 5 24 0l-1 8q-11 5-22 0z"/><path stroke="#ffcd66" d="M22 29h6v6h-6z"/>',
 round:'<g fill="#fcf9db" stroke-width="3" stroke="#995b22"><circle cx="12" cy="24" r="9"/><circle cx="36" cy="24" r="9"/><path d="M21 23q3-5 6 0M3 20 1 16m44 4 2-4"/></g><path stroke="#e2af52" d="m7 24 5-5m19 5 5-5"/>',
 shade:'<path stroke-width="3" d="M3 18h42M18 24q6-6 12 0"/><path fill="#283a50" d="M2 18h19q0 16-10 15T2 18Zm25 0h19q0 16-10 15t-9-15Z"/><path stroke="#9bcce8" d="m6 25 5-5m20 5 5-5"/>',
 hearts:'<path fill="#ef7490" d="M12 17C4 7-6 21 12 34c18-13 8-27 0-17Zm24 0c-8-10-18 4 0 17 18-13 8-27 0-17Z"/><path d="M20 21q4-4 8 0"/><path stroke="#fff1d3" d="m5 21 2-3m22 3 2-3"/>',
 curl:'<path fill="#493039" d="M24 19C15 12 9 34 3 22q-1-4 5-3C2 13-3 26 6 30q10 4 18-5 8 9 18 5c9-4 4-17-2-11q6-1 5 3c-6 12-12-10-21-3Z"/>',
 walrus:'<path fill="#cc632e" d="M24 14Q5 8 4 35l10-8-2 6 12-9 12 9-2-6 10 8Q43 8 24 14Z"/><path d="m16 19-5 5m21-5 5 5"/>',
 snow:'<path fill="#fff9e9" d="M8 22q7-16 16-8 9-8 16 8l-5 1q6 11-11 19Q7 34 13 23Z"/><path d="M24 17Q16 31 5 22m19-5q8 14 19 5M20 30l4 6 4-6"/>'
}
function icon(id){
 if(id.startsWith('trail')&&!art[id]){
  const k=Number(id.at(-1)),c=['50ae66','329dcc','97cbea','4ac3b2','d48346','9972cf'][k]
  const top=['M24 19Q8 16 12 4q11 4 12 15Q26 6 37 4Q35 17 24 19Z','M13 22 9 9h30l-4 13Z','M17 11a7 7 0 1 1 14 0a7 7 0 1 1-14 0','M24 22Q8 22 7 11l11 3 6-10 6 10 11-3Q40 22 24 22','M12 21 7 6l11 8 6-11 6 11L41 6l-5 15','M11 29Q2 24 2 9l15 10h14L46 9q-1 16-9 20'][k]
  art[id]='<path fill="'+(['#7dbe47','#ffffff','#fffefa','#ffadbc','#ffc43c','#ffffff'][k])+'" d="'+top+'"/><path fill="#'+c+'" d="M8 33Q8 14 24 14T40 33Z"/><path fill="#fffbd4" d="M4 32h40v6H4Z"/><path fill="#ffd357" d="m24 19 5 6-5 6-5-6Z"/>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#493729" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+art[id]+'</svg>'
}
const btn=(id,label,active=false,disabled=false)=>'<button type="button" data-run="'+id+'" class="'+(active?'active':'')+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
export function tailorMenu(g){
 const w=g.wardrobe
 let gear,selected,pane,note,lesson
 function reset(){
  gear={...w.equipped};selected=catalogue[0];pane='style';note='';lesson=false
 }
 function mirror(){
  return '<section class="mirror"><div id="portrait"></div><div class="turn">'+btn('left','↶ Turn left')+btn('right','Turn right ↷')+'</div></section>'
 }
 function preview(shop){return shop?{...gear,[selected.slot]:selected.id}:gear}
 function closet(){
  let html='<div class="wardrobe">'
  if(!w.owned.length)html+='<div class="empty">Your wardrobe is waiting. Visit the shop to try on a jacket, hat, glasses or a very fine moustache.</div>'
  for(const [key,label]of Object.entries(racks)){
   const owned=outfits.filter(c=>c.slot===key&&w.owned.includes(c.id))
   if(!owned.length)continue
   html+='<fieldset><legend>'+label+'</legend><div class="rack">'+btn('off-'+key,'None',!gear[key])+owned.map(p=>btn('wear-'+p.id,icon(p.id)+p.name,gear[key]===p.id)).join('')+'</div></fieldset>'
  }
  return html+'<div class="row">'+btn('shop','Visit Acorn Shop')+btn('undress','Take all off',false,!Object.keys(gear).length)+'</div></div>'
 }
 function barberPane(style){
  return '<div class="studio">'+mirror()+'<div class="looks"><div class="switcher">'+btn('style','Hair & fur',pane==='style')+btn('wardrobe','Wardrobe · '+w.owned.length,pane==='wardrobe')+'</div>'+
   (pane==='style'?style+(gear.hat?'<p class="shopNote">Remove your hat in Wardrobe to see your hair and accessories.</p>':''):closet())+'<div class="row finish">'+btn('reset','Reset')+btn('apply','Save look',true)+'</div></div></div>'
 }
 function shoppingLesson(){
  const sample=byId.get('curl')
  return `<section class="shopLesson" aria-label="Buying accessories">
   <h3>Your first accessory</h3>
   <ol>
    <li><strong>Gather spirit seeds</strong>Break a crate or chop a tree. Walk over the glowing drop. One tree gives you 4 spirit seeds.</li>
    <li><strong>Try something on</strong>Preview any accessory for free. To keep ${sample.name}, choose <b>Buy · ${sample.price} spirit seeds</b>.</li>
    <li><strong>Wear it in the valley</strong>Choose <b>Try in Barber</b>, then <b>Save look</b>. Your purchases stay in <b>Barber → Wardrobe</b>.</li>
   </ol>
   <button type="button" data-run="sample" class="active">${icon(sample.id)}<span>Preview ${sample.name}<small>Free to try · ${w.owned.includes(sample.id)?'Owned':sample.price+' spirit seeds to buy'}</small></span></button>
  </section>`
 }
 function shop(){
  const {id,name,slot,price,line}=selected,owned=w.owned.includes(id),credit=availableAcorns(g)
  const options=catalogue.filter(p=>p.slot===slot).map(p=>{
   const label=w.owned.includes(p.id)?'Owned':p.price+' seeds'
   return btn('try-'+p.id,icon(p.id)+'<span>'+p.name+'</span><small>'+label+'</small>',id===p.id)
  }).join('')
  const cost=owned?btn('fit','Try in Barber',true):
   btn('pay-seed','Buy · '+price+' spirit seeds',true,g.seeds<price)+btn('pay-acorn','Buy · 1 acorn',false,!credit)
  const shortfall=price-g.seeds
  let hint='Each mountain acorn can be spent once. Your trail progress stays intact.'
  if(owned)hint='Yours to wear. Choose Save look in the Barber.'
  else if(shortfall>0&&!credit)hint='Collect '+shortfall+' more spirit seed'+(shortfall===1?'':'s')+(g.trail.size===7?'.':' or find a mountain acorn.')
  const head='<div class="studio store">'+mirror()+'<section class="boutique"><div class="row shopHead"><h2>Acorn Shop</h2>'+btn('lesson',lesson?'Back to shop':'How to buy accessories')+'</div>'+
   '<div class="wallet"><span>'+g.seeds+' spirit seed'+(g.seeds===1?'':'s')+'</span><span>'+credit+' acorn'+(credit===1?'':'s')+'</span></div>'
  if(lesson)return head+shoppingLesson()+'</section></div>'
  return head+
  '<div class="switcher categories">'+Object.entries(racks).map(([k,title])=>btn('rack-'+k,title,k===slot)).join('')+'</div><div class="catalogue">'+options+'</div>'+
  '<div class="purchase"><strong>'+name+'</strong><p>'+line+'</p><div class="payments">'+cost+'</div><p class="shopNote" role="status">'+(note||hint)+'</p></div></section></div>'
 }
 function handle(id){
  if(id==='lesson'){lesson=!lesson;return {focus:id}}
  if(id==='sample'){lesson=false;note='';selected=byId.get('curl');return {focus:'try-curl'}}
  const [act,val]=id.split('-')
  const fits=['style','wardrobe','off','undress','wear','rack','try','pay','fit']
  if(!fits.includes(act))return
  note=''
  if(act==='style'||act==='wardrobe')pane=act
  if(act==='off')delete gear[val]
  if(act==='undress')gear={}
  if(act==='wear'&&w.owned.includes(val))gear[byId.get(val).slot]=val
  if(act==='rack')selected=catalogue.find(p=>p.slot===val)
  if(act==='try')selected=byId.get(val)
  if(act==='pay'){
   if(purchase(g,selected.id,val)){
    note='Added to your wardrobe. Try it in the Barber and save your look.'
    return {focus:'fit'}
   }
   return {focus:'try-'+selected.id}
  }
  if(act==='fit'&&w.owned.includes(selected.id)){
   gear[selected.slot]=selected.id;pane='wardrobe'
   return {barber:true,focus:'wear-'+selected.id}
  }
  return {focus:id}
 }
 return {reset,preview,barberPane,shop,handle,get gear(){return gear}}
}
