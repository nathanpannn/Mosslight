import {readFileSync, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {basename} from 'node:path'
import {pathToFileURL} from 'node:url'

export function bundle(version, read = readFileSync) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Invalid release version')
  const paths = ['desktop/out/Mosslight-v' + version + '-win-x64.exe',
    'Mosslight.html', 'mobile/out/Mosslight-Mobile.html']
  const files = paths.map(path => {
    const bytes = read(path)
    return {name:basename(path), bytes, digest:'sha256:' + createHash('sha256').update(bytes).digest('hex')}
  })
  const [app, desktop, mobile] = files.map(file => file.bytes)
  if (!desktop.length || !app.includes(desktop)) throw Error('Windows app does not embed this desktop build')
  if (!mobile.length || !mobile.equals(read('docs/index.html'))) throw Error('Mobile and Pages builds differ')
  return files
}

function matches(asset, file) {
  return asset.name === file.name && asset.state === 'uploaded' &&
    asset.size === file.bytes.length && asset.digest === file.digest
}

function description(repo, tag, files, notes) {
  const url = 'https://github.com/' + repo
  const links = files.map(file => url + '/releases/download/' + tag + '/' + file.name)
  return [
    '[**Play on mobile**](https://nathanpannn.github.io/Mosslight/) · [Touch guide](' + url + '/tree/' + tag + '/mobile) · [Game guide](' + url + '/tree/' + tag + ')',
    notes,
    '## Downloads',
    '- [Windows x64](' + links[0] + ') — Run the unsigned app on Windows 10 or 11 with Microsoft Edge WebView2. It checks for updates at startup. Choose **Update and play** to install them. [Windows guide](' + url + '/tree/' + tag + '/desktop#updates)\n' +
    '- [Desktop browser](' + links[1] + ') — Open the offline file in a WebGL 2 browser.\n' +
    '- [Mobile browser](' + links[2] + ') — Open in a WebGL 2 browser or use the play link if your phone previews the file. Select **Settings → Graphics → Ultra** for adaptive resolution.',
    'Progress is saved locally. The app, website and downloaded games can have separate saves.'
  ].filter(Boolean).join('\n\n')
}

export async function publish({repo, sha, version, files, notes, request}) {
  const tag = 'v' + version
  const marker = '<!-- mosslight-auto-release -->'
  const current = async () => (await request('/git/ref/heads/main')).object.sha === sha
  if (!await current()) return 'A newer push is on main. Skipped the older build.'
  const releases = await request('/releases?per_page=100')
  const previous = releases.find(r => r.tag_name === tag)
  if (previous && (!previous.draft || previous.author.login !== 'github-actions[bot]' ||
      !previous.body?.endsWith(marker))) throw Error('Refusing to replace an existing release ' + tag)
  const data = {tag_name:tag, target_commitish:sha, name:'Mosslight ' + tag +
    (version === '0.3.0' ? ' · Woodland Village' : ''), draft:true, prerelease:false,
    body:description(repo, tag, files, notes) + '\n\n' + marker}
  // Resume only our own unpublished draft if a previous upload stopped early.
  const draft = previous ? await request('/releases/' + previous.id, 'PATCH', data)
    : await request('/releases', 'POST', data)
  const path = '/releases/' + draft.id
  for (const file of files) {
    const asset = draft.assets.find(a => a.name === file.name)
    if (asset && matches(asset, file)) continue
    if (asset) await request('/releases/assets/' + asset.id, 'DELETE')
    const uploaded = await request(path + '/assets?name=' + encodeURIComponent(file.name), 'POST', file.bytes)
    if (!matches(uploaded, file)) throw Error('GitHub checksum mismatch for ' + file.name)
  }
  const ready = await request(path)
  if (!ready.draft || ready.target_commitish !== sha || ready.assets.length !== 3 ||
      !files.every(f => ready.assets.some(a => matches(a,f)))) throw Error('Draft failed final verification')
  if (!await current()) return 'A newer push is on main. Left the upload in draft.'
  const published = await request(path, 'PATCH', {draft:false, prerelease:false, make_latest:'true'})
  if (published.draft || published.prerelease !== false || published.tag_name !== tag) throw Error('Stable publication failed')
  return published.html_url
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {GITHUB_REPOSITORY:repo, GITHUB_SHA:sha, VERSION:version, GITHUB_TOKEN:token, GITHUB_REF:ref} = process.env
  if (!token || !repo || !sha || ref !== 'refs/heads/main') throw Error('Only publish from main in Actions')
  const files = bundle(version)
  const file = 'release/' + version + '.md'
  const notes = existsSync(file) ? readFileSync(file, 'utf8').trim() : ''
  async function request(path, method = 'GET', body) {
    const upload = Buffer.isBuffer(body)
    const host = upload ? 'uploads.github.com' : 'api.github.com'
    const response = await fetch('https://' + host + '/repos/' + repo + path, {
      method, headers:{Authorization:'Bearer ' + token, Accept:'application/vnd.github+json',
        'Content-Type':upload ? 'application/octet-stream' : 'application/json'},
      body:upload ? body : JSON.stringify(body), signal:AbortSignal.timeout(120000)
    })
    if (!response.ok) throw Error(method + ' ' + path + ' returned ' + response.status + ' ' + (await response.text()).slice(0,400))
    if (response.status !== 204) return response.json()
  }
  console.log(await publish({repo, sha, version, files, notes, request}))
}
