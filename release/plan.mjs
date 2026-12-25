import {execFileSync} from 'node:child_process'
import {readFileSync, appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export function nextVersion(base, tags, here) {
  if (!/^\d+\.\d+\.\d+$/.test(base)) throw Error('Invalid desktop/version.txt')
  if (here.some(tag => /^v\d+\.\d+\.\d+-alpha$/.test(tag))) return null
  const [major, minor, patch] = base.split('.').map(Number)
  let next = patch
  for (const tag of tags) {
    const match = /^v(\d+)\.(\d+)\.(\d+)-alpha$/.exec(tag)
    if (!match) continue
    const [, a, b, c] = match.map(Number)
    if (a === major && b === minor) next = Math.max(next, c + 1)
  }
  if (next > 65535) throw Error('Start a new Windows release series')
  return [major, minor, next].join('.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tags = (...args) => execFileSync('git', ['tag', ...args], {encoding:'utf8'}).trim().split(/\r?\n/)
  const version = nextVersion(readFileSync('desktop/version.txt','utf8').trim(), tags(), tags('--points-at', 'HEAD'))
  console.log(version ? 'Preparing v' + version + '-alpha' : 'Already released this commit.')
  if (version && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'version=' + version + '\n')
}
