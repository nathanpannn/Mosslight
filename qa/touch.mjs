// Exercise the actual touch bundle in isolated Chrome contexts with simulated safe areas.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl']})
const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8')
const issues=[]
const screens=[[390,844,0,47,34],[844,390,47,0,21],[320,568,0,0,0],[568,320,0,0,0],[768,1024,0,24,20]]
try{
 for(const [width,height,side,top,bottom]of screens){
  const viewport={width,height},insets={top,bottom,left:side,right:side}
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true})
  page.setDefaultTimeout(30000)
  page.on('pageerror',e=>issues.push(e.message))
  const body=html.replace(/env\(safe-area-inset-(top|bottom|left|right)(?:,[^)]*)?\)/g,(_,k)=>insets[k]+'px')
  await page.route('http://localhost:42375/**',r=>r.fulfill({body,contentType:'text/html'}))
  await page.goto('http://localhost:42375/')
  await page.locator('#splash').waitFor({state:'hidden'})
  const tap=s=>page.locator(s).first().tap()
  const inspect=async(name,selector)=>{
   await page.waitForTimeout(220)
   const result=await page.evaluate(({selector,insets})=>{
    const failures=[]
    let count=0
    for(const el of document.querySelectorAll(selector)){
     const rect=el.getBoundingClientRect()
     if(!rect.width||!rect.height||getComputedStyle(el).visibility==='hidden')continue
     count++
     const id=el.id||el.dataset.do||el.dataset.act||el.textContent.trim().slice(0,20)
     const target=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
     if(!el.contains(target))failures.push(id+' obscured by '+(target?.id||target?.nodeName))
     if(rect.left<insets.left-1||rect.top<insets.top-1||rect.right>innerWidth-insets.right+1||rect.bottom>innerHeight-insets.bottom+1)failures.push(id+' outside safe area')
    }
    if(selector.includes('#ml-stick')){
     for(const part of document.querySelectorAll('#ml-goal span,#ml-goal svg')){
      const r=part.getBoundingClientRect()
      if(!r.width)continue
      for(const el of document.querySelectorAll(selector)){
       const b=el.getBoundingClientRect()
       if(b.width&&b.left<r.right&&b.right>r.left&&b.bottom>r.top&&b.top<r.bottom)
        failures.push('Goal crosses '+el.id)
      }
     }
    }
    return {count,failures}
   },{selector,insets})
   console.log(width,name,result.count,result.failures.join(', '))
   if(!result.count||result.failures.length)issues.push({width,name,...result})
   if(process.argv.includes('--capture'))await page.screenshot({path:'mobile/out/safe'+width+name+'.jpg',quality:86})
  }
  const hud='#ml button:enabled,#ml-stick'
  await inspect('hud',hud)
  await tap('#ml-map')
  await inspect('map','.mp-dismiss,.mp-chart button')
  await tap('.mp-row[data-do="pin:home"]')
  await inspect('trail',hud)
  await tap('#ml-stories')
  await tap('[data-act="field/wildlife"]')
  await inspect('guide','#valley .v-desk nav button')
  await page.close()
 }
}finally{await browser.close()}
if(issues.length){console.error('Failed checks',issues.length);process.exitCode=1}
