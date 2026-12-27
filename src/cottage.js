// Digits are stable across languages and builds. Only the last three need
// storing, since paint already belongs to the village plot.
export const cottageCode=p=>String(p.paint+1)+(p.trim??'111')
export const validTrim=trim=>typeof trim==='string'&&/^[1-4][1-3]{2}$/.test(trim)
export const validCode=code=>typeof code==='string'&&/^[1-4]{2}[1-3]{2}$/.test(code)

function sketch(code){
 const [paint,roof,porch,garden]=code.split('').map(Number)
 const colour=['','#c84932','#27888a','#e29b30','#83527f'][paint]
 let art='<svg viewBox="0 0 208 162" role="img" aria-label="Cottage preview"><rect width="208" height="162" rx="16" fill="#c4e2dd"/>'+
  '<circle cx="164" cy="35" r="19" fill="#fff3c6"/><path d="M0 96 Q67 18 147 84 Q170 66 208 61 V146 Q208 162 192 162 H16 Q0 162 0 146Z" fill="#93b98b"/>'+
  '<ellipse cx="104" cy="137" rx="89" ry="13" fill="#688958"/><g stroke="#643927" stroke-width="3" stroke-linejoin="round">'+
  '<path fill="#ffecb2" d="M40 134V83L104 39L168 83V134Z"/><path fill="'+colour+'" d="M23 89L104 31L185 89H165L104 46L43 89Z"/>'+
  '<path d="M89 135V87H119V135Z" fill="'+colour+'"/><circle cx="104" cy="101" r="7" fill="#ffdc7c"/>'
 for(const x of [51,131])art+='<g transform="translate('+x+' 95)"><rect width="26" height="27" fill="#ffc956"/><path d="M13 0V27 M0 13H26"/></g>'
 if(roof===2)art+='<path d="M104 35V9M86 15H122L113 8M122 15L113 22" fill="none"/><path d="M95 15Q82 -5 80 14Q84 21 95 15Z" fill="#d8ac4b"/>'
 if(roof===4)art+='<path fill="#ed8b22" d="M104 61L79 41L94 43L92 28L101 35L104 14L111 35L120 26L116 44L130 41Z"/>'
 if(roof===3)art+='<path d="M92 36V15H116V36Z" fill="#ffd764"/><path d="M85 18L104 4L123 18Z" fill="'+colour+'"/><path d="M104 20V35"/>'
 if(porch===2)for(let i=-3;i<=3;i++)art+='<rect x="'+(98+i*12)+'" y="76" width="12" height="16" rx="3" fill="'+(i%2?'#fff6d6':colour)+'" stroke-width="1"/>'
 if(porch===2)art+='<g transform="translate(62 125)" stroke-width="1.5"><circle cy="1" r="5" fill="none"/><path fill="#427b72" d="M-6 2H6V14H-6L-16 1L-6 7Z"/></g>'
 if(porch===3){
  art+='<path d="M50 78Q104 92 158 78" fill="none"/>'
  for(let i=-3;i<=3;i++)art+='<ellipse cx="'+(104+i*16)+'" cy="'+(90-i*i*.7)+'" rx="5" ry="7" fill="#ffc354" stroke-width="1.5"/>'
 }
 for(const x of [42,166]){
  if(garden===2)art+='<path d="M'+x+' 135v-16" stroke-width="5"/><rect x="'+(x-10)+'" y="111" width="20" height="13" rx="4" fill="'+colour+'"/>'
  if(garden===3)art+='<g transform="translate('+x+' 123)"><path d="M-9 0H9L6 15H-6Z" fill="#cf6c45"/><circle cy="-4" r="11" stroke="#44724c" fill="#719959"/><path d="M-7 -8H7M0 -1V-14" stroke="#f7acc3" stroke-width="7"/></g>'
 }
 return art+'</g></svg>'
}

export function designer(t,ui,colors){
 const {s,v}=t,{btn,primary,row,render,heading,close}=ui
 const choices=[['Paint',colors],['Roof',['Plain','Wind vane','Cupola']],['Porch',['Plain','Awning','Lanterns']],['Garden',['Plain','Post boxes','Flower pots']]]
 let active=-1,draft=''
 return (op,i,a,b)=>{
  const p=s.plots[i]
  if(p?.kind!=='home')return
  if(s.sanctuaries?.panels&4&&choices[1][1].length===3)choices[1][1].push('Maple')
  if(op==='decorate'){active=i;draft=cottageCode(p)}
  if(active!==i)return
  const focus='pick:'+i+':'+a+':'+b
  if(op==='pick'){
   if(!choices[a]?.[1]?.[Number(b)-1])return
   const next=draft.slice(0,+a)+b+draft.slice(+a+1)
   if(!validCode(next))return
   draft=next
  }
  if(op==='apply'){
   if(draft!==cottageCode(p)&&!t.change(i,'finish',draft))return
   active=-1;t.approach(i);t.route.goLocal()
   t.g.aim=t.g.stick?.19:.48;t.g.pitch=.128;t.g.arm=null
   close();return
  }
  const scroll=op==='pick'?v.dialog.querySelector('section').scrollTop:0
  const controls=choices.map(([title,labels],k)=>'<fieldset><legend>'+title+'</legend>'+row(...labels.map((label,j)=>
   btn('pick:'+i+':'+k+':'+(j+1),(j+1)+' '+label,false,j+1===+draft[k]?'selected':'')))+'</fieldset>').join('')
  render(heading('Woodland Village','Cottage style')+'<section class="v-style"><div><aside>'+sketch(draft)+
   '<strong aria-live="polite">Design '+draft+'</strong><p>Share these four numbers. Pick the matching option in each row to recreate a design.</p></aside>'+
   '<div>'+controls+'</div></div>'+row(primary('apply:'+i,'Save & view'),btn('decorate:'+i,'Reset preview'),btn('plot:'+i,'Cancel'))+'</section>',
   'town/'+(op==='pick'?focus:'pick:'+i+':0:'+draft[0]))
  for(const el of v.dialog.querySelectorAll('fieldset button'))el.setAttribute('aria-pressed',String(el.classList.contains('selected')))
  const area=v.dialog.querySelector('section')
  area.scrollTop=scroll
 }
}
