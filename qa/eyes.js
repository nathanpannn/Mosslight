import * as T from 'three'
import {makeTotoro} from '../src/totoro.js'
import {makeFriend} from '../src/friends.js'
import {makeLens} from '../src/light.js'
import {noiseTex} from '../src/sky.js'

// Use the same night light and camera for each preset. Turning the ink black
// should affect only the eyes themselves, never another patch of fur.
export async function checkEyes(send){
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
 renderer.setSize(520,372);renderer.shadowMap.enabled=true;renderer.toneMapping=T.ACESFilmicToneMapping
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,520/372,.067,708)
 const sun=new T.DirectionalLight(0xffe7d0,.27)
 sun.position.set(1,3,2);sun.castShadow=true;scene.add(sun,new T.AmbientLight(0x9abbee,.49))
 const lens=makeLens(renderer,camera,{sun,solar:sun.position.clone().normalize()},noiseTex())
 if(!lens)throw Error('HDR required to exercise light bounce')
 const g={cloud:0,time:0,lightPhase:{day:0,dusk:0,night:1,autumn:0,winter:0,spring:0},arm:3,options:{}}
 const canvas=document.createElement('canvas'),checks=[],errors=[]
 canvas.width=1560;canvas.height=372
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const cast=[makeTotoro(),makeFriend('blue'),makeFriend('white')]
 for(const quality of ['performance','balanced','high','ultra']){
  g.options.quality=quality
  for(const [i,{root}] of cast.entries()){
   scene.add(root)
   const y=[2.067,1.08,.46][i],d=[2.04,1.12,.91][i],x=i*520
   camera.position.set(.18*d,y+.03,d);camera.lookAt(0,y,0)
   const ink=root.getObjectByName(i?'Soot-dark pupils':'Dark eye with glint').material
   const frame=()=>{
    if(quality==='performance')renderer.render(scene,camera)
    else lens(scene,520,372,g)
    ctx.drawImage(renderer.domElement,x,0)
    return ctx.getImageData(x,0,520,372).data
   }
   ink.color.setScalar(0)
   const dark=frame()
   ink.color.setScalar(1)
   const normal=frame()
   let changed=0,ghosts=0
   for(let j=0;j<dark.length;j+=4){
    const row=Math.floor(j/(520*4))
    if(Math.abs(normal[j+1]-dark[j+1])>5){
     changed++
     if(row<143||row>251)ghosts++
    }
   }
   const name=quality+' '+['grey','blue','white'][i]
   const pass=changed>800&&ghosts<8&&renderer.getContext().getError()===0
   checks.push({name,pass,ghosts,changed})
   if(!pass)errors.push(name)
   scene.remove(root)
  }
  await send('eyes-'+quality+'.jpg',await new Promise(r=>canvas.toBlob(r,'image/jpeg',.97)))
 }
 renderer.dispose()
 await send('report.json',JSON.stringify({checks,errors},null,2))
 document.title='Mosslight · Finished'
}
