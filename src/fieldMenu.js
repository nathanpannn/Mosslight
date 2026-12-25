import {clockLabel} from './clock.js'

export function fieldMenu(g,{action,heading,render,close}){
 const t=g.village,{v}=t
 const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
 const card=(title,line,buttons='')=>'<article><h3>'+title+'</h3><p>'+line+'</p>'+buttons+'</article>'
 return function field(id){
  const previous=v.dialog.querySelector('.v-desk'),offset=previous?.scrollTop||0
  const [key,op,...args]=id.split(':')
  const pages=t.extras.filter(e=>e.page),page=pages.find(e=>e.id===key)||pages[0]
  const button=(k,label,off=false,cls='')=>action('field/'+k,label,cls,off)
  const btn=(k,...a)=>button(page.id+':'+k,...a)
  const primary=(k,label,off)=>btn(k,label,off,'main')
  const visit=q=>{
   if(!v.go(q)){t.notice='Step outside to travel.';return false}
   t.guardian.clear();close();return true
  }
  const ctx={row,btn,primary,button,card,close,visit}
  const content=page.page(ctx,op,...args)
  if(!content)return
  const note=t.notice;t.notice=''
  render(heading('Living world   ·   '+clockLabel(g)+(g.clock.auto?'':'   ·   Fixed'),page.label)+
   '<section class="v-desk"><nav>'+pages.map(e=>button(e.id,e.label,false,page===e?'selected':'')).join('')+'</nav>'+
   (['wildlife','estate','events','guardian'].includes(key)?'<div class="v-stats"><span>'+v.count('wood')+' wood</span><span>'+v.count('fruit')+' fruit</span><span>'+v.count('coin')+' coins</span><span>'+g.seeds+' spirit seeds</span></div>':'')+
   (!g.clock.auto&&!t.s.guardian.fixed?card('Fixed light is on','Keep this light or try a 24-minute day.',row(button('guardian:auto','Use Auto'),button('guardian:fixed','Keep fixed'))):'')+
   (t.s.guardian.trail?button('guardian:pin:','Stop tracking'):'')+
   (note?'<p class="v-note" role="status">'+note+'</p>':'') +content+(key==='wildlife'&&!t.s.guardian.tour?t.guardian.help({...ctx,btn:(id,label)=>button('guardian:'+id,label)}):'')+
   '<footer>'+action(v.zone==='village'?'town/plan':v.zone==='expedition'?'field/journeys':v.zone==='estate'?'field/estate':'book','Back')+action('back','Close')+'</footer></section>','field/'+page.id)
  if(['look','touch','meet','stop','lot','gate'].includes(op)){
   const first=v.dialog.querySelector('article button:enabled')
   first?.focus({preventScroll:true})
   first?.scrollIntoView({block:'nearest'})
  }else v.dialog.querySelector('section').scrollTop=op==='all'||op==='plan'?t.lastOffset||0:0
  if(['look','lot'].includes(op))t.lastOffset=offset
 }
}
