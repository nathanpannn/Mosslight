import * as T from 'three'
export {wings,dragon} from './flightArt.js'
import {human} from './costumeArt.js'
import {visitor,hearth} from './spiritArt.js'
const {sin,cos}=Math
const cast=new Map()

// Story, village and festival actors share the same geometry but each
// instance has independent joints. A pose is sampled from absolute time.
export function figure(i,young=false,flying=false){
 const key=i+'-'+young+'-'+flying
 if(!cast.has(key)){
  const model=i===1?visitor():i===4?hearth():human(i,young,flying)
  model.scale.setScalar(i===0?.881:i===2?.97:i===3&&!young?.925:1)
  cast.set(key,model)
 }
 const root=new T.Group(),model=cast.get(key).clone()
 root.name=['Chihiro','No-Face','Haku','Sophie','Calcifer','Howl'][i]
 root.add(model)
 const part=name=>model.getObjectByName(name)
 const upper=part('Shoulders'),head=part('Head'),eyes=part('Eyes'),blink=part('Lids'),tail=part('Tied hair')
 const mask=part('Porcelain mask'),fire=part('Dancing flame')
 const sleeves=[part('Left sleeve'),part('Right sleeve')],feet=[part('Left foot'),part('Right foot')]
 const lean=upper?.rotation.x
 root.userData.pose=(time,walk=false,near=false,indoors=false,chat)=>{
  const t=time+.76*i,breath=sin(t*2.19),step=walk?sin(t*7):0
  const gesture=chat?.speaker===i&&chat.until>time?sin(Math.PI*(chat.until-time)/1.4):0
  root.rotation.x=gesture&&chat.gesture==='nod'?.16*gesture:0
  root.rotation.z=gesture&&chat.gesture==='look'?.095*gesture:0
  const shut=(t+.44)%3.97<.117||(t+2.1)%9.83<.12
  if(mask){
   mask.rotation.y=.104*sin(.71*t)
   mask.rotation.z=.061*cos(.62*t)
   model.rotation.x=.033*sin(.86*t)
   model.position.y=.048+.042*breath
  }else if(fire){
   fire.scale.set(1+.023*sin(10*t),1+.072*sin(t*8)+.035*cos(t*17),1)
   fire.rotation.z=.064*sin(t*5.2)+.029*sin(t*11)
   fire.rotation.x=indoors?-.31:0
   eyes.visible=!shut;blink.visible=shut
  }else{
   head.rotation.y=.096*sin(.91*t)*(near?.33:1)
   head.rotation.z=.045*sin(1.22*t)
   head.rotation.x=(near?-.124:-.022)+.031*breath
   if(tail){tail.rotation.x=.071*sin(2.84*t)+.13*step;tail.rotation.z=.09*cos(1.38*t)}
   eyes.visible=!shut;blink.visible=shut
   upper.rotation.y=.026*sin(t*1.61)-.059*step+(i===0?-.071:i===3?.046:0)
   upper.rotation.x=lean+.011*breath
   upper.scale.y=1+.009*breath
   for(let j=0;j<2;j++){
    const s=j*2-1
    sleeves[j].rotation.z=s*(.036+.017*sin(t*1.93+j)+(flying?.69:0))
    sleeves[j].rotation.x=s*.22*step-.064-.045*sin(t*1.28+j)-(i===0&&!j?.126:0)
    feet[j].rotation.x=-s*(i===3?.164:.32)*step
    feet[j].position.y=1.06+.043*Math.max(0,s*step)
   }
  }
 }
 return root
}
