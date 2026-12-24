import {makeRouter,placeSteps} from '../src/routes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {makeHouse} from '../src/interior.js'
import {connectHouse,atPorch} from '../src/home.js'
import {makePlay,follow} from '../src/play.js'
import {makeWalker} from './walk.js'

const house=makeHouse(new Scene())
const meadow={floor:()=>0,height:()=>0,shore:()=>100}
const dt=1/90
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,a+' differs from '+b)
function storage(){
  const data=new Map()
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)}
}
function frames(g,count){
  for(let i=0;i<count;i++)g.tick(dt)
}

// Check every step, including deceleration into a doorway. Independently check
// the player's body against the actual furniture and partition rectangles.
function fixture(store=storage()){
  const g=makePlay(meadow,[],[],store)
  const home=connectHouse(g,house,store)
  const movement={up:0,down:0,stairs:0,meters:0}
  const tick=g.tick,prev=g.p.clone()
  const blocks=[0,1].map(level=>house.blocks.filter(b=>b.level===level))
  g.tick=seconds=>{
    assert.ok(seconds>0&&seconds<=dt)
    prev.copy(g.p)
    const level=home.level
    tick(seconds)
    if(!g.inside)return
    const {x,y,z}=g.p,d=distance(prev,g.p)
    movement.meters+=d
    assert.ok(d<=6.73*seconds,'Movement exceeded indoor sprint speed')
    assert.ok(Math.abs(y-prev.y)<.19,'Skipped a stair or crossed the floor slab')
    close(y,home.height(x,z,home.level))
    assert.ok(home.canStand(x,z,home.level),'Entered blocked space in '+g.title)
    for(const b of blocks[home.level]){
      const dx=Math.max(0,Math.abs(b.x-x)-b.w*.5)
      const dz=Math.max(0,Math.abs(b.z-z)-b.d*.5)
      if(dx*dx+dz*dz<.69**2-1e-7)assert.fail('Crossed a wall or furnishing in '+g.title)
    }
    if(home.stairsNow)movement.stairs++
    if(level!==home.level){
      assert.ok(home.stairsNow,'Changed floors away from the staircase')
      movement[home.level?'up':'down']++
    }
  }
  return {g,home,walk:makeWalker(g),movement}
}

test('all thirteen rooms are reachable in one walk, including the return to the front door',()=>{
  const {g,home,walk,movement}=fixture()
  g.press('KeyI')
  assert.equal(home.rooms.length,13)
  const warps=g.warpCount
  for(const room of home.rooms){
    assert.ok(walk.room(room),room.name+' '+walk.error)
    assert.equal(g.title,room.name)
    assert.equal(home.level,room.level)
    assert.ok(Math.abs(g.p.x-room.x)<room.w/2&&Math.abs(g.p.z-room.z)<room.d/2)
    close(g.aim,Math.atan2(room.x-g.p.x,g.p.z-room.z))
    assert.equal(g.keys.size,0)
  }
  assert.deepEqual(home.visited,new Set(home.rooms.map(r=>r.name)))
  assert.ok(walk.to(0,11.6,0),walk.error)
  assert.ok(home.exit&&movement.up>0&&movement.down>0&&movement.stairs>200)
  assert.equal(g.warpCount,warps)
  g.press('KeyE')
  assert.ok(!g.inside&&atPorch(g))
  g.press('KeyE')
  assert.ok(g.inside)
  assert.equal(g.title,'Entry Hall')
  g.press('KeyX')
  assert.equal(g.inside,false)
  close(g.p.x,0);close(g.p.z,48)
})

