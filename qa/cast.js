import * as T from 'three'
import {figure,dragon,wings} from '../src/visitors.js'
import {makePainter} from '../src/anime.js'

// Side-by-side model sheets in controlled lighting for the #cast review.
export async function castReview(send,errors){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(448,608)
 renderer.toneMapping=T.ACESFilmicToneMapping
 const world=new T.Scene(),light=new T.DirectionalLight(0xfff2db,2.05)
 light.position.set(-3,4,3)
 world.add(light,new T.HemisphereLight(0xfff9ef,0xe2deef,1.65))
 world.background=new T.Color(0x91b4ae)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const report={checks:[],errors}
 function check(name,pass){report.checks.push({name,pass});if(!pass)report.errors.push(name)}
 const camera=new T.PerspectiveCamera(29,448/608,.02,60)
 const paint=makePainter([])
 for(const [i,key] of ['chihiro','noface','haku','sophie','calcifer','howl','young','dragon','wings'].entries()){
  const flying=i===7?dragon():null
  const root=flying?.root||figure(i===6?3:i===8?5:i,i===6,i===8)
  if(i===8){const w=wings();root.add(w);w.position.set(0,1.52,-.18)}
  world.add(root)
  flying?.swim(.55)
  root.userData.pose?.(.85)
  const box=new T.Box3().setFromObject(root,true)
  const h=box.max.y-box.min.y
  canvas.width=448*4;canvas.height=608
  for(const [j,a] of [0,.71,1.57,2.91].entries()){
   const face=j===1
   const y=i===7?-.38:box.min.y+h*(face?(i===4?.54:i===1?.76:.84):.49)
   const z=i===7?(face?3.98:-1.9):0
   const d=i===7?(face?10:42):i===8&&!face?21:h*(face?(i===4?1.68:1.05):2.23)
   camera.position.set(Math.sin(a)*d,y+d*.074,z+Math.cos(a)*d);camera.lookAt(0,y,z)
   paint(world,()=>renderer.render(world,camera))
   ctx.drawImage(renderer.domElement,j*448,0)
  }
  check(key+' full turn',Number.isFinite(h)&&h>1&&renderer.getContext().getError()===0)
  await send(key+'.jpg',await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96)))
  world.remove(root)
 }
 await send('report.json',JSON.stringify(report))
 document.title='Mosslight · Finished'
}
