const sources=__SOUNDS__
export function audioSystem(makeContext=()=>new AudioContext()){
 let ctx,bg,master,fx,field,rain,filter,ready=false,audible=null
 let score,season=-1,levelWanted=0,woodland
 async function buffer(i){
  const encoded=atob(sources[i]),data=new Uint8Array(encoded.length)
  for(let n=0;n<data.length;n++)data[n]=encoded.charCodeAt(n)
  return ctx.decodeAudioData(data.buffer)
 }
 // Decode only the selected recording. A fast second change invalidates the
 // previous request before it can replace the current track.
 let request=0,mode=-1,track=-1,next=Infinity
 async function switchTrack(index){
  track=index;next=Infinity
  const current=++request
  try{
   const take=await buffer(index+3)
   if(request!==current)return
   const now=ctx.currentTime,source=ctx.createBufferSource(),mix=ctx.createGain()
   if(score){
    score.mix.gain.setTargetAtTime(0,now,.21)
    score.source.stop(now+1.55)
   }
   source.buffer=take;source.loop=true;mix.gain.value=0
   source.connect(mix).connect(master)
   score={source,mix};source.start()
   if(mode===0)next=now+take.duration-1.25
   mix.gain.setTargetAtTime(levelWanted,now,.44)
   return source
  }catch{
   if(current!==request)return
   if(index>=4)return switchTrack(season)
   if(mode===0)next=ctx.currentTime+5
  }
 }
 function start(){
  if(!window.AudioContext)return
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  ctx=makeContext();master=ctx.createGain();master.connect(ctx.destination);master.gain.value=0
  return Promise.all([buffer(0),buffer(1),buffer(2)]).then(([birds,foley,shower])=>{
   fx=foley;ready=true;bg=ctx.createBufferSource();bg.buffer=birds;bg.loop=true
   woodland=ctx.createBiquadFilter();woodland.type='lowpass'
   field=ctx.createGain();field.gain.value=0;bg.connect(woodland).connect(field).connect(master);bg.start()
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
  const events={warning:[5.98,.26,.105,1.25],dream:[5.98,1.66,.76,.61],find:[5.98,.67,.44,1.65],step:[0,.38,.16,.96],land:[0,.62,.43,.84],jump:[0,.31,.26,1.33],thud:[1.97,.67,.6,.86],chip:[e?.kind==='rock'?3.97:1.97,.58,.63,e?.tree?.78:1.05],smash:[3.97,.8,.73,.67],wave:[5.98,.88,.22,1.42],awaken:[5.98,1.54,.65,.83],restore:[5.98,.65,.08,1.14],splash:[7.98,1.45,.43,1],lift:[5.98,.99,.43,1.11],warp:[5.98,.94,.5,1]}
  if(!events[type])return
  let [start,len,amp,rate]=events[type],source=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=amp;source.buffer=fx;source.playbackRate.value=rate*(.96+Math.random()*.08);source.connect(gain).connect(master);source.start(0,start,len)
 }
 let prev=''
 function weather(g){
  if(!ctx)return
  const s=g.options.season,inside=!!(g.inside||g.valley?.zone),winter=s===2
  const time=ctx.currentTime,selection=g.options.soundtrack??3
  const level=Math.round(g.rain*64)/64,stamp=[level,inside,s,g.mode,g.options.music,selection].join('/')
  if(prev===stamp&&time<next)return
  levelWanted=g.options.music*.007*(inside?.72:1)*(1-level*.25)
  // Use audio time so suspension, frame rate and the valley clock cannot
  // cause duplicate starts. Mix cycles piano → current season → waltz.
  let index=track,changed
  if(selection!==mode)index=[4,4,5,s][selection]
  else if(selection===3||selection===0&&s!==season)index=s
  else if(time>=next)index=track===4?s:track===5?4:5
  const restart=mode!==selection||index!==track
  mode=selection;season=s
  if(score)score.mix.gain.setTargetAtTime(levelWanted,time,.22)
  if(restart)changed=switchTrack(index)
  if(!ready)return changed
  prev=stamp
  const woods=[.44,.53,.27,.65][s]*(inside?.23:1)*(g.mode===2?.36:1)
  field.gain.setTargetAtTime((1-.77*level)*woods,time,.27)
  bg.playbackRate.setTargetAtTime([.95,1,.83,1.055][s],time,.4)
  woodland.frequency.setTargetAtTime(inside?1600:[7100,14300,1860,19000][s],time,.37)
  rain.gain.setTargetAtTime(level*(inside?.39:.76)*(winter?.32:1),time,.22)
  filter.frequency.setTargetAtTime(winter?680:inside?2450:20000,time,.18)
  return changed
 }
 return {start,volume,trigger,weather}
}