test('sprinting up and down stops at both exterior walls and cannot cross a stair rail',()=>{
  const {g,home,movement}=fixture()
  g.press('KeyI')
  g.keys.add('ShiftLeft');g.keys.add('KeyW')
  frames(g,155)
  assert.ok(home.stairsNow)
  g.keys.delete('KeyW');g.keys.add('KeyD')
  frames(g,90)
  assert.ok(g.p.x>1&&g.p.x<home.stairs.w/2-.69)
  close(g.speed,0)
  g.keys.delete('KeyD');g.keys.add('KeyW')
  frames(g,315)
  assert.equal(home.level,1)
  assert.ok(g.p.z<-11.5&&g.p.z>-13)
  close(g.speed,0)
  g.keys.delete('KeyW');g.keys.add('KeyS')
  frames(g,450)
  assert.ok(home.exit&&g.p.z>11.5&&g.p.z<13)
  assert.equal(movement.up,1);assert.equal(movement.down,1)
  close(g.speed,0)
})

test('indoor map, help, pause, first person, camera retraction and outdoor action guards',()=>{
  const {g,home,walk}=fixture(),camera=new PerspectiveCamera()
  assert.equal(walk.room('Entry Hall'),false)
  g.press('KeyI')
  follow(g,camera,dt,true)
  assert.ok(g.arm>0&&g.arm<g.zoom)
  g.press('KeyZ');follow(g,camera,dt,true)
  assert.ok(home.first)
  close(camera.position.y,g.p.y+1.61);close(distance(camera.position,g.p),0)
  g.press('KeyZ');assert.equal(home.first,false)
  g.look(182,52);g.press('KeyC')
  close(Math.sin(g.aim),Math.sin(g.heading))
  g.press('KeyB');assert.ok(g.wave>0)
  g.press('KeyM')
  assert.equal(g.panel,'map');assert.equal(home.plan,0)
  g.press('Digit2');assert.equal(home.plan,1)
  g.press('ArrowDown');assert.equal(home.plan,0)
  g.press('ArrowRight');assert.equal(home.plan,1)
  g.press('Digit1');assert.equal(home.plan,0)
  const t=g.time,pos=g.p.clone()
  assert.equal(walk.room('Kitchen'),false)
  g.keys.add('KeyW');frames(g,90)
  g.press('Escape');g.press('KeyH');frames(g,90)
  assert.equal(g.panel,'help');assert.equal(g.time,t);assert.deepEqual(g.p,pos)
  g.press('Escape')
  for(const key of ['Space','KeyF','KeyQ','Mouse0'])g.press(key)
  frames(g,15)
  assert.equal(g.swing,0);assert.equal(g.launch,0);assert.deepEqual(g.p,pos)
  g.press('KeyI');assert.ok(!g.inside&&atPorch(g))
})

test('the countdown freezes movement, a hint identifies the room and J resumes a round after leaving',()=>{
  const {g,home}=fixture(),game=home.game
  g.press('KeyJ')
  assert.ok(g.inside&&game.state==='count')
  const targets=game.targets,pos=g.p.clone()
  g.keys.add('KeyW');g.press('KeyE');frames(g,255)
  assert.equal(game.count,0);assert.deepEqual(g.p,pos);assert.equal(game.elapsed,0)
  g.keys.clear();g.press('KeyI');assert.equal(g.inside,false)
  g.press('KeyJ')
  assert.ok(g.inside);assert.equal(game.targets,targets)
  frames(g,36);assert.equal(game.state,'seek')
  g.press('KeyQ')
  assert.ok(game.clue>0&&g.toast.includes(home.nearest().room))
  g.press('KeyM');const elapsed=game.elapsed
  frames(g,270);assert.equal(elapsed,game.elapsed)
  g.press('Escape');frames(g,45);assert.ok(game.elapsed>elapsed)
  g.press('KeyX');g.press('KeyJ')
  assert.ok(g.inside);assert.equal(game.targets,targets);assert.equal(game.state,'seek')
})

