import * as T from 'three'

const {sin,cos,PI,max,min,sqrt,hypot}=Math, TAU=PI*2
const V=(x,y,z)=>new T.Vector3(x,y,z), up=V(0,1,0)
const tint=(color,amount=1)=>new T.Color(color).multiplyScalar(amount)
const clamp=x=>max(0,min(x,1))
const radial=(a,r=1,y=0)=>V(cos(a)*r,y,sin(a)*r)
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// One stream per material. Coordinates throughout are relative to the sleeper.
function batch(){
  const xyz=[],rgb=[],normals=[],uv=[],index=[]
  function v(p,n,c,u=0,w=0){
    xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);normals.push(n.x,n.y,n.z);uv.push(u,w)
    return xyz.length/3-1
  }
  const tri=(a,b,c)=>index.push(a,b,c)
  const quad=(a,b,c,d)=>index.push(a,b,c,a,c,d)
  function add(parent,name,material,shadow=true){
    const g=new T.BufferGeometry()
    for(const [key,data,size] of [['position',xyz,3],['color',rgb,3],['normal',normals,3],['uv',uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,size))
    g.setIndex(index)
    g.computeBoundingSphere()
    const m=new T.Mesh(g,material)
    m.castShadow=m.receiveShadow=shadow
    m.name=name;parent.add(m)
    return m
  }
  return {v,tri,quad,add}
}

