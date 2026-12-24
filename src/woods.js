import * as T from 'three'
import {TAU,rng,noise,foothill} from './land.js'

export function woods(scene,t){
 const random=rng(88202),p=[],c=[],ix=[]
 // Tiered cedar silhouettes cover the outer rim. A few scattered stands
 // reach down to the brook. All trunks lie beyond the playable radius.
 for(let i=0;i<4300;i++){
  const a=random()*TAU,r=157+random()*36,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(noise(x*.084,z*.079)<.35||Math.abs(x)>174||Math.abs(z)>174)continue
  const y=foothill(t,x,z)-1.25,h=4.1+random()*10.8,w=h*(.13+random()*.175)
  const col=new T.Color(0x122932).lerp(new T.Color(0x486652),random()*.97)
  if(random()<.18)col.lerp(new T.Color(0x906035),.64)
  for(let k=0;k<3;k++){
   const start=p.length/3,rad=w*(1-k*.267)
   p.push(x,y+h*(.65+k*.204),z);c.push(col.r*1.58,col.g*1.6,col.b*1.45)
   for(let j=0;j<7;j++){
    const th=a+TAU*j/7+k*.682,l=rad*(.88+random()*.23)
    p.push(x+Math.cos(th)*l,y+(k*.24+random()*.11)*h,z+Math.sin(th)*l)
    c.push(col.r*.61,col.g*.61,col.b*.7)
    ix.push(start,start+1+(j+1)%7,start+1+j)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setIndex(ix);geo.computeVertexNormals()
 const belt=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 belt.castShadow=true;belt.name='Boundary cedars';scene.add(belt)
}

// Folded and curled leaves sit just above the real path triangles. Small
// batches allow culling without drawing every path on the opposite slope.
export function fallenLeaves(scene,t){
 const r=rng(9525),group=new T.Group()
 const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const palette=[0xcb3b0a,0xf49c15,0xc41b0d,0x94270b,0xe06c12,0xf4ab46].map(x=>new T.Color(x))
 const shape=[[0,1],[.17,.3],[.77,.62],[.42,.07],[1,-.09],[.37,-.32],[.51,-.68],[.05,-.42],[0,-1],[-.05,-.42],[-.51,-.68],[-.37,-.32],[-1,-.09],[-.42,.07],[-.77,.62],[-.17,.3]]
 for(const path of t.routes){
  const pos=[],col=[],index=[]
  for(let i=0;i<path.length-1;i+=2){
   const p=path[i],q=path[i+1],angle=Math.atan2(q.z-p.z,q.x-p.x),side=r()<.5?-1:1
   const d=side*(r()<.68?.9+.83*r():1.7*r()),pile=r()<.17?12:3
   for(let j=0;j<pile;j++){
    const x=p.x-Math.sin(angle)*d+(r()-.5)*1.4,z=p.z+Math.cos(angle)*d+(r()-.5)*1.4
    if(t.shore(x,z)<1||t.deck(x,z)>0||t.slope(x,z)>1.2)continue
    const k=pos.length/3,color=palette[Math.floor(r()*palette.length)],a=r()*TAU
    const size=.056+.104*r(),s=Math.sin(a)*size,b=Math.cos(a)*size
    pos.push(x,t.height(x,z)+.014,z);col.push(color.r*.74,color.g*.51,color.b*.57)
    for(let l=0;l<shape.length;l++){
     const [u,v]=shape[l],xx=x+b*u-s*v,zz=z+s*u+b*v,h=t.height(xx,zz)
     pos.push(xx,h+.013+Math.abs(u)*size*.14+size*.1*r(),zz)
     const f=.86+u*.25+r()*.22
     col.push(color.r*f,color.g*f,color.b*f)
     index.push(k,k+1+l,k+1+(l+1)%shape.length)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(index);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,leaf);mesh.receiveShadow=true;group.add(mesh)
 }
 group.name='Fallen maple leaves';scene.add(group)
 return group
}
