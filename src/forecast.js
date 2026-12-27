// The saved draw is both the public forecast and the next actual event.
export function forecast(s,preference,seed){
 if(!s.deck){
  const index=s.index
  s.deck={seed:seed>>>0,recent:[index],pool:Array.from({length:8},(_,i)=>i).filter(i=>i!==index),variant:0}
 }
 const d=s.deck
 if(d.next!=null)return d.next
 if(!d.pool.length)d.pool=[0,1,2,3,4,5,6,7]
 const random=()=>((d.seed=(Math.imul(1664525,d.seed)+1013904223)>>>0)/4294967296)
 const choices=d.pool.filter(i=>!d.recent.includes(i))
 const weighted=choices.flatMap(i=>preference.includes(i)?[i,i,i]:[i])
 d.next=weighted[Math.floor(random()*weighted.length)]
 d.route=Math.floor(random()*3)
 return d.next
}
export function draw(s,preference){
 const d=s.deck
 s.index=d.next
 d.pool=d.pool.filter(i=>i!==s.index)
 d.recent=[s.index,d.recent[0]];d.next=null;d.variant=d.route
 forecast(s,preference)
}
export function validDeck(d){
 const id=n=>Number.isInteger(n)&&n>=0&&n<8
 const list=a=>Array.isArray(a)&&a.length>0&&a.length<=8&&a.every(id)&&new Set(a).size===a.length
 return !!d&&Number.isInteger(d.seed)&&d.seed>=0&&d.seed<=4294967295&&list(d.pool)&&list(d.recent)&&d.recent.length<=2&&
  d.pool.includes(d.next)&&!d.recent.includes(d.next)&&[0,1,2].includes(d.variant)&&[0,1,2].includes(d.route)
}
