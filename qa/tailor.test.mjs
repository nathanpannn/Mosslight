import test from 'node:test'
import assert from 'node:assert/strict'
import {makePlay} from '../src/play.js'
import {availableAcorns,readWardrobe,purchase,catalogue,saveWardrobe} from '../src/tailor.js'

function fixture(initial){
 const data=new Map([['mosslight.save.v1',JSON.stringify(initial)]])
 const store={getItem:key=>data.get(key),setItem:(key,s)=>data.set(key,s)}
 return ()=>makePlay({height:()=>0,floor:()=>0},[],[],store)
}
test('Existing wallets and trail stamps survive the shop update and reload',()=>{
 const load=fixture({valley:2,found:true,seeds:37,awakened:[2],trail:[1,3],broken:[9]})
 const g=load()
 assert.deepEqual(g.wardrobe,{owned:[],redeemed:0,equipped:{}})
 assert.equal(purchase(g,'raincoat','seed'),true)
 assert.equal(purchase(g,'frog','acorn'),true)
 const h=load()
 assert.equal(h.seeds,25)
 assert.equal(availableAcorns(h),1)
 assert.deepEqual([...h.trail],[1,3])
 assert.equal(h.found,true)
 assert.deepEqual([...h.activated],[2])
 assert.deepEqual([...h.harvested],[9])
 assert.deepEqual(h.wardrobe.owned,['raincoat','frog'])
 assert.deepEqual(h.wardrobe.equipped,{})
})
test('Invalid and repeat sales never charge a second time',()=>{
 const load=fixture({seeds:4,trail:[0]})
 const g=load()
 for(const [id,method]of [['unknown','seed'],['shade','seed'],['curl','coin']])assert.equal(purchase(g,id,method),false)
 assert.ok(purchase(g,'curl','seed'))
 assert.equal(purchase(g,'curl','acorn'),false)
 assert.ok(purchase(g,'tux','acorn'))
 assert.equal(purchase(load(),'frog','acorn'),false)
 assert.equal(purchase(load(),'round','seed'),false)
 assert.equal(load().seeds,0)
 assert.equal(availableAcorns(load()),0)
 assert.deepEqual(load().wardrobe.owned,['tux','curl'])
})
test('Seven trail acorns can fund seven pieces, and seeds can buy the rest',()=>{
 const load=fixture({seeds:200,trail:[0,1,2,3,4,5,6,6,7]})
 assert.equal(availableAcorns(load()),7)
 for(const [i,item]of catalogue.entries()){
  const g=load()
  if(i>=7)assert.equal(purchase(g,item.id,'acorn'),false)
  assert.ok(purchase(g,item.id,i<7?'acorn':'seed'))
 }
 assert.equal(load().trail.size,7)
 assert.equal(availableAcorns(load()),0)
 assert.equal(load().seeds,200-catalogue.slice(7).reduce((sum,item)=>sum+item.price,0))
 assert.equal(load().wardrobe.owned.length,catalogue.length)
})
test('Every rack has six distinct items and no catalogue ID replaces an older one',()=>{
 assert.equal(new Set(catalogue.map(p=>p.id)).size,24)
 for(const slot of ['coat','hat','eyes','lip'])assert.equal(catalogue.filter(p=>p.slot===slot).length,6)
 const old=readWardrobe({owned:['frog','snow','finch'],equipped:{hat:'finch',lip:'snow'}})
 assert.deepEqual(old.equipped,{hat:'finch',lip:'snow'})
})
test('Wardrobe saves mixed looks and can remove individual pieces or all',()=>{
 const load=fixture({wardrobe:{owned:['frog','round','curl','raincoat']}})
 const suit={coat:'raincoat',hat:'frog',eyes:'round',lip:'curl'}
 saveWardrobe(load(),suit)
 assert.deepEqual(load().wardrobe.equipped,suit)
 delete suit.eyes
 saveWardrobe(load(),suit)
 assert.deepEqual(load().wardrobe.equipped,suit)
 saveWardrobe(load(),{})
 assert.deepEqual(load().wardrobe.equipped,{})
 assert.equal(load().wardrobe.owned.length,4)
})
test('Wardrobe recovery ignores malformed, duplicate and mismatched items',()=>{
 const raw={owned:['frog','frog','missing','tux'],redeemed:99,equipped:{coat:'frog',hat:'frog',eyes:'round',lip:'missing',extra:'tux'}}
 assert.deepEqual(readWardrobe(raw),{owned:['tux','frog'],equipped:{hat:'frog'},redeemed:2})
 assert.deepEqual(readWardrobe({owned:'frog',redeemed:-2}),readWardrobe(null))
})