// Overlapping brush marks wrap in both axes. Short paired dabs for the canopy,
// long wavy streaks for the grain following the twist of each limb.
function paint(wood){
  const pixels=new Uint8Array(256*256*4).fill(255),r=random(wood?15243:1212)
  function dab(x,y,a,w,l,tone){
    const c=cos(a),s=sin(a)
    const dx=Math.ceil(Math.abs(c*w)+Math.abs(s*l)),dy=Math.ceil(Math.abs(s*w)+Math.abs(c*l))
    for(let j=-dy;j<=dy;j++)for(let i=-dx;i<=dx;i++){
      const u=(i*c+j*s)/w,v=(i*s-j*c)/l
      const q=u*u*(1+.84*Math.abs(v))+v*v
      if(q>1)continue
      const yy=y+j,xx=x+i+(wood?Math.round(3*sin(yy*TAU/256+x*.044)+2*sin(yy*TAU/128)):0)
      const k=(((yy&255)*256)+(xx&255))*4
      const wash=clamp((1-q)*4)*.84
      const value=pixels[k]*(1-wash)+(tone+u*21-v*17)*wash
      pixels[k]=pixels[k+1]=pixels[k+2]=min(255,value)
    }
  }
  for(let i=0;i<1120;i++){
    const x=Math.floor(r()*256),y=Math.floor(r()*256),a=r()*TAU
    if(wood)dab(x,y,0,.8+r()*3,7+r()*39,101+r()*135)
    else{
      const tone=114+r()*119,l=3.6+r()*5.4
      for(let j=0;j<4;j++){
        const b=a+j*2.4
        dab(x+Math.round(l*sin(b)),y-Math.round(l*cos(b)),b+.32,l*.6,l,tone+r()*11)
      }
    }
  }
  const texture=new T.DataTexture(pixels,256,256,T.RGBAFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}

// Parallel-transport the cross section along the spline so the flutes, moss
// and painted bark follow the limb through even a very tight turn.
function branch(b,knots,sides,steps,seed,thin=false){
  const curve=new T.CatmullRomCurve3(knots.map(([x,y,z])=>V(x,y,z)))
  const rings=(knots.length-1)*steps
  const repeats=Math.ceil(max(...knots.map(q=>q[3]))*1.8)
  let cross=V(1,0,0),prev=null,last=null,dist=0
  const color=tint(thin?0x829746:0x865135)
  for(let j=0;j<=rings;j++){
    const t=j/rings,p=curve.getPoint(t),axis=curve.getTangent(t)
    const k=min(Math.floor(j/steps),knots.length-2)
    const radius=T.MathUtils.lerp(knots[k][3],knots[k+1][3],j/steps-k)
    if(last)dist+=p.distanceTo(last)
    last=p
    if(Math.abs(axis.dot(cross))>.98)cross=V(0,0,1)
    const side=V().crossVectors(axis,cross).normalize()
    cross=V().crossVectors(side,axis).normalize()
    const row=[]
    for(let i=0;i<=sides;i++){
      const a=TAU*i/sides
      const angle=a+(thin?0:t*.94+.18*sin(t*8+seed))
      const n=cross.clone().multiplyScalar(cos(angle)).addScaledVector(side,sin(angle))
      const ridge=.5*sin(5*a+seed+t*4)+.32*cos(11*a+seed*2-t*3)+.18*sin(17*a+seed)
      const pos=p.clone().addScaledVector(n,radius*(thin?1:1+ridge*.136))
      const c=tint(color,.94+ridge*.4+.15*cos(a*3+seed+t*7))
      if(!thin){
        // Keep the knobbliest portions behind the walkable edge of the nest.
        const d=hypot(pos.x,pos.z),edge=8.1*(1-T.MathUtils.smoothstep(pos.y,10.32,13.7))
        if(d<edge){pos.x*=edge/d;pos.z*=edge/d}
        const moss=clamp(.14+1.35*n.y+.36*sin(a*5+seed+t*4)-pos.y*.024)
        c.lerp(tint(0x85ac44,.85+.31*ridge),moss)
        c.multiplyScalar(.52+.48*clamp(pos.y*.92))
      }
      row.push(b.v(pos,n,c,repeats*i/sides,dist*.193))
      if(prev&&i)b.quad(prev[i-1],prev[i],row[i],row[i-1])
    }
    if(!thin&&(j===0||j===rings)){
      const cap=b.v(p,j?axis:axis.clone().negate(),tint(0x634027))
      for(let i=0;i<sides;i++){
        if(j)b.tri(cap,row[i],row[i+1])
        else b.tri(cap,row[i+1],row[i])
      }
    }
    prev=row
  }
  return curve
}

// A folded leaf with a central raised vein. The tips are curved outwards,
// so the hanging sprays and the ground rosettes also read in silhouette.
function leaf(batch,p,dir,width,lift,c){
  const side=V(-dir.z,0,dir.x).normalize().multiplyScalar(width)
  const mid=p.clone().addScaledVector(dir,.49);mid.y+=lift
  const a=batch.v(p,up,tint(c,.62)),tip=batch.v(p.clone().add(dir),up,tint(c,1.2))
  const ridge=mid.clone();ridge.y+=width*.31
  const m=batch.v(ridge,up,tint(c,1.22))
  for(const s of [-1,1]){
    const outer=batch.v(mid.clone().addScaledVector(side,s),up,tint(c,.89+.12*s))
    if(s===1){batch.tri(a,outer,m);batch.tri(m,outer,tip)}
    else{batch.tri(a,m,outer);batch.tri(m,tip,outer)}
  }
}

// Overlapping lobes with a scalloped outline and luminous upper leaves.
function clump(batch,r,p,rx,ry,rz,sides,rows,palette,edge=null){
  const phase=r()*TAU,light=.83+r()*.27
  const [shade,mid,top]=palette.map(c=>tint(c,light))
  let prev
  for(let j=0;j<=rows;j++){
    let row=[]
    const lat=(j/rows-.5)*PI,s=sin(lat),c=cos(lat)
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides+j*.19+phase
      const d=c*(.985+.093*sin(4*a+s*3)+.106*cos(3*a-s*3+phase)+.05*cos(a*8))
      const y=s+.18*c*sin(3*a+phase)+.095*c*cos(a*7)
      const point=V(p.x+rx*cos(a)*d,p.y+y*ry,p.z+rz*sin(a)*d)
      const n=radial(a,c,s+.32).normalize()
      const value=clamp(.4+.56*y+.22*(r()-.5))
      const color=value<.5?shade.clone().lerp(mid,2*value):mid.clone().lerp(top,2*value-1)
      const scale=edge?.22:.49
      row.push(batch.v(point,n,color,(point.x-.65*point.z)*scale,(point.y+.45*point.z)*scale))
      if(edge&&j>0&&j<rows-1&&r()<.5){
        const size=.29+r()*.52
        const root=point.clone().addScaledVector(n,-.13)
        for(let k=-1;k<=1;k+=2)
          leaf(edge,root,radial(a+.42*k,size,(r()-.55)*size),size*.32,.13,tint(color,.96+r()*.31))
      }
    }
    if(prev)for(let i=0;i<sides;i++){
      const k=(i+1)%sides
      if(j===1)batch.tri(prev[i],row[i],row[k])
      else if(j===rows)batch.tri(prev[i],row[i],prev[k])
      else batch.quad(prev[i],row[i],row[k],prev[k])
    }
    prev=row
  }
}

