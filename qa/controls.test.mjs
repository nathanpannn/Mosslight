import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences,defaults} from '../src/preferences.js'
import {choices,interactionPrompt,actionsForMenu} from '../src/actions.js'
import {makePlay} from '../src/play.js'

test('Corrupt and unavailable preference stores are safe',()=>{
 for(const store of [null,{getItem:()=>'{broken'},{getItem(){throw Error()},setItem(){throw Error()}}]){
  const {options,save}=preferences(store)
  assert.deepEqual(options,defaults)
  assert.equal(save(),false)
 }
})
test('Load only supported presets, finite ranges and booleans',()=>{
 let value=JSON.stringify({sensitivity:1000,volume:-1,fov:'45',quality:'bad',weather:3,footprints:false,shake:'no'})
 const store={getItem:()=>value,setItem:(key,x)=>value=x}
 const {options,save}=preferences(store)
 assert.deepEqual(options,{...defaults,sensitivity:240,volume:0,weather:2,footprints:false})
 Object.assign(options,{quality:'balanced',invert:true,sensitivity:65})
 assert.ok(save())
 assert.deepEqual(preferences(store).options,options)
})
test('All four seasons and independent music levels survive a restart',()=>{
 let value=JSON.stringify({quality:'balanced',season:1,volume:22})
 const store={getItem:()=>value,setItem:(key,x)=>value=x}
 const {options,save}=preferences(store)
 assert.equal(options.music,45)
 for(const season of [2,3,0,1]){
  Object.assign(options,{season,music:season*33})
  assert.ok(save())
  assert.deepEqual(preferences(store).options,options)
 }
})
test('Sensitivity and inversion affect the live look controls',()=>{
 const g=makePlay({floor:()=>0,height:()=>0,shore:()=>5},[],[],null)
 g.options={...defaults,sensitivity:50,invert:true}
 const start=g.pitch
 g.look(100,100)
 assert.ok(Math.abs(g.aim-.195)<1e-6&&Math.abs(g.pitch-start+.175)<1e-6)
})
test('Actions follow quest and interaction priorities',()=>{
 const g={p:{x:1,z:0},grounded:true,lift:-1,neighbor:-1,totem:-1,activated:new Set(),items:[],attention:{kind:'rock',hp:1,max:2}}
 const first=()=>choices(g)[0]?.id
 assert.equal(first(),undefined)
 assert.ok(actionsForMenu(g).length>0)
 assert.ok(!choices(g).some(a=>a.id==='smash'||a.id==='slam'))
 g.items.push({x:5,z:0,r:1,felled:true});g.journal={current:['restore']}
 assert.equal(first(),'restore')
 g.neighbor=1;assert.equal(first(),'talk')
 g.greeting={};assert.equal(first(),'invite')
 g.totem=1;assert.equal(first(),'invite')
 g.greeting=null;assert.equal(first(),'stone')
 g.inside=true;g.home={game:{state:'count'},canTag:()=>false};assert.equal(first(),undefined)
 g.home.game.state='seek';assert.equal(first(),'clue')
 g.home.exit=true;assert.equal(first(),'door')
 g.home.canTag=()=>({who:'Blue'});assert.equal(first(),'tag')
})
test('Only stationary interactions get an E prompt, even in the house',()=>{
 const g={p:{x:0,z:0},grounded:true,lift:-1,neighbor:-1,totem:-1,activated:new Set(),items:[],speed:0}
 assert.equal(interactionPrompt(g),undefined)
 g.lift=0;g.speed=4
 assert.equal(interactionPrompt(g),undefined)
 assert.equal(choices(g)[0].id,'lift')
 g.speed=0
 assert.equal(interactionPrompt(g).id,'lift')
 g.inside=true;g.home={game:{state:'idle'},canTag:()=>false}
 assert.equal(interactionPrompt(g),undefined)
 g.home.exit=true
 assert.equal(interactionPrompt(g).id,'door')
})
