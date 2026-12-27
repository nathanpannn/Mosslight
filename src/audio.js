import {instruments,pianoLength,opening} from './music.js'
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
 let request=0,mode=-1,track=-1,next=Infinity,pass=0
 let band,ride,away=false,saved,duckUntil=0
 function fade(bus,level,seconds=.22){
  bus.gain.setTargetAtTime(level,ctx.currentTime,seconds)
 }
 function stopScore(){
  if(!score)return
  fade(score.mix,0,.19)
  score.source?.stop(ctx.currentTime+1.2)
  score=null
 }
 function playTake(index,take,offset=0){
  const now=ctx.currentTime,source=ctx.createBufferSource(),mix=ctx.createGain()
  stopScore()
  const piano=index===4
  source.buffer=take;source.loop=!piano
  mix.gain.value=0;mix.connect(master)
  score={source,mix,start:now-offset,index,take}
  if(piano){
   const room=ctx.createGain()
   source.connect(room).connect(mix)
   if(offset<opening){
    room.gain.setTargetAtTime(0,now+Math.max(0,opening-offset-.46),.39)
    source.start(now,offset,opening-offset+1.2)
   }else score.source=null
   score.keys=band.sequencer(mix,false,pass,mode===0,offset)
  }else{
   source.connect(mix)
   source.start(now,offset%take.duration)
  }
  next=piano?score.start+pianoLength:mode===0?score.start+take.duration-1.25:Infinity
  fade(mix,levelWanted,.22)
  return source
 }
 async function switchTrack(index){
  track=index;next=Infinity
  const current=++request
  try{
   const take=await buffer(index+3)
   if(request!==current||away)return
   return playTake(index,take)
  }catch{
   if(current!==request)return
   if(index>=4)return switchTrack(season)
   if(mode===0)next=ctx.currentTime+5
  }
 }
 function stopRun(){
  if(!ride)return
  for(const source of ride.ending||[])source.stop()
  fade(ride.mix,0,.045)
  ride=null
 }
 // A trip to the minigame freezes the valley transport, even if the
 // player retries or changes mode. Effects always use their own gain.
 function run(event,g,speed=7,count=0,state){
  if(!ctx)return
  const now=ctx.currentTime
  if((event==='menu'||event==='start')&&!away){
   away=true;request++
   saved=score&&{index:score.index,take:score.take,offset:now-score.start}
   stopScore()
   if(field)fade(field,0)
   if(rain)fade(rain,0)
   volume(!g.mute,g.options.volume)
  }
  if(event==='exit'){
   stopRun();away=false;prev=''
   if(saved){
    track=saved.index
    playTake(track,saved.take,saved.offset)
   }else{track=mode=-1;next=Infinity}
   saved=null
   return
  }
  if(event==='menu'||event==='start')stopRun()
  if(event==='best'&&ride?.seq&&ride.level&&!g.mute){
   ride.seq.pause();ride.ending=ride.seq.ending();return
  }
  if(event==='finish'&&ride){ride.seq?.pause();fade(ride.mix,0,.22);return}
  if(event==='start'){
   const mix=ctx.createGain(),duck=ctx.createGain()
   mix.gain.value=0;duck.connect(mix).connect(master)
   ride={mix,duck,last:4,level:g.options.music*.007}
   duckUntil=0
  }
  if(!ride)return
  if(event==='pause'){
   fade(ride.mix,0,.035);ride.seq?.pause()
  }
  if(event==='ready'){
   fade(ride.mix,ride.level,.22);ride.last=4
  }
  if(event!=='tick'||!ride.level||g.mute)return
  if(duckUntil&&now>=duckUntil){fade(ride.duck,1,.035);duckUntil=0}
  if(count>0){
   const beat=Math.ceil(count)
   if(beat!==ride.last)band.voice(ride.duck,'pluck',beat===2?62:55,.064,now)
   ride.last=beat
   return
  }
  ride.seq??=band.sequencer(ride.duck,true)
  if(state?.impact&&ride.hit!==state.impact.at){
   ride.hit=state.impact.at;fade(ride.duck,.46,.02);duckUntil=now+.35
  }
  ride.seq.resume();ride.seq.tick(speed,state)
 }
 function start(){
  if(!window.AudioContext)return
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  ctx=makeContext();band=instruments(ctx);master=ctx.createGain();master.connect(ctx.destination);master.gain.value=0
  return Promise.all([buffer(1).then(foley=>{fx=foley}).catch(()=>{}),
   Promise.all([buffer(0),buffer(2)]).then(([birds,shower])=>{
   ready=true;bg=ctx.createBufferSource();bg.buffer=birds;bg.loop=true
   woodland=ctx.createBiquadFilter();woodland.type='lowpass'
   field=ctx.createGain();field.gain.value=0;bg.connect(woodland).connect(field).connect(master);bg.start()
   const drops=ctx.createBufferSource();drops.buffer=shower;drops.loop=true
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000
   rain=ctx.createGain();rain.gain.value=0;drops.connect(filter).connect(rain).connect(master);drops.start()
  }).catch(()=>{})])
 }
 function volume(on,level=65){
  const gain=on?level/100:0
  if(ctx&&audible!==gain){audible=gain;master.gain.setTargetAtTime(gain,ctx.currentTime,.08)}
 }
 let effects=1
 function trigger(type,e){
  if(type==='warning'&&ride){
   fade(ride.duck,.63,.012);duckUntil=ctx.currentTime+.25
  }
  if(!fx)return
  const events={warning:[5.98,.26,.105,1.25],dream:[5.98,1.66,.76,.61],find:[5.98,.67,.44,1.65],step:[0,.38,.16,.96],land:[0,.62,.43,.84],jump:[0,.31,.26,1.33],thud:[1.97,.67,.6,.86],chip:[e?.kind==='rock'?3.97:1.97,.58,.63,e?.tree?.78:1.05],smash:[3.97,.8,.73,.67],wave:[5.98,.88,.22,1.42],awaken:[5.98,1.54,.65,.83],restore:[5.98,.65,.08,1.14],splash:[7.98,1.45,.43,1],lift:[5.98,.99,.43,1.11],warp:[5.98,.94,.5,1]}
  if(type==='bell'||type==='bloom'){
   const pitch=type==='bell'?[.74,1,1.34][e]:[.74,1.11,1.25,1.48,1.1,.99,1.32,1.66,1.48][e]
   if(pitch)events[type]=[5.98,1.38,.27,pitch]
  }
  if(!events[type])return
  let [start,len,amp,rate]=events[type],source=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=amp*effects;rate*=({mud:.73,snow:1.21,wood:.88,water:1.03}[e?.surface]||1);source.buffer=fx;source.playbackRate.value=rate*(.96+Math.random()*.08);source.connect(gain).connect(master);source.start(0,start,len)
 }
 let prev=''
 function weather(g){
  if(!ctx||away)return
  score?.keys?.tick(undefined,g)
  const s=g.options.season,inside=!!(g.inside||g.valley?.zone),winter=s===2
  const time=ctx.currentTime,selection=g.options.soundtrack??3
  effects=(g.options.effects??100)*.01
  const ambience=(g.options.ambience??100)*.01
  const region=inside?'room':g.p?.y>20?'peak':g.p?.z>92?'village':g.wet>.3?'brook':'field'
  const level=Math.round(g.rain*64)/64,stamp=[level,ambience,region,inside,s,g.mode,g.options.music,selection].join('/')
  if(prev===stamp&&time<next)return
  levelWanted=g.options.music*.007*(inside?.72:1)*(1-level*.25)
  // Use audio time so suspension, frame rate and the valley clock cannot
  // cause duplicate starts. Mix cycles piano → current season → waltz.
  let index=track,changed
  if(selection===1&&mode===1&&time>=next&&score?.keys){
   pass++;return playTake(4,score.take)
  }
  if(selection!==mode)index=[4,4,5,s][selection]
  else if(selection===3||selection===0&&s!==season)index=s
  else if(time>=next)index=track===4?s:track===5?4:5
  const restart=mode!==selection||index!==track
  if(restart&&index===4)pass=0
  mode=selection;season=s
  if(score)score.mix.gain.setTargetAtTime(levelWanted,time,.22)
  if(restart)changed=switchTrack(index)
  if(!ready)return changed
  prev=stamp
  const woods=[.44,.53,.27,.65][s]*(inside?.23:1)*(g.mode===2?.36:1)
  field.gain.setTargetAtTime(ambience*(region==='village'?.68:region==='peak'?.53:1)*(1-.77*level)*woods,time,.27)
  bg.playbackRate.setTargetAtTime([.95,1,.83,1.055][s],time,.4)
  woodland.frequency.setTargetAtTime(inside?1600:[7100,14300,1860,19000][s],time,.37)
  rain.gain.setTargetAtTime(ambience*level*(inside?.39:.76)*(winter?.32:1),time,.22)
  filter.frequency.setTargetAtTime(winter?680:inside?2450:20000,time,.18)
  return changed
 }
 return {start,volume,trigger,weather,run}
}