const oak=[0x104c48,0x25834b,0xa5cf43]
const fern=[0x114c49,0x38a561,0xc1e957]
const moss=[0x285b39,0x70aa34,0xccde52]

function camphor(b,r,ground,solid){
  const timber=(knots,sides=15,steps=3)=>branch(b.wood,knots,sides,steps,r()*TAU)
  timber([[0,-3,-12.5,4.5],[0,.3,-12.5,4.2],[-.36,4,-12.5,3.7],[.44,8,-12.42,3.82],
    [-.81,13,-10.2,3.2],[.66,17,-8.65,2.71],[.1,23,-10.1,2],[-2.2,29,-9,.74]],44,5)
  solid(0,-12.5,4.21,25)
  const anchors=[]
  for(const s of [-1,1]){
    // The load-bearing roots turn out to the sides, leaving a broad approach
    // from the south. Each bent section has a matching ground cylinder.
    timber([[s*1.1,8,-12.4,2.45],[s*4.5,4.1,-11,2.67],[s*7.5,1.93,-8.81,2.21],
      [s*9.67,.9,-5.32,1.87],[s*10.62,1.1,-2.28,1.73],[s*10.15,.47,1.8,1.43],
      [s*11.3,.74,5.33,1.11],[s*10.9,.29,7.67,.61],[s*9.2,-.34,9.84,.15]],28,4)
    for(const [x,z,radius,h] of [[4,-11.54,2.87,5.1],[6.65,-9.69,2.54,4.37],[8.5,-7.54,2.31,3.69],
      [9.8,-5.13,2.17,2.93],[10.56,-2.57,1.84,2.83],[10.4,-.61,1.68,2.23],[10.15,1.58,1.57,1.88],
      [10.63,3.55,1.46,1.87],[11.26,5.37,1.17,1.88],[11.21,6.88,.88,1.3],[10.55,8.31,.68,.71],
      [9.96,8.93,.47,.36]])
      solid(s*x,z,radius,h)
    // A pair of old, fused lower boughs form a vault over the clearing.
    const arch=timber([[s*10.3,-.42,-2.4,1.66],[s*10.36,2.84,-2.87,1.68],
      [s*(11.13+s*.33),6.3,-2.1,1.56],[s*10,9.3,-.71,1.34],[s*7.22,12.56,1.4,1.13],
      [s*3.9,14.86,1.85+s,.91],[s*.78,15.48+s*.5,.24+s,.76],[-s*4.5,17,-3.21,.46]],24,4)
    anchors.push([arch,.33,.84])
    solid(10.47*s,-2.78,1.76,10.1)
    timber([[s*.8,5,-12,2.8],[s*5.92,8,-9.23,2.12],[s*8.54,10,-6.22,1.52],
      [s*10.45,9.27,-1.93,1.06],[s*12.85,11.2,2,.93],[s*14.7,14.23,4.03,.34]],24,4)
    timber([[s*.7,9,-11,2.5],[s*3.2,11.6,-6.8,2],[s*5.84,13.8,-2.15,1.53],
      [s*5,16,2,1.02],[s*7.6,18.91,6,.63],[s*12.1,19.42,7.71,.27]],20,4)
    timber([[s*10.7,1.63,-3.5,1.17],[s*9.55,4.7,-4.9,1.03],[s*9.4,8.73,-4.12,.86],
      [s*11.51,11.9,-4,.46],[s*14.31,13.5,-6,.21]])
    // Secondary roots anchor on the actual hillside, beyond the level floor.
    for(let i=0;i<5;i++){
      const a=-1.27+i*.35,len=5.94+r()*2.8
      const path=[[s*.42,6.36+r()*4,-12.41,1.34]]
      for(let j=1;j<=5;j++){
        const f=j/5,x=s*(len*f*cos(a)+.54*sin(f*8+a)),z=-12.51+len*f*sin(a)
        const y=ground(x,z)+4.3*(1-f)**3-.49*f
        path.push([x,y,z,1.65-1.48*f])
        if(j===3||j===4)solid(x,z,.93-(j-3)*.42,max(.32,y-ground(x,z)+.92-(j-3)*.42))
      }
      timber(path,12,2)
    }
    for(let i=0;i<3;i++){
      const z=1.05+i*1.93
      timber([[s*10.4,1.02,z-2,1.01],[s*11.42,.57,z,.77],
        [s*12.53,.35,z+1.52,.61],[s*13.37,-.39,z+2.94,.14]],12)
      solid(s*11.86,z+.53,.85,1.15)
      solid(s*12.66,z+1.61,.66,.83)
    }
  }
  // Big limbs split into individually supported platforms of foliage. The
  // upper crown is higher in the west and sweeps forward over the sleeper.
  const lobes=[]
  for(let i=0;i<12;i++){
    const a=i*TAU/12+.061*r(),dx=cos(a),dz=sin(a)
    const len=13.7+3.25*r(),h=16.4+2.9*r()-dx*1.18
    const x=len*dx,z=-8+len*dz
    const sweep=timber([[0,7.3+r()*3,-11.8,2.12],[dx*4.7,11.7+r()*2,-10.7+dz*4.1,1.76],
      [dx*8.27-dz,13.76,-9.7+dz*8,1.28],[x*.8,h-2.54,z-dz*3.2,.86],[x,h,z,.38]],16)
    if(z>0)anchors.push([sweep,.59,.94])
    lobes.push([x,h+.64,z,5.8+r()*2.1,3.51+r()*1.4,6.32+r()*1.39])
    for(let k of [-1,1]){
      const q=sweep.getPoint(.68),px=x+dx*2.1+dz*k*3.25,pz=z+dz*2.1-dx*k*3.25
      timber([[q.x,q.y,q.z,.6],[(q.x+px)*.5,h-2.1,(q.z+pz)*.5,.39],[px,h-.14,pz,.13]],9,2)
      lobes.push([px,h,pz,3.5+r(),2.27+r(),3.24+r()])
    }
    const top=24.3+r()*2.17-dx*1.29
    lobes.push([x*.69,top,-8+dz*10.8,7.33,5.2,6.68])
    timber([[0,12.53,-10.66,1.65],[dx*5,17.41,-9.25+dz*4.4,1.22],
      [dx*6.41+dz,21.02,-8.4+dz*6.38,.76],[x*.7,top,-8+dz*10.8,.33]],14)
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    lobes.push([cos(a)*5.8,28.1-1.75*cos(a)+r(),-8+sin(a)*5.8,7.16,5.42,7.61])
  }
  lobes.push([-.43,20,-7.5,11,7.49,11.82])
  for(const [x,y,z,w,h,d] of lobes){
    clump(b.crown,r,V(x,y,z),w,h,d,15,8,oak,b.sprays)
    for(let i=0;i<2;i++){
      const a=r()*TAU
      const p=V(x+w*.81*cos(a),y+(r()-.66)*h*1.38,z+d*.81*sin(a))
      clump(b.crown,r,p,w*.46,h*.55,d*.48,10,5,i?oak:fern,b.sprays)
    }
  }
  return anchors
}

