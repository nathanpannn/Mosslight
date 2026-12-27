import test from 'node:test'
import assert from 'node:assert/strict'
// Match the production entry point. Importing the game state first can hide
// circular dependencies between companion models and the village map.
import '../src/party.js'
import {extensions} from '../src/village.js'

test('Production import order initializes each village feature before first play',()=>{
 assert.deepEqual(extensions.map(e=>e.key),['farmstead','neighbours','forest','power','fair','guide','wildlife','social','events','estate','skills','guardian','journeys','walks','sanctuaries'])
 for(const feature of extensions)assert.ok(feature.valid(feature.fresh()))
})
