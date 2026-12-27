// Original short voices and two scores. The transport uses the audio clock.
// Notes are rendered at concert pitch once and reused at every tempo.
export const tempo=speed=>Math.min(144,Math.max(84,84+6*(speed-7)))
export const pianoLength=420,opening=50
const timbres={
 felt:[2.85,.006,1.72,.34,.19,.09],flute:[.79,.083,2.15,.09,.17,.02],
 string:[.99,.075,1.93,.43,.24,.15],pluck:[.58,.003,8.3,.56,.19,.13],
 bass:[.73,.014,4.3,.47,.07,.04],brush:[.16,.002,28],drum:[.33,.003,15]
}
function sample(ctx,type,note){
 const [length,rise,decay,h2,h3,h4]=timbres[type]
 const sr=16000,buffer=ctx.createBuffer(1,Math.ceil(length*sr),sr),data=buffer.getChannelData(0)
 const hz=440*2**((note-69)/12),radians=hz*2*Math.PI,wind=type==='flute',felt=type==='felt'
 let seed=71,previous=0
 for(let i=0;i<data.length;i++){
  const t=i/sr,noise=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
  const env=Math.min(1,t/rise,(length-t)*10)*Math.exp(-t*decay)
  if(type==='brush')data[i]=env*(noise-previous)*.57
  else if(type==='drum')data[i]=env*(Math.sin(530*t+5*(1-Math.exp(-62*t)))+.16*noise)
  else{
   const a=radians*t+(wind?.073*Math.sin(t*32):0)
   const body=Math.sin(a)*(felt?.76:1)+(felt?.24*Math.sin(a*1.0017):0)
   const over=h2*Math.sin(2.0007*a)+h3*Math.sin(3.002*a)+h4*Math.sin(4.005*a)
   data[i]=env*(body+over*Math.exp(-t*4)+noise*(wind?.043:.036*Math.exp(-48*t)))*.76
  }
  previous=noise
 }
 if(felt){
  // Very short reflections add body without holding a reverb graph open.
  for(let i=data.length-1;i>=811;i--)data[i]+=.13*data[i-467]+.09*data[i-811]
 }
 return buffer
}
const scale=[55,57,59,60,62,64,65]
function key(i){return scale[(i%7+7)%7]+12*Math.floor(i/7)}
// A bar has eight slots. Blanks are deliberately left for the preceding
// note to ring. Each phrase has its own cadence and register.
const answers=[
 [4,null,7,8,null,6,4,null],[2,4,null,3,2,null,0,null],
 [7,null,9,null,8,5,null,4],[3,2,null,null,4,null,null,null],
 [4,5,7,null,9,null,8,null],[6,null,4,3,null,2,null,3],
 [7,6,null,4,2,null,1,null],[0,null,null,2,0,null,null,null]
]
const roots=[0,3,5,1,3,6,3,0]
export function runBeat(n,speed,play,place=0,dense=false,high=false){
 const bar=Math.floor(n/8),i=n%8
 const cycle=bar%104,variation=Math.floor(cycle/32),rest=cycle>=96&&speed>=16.98
 const j=(bar+(variation===1?4:0))%8,root=roots[j]
 const melody=answers[(j+(place%3)*2)%8][i]
 const strings=place===5||speed>=13.5&&Math.floor(bar/16)%2
 if(i===0||i===4&&!rest)play('felt',key(root+(i?4:0)),.087)
 if(i===2||i===6&&!rest)play('pluck',key(root+2+(variation===2?7:0)),.053)
 if(melody!=null&&(!rest||!i)&&(!i||speed>=9||i%2===0)){
  play(strings?'string':'flute',key(melody+7),.064)
 }
 if(rest)return
 if(high&&i===3)play('felt',key(root+11),.028)
 if(dense&&(i===3||i===7))play('drum',0,.042)
 if(place&&i===6&&bar%2)play(place%2?'pluck':'felt',key(root+(place===6?11:7)),.03)
 if(speed>=9&&i%4===2)play('brush',0,.043)
 if(speed>=9&&bar>=8&&i===7&&j%2)play('pluck',key(root+4),.046)
 if(speed>=11.5){
  if(i%4===0)play('bass',key(root-7+(i?4:0)),.085)
  if(i===0||i===5&&bar%2)play('drum',0,.069)
 }
 if(speed>=13.5&&i%4===(strings?1:3))play('pluck',key(root+(i<4?4:7)),.039)
 if(speed>=15.5&&i%2===1&&(variation!==1||i<4))play('brush',0,i===7?.045:.026)
}
const lines=[
 [[7,9,8,4],[5,4,2],[3,5,4,1],[2,1,0]],
 [[4,5,3],[2,3,1,0],[1,4,3],[2,0]],
 [[9,7,8,4],[5,7,4],[3,5,8,7],[4,2,0]],
 [[2,4,7,9],[8,4],[5,4,3,1],[2,0]],
 [[7,9,11,8],[9,7,4,5],[8,7,5,4],[3,4,2,0]],
 [[4,7,4],[5,3],[2,1,0],[0]]
]
export function valleyBeat(n,pass,mix,play,night=false){
 const bar=Math.floor(n/8),i=n%8
 if(bar<15||bar>=126)return
 const part=[32,51,69,92,114,126].findIndex(end=>bar<end)
 const section=pass%2&&[1,3].includes(part)?4-part:part
 const local=bar-[15,32,51,69,92,114][part],phrase=local%4
 const root=bar>=122?0:roots[(local+(section===1?2:0))%8]
 const line=lines[section][phrase]
 const response=(Math.floor(local/4)+pass%3)%3
 if(phrase===3&&local%12===11&&i>3)return
 const quiet=part===1||part===5
 const amp=(quiet?.138:part===4?.206:.172)*(1+.08*Math.sin(local*2.6))
 if(bar>=124){
  if(!i&&bar===124)play('felt',key(mix?4:0),.093)
  if(i===2&&bar===124)play('felt',key(mix?7:4),.069)
  return
 }
 if(i===0&&!(section===2&&phrase%2))play('felt',key(root-7),amp*(night?.56:.81))
 if(night&&i===6&&phrase===0)play('felt',key(root+9),amp*.26)
 if(i===(response===1?2:3)&&phrase!==3)play('felt',key(root+(local%2?2:4)),amp*.49)
 if(response===2&&i===6&&!quiet&&phrase<3)play('felt',key(root+7),amp*.38)
 if(i===5&&section===4)play('felt',key(root+7),amp*.43)
 const slot=(section===3?[0,1,4,5]:response===1?[0,3,4,6]:[0,2,4,7]).indexOf(i)
 if(slot>=0&&slot<line.length){
  const high=section===1?0:section===2||local%8<4?7:0
  const turn=response===2&&slot===1&&phrase!==3
  const degree=turn?line[slot]+(phrase===1?1:-1):line[slot]
  play('felt',key(degree+high),amp*(slot?.8:1))
 }
}
export function instruments(ctx){
 const cache=new Map()
 function voice(bus,type,note,volume,when){
  const code=type+note
  if(!cache.has(code))cache.set(code,sample(ctx,type,note))
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=cache.get(code);gain.gain.value=volume
  source.connect(gain).connect(bus)
  source.start(when)
  return source
 }
 function sequencer(bus,run=false,pass=0,mix=false,offset=0){
  let bpm=run?84:72,slot=run?0:Math.max(120,Math.ceil(offset*2.4))
  let when=ctx.currentTime+(run?0:slot/2.4-offset),paused=false
  let place=0,dense=false,high=false
  function tick(speed,state){
   if(paused)return
   const now=ctx.currentTime
   // Skip unheard notes after tab suspension instead of playing a burst.
   if(when<now-.1){
    const skipped=Math.ceil((now-when)*bpm/30)
    slot+=skipped;when+=skipped*30/bpm
   }
   while(when<now+.10){
    const play=(type,note,volume)=>voice(bus,type,note,volume,Math.max(now,when))
    if(run){
     bpm+=(tempo(speed)-bpm)*.25
     if(!(slot%8)){
      place=state?.setting||0
      dense=!!state?.rows?.some(q=>q.due>=state.time&&q.due-state.time<3&&(q.exit||q.rapid))
      high=state?.multiplier>=6
     }
     runBeat(slot,speed,play,place,dense,high)
    }else valleyBeat(slot,pass,mix,play,state?.mode===2)
    slot++;when+=30/bpm
   }
  }
  function ending(){
   const at=Math.max(ctx.currentTime,when)+slot%2*30/bpm
   return [0,4,7].map((n,i)=>voice(bus,'felt',key(n),.085-i*.013,at+.07*i))
  }
  return {tick,ending,pause(){if(!paused){when-=ctx.currentTime;paused=true}},
   resume(){if(paused){when+=ctx.currentTime;paused=false}}}
 }
 return {sequencer,voice}
}
