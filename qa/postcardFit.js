import {PerspectiveCamera,Vector3} from 'three'
import {postcardPose,lotOutline} from '../src/postcardFit.js'
import {beds} from '../src/estate.js'
import {graze} from '../src/livestock.js'

export function checkFits(world,kinds,check){
 const camera=new PerspectiveCamera(55,1,.05,100),point=new Vector3()
 for(let kind=1;kind<=10;kind++){
  const root=world.userData.lots[kinds.indexOf(kind)]
  const outline=lotOutline(root,kind)
  let max=0
  if(kind===3||kind===4){
   for(const side of [-1,1]){
    const animal=root.getObjectByName('pen'+side)
    for(const feeding of [false,true])for(let i=0;i<32;i++){
     graze(animal,i/8,3,side,feeding)
     animal.updateWorldMatrix(true,true)
     animal.traverse(mesh=>{
      if(!mesh.geometry)return
      const attr=mesh.geometry.attributes.position
      for(let index=0;index<attr.count;index++){
       point.fromBufferAttribute(attr,index).applyMatrix4(mesh.matrixWorld).sub(root.position)
       if(Math.abs(point.x)>3.07||point.y<-.34||point.y>1.51||point.z<1.08||point.z>3.78)throw Error('pen '+kind+' '+point.toArray())
      }
     })
    }
   }
  }
  for(const [lot,bed] of beds.entries())for(const aspect of [16/9,390/844])for(const angle of [-180,-90,-18,0,45,90,180])for(const height of [4.8,5.8,10]){
   camera.aspect=aspect
   postcardPose(camera,{lot,kind},angle,height,1,outline)
   for(const corner of outline){
    point.copy(corner);point.x+=bed.x;point.z+=bed.z;point.project(camera)
    max=Math.max(max,Math.abs(point.x),Math.abs(point.y))
    if(Math.abs(point.z)>1)throw Error('clipped depth')
   }
  }
  check('5% across 12 positions and both orientations for project '+kind,max<=.90001&&max>=.8999)
 }
}
