import test from 'node:test'
import assert from 'node:assert/strict'
import {nextVersion} from '../release/plan.mjs'
import {bundle, publish} from '../release/publish.mjs'

test('Start a stable series, increment numerically, skip a repeated commit', () => {
  const tags = ['v0.2.0-alpha','v0.3.10-beta','unrelated']
  assert.equal(nextVersion('0.3.0',tags,[]),'0.3.0')
  tags.push('v0.3.2-alpha','v0.3.10-alpha')
  assert.equal(nextVersion('0.3.0',tags,[]),'0.3.11')
  assert.equal(nextVersion('0.3.0',tags,['v0.3.10-alpha']),null)
  assert.equal(nextVersion('0.8.5',['v0.8.3','v0.8.4'],[]),'0.8.5')
  assert.equal(nextVersion('0.8.4',['v0.8.2','v0.8.3'],[]),'0.8.4')
  assert.equal(nextVersion('0.8.3',['v0.8.1','v0.8.2'],[]),'0.8.3')
  assert.equal(nextVersion('0.8.2',['v0.8.0','v0.8.1'],[]),'0.8.2')
  assert.equal(nextVersion('0.8.1',['v0.8.0'],[]),'0.8.1')
  assert.equal(nextVersion('0.8.0',['v0.7.0','v0.7.1'],[]),'0.8.0')
  assert.equal(nextVersion('0.7.1',['v0.6.0','v0.7.0'],[]),'0.7.1')
  assert.equal(nextVersion('0.7.0',['v0.6.0','v0.5.38'],[]),'0.7.0')
  assert.equal(nextVersion('0.6.0',['v0.5.39','v0.5.40'],[]),'0.6.0')
  assert.equal(nextVersion('0.6.0',['v0.5.39','v0.6.0'],[]),'0.6.1')
  assert.equal(nextVersion('0.5.0',tags,[]),'0.5.0')
  assert.equal(nextVersion('0.5.0',['v0.5.0','v0.5.9','v0.5.12'],[]),'0.5.13')
  assert.equal(nextVersion('0.5.0',[],['v0.5.0']),null)
  assert.throws(() => nextVersion('wrong',tags,[]))
})

const read = name => Buffer.from(name.endsWith('.exe') ? 'app-desktop' : name === 'Mosslight.html' ? 'desktop' : 'touch')
const files = bundle('0.3.0',read)
test('Stop before upload when the embedded game or Pages bundle is stale', () => {
  assert.throws(() => bundle('0.3.0', p => p.endsWith('.exe') ? Buffer.from('old') : read(p)), /Windows/)
  assert.throws(() => bundle('0.3.0', p => p.startsWith('docs') ? Buffer.from('old') : read(p)), /Mobile/)
})

function fixture() {
  const state = {head:'current', releases:[], uploads:0}
  const request = async (path,method='GET',body) => {
    if (path === '/git/ref/heads/main') return {object:{sha:state.head}}
    if (path === '/releases?per_page=100') return state.releases
    if (path === '/releases' && method === 'POST') {
      const draft = {...body, id:7, author:{login:'github-actions[bot]'}, assets:[], html_url:'published'}
      state.releases.push(draft)
      return draft
    }
    const draft = state.releases[0]
    if (path === '/releases/7') {
      if (method === 'PATCH') Object.assign(draft,body)
      return draft
    }
    if (method === 'POST' && path.startsWith('/releases/7/assets?name=')) {
      assert.ok(draft.draft)
      const file = files.find(f => f.name === path.split('=')[1])
      assert.equal(file.bytes, body)
      const id = ++state.uploads
      const asset = {id, name:file.name, state:'uploaded', size:body.length,
        digest:id === state.corrupt ? 'invalid' : file.digest}
      draft.assets.push(asset)
      return asset
    }
    if (method === 'DELETE' && path.startsWith('/releases/assets/')) {
      assert.ok(draft.draft)
      draft.assets = draft.assets.filter(a => path !== '/releases/assets/' + a.id)
      return
    }
    throw Error(method + ' ' + path)
  }
  state.run = () => publish({repo:'test/game',sha:'current',version:'0.3.0',files,notes:'',request})
  return state
}

test('Publish a stable release after three verified uploads and keep it unchanged on retry',async () => {
  const s = fixture()
  assert.equal(await s.run(),'published')
  assert.equal(s.releases[0].prerelease,false)
  assert.equal(s.releases[0].tag_name,'v0.3.0')
  assert.equal(s.releases[0].make_latest,'true')
  assert.equal(files[0].name,'Mosslight-v0.3.0-win-x64.exe')
  assert.ok(!s.releases[0].body.includes('-alpha'))
  assert.equal(s.releases[0].draft,false)
  assert.equal(s.releases[0].assets.length,3)
  await assert.rejects(s.run,/Refusing/)
  assert.equal(s.uploads,3)
})

test('A failed checksum leaves a draft and retry repairs only the failed upload',async () => {
  const s = fixture()
  s.corrupt = 2
  await assert.rejects(s.run,/checksum/)
  assert.ok(s.releases[0].draft)
  assert.equal(await s.run(),'published')
  assert.equal(s.uploads,4)
  assert.equal(s.releases.length,1)
})

test('Superseded commits and unrelated drafts cannot replace a download',async () => {
  const s = fixture()
  s.head = 'newer'
  await s.run()
  assert.equal(s.releases.length,0)
  s.head = 'current'
  s.releases.push({draft:true,tag_name:'v0.3.0',author:{login:'owner'}})
  await assert.rejects(s.run,/Refusing/)
  assert.equal(s.uploads,0)
})
