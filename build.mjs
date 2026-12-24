import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const qa=process.argv.includes('--qa')
const sounds=await Promise.all(['vale','foley','rain'].map(async f=>(await readFile('assets/'+f+'.mp3')).toString('base64')))
const bundle=await build({entryPoints:[qa?'qa/live.js':'src/main.js'],format:'iife',bundle:true,write:false,minify:!qa,target:'es2020',legalComments:'none',define:{__SOUNDS__:JSON.stringify(sounds),__QA__:String(qa)}})
const script=bundle.outputFiles[0].text.replaceAll('</script','<\\/script')
const license=await readFile('node_modules/three/LICENSE','utf8')
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mosslight · A Totoro Adventure${qa?' · Review':''}</title><style>
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#c0e8d8;color:#123f3b;font:17px "Segoe UI",sans-serif}
canvas{position:fixed;inset:0;width:100vw;height:100vh}#hud{pointer-events:none}#splash{position:fixed;inset:0;background:linear-gradient(#a9dfed,#fbf6ce 68%,#cced9f);text-align:center;padding-top:36vh}
h1{font:italic bold 64px Georgia,serif;letter-spacing:-.06em;margin:14px}
small{letter-spacing:.17em;font-size:13px;text-transform:uppercase;font-weight:700}
${await readFile('src/settings.css','utf8')}
</style></head><body><canvas id="world" aria-label="Explore Sunbell Meadow as Totoro"></canvas><canvas id="hud" aria-hidden="true"></canvas>
<div id="splash"><small>A Totoro adventure</small><h1>Mosslight</h1><p>Growing the meadow…</p></div>
<script>window.onerror=(m)=>{const d=document.getElementById('splash');d.hidden=false;d.textContent='Could not start the game. Check WebGL 2 support. '+m}</script>
<!-- Three.js license\n${license} --> <script>${script}</script></body></html>`
let out=qa?'qa/runtime.html':'Mosslight.html';await writeFile(out,html);console.log(out,Math.round(html.length/1024)+' KiB')