function garlands(b,r,anchors,light){
  for(const [curve,lo,hi] of anchors){
    const n=Math.ceil((hi-lo)*curve.getLength()*.54)
    for(let j=0;j<n;j++){
      const u=lo+(hi-lo)*(j+r()*.69)/n
      const q=curve.getPoint(u)
      const limit=Math.abs(q.x)>9.3?3.6:11.24
      const length=min(q.y-limit,3.4+7.75*r())
      if(length<1.5)continue
      const phase=r()*TAU,knots=[],count=Math.ceil(length/.68)
      for(let k=0;k<=count;k++){
        const f=k/count
        const x=q.x+.27*sin(f*7+phase)+.41*f
        const z=q.z+.43*cos(phase+4*f)+.44*f
        knots.push([x,q.y-length*f,z,.061-.038*f])
      }
      const vine=branch(b.green,knots,5,1,0,true)
      for(let i=0;i<count*2;i++){
        const t=(i+.38)/(count*2),p=vine.getPoint(t),w=(.58-.24*t)*(.7+.55*r())
        const c=tint(i%2?0x50a64a:0x8cc548).lerp(tint(0xd2ee62),t**4)
        leaf(b.green,p,radial(phase+i*2.44,w,-w*.76),w*.41,w*.21,c)
      }
      if(r()<.65)light(vine.getPoint(1),0xffdc68,1.2)
    }
  }
  // Draped ivy between successive arches. Vines are attached at both ends.
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const a=anchors[s===-1?0:1][0].getPoint(.28+.04*j)
    const d=V(5.84*s,13.8,-2.15)
    const knots=[]
    for(let i=0;i<=12;i++){
      const t=i/12,q=a.clone().lerp(d,t)
      q.y-=(3.7-j*.76)*sin(t*PI)
      q.z-=sin(t*PI)*(.67+j*.71)
      q.x+=s*2.51*sin(t*PI)
      knots.push([q.x,q.y,q.z,.082-j*.014])
    }
    const vine=branch(b.green,knots,5,1,0,true)
    for(let i=1;i<36;i++){
      const q=vine.getPoint(i/36),a=i*2.4,w=.45+r()*.44
      leaf(b.green,q,radial(a,w,-w*.48),.34*w,.14,tint(0x64a638,.87+r()*.82))
    }
  }
}

