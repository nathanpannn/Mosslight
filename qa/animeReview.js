// Run the QA page with #anime. Matched captures share one simulation tick.
export async function reviewAnime({app,frame,snap,stageAt,hold,check,report,c,opt,key}){
 const {g,stage,resize,renderer,scene,draw,simulate}=app
 const w=c.width=1280,h=c.height=720
 g.clock.auto=false
 g.mode=0;g.options.season=1;g.weather=2
 stageAt(0,48,0,.095,0)
 key('Escape')
 check('All five quality controls',Array.from(g.settings.panel.querySelectorAll('input[name=quality]'),i=>i.value).join()==='performance,balanced,high,ultra,anime')
 opt('quality4').click();key('Escape')
 check('Apply Anime from Graphics',g.options.quality==='anime'&&!g.panel)
 key('L');key('L')
 check('Shortcut remembers Anime',g.options.quality==='anime')
 resize(w,h)
 async function pair(name){
  for(const mode of ['high','anime']){
   g.options.quality=mode
   await snap(name+'-'+mode,0)
  }
 }
 hold(174);g.toastTime=0
 const gl=renderer.getContext()
 const mode=name=>{g.options.quality=name;resize(w,h)}
 const memory=()=>({...renderer.info.memory,programs:renderer.info.programs.length})
 function picture(){
  draw()
  const bytes=new Uint8Array(stage.width*stage.height*4)
  gl.readPixels(0,0,stage.width,stage.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
  return bytes
 }
 const modes=['performance','balanced','high','ultra']
 report.switches=[]
 for(const quality of modes){
  await frame()
  mode(quality);draw()
  const before=picture()
  mode('anime');draw()
  mode(quality);draw()
  const after=picture()
  let difference=0
  for(let i=0;i<before.length;i++)difference+=Math.abs(before[i]-after[i])
  const delta=difference/before.length
  report.switches.push({quality,delta})
  check('Restore '+quality+' at frozen time',delta<.05)
 }
 mode('anime');draw()
 // Give the normal 110 ms LOD settling interval time to elapse before
 // comparing resources. This view contains one close, high-detail crate.
 const start=performance.now()
 while(await frame()-start<140)draw()
 draw()
 const original=memory(),materials=new Map()
 scene.traverse(o=>{if(o.material)materials.set(o,o.material)})
 report.roundTrips=[]
 for(let i=0;i<12;i++){
  mode('high');draw();mode('anime');draw()
  report.roundTrips.push(memory())
  await frame()
 }
 const restored=memory()
 report.memory={original,restored}
 check('Stable warm shader, geometry and texture counts',Object.keys(original).every(k=>restored[k]===original[k]))
 check('Restore original materials after every render',[...materials].every(([o,m])=>m===o.material))
 check('No GL errors after switches',gl.getError()===gl.NO_ERROR)
 report.timings={}
 async function measure(location,yaw){
  // Sweep a repeatable view in both directions. Record delivered frame
  // intervals, not the CPU time to queue a render on the GPU.
  const series={}
  const measurements=report.timings[location]={}
  for(const quality of ['high','anime','ultra','ultra','anime','high']){
   const times=series[quality]??=[]
   mode(quality)
   check(location+' '+quality+' uses matched render size',stage.width===w&&stage.height===h)
   for(let i=-18,last=0;i<=48;i++){
    const t=await frame()
    if(i>0)times.push(t-last)
    last=t
    g.aim=yaw+.24*Math.sin(i*Math.PI/24)
    simulate(1/60);draw()
   }
   times.sort((a,b)=>a-b)
   const mean=times.reduce((total,v)=>total+v,0)/times.length
   measurements[quality]={n:times.length,mean,median:times[times.length/2],p95:times[Math.floor(times.length*.95)],fps:1000/mean,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...memory()}
  }
  mode('anime')
  check('Smooth camera state after '+location,app.camera.matrixWorld.elements.every(Number.isFinite)&&gl.getError()===gl.NO_ERROR)
 }
 await pair('meadow')
 await measure('meadow',0)
 stageAt(0,48,0,.1);hold(8)
 const begin=g.p.clone()
 hold(55,'KeyW')
 check('Walk from spawn',g.p.distanceTo(begin)>1&&g.grounded)
 key('Space');hold(10,'Space')
 check('Jump remains responsive',!g.grounded)
 hold(110)
 check('Land at terrain height',g.grounded&&Math.abs(g.p.y-app.terrain.floor(g.p.x,g.p.z))<.04)
 stageAt(0,48,0,.17);hold(60);await snap('explore-anime',0)
 stageAt(25,30,1.39,.08);g.free=true;hold(130)
 await pair('river')
 g.options.season=3
 stageAt(-11,48,.28,.09);g.free=true;hold(130)
 await pair('spring')
 stageAt(25,30,1.39,-.19);g.free=true;hold(130)
 const y=app.terrain.floor(25,30)+4.3
 app.camera.position.set(25,y,30);app.camera.lookAt(53,y+6,22)
 await pair('sky')
 // Lock time for the sky sweep. Crossing a full turn must return to the
 // same pixels even at the zenith, where longitude is ill-defined.
 const {camera}=app
 report.sky=[]
 for(const [name,altitude] of [['horizon',.23],['zenith',1.52]]){
  camera.position.set(25,y+42,30)
  const levels=[]
  let first,delta=0
  for(let i=0;i<=24;i++){
   camera.rotation.set(altitude,2*Math.PI*i/24,0,'YXZ')
   camera.updateMatrixWorld()
   const pixels=picture()
   if(!i){first=pixels;await snap(name+'-anime',0)}
   if(i===24){
    for(let j=0;j<pixels.length;j+=4)delta+=Math.abs(first[j+1]-pixels[j+1])
    delta/=w*h
   }
   let light=0,count=0
   for(let j=0;j<pixels.length;j+=128){light+=pixels[j+1];count++}
   levels.push(light/count)
  }
  const peak=Math.max(...levels.slice(1).map((v,i)=>Math.abs(v-levels[i])))
  report.sky.push({name,delta,peak})
  check(name+' 360 degree closure',delta<.1&&Number.isFinite(peak))
 }
 stageAt(0,48,0,.045,0);g.zoom=5.3;hold(100)
 await snap('portrait-anime',0)
 stageAt(0,48,0,.045,0);g.zoom=12;hold(90)
 await snap('wide-anime',0)
 stageAt(0,48,0,.045,0)
 const crate=g.items.find(q=>q.kind==='wood'&&!q.felled)
 check('Wooden crate available for detail inspection',!!crate)
 if(crate){
  const base=app.terrain.floor(crate.x,crate.z)
  report.crate=[]
  for(const offset of [2.7,7,16]){
   camera.position.set(crate.x+offset*.49,base+offset*.27+1,crate.z+offset*.87)
   camera.lookAt(crate.x,base+.66,crate.z);camera.updateMatrixWorld()
   g.free=true;await snap('object-'+Math.round(offset),0)
   report.crate.push(crate.root.geometry.attributes.position.count)
  }
  const [near,mid,far]=report.crate
  const baseCount=crate.original.attributes.position.count
  check('Crate retains the painted grip and tag in a lightweight far drawing',
   near>mid&&mid>far&&far>baseCount&&far-baseCount<=180&&crate.root.geometry!==crate.original)
  camera.position.set(crate.x,base+5,crate.z+54)
  camera.lookAt(crate.x,base+.66,crate.z);camera.updateMatrixWorld();draw()
  check('Subpixel crate marks return to the shared base',crate.root.geometry===crate.original)
 }
 g.options.season=0
 stageAt(-8,-95,3.14,.075);g.free=true;hold(130)
 await pair('hills')
 g.mode=1;g.options.season=1;g.weather=1
 stageAt(25,30,1.39,.08);hold(260)
 await pair('showers')
 await measure('rain',1.39)
 for(const room of ['castle','bath','cottage']){
  check('Enter '+room,g.valley.enter(room))
  hold(45);await snap(room+'-room')
  g.valley.leave();hold(5)
 }
 g.weather=2;g.mode=2;g.options.season=2
 stageAt(73,29.75,0,-.094,Math.PI);hold(205)
 await snap('snow-night')
 key('E');hold(27)
 check('Walk through porch into Orchard House',g.inside&&g.arm>3.3)
 await pair('home')
}
