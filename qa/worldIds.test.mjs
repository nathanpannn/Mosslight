import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Texture} from 'three'
import {makeTerrain,shrineSolids,sleeperSolids} from '../src/land.js'
import {makePlaces} from '../src/places.js'
import {makeWater} from '../src/water.js'
import {makeHollow} from '../src/hollow.js'
import {makeFoliage} from '../src/foliage.js'
import {scenery} from '../src/magic.js'
import {plantWildBerries} from '../src/gardenArt.js'
import {createHash} from 'node:crypto'

// Saves refer to wild collectibles by their index in the seeded world.
// A change here needs a save migration before the new order can ship.
test('Keep the v0.4.18 collectible IDs tied to their original locations',()=>{
  const scene=new Scene(),terrain=makeTerrain()
  const places=makePlaces(scene,terrain),water=makeWater(scene,terrain,new Texture())
  const foliage=makeFoliage(scene,terrain)
  const solids=places.solids.concat(water.solids,shrineSolids,sleeperSolids,makeHollow(scene,terrain).solids)
  const items=scenery(scene,terrain.original,foliage.trees,solids)
  solids.push(...places.lamps(items,solids))
  plantWildBerries(scene,terrain.original,items,solids)
  const layout=items.map(({kind,x,z,crop})=>[kind,x,z,crop])
  assert.equal(items.length,495)
  assert.equal(createHash('sha256').update(JSON.stringify(layout)).digest('hex'),
    '970277b5c36bcab8dfcaace4efeb79edc36aefeb9778197ac372decdd43ea477')
})