function bed(b,r){
  const center=b.moss.v(V(0,.15,0),up,tint(0x244632))
  let prev
  for(const [radius,y,color] of [[4.25,.15,0x345831],[5,.17,0x6a982d],[5.88,.21,0x99c243],
    [6.49,.175,0x558236],[6.75,-.076,0x316345]]){
    const row=[]
    for(let i=0;i<80;i++){
      const a=i*TAU/80,d=radius+.09*sin(a*6)+.13*cos(a*9+radius)
      const p=radial(a,d,y+.046*sin(4*a)*clamp(radius-4.25))
      row.push(b.moss.v(p,up,tint(color,.8+.34*r()),p.x*.33,p.z*.33))
    }
    for(let i=0;i<80;i++){
      const k=(i+1)%80
      if(prev)b.moss.quad(prev[i],prev[k],row[k],row[i])
      else b.moss.tri(center,row[k],row[i])
    }
    prev=row
  }
  // Pillows of soft moss ring the hollow. Individual leaves overlap like the
  // scales of a pine cone, with a lower opening by the sleeper's feet.
  for(let i=0;i<69;i++){
    const a=(i+.24*r())*TAU/69,p=radial(a,6.07+r()*.4,.115)
    const f=.63+.44*r()-.24*max(sin(a),0)
    clump(b.moss,r,p,.97*f,.43*f,.99*f,9,5,i%3?moss:fern)
    for(let j=0;j<8;j++){
      const start=p.clone().add(radial(a+j*2.4,.42,.01))
      const angle=a+1.75+(r()-.5)*2.4
      const len=(.6+r()*.82)*f
      leaf(b.green,start,radial(angle,len,.27*f+r()*.19),.26*len,.31*f,
        tint([0x4aaf56,0x96cb35,0x6fba39,0x40b587][j%4],.72+r()*.59))
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<29;i++){
      const z=-8.3+i*.61,x=s*(9.45-.082*max(0,-z)**2+.32*sin(i*1.73))
      const d=hypot(x,z),p=V(x*(8.87/d),.16,z*(8.87/d)),h=.49+r()*.53
      clump(b.moss,r,p,1.28,h,1.04,8,4,i%2?fern:moss)
      for(let j=0;j<13;j++){
        const a=j*2.4+r()*.39,f=.45+r()*.85
        leaf(b.green,p,radial(a,f,h*.5+r()*h),f*.22,f*.44,tint(0x64c441,.53+r()*.81))
      }
    }
  }
}

