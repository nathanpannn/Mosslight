import {trailGuide} from './trailGuide.js'
import * as T from 'three'
import {littleHats} from './heart.js'
import {makeFriend} from './friends.js'
import {makeSleeper} from './totoro.js'
import {seedShape} from './magic.js'
import {PI,distance,nest} from './land.js'

function sleepLetters(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d');ctx.fillStyle='#fff8c6';ctx.strokeStyle='#254444'
 ctx.lineWidth=7;ctx.font='italic bold 92px Georgia';ctx.textAlign='center'
 ctx.strokeText('Z',60,97);ctx.fillText('Z',60,97)
 return new T.CanvasTexture(c)
}

export function makeParty(scene,g,halo){
 const giant=makeSleeper()
 scene.add(giant.root)
 const texture=sleepLetters(),letters=[]
 for(let i=0;i<3;i++){
  const letter=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}))
  scene.add(letter);letters.push(letter)
 }
 const acorn=seedShape()
 const fruit=g.acorns.map(pt=>{
  const o=acorn.clone();o.position.copy(pt);o.scale.setScalar(.94)
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,color:0xffc758,transparent:true,depthWrite:false,opacity:.85}))
  glow.scale.setScalar(3.2);o.add(glow)
  scene.add(o);return o
 })
 const friends=['blue','white'].map((kind,i)=>{
  const friend=makeFriend(kind)
  const light=new T.Sprite(new T.SpriteMaterial({map:halo,color:i?0xfff4ac:0xb8fcff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  light.scale.setScalar(i?1.6:2.1);light.position.y=.2
  scene.add(friend.root);friend.root.add(light)
  return {...friend,hats:littleHats(friend,i),light,kind,station:0,wait:i?1.35:2.86,started:false,greeting:0}
 })
 // Each resident has a territory and its own pace. Approaching one makes
 // it look up for a greeting, without changing the route through the garden.
 const routes=[
  [[69.3,32.5],[66.9,30.3],[65.2,28.2],[67.6,27.95],[69.15,29.5],[70.5,31.8],[69.9,34.1]],
  [[76.1,33.42],[76.54,30.42],[78.8,29.06],[80.78,27.45],[81.41,29.25],[77.85,30],[76.6,31.8]]
 ]
 const t=g.terrain
 function chat(i){
  const q=friends[i]
  if(!q||g.inside)return
  q.greeting=2.5
  g.wave=.001;g.cheer=1.2
  g.heading=Math.atan2(q.root.position.x-g.p.x,q.root.position.z-g.p.z)
  g.journal?.record('meet')
  const lines=i?[
   'Let’s hide in the house! You count to three.',
   'When you hear the floorboards creak, look upstairs.',
   'Use the floor plan. It knows which rooms you’ve visited.'
  ]:[
   'My sack has a hole! Follow the acorns up the mountain.',
   'The giant sleeps beneath the great tree. Rest beside him.',
   'Wake a spirit and you can travel back to it on the map.'
  ]
  const won=g.home.game.state==='won'
  const turn=q.talks||0;q.talks=turn+1
  const text=won&&turn===0?(i?'One more round? I know a secret spot by the telescope.':'We found each other! Can you beat your best time?'):lines[turn%lines.length]
  g.greeting={i,title:(i?'White':'Blue')+' Totoro',text,until:g.time+6.3}
  g.toastTime=0
 }
 // Frame the conversation side-on, keeping the shorter resident clear of
 // Totoro. Probe each candidate view against props before cutting to it.
 function talkView(camera){
  const line=g.greeting
  if(!line)return false
  const q=friends[line.i].root.position
  if(line.until<=g.time||(g.speed>.6&&line.until-g.time<5.95)||distance(q,g.p)>3.62){g.greeting=null;g.arm=null;return false}
  if(line.shot===undefined){
   const p=g.p,mid=q.clone().lerp(p,.5),az=Math.atan2(p.x-q.x,p.z-q.z)
   mid.y+=1.13
   const len=Math.max(4.66,4.3/camera.aspect)
   let best=-1
   line.shot=null
   for(const angle of [1.58,-1.58,1.93,-1.93,1.19,-1.19,2.2,-2.2]){
    const a=az+angle
    for(const r of [len,len*.89]){
     const eye=mid.clone().add(new T.Vector3(r*Math.sin(a),1.18,r*Math.cos(a)))
     if(eye.y<g.terrain.floor(eye.x,eye.z)+.69)continue
     let open=true
     const point=new T.Vector3()
     for(let i=0;i<16;i++){
      point.lerpVectors(eye,mid,i/16)
      if(g.touching(point,.38)){open=false;break}
     }
     const score=r+.87*Math.cos(a)-Math.abs(Math.cos(angle))
     if(open&&score>best){line.shot={eye,mid};best=score}
    }
   }
  }
  if(!line.shot)return false
  const {eye,mid}=line.shot
  camera.position.copy(eye).lerp(mid,.037*(1-Math.max(0,line.until-g.time)/6.3))
  camera.lookAt(mid);camera.updateMatrixWorld()
  g.arm=camera.position.distanceTo(g.p)
  return true
 }
 g.talkView=talkView
 g.chat=chat
 const trail=trailGuide(g)
 function local(dt,cam,indoors){
  const game=g.home.game
  const hiding=game.state==='count'||game.state==='seek'
  g.neighbor=-1
  if(g.greeting&&(indoors||g.time>g.greeting.until||distance(friends[g.greeting.i].root.position,g.p)>4.5))g.greeting=null
  const mode=g.valley?.company()||'roam',zone=g.valley?.zone==='village'?'':g.valley?.zone
  trail.begin(dt,indoors,mode==='follow'&&!hiding&&!g.valley?.flight)
  let best=2.88
  for(const [i,q]of friends.entries()){
   const {root}=q,pos=root.position
   q.hats.forEach((hat,j)=>{hat.visible=g.village?.s.power.hats[i]===j+1})
   if(indoors&&!q.garden){q.garden=pos.clone();q.resumeGarden=!!q.trailing}
   if(zone&&(mode!=='follow'||hiding)){root.visible=false;continue}
   if(indoors&&!zone&&(hiding||mode!=='follow')){
    q.trailing=false
    const h=game.targets[i]
    root.visible=!!h&&game.state!=='count'&&(hiding||g.valley?.company()!=='hidden')
    if(!root.visible)continue
    pos.set(h.x,h.level*4.8+.022,h.z)
    const d=distance(g.p,h),farFloor=g.home.level!==h.level
    root.rotation.y=Math.atan2(g.p.x-h.x,g.p.z-h.z)
    q.light.visible=h.found||(!farFloor&&game.clue>0&&d<6)
    q.light.material.opacity=h.found?.29:.46
    if(cam.position.distanceTo(pos)<.63)root.visible=false
    q.update(dt,{time:g.time,speed:0,happy:h.found?1:.03})
    continue
   }
   if(q.garden&&!indoors){
    pos.copy(q.garden);q.garden=null
    if(q.resumeGarden){q.started=false;q.resumeGarden=false}
   }
   if(hiding||mode==='hidden'||g.valley?.flight){root.visible=false;continue}
   if(mode==='follow'){
    const speed=trail.step(i,root,dt,friends[0].root.position)
    root.visible=cam.position.distanceTo(pos)>.74&&distance(pos,trail.leader)>.74
    q.light.visible=false;q.trailing=true
    q.update(dt,{time:g.time,speed,happy:speed>.3?.32:.05})
    continue
   }
   if(q.trailing){q.started=q.trailing=false}
   const route=routes[i]
   if(!q.started){
    pos.set(route[0][0],t.floor(...route[0]),route[0][1])
    q.started=true;q.station=1;root.rotation.y=.32-i*.61
   }
   const near=pos.distanceTo(g.p),pause=near<2.92||q.greeting>0||g.greeting?.i===i
   if(near<best){g.neighbor=i;best=near}
   let speed=0,heading=root.rotation.y
   q.greeting=Math.max(0,q.greeting-dt)
   if(pause){heading=Math.atan2(g.p.x-pos.x,g.p.z-pos.z)}
   else if(q.wait>0){
    q.wait-=dt
    heading=Math.sin(q.station*31.3+i)*1.26
   }else{
    const [x,z]=route[q.station],r=Math.hypot(x-pos.x,z-pos.z)
    if(r<.046){
     q.wait=1.86+.56*(q.station%4);q.station=(q.station+1)%route.length
    }else{
     speed=i?1.57:1.19
     const a=Math.min(dt*speed/r,1)
     heading=Math.atan2(x-pos.x,z-pos.z)
     pos.x+=(x-pos.x)*a;pos.z+=(z-pos.z)*a;pos.y=t.floor(pos.x,pos.z)
    }
   }
   const turn=heading-root.rotation.y
   root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*7))
   q.light.visible=q.greeting>0;q.light.material.opacity=.38
   root.visible=near<95&&cam.position.distanceTo(pos)>.67
   if(root.visible)q.update(dt,{time:g.time,speed,happy:q.greeting>0?1:pause?.33:0})
  }
 }
 function update(dt,cam){
  const time=g.time
  giant.root.visible=distance(g.p,nest)<101
  giant.update(time,g.valley?.state.festival)
  for(const [i,z] of letters.entries()){
   z.visible=!g.valley?.state.festival&&distance(g.p,nest)<38
   const k=(time*.226+i/3)%1
   z.position.set(-7.55+k*2.86+.39*Math.sin(k*6.28),68.3+3.9*k,-113-.52*k)
   z.material.opacity=Math.sin(k*PI)**.65;z.material.rotation=.18*Math.sin(k*8)
   z.scale.setScalar(.61+k*1.41)
  }
  for(const [i,o] of fruit.entries()){
   o.visible=!g.trail.has(i)&&distance(g.p,o.position)<72
   o.position.y=g.acorns[i].y+1.17+.17*Math.sin(time*2.4+i)
   o.rotation.y=time*1.62
  }
  local(dt,cam,false)
 }
 return {friends,giant,fruit,update,local,routes,trail}
}
