import {crops} from './farm.js'

// Sixteen-pixel item stamps. The menu and the in-world strip share the artwork.
const stamps={
 spirit:[
 '..........kk....','.....kk..kLgkk..','.....kLkkLGGgk..','......kgGGgkk...','....kkkkdkk.....','...kttttttkk....','..ktTtbbbbbbk...','.ktTtbtbtbtbbk..','.kbbdbbbbbdbdk..','..kdPPPPPPddk...','..kpHPPPPppdk...','...kHPPPppdk....','...kPPpppbdk....','....kbppbdk.....','.....kbbdk......','......kkk.......'],
 wood:[
 '..........kkk...','........kkTttk..','......kkTtbbbdk.','....kkTttbbdbbk.','..kkTtbbbdbdbdk.','.kttttbbbdbdbdk.','ktTTTttkdbdbbdk.','kToooTtkbbdbddk.','kToTootkdbdddk..','kTootoTkdddk....','.kTTTTtkdk.....','..ktttkdk.......','...kkk..........'],
 fence:[
 '...kk.......kk..','..kTtk.....kTtk.','..kttk..kkkktbk.','..ktbkkkTTTktbk.','.kTTTTttbbbktbk.','.ktttbbbkkkktbk.','.kkbbkkk...ktbk.','..ktbk..kkkktbk.','..ktbkkkTTTktbk.','.kTTTTttbbbktbk.','.ktttbbbkkkktbk.','.kkbbkkk...ktbk.','..ktbk.....ktbk.','..kbbk.....kkk..','...kk...........'],
 pouch:[
 '....kk....kkk...','...kLGk..kLLgk..','....kgGkkGggk...','.....kkgGkkk....','....kTTttTTk....','.....kbbdbk.....','....kTTttttk....','...kToTTTttbk...','..kToTTkkkttbk..','..kTTTkHPPktbk..','..kTtkHPpppktk..','..kttkPPpppktk..','..kttbkpppktbk..','...kbttkkkbbk...','....kbbbbbkk....','.....kkkkk......'],
 fruit:[
 '.........kkkk...','..kkkk..kLLLGk..','..kLLGkkGGggk...','...kGGgggkkk....','....kkkkkkkkk...','..kkHHPPkHPPPk..','.kHHPppkHHPpppk.','.kPPPppkPPPpppk.','.kPppkkkkkpppdk.','..kdkkHHPPkkdk..','...kHHPppppkk...','...kPPPppppk....','...kPPppppdk....','....kppppdk.....','.....kkkkk......']
}
const common={k:'#211824',g:'#3f7534',G:'#83b83b',L:'#c7e671',T:'#ffc978',t:'#d99142',o:'#ffebac',b:'#935027',d:'#512d26'}
const colors=[['#ffd7b5','#fd5260','#b42649'],['#c7faff','#7fafff','#4552b3'],['#fff4ab','#ffbd32','#d7641d']]
let icons
export function stampsForBag(){
 if(icons)return icons
 icons=['spirit','wood','fence','pouch','pouch','pouch','fruit','fruit','fruit'].map((kind,i)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=16
  const p=canvas.getContext('2d')
  const [H,P,low]=colors[i<3?2:i%3],ink={...common,H,P,p:low}
  stamps[kind].forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v!=='.'){p.fillStyle=ink[v];p.fillRect(x,y+(kind==='wood'?2:0),1,1)}
  }))
  return {canvas,url:canvas.toDataURL()}
 })
 return icons
}
export const titles=['Spirit seeds','Wood','Fence',...crops.map(q=>q.name+' seeds'),...crops.map(q=>q.fruit)]
export const counts=g=>[g.seeds,g.farm.wood,g.farm.fences,...g.farm.seeds,...g.farm.fruit]
export const slotIds=Object.freeze(titles.map((_,i)=>i))