function mushroom(b,r,base,scale,orange){
  const cap=tint(orange?0xff9a1e:0xfa4022),ivory=tint(0xffefbc)
  const tilt=new T.Quaternion().setFromEuler(new T.Euler((r()-.5)*.32,r()*TAU,(r()-.5)*.35))
  const point=q=>q.multiplyScalar(scale).applyQuaternion(tilt).add(base)
  const rings=[
    [0,-.07,0x896846],[.24,.02,0xb98048],[.154,.33,0xffedbd],[.14,.63,0xc9915d],
    [.24,.68,0xfff4ce],[.11,.71,0xbb6746],[.17,.87,0xf2b67e],[.52,.82,0xffe9b2],
    [.58,.88,0xffe08c],[.58,.94,tint(cap,.49)],[.49,1.16,cap],[.293,1.31,tint(cap,1.24)],[0,1.39,0xffaf5b]
  ]
  let prev
  for(let j=0;j<rings.length;j++){
    const [w,h,c]=rings[j],row=[]
    const low=rings[max(0,j-1)],high=rings[min(j+1,rings.length-1)]
    for(let i=0;i<14;i++){
      const a=i*TAU/14,n=radial(a,high[1]-low[1],low[0]-high[0]).normalize().applyQuaternion(tilt)
      row.push(b.v(point(radial(a,w,h)),n,tint(c,.95+.061*cos(a*5))))
    }
    if(prev)for(let i=0;i<14;i++){
      const k=(i+1)%14
      if(!w)b.tri(prev[i],row[i],prev[k])
      else if(j===1)b.tri(prev[i],row[i],row[k])
      else b.quad(prev[i],row[i],row[k],prev[k])
    }
    prev=row
  }
  // Cream spots sit just proud of the slanted cap.
  for(let j=0;j<11;j++){
    const a=TAU*j/7+(j>=7?.36:0)
    const [w,h,nx,ny]=j<7?[.47,1.166,.72,.69]:[.249,1.313,.4,.916]
    const p=radial(a,w,h)
    const axis=radial(a,nx,ny),normal=axis.clone().applyQuaternion(tilt)
    const across=radial(a+PI/2),along=radial(a,-ny,nx)
    const radius=.046+r()*.052
    const center=b.v(point(p.clone().addScaledVector(axis,.04)),normal,ivory)
    const ring=[]
    for(let i=0;i<8;i++){
      const t=i*TAU/8
      const q=p.clone().addScaledVector(across,sin(t)*radius).addScaledVector(along,cos(t)*radius)
      ring.push(b.v(point(q.addScaledVector(axis,.017)),normal,ivory))
    }
    for(let i=0;i<8;i++)b.tri(center,ring[i],ring[(i+1)%8])
  }
}

