import test from 'node:test'
import assert from 'node:assert/strict'
import {makePlay} from '../src/play.js'
import {makeGestures} from './gestures.js'

class Surface extends EventTarget{
 style={}
 offsetWidth=40
 attrs=new Set()
 pointers=new Set()
 getBoundingClientRect(){return {left:10,top:10,width:120,height:120}}
 hasAttribute(k){return this.attrs.has(k)}
 toggleAttribute(k,on){if(on)this.attrs.add(k);else this.attrs.delete(k)}
 removeAttribute(k){this.attrs.delete(k)}
 setPointerCapture(id){this.pointers.add(id)}
 hasPointerCapture(id){return this.pointers.has(id)}
 releasePointerCapture(id){this.pointers.delete(id)}
 send(type,pointerId=0,clientX=70,clientY=70){
  this.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),
   {pointerType:'touch',button:0,pointerId,clientX,clientY}))
 }
}
function setup(items=[]){
 const g=makePlay({height:()=>0,floor:()=>0,shore:()=>10},items,[],null)
 globalThis.window=new Surface()
 globalThis.document=new Surface()
 const ui={g,start(){},press:g.press}
 for(const key of ['stage','stick','knob','jump','action'])ui[key]=new Surface()
 return {...ui,...makeGestures(ui)}
}
test('Analog stick covers all directions, deadzone, partial speed and sprint hysteresis',()=>{
 const {g,stick,knob}=setup()
 stick.send('pointerdown',3,72,72)
 assert.equal(Math.hypot(g.stick.x,g.stick.z),0)
 for(let i=0;i<16;i++){
  const x=Math.cos(i*Math.PI/8),z=Math.sin(i*Math.PI/8)
  window.send('pointermove',3,70+x*26,70+z*26)
  const length=Math.hypot(g.stick.x,g.stick.z)
  assert.ok(length>.4&&length<.6)
  assert.ok(Math.abs(g.stick.x/length-x)<1e-8&&Math.abs(g.stick.z/length-z)<1e-8)
 }
 window.send('pointermove',3,70,-80)
 assert.deepEqual(g.stick,{x:0,z:-1,sprint:true})
 assert.equal(knob.style.transform,'translate(0px,-40px)')
 window.send('pointermove',3,70,21)
 assert.equal(g.stick.sprint,true)
 window.send('pointermove',3,70,27)
 assert.equal(g.stick.sprint,false)
 window.send('pointerup',3)
 assert.equal(knob.style.transform,'')
 assert.deepEqual(g.stick,{x:0,z:0,sprint:false})
})
test('Walk, turn, jump and glide at once. Releasing a button does not steal the stick',()=>{
 const {g,stage,jump,stick}=setup()
 stick.send('pointerdown',4,5,70)
 stage.send('pointerdown',5,320,100)
 jump.send('pointerdown',6)
 window.send('pointermove',5,360,110)
 assert.ok(g.aim>0&&g.pitch>.224&&g.keys.has('Space'))
 for(let i=0;i<35;i++)g.tick(1/60)
 assert.ok(g.glide)
 window.send('pointercancel',6)
 g.tick(1/60)
 assert.ok(!g.keys.has('Space')&&!g.glide&&g.stick.x===-1)
 stick.send('lostpointercapture',4)
 assert.equal(g.stick.x,0)
})
test('Pinch zoom uses only camera fingers and releasing one resumes look without jumping',()=>{
 const {g,stage,stick}=setup()
 g.zoom=10
 stage.send('pointerdown',1,100,80)
 stick.send('pointerdown',2,100,90)
 stage.send('pointerdown',3,200,80)
 window.send('pointermove',3,300,80)
 assert.equal(g.zoom,5)
 assert.equal(g.aim,0)
 window.send('pointermove',3,500,80)
 assert.equal(g.zoom,4.6)
 g.inside=true
 window.send('pointermove',3,100,80)
 assert.equal(g.zoom,7.25)
 window.send('pointerup',1)
 window.send('pointermove',3,102,80)
 assert.ok(g.aim>0&&g.aim<.02)
})
test('Held action repeats on tough objects, ignores additional taps and stops on release',()=>{
 const rock={kind:'rock',x:0,z:50,max:4,r:.5,h:1}
 const {g,action}=setup([rock])
 action.dataset={key:'Mouse0'}
 action.send('pointerdown',8)
 action.send('pointerdown',9)
 window.send('pointerup',9)
 for(let i=0;i<45;i++)g.tick(1/60)
 assert.equal(rock.hp,2)
 assert.ok(g.keys.has('Mouse0'))
 action.dataset.key='KeyE'
 window.send('pointerup',8)
 assert.ok(!g.keys.has('Mouse0'))
 for(let i=0;i<60;i++)g.tick(1/60)
 assert.equal(rock.hp,2)
})
test('Menus, interruption, rotation, and leaving the page clear captured controls',()=>{
 const {g,stick,jump,action,stage}=setup()
 // The idle phone button opens the menu. KeyE is reserved for interaction.
 action.dataset={key:'Tab'}
 stick.send('pointerdown',1,70,15)
 action.send('pointerdown',2)
 assert.equal(g.panel,'actions')
 assert.equal(g.stick.z,0)
 g.panel=''
 for(const event of ['resize','blur','orientationchange','pagehide']){
  stick.send('pointerdown',1,5,70)
  jump.send('pointerdown',2)
  stage.send('pointerdown',3,0,0)
  window.send(event)
  window.send('pointermove',3,300,60)
  assert.equal(g.aim,0)
  assert.equal(g.stick.x,0)
  assert.equal(g.keys.size,0)
  assert.ok([stage,stick,jump,action].every(el=>!el.pointers.size&&!el.attrs.size))
 }
})
