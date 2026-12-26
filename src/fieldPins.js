// Keep home and the current trail legible even when a trip ends at the gate.
export function fieldPins(g,places,scale=1) {
 const t=g.village
 if(!t?.estate)return []
 const trail=t.guardian.guide()?.target
 const occupied=[...places,g.p]
 const pins=[]
 for(const [q,symbol,id] of [[t.estate.gate,'H','home'],[trail||t.events.target(),'★',trail?t.s.guardian.trail:'event']]){
  if(!q)continue
  if(symbol==='★'&&pins[0]?.q===q){
   pins[0].combined=true
   pins[0].id=id
   continue
  }
  let best=-Infinity,x=q.x,z=q.z
  for(let j=0;j<=48;j++){
   const r=j?Math.ceil(j/16)*13/scale:0,a=j*Math.PI/8
   const u=q.x+r*Math.sin(a),v=q.z-r*Math.cos(a)
   const gap=Math.min(156-Math.hypot(u,v),...occupied.map(p=>Math.hypot(p.x-u,p.z-v)))*scale
   if(gap>best){best=gap;x=u;z=v}
   if(gap>=25)break
  }
  const pin={x,z,q,symbol,id}
  pins.push(pin);occupied.push(pin)
 }
 return pins
}

export function pinTrail(g,id){
 const t=g.village
 if(!t||!id)return
 if(t.guardian.pin(id)){
  g.panel='';g.keys.clear()
  g.message(id==='home'?'Follow the paw prints to your homestead':'Follow the star on the map',3)
 }
}

export function drawFieldPins(p,pins,ox,oy,scale,size=1){
 p.save()
 p.translate(ox,oy)
 p.lineWidth=1.8*size;p.textAlign='center';p.textBaseline='middle'
 p.font='bold '+14*size+'px system-ui'
 // Draw every leader first so it cannot run through another label.
 for(const {x,z,q} of pins){
  if(x===q.x&&z===q.z)continue
  p.beginPath();p.moveTo(q.x*scale,q.z*scale);p.lineTo(x*scale,z*scale)
  p.strokeStyle='#254432';p.stroke()
 }
 for(const {x,z,symbol,combined} of pins){
  p.beginPath();p.arc(x*scale,z*scale,10*size,0,Math.PI*2)
  p.fillStyle='#27533b';p.fill();p.strokeStyle='#fff9e6';p.stroke()
  p.fillStyle=symbol==='H'?'#fff9e6':'#ffda78';p.fillText(symbol,x*scale,z*scale)
  if(combined){
   const sx=x*scale+7*size,sy=z*scale-9*size
   p.beginPath();p.arc(sx,sy,6.3*size,0,Math.PI*2)
   p.fillStyle='#183e36';p.fill();p.strokeStyle='#ffda78';p.stroke()
   p.fillStyle='#ffda78';p.font='bold '+10*size+'px system-ui';p.fillText('★',sx,sy)
  }
 }
 p.restore()
}