function lily(b,r,p,size,shade,light){
  const h=size*(2.5+r()*1.65),a=r()*TAU
  const q=p.clone().add(radial(a,.49*size,h))
  const stalk=tint(0x7bb83f)
  for(const d of [0,PI/2]){
    const off=radial(d,.058*size)
    b.green.tri(b.green.v(p.clone().add(off),up,stalk),b.green.v(p.clone().sub(off),up,stalk),b.green.v(q,up,stalk))
  }
  for(let j=0;j<4;j++)
    leaf(b.green,p,radial(a+j*2.4,1.38*size,h*(.35+r()*.37)),size*.36,size*.34,stalk)
  const n=radial(a,1,.98+r()*.59).normalize(),side=radial(a+PI/2),across=V().crossVectors(n,side)
  const center=b.star.v(q,n,tint(0xffdf6c,2.4))
  const pollen=b.star.v(q.clone().addScaledVector(n,size*.5),n,tint(0xfffbaf,3.1))
  const dot=[]
  for(let i=0;i<6;i++){
    const angle=TAU*i/6,arm=side.clone().multiplyScalar(cos(angle)).addScaledVector(across,sin(angle))
    const flank=V().crossVectors(n,arm)
    const pt=(u,v,w,c)=>b.star.v(q.clone().addScaledVector(arm,size*u).addScaledVector(flank,size*v).addScaledVector(n,size*w),n,c)
    const m=pt(.56,0,.41,tint(shade,1.49))
    const tip=pt(1.07,0,.72,tint(shade,.95))
    const l=pt(.66,-.34,.32,tint(shade,.83)),d=pt(.66,.34,.32,tint(shade,.79))
    b.star.quad(center,l,tip,m);b.star.quad(center,m,tip,d)
    dot.push(pt(.27,0,.32,tint(0xffbf38,1.46)))
  }
  for(let j=0;j<6;j++)b.star.tri(pollen,dot[j],dot[(j+1)%6])
  light(q.clone().addScaledVector(n,.56*size),shade,size*3.3)
}

function garden(b,r,light){
  for(const s of [-1,1]){
    for(const [x,z,f] of [[7.64,3.45,1.17],[7.65,-1.86,.97],[5.92,-5,.81],[9.55,7.68,.86]]){
      const p=V(x*s,-.016,z+.37*s)
      mushroom(b.fungi,r,p,f,s<0&&z<0)
      mushroom(b.fungi,r,p.clone().add(V(-.51*s,0,.47)),f*.59,s>0)
      mushroom(b.fungi,r,p.clone().add(V(.48*s,0,.54)),f*.36,true)
    }
  }
  const colors=[0x4affdf,0x55cfff,0xff8ac9,0xffcf49,0xbe8aff]
  for(let i=0;i<24;i++){
    const a=i*TAU/24,p=radial(a,6.37+.71*r(),.08)
    const c=colors[Math.floor(r()*colors.length)]
    for(let j=0;j<4;j++){
      const q=p.clone().add(radial(j*2.4+.61*r(),.2+.49*r()))
      q.y=hypot(q.x,q.z)>6.56?-.03:.13
      const size=(.19+r()*.17)*(sin(a)>.76?.76:1)
      lily(b,r,q,size,c,light)
    }
  }
}

