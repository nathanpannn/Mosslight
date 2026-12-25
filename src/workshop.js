import {arrange,spots,furniture} from './cottageFurniture.js'

export function workshop(t,{render,heading,btn}){
 const {v,s,g,dwelling:h}=t
 const icons={chair:'Chair',table:'Tea',bookcase:'Books',sofa:'Sofa',lamp:'Lamp',plant:'Fern',bed:'Bed',chest:'Chest',clock:'Clock'}
 let at=0,choice='chair',moving=false
 return (op,value)=>{
  const layout=()=>h.room().layout||[],previous=v.dialog.querySelector('.c-shop')
  const scroll=previous?.scrollTop||0
  const button=(k,label,off=false,selected=false)=>btn('furnish:'+k,label,selected?'main':'',off)
  const feedback=(kind,text)=>furniture[kind].name+' '+text
  let note=''
  if(!op||/^\d+$/.test(op)){
   at=Number(op||0);moving=false
   if(!spots[at])at=0
   choice=layout()[at]?.kind||Object.keys(furniture).find(k=>s.furniture?.[k])||'chair'
  }else if(op==='spot'){
   const next=Number(value)
   if(moving&&next!==at){
    const swap=!!layout()[next]
    note=arrange(t,'move',at,next)?(swap?'Swapped positions.':'Moved to '+spots[next][3].toLowerCase()+'.'):'Choose another position.'
   }
   moving=false;at=next
   choice=layout()[at]?.kind||choice
  }else if(op==='move')moving=!moving
  else if(op==='item'){choice=value;moving=false}
  else if(['rotate','store','craft','buy','place'].includes(op)){
   const old=layout()[at]?.kind
   if(arrange(t,op,at,choice)){
    note=feedback(op==='rotate'||op==='store'?old:choice,{rotate:'turned.',store:'stored.',craft:'crafted and placed.',buy:'purchased and placed.',place:'placed.'}[op])
    if(old&&!['rotate','store'].includes(op))note+=' Previous piece stored.'
    if(op==='store')choice=old
   }else note='Unable to make that change. Check your supplies and storage.'
  }
  const piece=layout()[at],item=furniture[choice],stored=s.furniture?.[choice]||0
  const cell=i=>{
   const o=layout()[i]
   return button('spot:'+i,'<small>'+spots[i][3]+'</small><b>'+(o?icons[o.kind]+' '+['↓','→','↑','←'][o.turn]:'+')+'</b>',false,i===at)
  }
  const count=Object.values(s.furniture||{}).reduce((a,b)=>a+b,0)
  const grid='<div class="c-grid">'+cell(0)+'<span>Hearth</span>'+cell(1)+[2,3,4,5].map(cell).join('')+cell(6)+'<span>Door</span>'+cell(7)+'</div>'
  const tools=piece?'<div class="row">'+button('rotate','Rotate')+button('move',moving?'Cancel move':'Move')+button('store','Store')+'</div>':''
  const labels=Object.entries(furniture).map(([key,item])=>button('item:'+key,item.name+(s.furniture?.[key]?' · '+s.furniture[key]:''),false,choice===key)).join('')
  const timber=t.skills?.master('crafting')?Math.max(1,item.wood-2):item.wood
  const payment=choice===piece?.kind?'Already here. Choose another spot to add a second one.':
   stored?button('place','Place from storage · '+stored,false,true):
   button('craft','Craft & place · '+timber+' wood',g.farm.wood<timber,true)+button('buy','Buy & place · '+item.seeds+' spirit seeds',g.seeds<item.seeds)
  const tip=moving?'Pick another spot to move or swap pieces.':note||'Shared storage · '+count+' pieces. Replacing furniture stores it. Outdoor projects return timber.'
  render(heading(h.name(),'Furniture')+'<section class="c-shop"><div class="row">'+btn('walk','View room','main')+btn('styleMenu','Finishes')+
   '<b>'+g.farm.wood+' wood · '+g.seeds+' spirit seeds</b></div><p role="status">'+tip+'</p>'+
   '<div class="c-tools"><div><h3>'+spots[at][3]+' · '+(piece?furniture[piece.kind].name:'Empty')+'</h3>'+grid+tools+'</div>'+
   '<div><h3>Storage · '+count+' pieces</h3><div class="c-catalog">'+labels+'</div>'+
   '<div class="row">'+payment+'</div><p>'+(piece&&choice!==piece.kind?'Your old piece will go into storage. ':'')+
   'Gather timber from trees or earn spirit seeds at the village market.</p></div></div>'+
   '<footer>'+btn('walk','View room','main c-small')+btn('out','Step outside')+'</footer></section>',
   'room/furnish:'+(op==='item'?'item:'+choice:'spot:'+at))
  const section=v.dialog.querySelector('.c-shop')
  section.scrollTop=scroll
  for(const el of section.querySelectorAll('.c-grid button,.c-catalog button'))el.setAttribute('aria-pressed',String(el.classList.contains('main')))
 }
}
