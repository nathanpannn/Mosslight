const sources=__SOUNDS__
export function audioSystem(){
 let ctx,bg,master,fx,field,rain,filter,ready=false,audible=null
 function start(){
  if(!window.AudioContext)return
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=0
  async function buffer(i){
   const data=Uint8Array.from(atob(sources[i]),q=>q.charCodeAt(0))
   return await ctx.decodeAudioData(data.buffer)
  }
  Promise.all([buffer(0),buffer(1),buffer(2)]).then(([birds,foley,shower])=>{
   fx=foley;ready=true;bg=ctx.createBufferSource();bg.buffer=birds;bg.loop=true
   field=ctx.createGain();field.gain.value=.5;bg.connect(field).connect(master);bg.start()
   const drops=ctx.createBufferSource();drops.buffer=shower;drops.loop=true
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000
   rain=ctx.createGain();rain.gain.value=0;drops.connect(filter).connect(rain).connect(master);drops.start()
  }).catch(()=>{})
 }
 function volume(on,level=65){
  const gain=on?level/100:0
  if(ctx&&audible!==gain){audible=gain;master.gain.setTargetAtTime(gain,ctx.currentTime,.08)}
 }
 function trigger(type,e){
  if(!ready)return
  const events={dream:[5.98,1.66,.76,.61],find:[5.98,.67,.44,1.65],step:[0,.38,.16,.96],land:[0,.62,.43,.84],jump:[0,.31,.26,1.33],thud:[1.97,.67,.6,.86],chip:[e?.kind==='rock'?3.97:1.97,.58,.63,e?.tree?.78:1.05],smash:[3.97,.8,.73,.67],wave:[5.98,.88,.22,1.42],awaken:[5.98,1.54,.65,.83],restore:[5.98,.65,.08,1.14],splash:[7.98,1.45,.43,1],lift:[5.98,.99,.43,1.11],warp:[5.98,.94,.5,1]}
  if(!events[type])return
  let [start,len,amp,rate]=events[type],source=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=amp;source.buffer=fx;source.playbackRate.value=rate*(.96+Math.random()*.08);source.connect(gain).connect(master);source.start(0,start,len)
 }
 let prev=''
 function weather(g){
  const level=Math.round(g.rain*64)/64,stamp=String(level)+g.inside
  if(!ready||prev===stamp)return
  prev=stamp
  field.gain.setTargetAtTime((1-.89*level)*(g.inside?.12:.5),ctx.currentTime,.27)
  rain.gain.setTargetAtTime(level*(g.inside?.39:.76),ctx.currentTime,.22)
  filter.frequency.setTargetAtTime(g.inside?2450:20000,ctx.currentTime,.18)
 }
 return {start,volume,trigger,weather}
}