function lanterns(parent,r){
  const pixels=new Uint8Array(64*64*4).fill(255)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const d=hypot(x-31.5,y-31.5)/32
    pixels[(x+64*y)*4+3]=255*clamp((1-d)**4*.41+1.4*Math.exp(-d*d*141))
  }
  const tex=new T.DataTexture(pixels,64,64,T.RGBAFormat)
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  const lights=[]
  function light(p,color,f){lights.push({p,c:tint(color,f)})}
  function points(name,entries,size){
    const geo=new T.BufferGeometry()
    geo.setFromPoints(entries.map(e=>e.p))
    geo.setAttribute('color',new T.Float32BufferAttribute(entries.flatMap(e=>e.c.toArray()),3))
    const mat=new T.PointsMaterial({map:tex,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,
      transparent:true,size,fog:false})
    const points=new T.Points(geo,mat)
    points.name=name;parent.add(points)
    return points
  }
  function finish(){
    const halos=points('Moonlit petals',lights,2.17)
    const sparks=Array.from({length:68},()=>{
      const p=radial(r()*TAU,5+r()*4,.77+9.9*r())
      return {p,c:tint(r()<.68?0xffe151:0x9bffbc,.93+r()*1.67)}
    })
    const pollen=points('Wandering dream lights',sparks,.59)
    const pos=pollen.geometry.attributes.position
    return (dt,time)=>{
      if(!parent.visible)return
      halos.material.opacity=.83+.13*sin(time*1.72)
      for(let i=0;i<sparks.length;i++){
        const p=sparks[i].p
        pos.setXYZ(i,p.x+.55*sin(time*.7+i),p.y+.65*sin(.8*time+i*1.6),p.z+.41*cos(time*.55+i*3))
      }
      pos.needsUpdate=true
    }
  }
  return {light,finish}
}

export function makeHollow(scene,terrain){
  const root=new T.Group(),detail=new T.Group(),lod=new T.LOD(),solids=[]
  root.name='Dreaming Peak • the old camphor'
  root.position.set(-10,58,-112)
  root.add(lod);scene.add(root)
  lod.addLevel(detail,0);lod.addLevel(new T.Group(),94,.12)
  const ground=(x,z)=>terrain.height(root.position.x+x,root.position.z+z)-root.position.y
  const solid=(x,z,r,h)=>solids.push({x:root.position.x+x,z:root.position.z+z,r,h})
  const b={wood:batch(),crown:batch(),sprays:batch(),green:batch(),moss:batch(),fungi:batch(),star:batch()}
  const r=random(24114),spark=lanterns(detail,r)
  const anchors=camphor(b,r,ground,solid)
  garlands(b,r,anchors,spark.light)
  bed(b,r)
  garden(b,r,spark.light)
  const leaves=paint(false)
  const material=(map=null,side=T.FrontSide)=>new T.MeshLambertMaterial({map,vertexColors:true,side,
    color:tint(0xffffff,map?1.47:1.04)})
  const green=material(null,T.DoubleSide),foliage=material(leaves)
  const crown=material(leaves),spray=material(null,T.DoubleSide)
  for(const m of [crown,spray])m.onBeforeCompile=s=>{
    s.uniforms.autumn=scene.userData.autumn||{value:0}
    s.vertexShader='uniform float autumn;\n'+s.vertexShader.replace('#include <color_vertex>',`
     #include <color_vertex>
     float orange=.55+.35*cos(position.x*.52+position.z*.28)+.1*sin(position.y*3.);
     vec3 acer=vec3(.132,.012,.016)+mix(vec3(.91,.036,.002),vec3(1.27,.5,.01),orange)*color.g;
     vColor.rgb=mix(vColor.rgb,acer,autumn);
    `)
  }
  b.wood.add(root,'Ancient camphor • bole, buttresses and vault',material(paint(true)))
  b.crown.add(root,'Camphor crown',crown)
  b.sprays.add(detail,'Camphor leaf sprays',spray,false)
  b.moss.add(detail,'Mossy pillows',foliage)
  b.green.add(detail,'Hanging ivy and the leafy nest',green)
  b.fungi.add(detail,'Scarlet and amber toadstools',material())
  b.star.add(detail,'Star lilies',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false)
  return {solids,update:spark.finish()}
}