test('a close friend cannot be tagged through a wall or on another floor',()=>{
  const {g,home,walk}=fixture()
  g.press('KeyI')
  // Find an open point on each side of an actual hall partition.
  let spot
  for(let z=-11.5;z<=11.5;z+=.2){
    if(!home.canStand(4.4,z,0,.86)||!home.canStand(6.6,z,0,.86))continue
    if(home.blocks.some(b=>b.level===0&&b.h>3&&Math.abs(b.x-5.5)<.01&&Math.abs(z-b.z)<b.d/2-.2)){
      spot={x:6.6,z,level:0};break
    }
  }
  assert.ok(spot)
  assert.ok(walk.to(4.4,spot.z,0),walk.error)
  home.game.state='seek';home.game.targets=[spot]
  assert.ok(distance(g.p,spot)<2.46)
  g.press('KeyE');assert.equal(home.game.count,0)
  home.game.targets=[{x:g.p.x,z:g.p.z,level:1}]
  g.press('KeyF');assert.equal(home.game.count,0)
  home.game.targets=[spot]
  assert.ok(walk.to(spot.x,spot.z,0),walk.error)
  g.press('KeyE');assert.equal(home.game.count,1)
})

test('walk and tag at every hiding spot, win repeated rounds and persist the fastest time and seeds',t=>{
  const store=storage(),{g,home,walk,movement}=fixture(store),game=home.game
  const spots=[0,1].map(level=>home.hides.filter(h=>h.level===level))
  assert.ok(spots.every(list=>list.length>1))
  const rounds=Math.max(...spots.map(list=>list.length)),found=new Set()
  let best=Infinity
  for(let i=0;i<rounds;i++){
    // Choose the real spawn rolls, visiting each location on its own floor.
    // The gameplay excludes last round's spots and swaps who hides upstairs.
    const rolls=[i%2,1-i%2].map(level=>{
      const list=spots[level],target=list[i%list.length]
      const choices=list.filter(h=>game.targets.every(a=>a.x!==h.x||a.z!==h.z||a.level!==h.level))
      return (choices.indexOf(target)+.5)/choices.length
    })
    const random=t.mock.method(Math,'random',()=>rolls.shift())
    try{g.press('KeyJ')}finally{random.mock.restore()}
    assert.equal(game.state,'count');assert.equal(game.round,i+1)
    assert.equal(game.targets[0].level,i%2)
    assert.notEqual(game.targets[0].level,game.targets[1].level)
    frames(g,272)
    assert.equal(game.state,'seek')
    for(const [index,h] of game.targets.entries()){
      assert.ok(home.canStand(h.x,h.z,h.level,.5),h.name+' is inside a fixture')
      assert.ok(walk.to(h.x,h.z,h.level),h.name+' '+walk.error)
      assert.ok(distance(g.p,h)<=1,h.name)
      assert.equal(g.title,h.room)
      assert.equal(home.canTag(),h)
      g.press(['KeyE','KeyF','Mouse0'][(i+index)%3])
      assert.ok(h.found);assert.equal(game.count,index+1)
      assert.equal(game.state,index?'won':'seek')
      found.add(h.name)
    }
    best=Math.min(best,game.elapsed)
    assert.ok(best>0);close(game.best,best)
    g.press('KeyF');assert.equal(g.seeds,(i+1)*12)
  }
  assert.deepEqual(found,new Set(home.hides.map(h=>h.name)))
  assert.ok(movement.up>0&&movement.down>0)
  const reload=fixture(store)
  close(reload.home.game.best,best);assert.equal(reload.g.seeds,12*rounds)
})
test('Indoor clue trail reaches every hiding place from the entrance',()=>{
 const g=makePlay(meadow,[],[],null)
 const home=connectHouse(g,house,null);home.enter()
 const router=makeRouter(g)
 for(const hide of house.hides){
  const path=router.find(g.p,hide)
  assert.ok(path.length&&distance(path.at(-1),hide)<1.4,hide.name)
  assert.equal(Number(path.at(-1).y>=2.4),hide.level)
  for(const [i,p] of path.entries()){
   if(i)assert.ok(Math.abs(path[i-1].y-p.y)<.19)
   assert.ok(home.canStand(p.x,p.z,Number(p.y>=2.4)))
  }
  assert.ok(placeSteps(path,true).every(q=>Number.isFinite(q.angle)))
 }
})

