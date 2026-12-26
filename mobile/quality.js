// Only scale the world. The touch controls, journal and map stay at CSS resolution.
export function renderSize(w,h,dpr,quality,scale=1){
 const ultra=quality==='ultra'
 const limit=ultra?2310:1632, area=ultra?2500000:1550000
 const ratio=Math.min(dpr||1,ultra?3:2,limit/Math.max(w,h),Math.sqrt(area/(w*h)))
 const f=ultra||quality==='anime'?scale:quality==='performance'?.67:quality==='balanced'?.84:1
 return [w,h].map(side=>Math.max(1,Math.round(side*ratio*f)))
}

// Measure the intervals between presented game frames, including GPU backpressure.
// Ignore warmup and suspension, trim isolated stalls, and increase quality much
// more slowly than we reduce it. Never repeatedly chase a display capped at 30 Hz.
export function makePacer(initial=1){
 let scale=initial,last=null,warm=0,elapsed=0,frames=[],headroom=0,blocked=0,pressure=false
 function clear(){
  elapsed=0;frames.length=0
 }
 function pause(){
  last=null;warm=0;headroom=0;blocked=0;clear()
 }
 function sample(now,playing=true){
  if(!playing){if(last!==null)pause();return false}
  const ms=now-last,first=last===null
  last=now
  if(first||ms<=0||ms>1500){warm=0;clear();headroom=0;blocked=0;return false}
  if(warm<650){warm+=ms;return false}
  elapsed+=ms;frames.push(Math.min(ms,180))
  if(elapsed<1000||(frames.length<6&&elapsed<2000)||frames.length<3)return false
  frames.sort((a,b)=>a-b)
  const len=frames.length,tail=frames[Math.floor(.85*len)]
  const trim=Math.max(1,Math.floor(len*.08))
  const mean=frames.slice(trim,-trim).reduce((a,b)=>a+b,0)/(len-trim*2)
  const severe=mean>40||tail>52
  const slow=severe||mean>34.7||tail>38
  const room=mean<22&&tail<28
  headroom=room?headroom+elapsed:0
  blocked=slow?blocked+elapsed:0
  let next=scale,changed=false
  if(slow){
   next=Math.max(.56,scale-(severe?.15:.08))
   // If reducing pixels alone is insufficient, shorten the farthest foliage LOD.
   // Keep the close-up fur, contact shading and interactive objects unchanged.
   if(next<=.64&&blocked>=2700&&!pressure){pressure=true;changed=true}
  }else if(mean>23&&scale>.8&&!(mean>=31&&tail<35)){
   next=Math.max(.8,scale-.06)
  }else if(headroom>=3100){
   if(pressure&&scale>=.8){pressure=false;changed=true}
   else next=Math.min(1,scale+.06)
   headroom=0
  }
  clear()
  next=Math.round(next*100)/100
  if(next===scale&&!changed)return false
  scale=next
  // Discard allocation frames without forgetting sustained overload.
  warm=400
  return true
 }
 return {sample,pause,get scale(){return scale},get pressure(){return pressure}}
}

// The game has one renderer. Only explicit switches to or from Ultra rebuild
// procedural assets. Resolution changes never replace objects or their colliders.
const listeners=[]
export const detail={
 ultra:false,pressure:false,defaultQuality:'performance',hdr:false,
 grass:{value:31},shadeSteps:{value:12},aa:{value:0},rainRange:{value:20},
 onSwitch(fn){listeners.push(fn)},
 set(ultra,pressure,scale){
  const changed=this.ultra!==ultra
  this.ultra=ultra;this.pressure=ultra&&pressure
  this.grass.value=ultra?(pressure?39:53):31
  this.rainRange.value=ultra&&!pressure?28:20
  this.shadeSteps.value=ultra?(pressure?20:32):12
  this.aa.value=ultra?scale:0
  if(changed)for(const fn of listeners)fn()
 }
}

export function pickDefault(hdr,textureSize,memory){
 return hdr&&textureSize>=4096&&(!memory||memory>=4)?'ultra':'performance'
}

export function qualityLabel(g,hdr){
 const mode=g.options.quality,r=g.renderInfo
 if(mode==='ultra'){
  const size=r?.quality===mode?' · '+r.width+' × '+r.height:''
  return (hdr?'PC detail':'Enhanced detail without HDR')+' · Adaptive resolution'+size
 }
 if(mode==='anime')return hdr?'Painted skies and soft shading · Adaptive resolution':'Painted colours and soft shading without HDR.'
 if(mode==='performance')return 'Lower resolution for smoother play on phones.'
 return (mode==='high'?'Full phone resolution':'84% resolution')+(hdr?' with cinematic lighting.':'.')
}

export function prepareDevice(renderer){
 const ext=renderer.extensions
 detail.hdr=ext.has('EXT_color_buffer_float')||ext.has('EXT_color_buffer_half_float')
 detail.defaultQuality=pickDefault(detail.hdr,renderer.capabilities.maxTextureSize,navigator.deviceMemory)
}

function sizeShadow(sun,w,h){
 const shadow=sun.shadow
 if(shadow.mapSize.x===w&&shadow.mapSize.y===h)return
 shadow.mapSize.set(w,h)
 if(shadow.map){shadow.map.dispose();shadow.map=null}
 shadow.needsUpdate=true
}

export function attachQuality(renderer,g,sky,insideKey,distant){
 let pacing,mode,worldW=0,worldH=0,lastArea='',lastDpr=0
 const maxTexture=renderer.capabilities.maxTextureSize
 const shadowCeiling=Math.min(maxTexture,navigator.deviceMemory>=8?3072:2048)
 function apply(){
  const ultra=mode==='ultra'
  detail.set(ultra,pacing.pressure,pacing.scale)
  const side=ultra?(pacing.pressure?1536:shadowCeiling):1024
  sizeShadow(sky.sun,side,side)
  sky.sun.shadow.normalBias=side===3072?.019:side===2048?.026:side===1536?.033:.041
  sizeShadow(insideKey.sun,ultra?2048:1024,ultra?1536:768)
  const [w,h]=renderSize(worldW,worldH,lastDpr,mode,pacing.scale)
  const canvas=renderer.domElement
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  g.renderInfo={quality:mode,width:w,height:h,scale:pacing.scale,pressure:mode==='anime'?pacing.pressure:detail.pressure}
 }
 function resize(w,h){
  worldW=w;worldH=h;lastDpr=devicePixelRatio||1
  if(mode!==g.options.quality){
   mode=g.options.quality
   const [x,y]=renderSize(w,h,lastDpr,mode)
   pacing=makePacer(mode==='ultra'&&x*y>1500000?.88:1)
   distant.invalidate()
  }else pacing.pause()
  apply()
 }
 function frame(now){
  if(mode!=='ultra'&&mode!=='anime')return
  const area=g.valley?.zone||g.valley?.flight||(g.inside?'house':'valley')
  if(lastArea!==area){lastArea=area;pacing.pause()}
  if(pacing.sample(now,(!g.panel||g.panel==='lantern'&&g.lantern?.playing)&&!document.hidden))apply()
 }
 return {resize,frame,pause:()=>pacing.pause()}
}
