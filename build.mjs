import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const qa=process.argv.includes('--qa')
import {soundFiles} from './src/soundFiles.js'
const sounds=await Promise.all(soundFiles.map(f=>readFile('assets/'+f+'.mp3','base64')))
const guests=await Promise.all(Array.from({length:11},async(_,i)=>'data:image/webp;base64,'+(await readFile('assets/guest-'+i+'.webp')).toString('base64')))
const bundle=await build({entryPoints:[qa?'qa/live.js':'src/main.js'],format:'iife',bundle:true,write:false,minify:!qa,target:'es2020',legalComments:'none',define:{__GUESTS__:JSON.stringify(guests),__SOUNDS__:JSON.stringify(sounds),__QA__:String(qa)}})
const script=bundle.outputFiles[0].text.replaceAll('</script','<\\/script')
const license=await readFile('node_modules/three/LICENSE','utf8')
const faces=await Promise.all(['fraunces','nunito'].map(async name=>{
 const base='node_modules/@fontsource-variable/'+name
 const bytes=await readFile(base+'/files/'+name+'-latin-wght-normal.woff2')
 const notice=await readFile(base+'/LICENSE','utf8')
 return {rule:'@font-face{font-family:'+name+';font-weight:200 900;src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2");font-display:swap}',notice}
}))
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mosslight · The Living Valley${qa?' · Review':''}</title><style>
${faces.map(f=>f.rule).join('\n')}
:root{--copy:Nunito,'Trebuchet MS',sans-serif;--title:Fraunces,Georgia,serif}
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#f7edce;color:#334a36;font:650 17px var(--copy)}
canvas{position:fixed;inset:0;width:100vw;height:100vh}#hud{pointer-events:none}#splash{position:fixed;inset:0;background:linear-gradient(#a9dfed,#fbf6ce 68%,#cced9f);text-align:center;padding-top:36vh}
h1{font:700 64px var(--title);letter-spacing:-.035em;margin:14px}
small{letter-spacing:.17em;font-size:13px;text-transform:uppercase;font-weight:700}
${await readFile('src/settings.css','utf8')}
${await readFile('src/satchel.css','utf8')}
${await readFile('src/valley.css','utf8')}
${await readFile('src/photos.css','utf8')}
${await readFile('src/lantern.css','utf8')}
</style></head><body><canvas id="world" aria-label="Explore Sunbell Meadow as Totoro"></canvas><canvas id="hud" aria-hidden="true"></canvas>
<div id="splash"><small>A Totoro adventure</small><h1>Mosslight</h1><p>Growing the meadow…</p></div>
<script>window.onerror=(m)=>{const d=document.getElementById('splash');d.hidden=false;d.textContent='Could not start the game. Check WebGL 2 support. '+m}</script>
<!-- Font licenses\n${faces.map(f=>f.notice).join('\n')} -->\n<!-- Three.js license\n${license} --> <script>${script}</script></body></html>`
let out=qa?'qa/runtime.html':'Mosslight.html';await writeFile(out,html.replaceAll('\r\n','\n'));console.log(out,Math.round(html.length/1024)+' KiB')
