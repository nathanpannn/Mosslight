import * as T from 'three';
import {registerMaps} from './detail.js';
import {finishRows,paintedReliefRows} from './relief.js';
import {inClearing} from './villageMap.js';

// The valley's five landmarks. Each building is drawn in its own local frame.
// Bake the static pieces together, keeping only the animated pivots separate.
const {PI, sin, cos, sqrt, atan2} = Math;
const TAU = PI * 2, V = T.Vector3, Yaxis = new V(0,1,0);
const timber = 0x73432f, oak = 0x9c5331, dark = 0x472d31, brown = 0x56322b;
const stone = 0x9b9083, moss = 0x729035, plaster = 0xffeac1, silk = 0xfff2c4;
const red = 0xc54223, vermilion = 0xeb5328, teal = 0x328b8d, deep = 0x26465b;
const bronze = 0xb47431, gold = 0xffbf50, brass = 0xffd378, pane = 0x235065;
const peach = 0xffc06a, ice = 0x70fce7, indigo = 0x36506b;

function randomStream(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
}

export function surfaceTexture(kind,n) {return finishRows(surfaceRows(kind,n))}
function* surfaceRows(kind,n) {
  const wood=kind==='timber',canvas=kind==='trim',data=new Uint8Array(n*n*4), random=randomStream(wood?61:32);
  const field=Float32Array.from({length:64*64},random),fibre=randomStream(913);
  const noise=(u,v,p)=>{
    const x=u*p, y=v*p, i=Math.floor(x), j=Math.floor(y);
    let f=x-i, g=y-j;
    f=f*f*(3-2*f); g=g*g*(3-2*g);
    const a=i&(p-1),b=(i+1)&(p-1),c=(j&(p-1))*64,d=((j+1)&(p-1))*64;
    return ((1-f)*field[a+c]+f*field[b+c])*(1-g)+((1-f)*field[a+d]+f*field[b+d])*g;
  };
  for(let y=0,k=0;y<n;y++) {
    if(y&&y%4===0)yield;
    for(let x=0;x<n;x++,k+=4) {
    const u=x/n,v=y/n,n1=noise(u,v,4),n2=noise(u,v,16),n3=noise(u,v,64);
    const swirls=v*31+n1*1.37+n2*.4+n3*.091;
    const weave=canvas?6*(sin(u*TAU*32)+sin(v*TAU*40))+9*sin((u+v)*TAU*16):0;
    const grain=wood ? 22*(.5+.5*sin(TAU*swirls))**3+17*(1-noise(v,u,32)) :
      canvas?weave:12*n3+16*Math.max(0,1-Math.abs(n2+n1*.36-.57)*14);
    if(kind==='copper'){
      const patina=Math.max(0,Math.min(1,(n1*.54+n2*.32+n3*.14-.52)*5))
      const nick=Math.pow(Math.max(0,sin(TAU*(u*87+.46*n3))),18)*Math.max(0,n2-.52)
      data[k]=241-99*patina+23*nick;data[k+1]=222+28*patina+9*nick
      data[k+2]=197+51*patina;data[k+3]=255;continue
    }
    const raw=Math.min(255, 223+19*n1+12*n2+10*fibre()-grain);
    data[k]=raw; data[k+1]=raw; data[k+2]=raw; data[k+3]=255;
    // The opaque cloth's spare channel carries four padded trim tiles.
    if(canvas){
      const a=2*((u*2)%1)-1,b=2*((v*2)%1)-1,d=Math.hypot(a,b)
      const rings=sin(49*d+3*n1+1.6*n3)
      const f=v<.5?(u<.5?.86+.13*rings:.94-.47*Math.exp(-32*(d-.72)**2)):
        (u<.5?.81+.16*sin(26*a+14*b)+.03*sin(94*b):.84+.13*n2-.27*Math.exp(-35*(b+.08*n3)**2))
      data[k+3]=Math.min(255,255*f)
    }
  }
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

export function* paintRows(family,n){
  const map=yield* surfaceRows(family,n)
  map.name=family
  let complete=false
  try{
    const relief=yield* paintedReliefRows(map,family==='timber')
    complete=true
    return {map,...relief}
  }finally{if(!complete)map.dispose()}
}

function supplies(scene) {
  const trim=scene.userData.trimSheet={value:null}
  function paint(family,roughness,metalness=0){
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness})
    registerMaps(scene,family,n=>finishRows(paintRows(family,n)),maps=>{
      Object.assign(material,maps)
      if(family==='trim')trim.value=maps.map
    },n=>paintRows(family,n))
    if(family==='copper')material.normalScale.setScalar(.095)
    if(family==='trim')material.side=T.DoubleSide
    return material
  }
  return {
    clay:paint('plaster',.92), wood:paint('timber',.85), copper:paint('copper',.39,.43),
    leaf:new T.MeshLambertMaterial({vertexColors:true}),
    light:new T.MeshBasicMaterial({vertexColors:true}),
    cloth:paint('trim',1)
  };
}

const cube=new T.BoxGeometry(1,1,1);
const oval=new T.SphereGeometry(1,12,8);
const bud=new T.IcosahedronGeometry(1,0), pebble=new T.DodecahedronGeometry(1,0);
const tubes=new Map();
function tube(n,ratio) {
  const key=n+','+ratio;
  if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(ratio,1,1,n));
  return tubes.get(key);
}
function prism(points,depth) {
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:1});
  return geometry.translate(0,0,-depth/2);
}

export function makePlaces(scene,terrain) {
  const solids=[], animate=[], mat=supplies(scene), random=randomStream(481096);
  const choose=colors=>colors[Math.floor(random()*colors.length)];
  const rnd=(a,b)=>a+(b-a)*random();
  const matrix=new T.Matrix4(), linear=new T.Matrix3(), quaternion=new T.Quaternion(), euler=new T.Euler();
  const v=new V(),w=new V(),scale=new V(),color=new T.Color();
  let seam=false,frame=new T.Matrix4(),batch=new Map(),site,host;
  function start(x,z,rotation,name) {
    site=new T.Group();
    site.name=name;site.position.set(x,terrain.height(x,z),z);site.rotation.y=rotation;
    site.updateMatrix();scene.add(site);host=site;
  }
  function finish() {
    for(const [key,b] of batch){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setIndex(b.i);g.computeBoundingSphere();
      const obj=new T.Mesh(g,mat[key]);obj.name=host.name+' / '+key;
      obj.castShadow=obj.receiveShadow=key!=='light';host.add(obj);
    }
    batch.clear();
  }
  function local(x,y,z,ry,fn,rx=0,rz=0) {
    const prev=frame;
    frame=new T.Matrix4().makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ'));
    frame.setPosition(x,y,z);frame.premultiply(prev);fn();frame=prev;
  }
  function pivot(name,x,y,z,callback,fn) {
    finish();
    const prev=frame,parent=host;host=new T.Group();host.name=name;
    frame.decompose(host.position,host.quaternion,host.scale);
    host.position.set(x,y,z).applyMatrix4(frame);
    parent.add(host);
    const node=host;
    animate.push(t=>callback(node,t));frame=new T.Matrix4();fn();finish();frame=prev;host=parent;
  }
  function obstacle(x,z,r,h) {
    v.set(x,0,z).applyMatrix4(frame).applyMatrix4(site.matrix);
    solids.push({x:v.x,z:v.z,r,h});
  }
  // Round off rectangular footprints using a grid of closely spaced circles.
  function footprint(x,z,a,b,h) {
    const r=Math.min(.98,a*.5,b*.5);
    const nx=Math.max(1,Math.ceil((a-2*r)/r)),nz=Math.max(1,Math.ceil((b-2*r)/r));
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      obstacle(x+(a-r*2)*(i/nx-.5),z+(b-r*2)*(j/nz-.5),r+.08,h);
    }
  }
  function piece(g,c,x,y,z,sx,sy,sz,key='clay',rx=0,ry=0,rz=0) {
    if(!batch.has(key))batch.set(key,{p:[],n:[],u:[],c:[],i:[]});
    const b=batch.get(key),offset=b.p.length/3;
    if(rx!==null)quaternion.setFromEuler(euler.set(rx,ry,rz,'YXZ'));
    matrix.compose(v.set(x,y,z),quaternion,scale.set(sx,sy,sz)).premultiply(frame);
    linear.getNormalMatrix(matrix);color.setHex(c);
    const {position:P,normal:N,uv:U}=g.attributes;
    const bright=key==='light'?1.95:seam?.98:rnd(.92,1.06);
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(matrix);
      w.fromBufferAttribute(N,i).applyMatrix3(linear).normalize();
      b.p.push(v.x,v.y,v.z);b.n.push(w.x,w.y,w.z);
      const occlusion=key==='light'?bright:bright*(1+Math.min(0,w.y)*.27);
      b.c.push(color.r*occlusion,color.g*occlusion,color.b*occlusion);
      let u=U.getX(i),a=U.getY(i);
      if(g===cube){
        const h=i<8?sz:sx, k=i>=8&&i<16?sz:sy;
        u*=h;a*=k;
        if(h<k && key==='wood')[u,a]=[a,u];
      }else if(g.type==='CylinderGeometry'){
        u*=sx*TAU;a*=sy;if(key==='wood')[u,a]=[a,u];
      }
      b.u.push(u*.57+x*.35,a*.57+y*.34);
    }
    if(g.index) for(const index of g.index.array)b.i.push(offset+index);
    else for(let i=0;i<P.count;i++)b.i.push(offset+i);
  }
  const box=(c,x,y,z,a,b,d,key='wood',rx=0,ry=0,rz=0)=>piece(cube,c,x,y,z,a,b,d,key,rx,ry,rz);
  const can=(c,x,y,z,r,h,key='clay',n=16,ratio=1,rx=0,ry=0,rz=0)=>
    piece(tube(n,ratio),c,x,y,z,r,h,r,key,rx,ry,rz);
  const ball=(c,x,y,z,a,b=a,d=a,key='clay')=>piece(oval,c,x,y,z,a,b,d,key);
  function beam(c,a,b,r,key='wood',thick=r,sides=0) {
    const [x,y,z]=a,[X,Y,Z]=b;
    w.set(X-x,Y-y,Z-z);const len=w.length();
    quaternion.setFromUnitVectors(Yaxis,w.normalize());
    piece(sides?tube(sides,1):cube,c,(x+X)/2,(y+Y)/2,(z+Z)/2,r,len,thick,key,null);
  }
  const arc=(c,x,y,z,r,width,key='wood')=>piece(new T.TorusGeometry(r,width,6,24),c,x,y,z,1,1,1,key);
  function leaf(x,y,z,r,c,rot=0,sy=.64) {
    piece(bud,c,x,y,z,r,r*sy,r*.71,'leaf',.12,rot,rnd(-.45,.45));
  }
  function flower(x,y,z,r) {
    beam(0x598342,[x,y,z],[x,y+r*3,z],r*.13,'leaf');
    const c=choose([0xff5982,0xffac3e,0xffeee2,0xff7850]);
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      piece(bud,c,x+cos(a)*r*.55,y+r*(3+.39*sin(a)),z+r*.52*sin(a),r*.67,r*.52,r*.61,'leaf');
    }
    piece(bud,0xffd451,x,y+r*3.34,z+r*.18,r*.45,r*.45,r*.45,'leaf');
  }
  function planter(x,y,z,width=1.6) {
    box(timber,x,y,z,width,.26,.4);
    box(oak,x,y+.14,z,width+.07,.09,.45);
    box(dark,x,y+.182,z,width-.08,.04,.34);
    for(const s of [-1,1])box(bronze,x+s*(width/2-.2),y,z+.21,.075,.27,.03,'copper');
    for(let i=0;i<width*7;i++){
      const u=rnd(-.44,.44)*width;
      leaf(x+u,y+.19,z+rnd(-.14,.18),rnd(.12,.25),choose([moss,0x7bb239,0x468145]),u);
      if(i%2===0)flower(x+u,y+.21,z+.05,rnd(.068,.12));
    }
  }
  function vine(x,y,z,length,n=13) {
    let ax=x,ay=y;
    for(let i=1;i<=n;i++){
      const bx=x+.16*sin(i*.58),by=y-length*i/n;
      beam(0x5c672f,[ax,ay,z],[bx,by,z],.045,'leaf');
      leaf(bx+(i%2?.12:-.12),by,z+.04,rnd(.125,.26),choose([0x51883e,0x759e34,0x99b843]),i);
      if(i%5===0)flower(bx,by-.26,z+.08,.068);
      ax=bx;ay=by;
    }
  }
  function lantern(x,y,z,s=1) {
    can(timber,x,y+.47*s,z,.024*s,.52*s,'wood',7);
    ball(0xff8d3b,x,y,z,.269*s,.38*s,.269*s,'light');
    for(let j=-3;j<=3;j++) {
      const r=.269*sqrt(1-(.091*j/.38)**2);
      can(j%3?red:dark,x,y+.091*j*s,z,(r+.008)*s,.027*s,'wood',12);
    }
    for(let q of [-1,1])can(q>0?bronze:0x527465,x,y+q*.36*s,z,.16*s,.11*s,'copper',12);
    // A lap seam, damp paper strip and pinched folds against the ribs.
    seam=true;
    box(0xe19355,x+.045*s,y,z+.264*s,.015*s,.38*s,.009*s,'cloth');
    for(let i=-1;i<=1;i++)box(0xc16834,x+.045*s,y+i*.091*s,z+.267*s,.033*s,.013*s,.011*s,'cloth',0,0,i*.16)
    seam=false;
    can(red,x,y-.50*s,z,.052*s,.22*s,'cloth',8);
  }
  function porthole(x,y,z,r,trim=timber) {
    can(pane,x,y,z,r,.15,'clay',20,1,PI/2);
    arc(trim,x,y,z+.07,r,.105);arc(brass,x,y,z+.115,r*.87,.033,'copper');
    for(let s of [-1,1]){
      box(trim,x+s*r*.31,y,z+.096,.065,r*1.81,.06);
      box(trim,x,y+s*r*.31,z+.096,r*1.81,.065,.06);
    }
    box(0xffca63,x-r*.57,y+r*.45,z+.082,.18*r,.16*r,.024,'light');
  }
  function door(x,y,z,w,h,paint=teal) {
    box(dark,x,y+h/2,z,w+.28,h+.32,.23);
    for(let i=0;i<8;i++)box(i%2?paint:0x39786c,x+(i-3.5)*w/8,y+h/2,z+.136,w/8-.014,h,.08);
    for(const s of [-1,1]){
      box(timber,x+s*(w*.5+.1),y+h*.49,z+.16,.21,h*1.12,.32);
      box(oak,x,y+h*(.52+s*.35),z+.226,w,.117,.076);
      for(let j=0;j<4;j++)ball(bronze,x-w*.36+j*w*.24,y+h*(.52+s*.35),z+.28,.039);
    }
    box(oak,x,y+h+.08,z+.15,w+.54,.2,.35);
    ball(gold,x+w*.32,y+h*.45,z+.31,.088);
  }
  function windowBox(x,y,z,w=1.28,h=1.49) {
    box(brown,x,y,z,w+.16,h+.16,.11);
    for(let j of [-1,1])for(let k of [-1,1]){
      box(k===1?0xffda8e:0x86c3b4,x+j*w*.25,y+k*h*.25,z+.066,w*.445,h*.44,.042,k===1?'light':'clay');
    }
    for(let s of [-1,1]){
      box(teal,x+s*(w*.64+.12),y,z+.03,w*.29,h+.13,.115);
      for(let j=0;j<7;j++)box(deep,x+s*(w*.64+.12),y+(j-3)*h*.12,z+.092,w*.233,.035,.03);
    }
    box(timber,x,y+h*.5+.15,z+.09,w+.46,.14,.32);
    planter(x,y-h*.5-.23,z+.11,w+.35);
  }

  // Paired sloping faces, heavy bargeboards, layered courses of individually
  // colored tiles. The ridge runs along local X, front eave along positive Z.
  function tiledRoof(width,depth,base,rise,colors=[red,0xb53926,0xd64b2c,0xd95832],soft=false) {
    const half=depth/2, a=atan2(rise,half),len=Math.hypot(rise,half);
    const rows=Math.ceil(len/.63),count=Math.ceil(width/.51);
    const gable=prism([[-half,0],[half,0],[0,rise]],.13);
    for(let s of [-1,1]){
      piece(gable,plaster,s*(width/2-.89),base-.04,0,1,1,1,'clay',0,PI/2);
      local(0,base+rise*.5,s*depth*.25,0,()=>{
        box(dark,0,0,0,width,.24,len);
        for(let i=0;i<rows;i++){
          const along=(-len/2+(i+.5)*len/rows)*s;
          box(colors[0],0,.135,along,width+.08,.104,len/rows+.04,'clay');
          for(let j=0;j<count;j++){
            const x=width*((j+.5)/count-.5),lift=soft?.18*(2*x/width)**6:0;
            box(choose(colors),x,.193+lift+rnd(0,.029),along,width/count-.012,.12,len/rows+.057,'clay',s*.081);
          }
        }
        for(let end of [-1,1]){
          box(brown,end*(width/2+.01),.015,0,.215,.48,len+.37);
          box(colors[1],end*(width/2+.01),.317,0,.26,.17,len+.22,'clay');
        }
        for(let i=0;i<count;i+=2)box(timber,(i-(count-1)*.5)*width/count,-.159,0,.156,.23,len+.28);
      },s*a);
      box(timber,0,base-.05,half*s,width+.12,.35,.23);
    }
    box(brown,0,base+rise+.19,0,width+.55,.35,.46);
    for(let i=0;i<count;i++)can(choose(colors),(i-(count-1)/2)*width/count,base+rise+.42,0,.238,width/count-.012,'clay',9,1,0,0,PI/2);
    for(let s of [-1,1])can(colors[1],s*(width/2+.19),base+rise+.28,0,.33,.43,'clay',12,1,0,0,PI/2);
  }
  function cottage(w,d,wall,rise,shoji=false) {
    const edge=d/2;
    box(stone,0,.2,0,w+.31,.79,d+.26,'clay');
    box(plaster,0,wall/2,0,w,wall,d,'clay');
    for(let s of [-1,1]){
      local(0,0,s*edge,s===1?0:PI,()=>{
        for(let j of [0,1,2,3,4])box(timber,(j/4-.5)*w,wall/2,.025,.215,wall+.13,.28);
        box(timber,0,.65,.07,w,.36,.27);
        box(timber,0,wall-.52,.07,w,.17,.21);
        if(!shoji){
          if(s===1){door(-w*.144,.27,.15,1.33,2.28);windowBox(w*.253,1.98,.175,1.04,1.27)}
          else for(let i of [-1,1])windowBox(i*w*.244,2.16,.19,1.11,1.34);
        }else{
          const total=w-.66,b=total/8;
          box(dark,0,2,.125,total,2.87,.16);
          for(let k=0;k<8;k++){
            const x=(k-3.5)*b;
            box(k===3||k===4?0xffbd74:0xffe2a5,x,2.28,.221,b-.12,2.18,.06,k===4?'light':'clay');
            box(timber,x,.978,.23,b-.1,.56,.072);
            box(oak,x,2.25,.276,.048,2.23,.048);
          }
          for(let k=0;k<6;k++)box(oak,0,1.15+.438*k,.276,total,.054,.058);
          for(let k=0;k<36;k++)box(timber,(k-17.5)*total/36,wall-.97,.08,.071,.54,.163);
        }
      });
      local(s*w/2,0,0,s*PI/2,()=>{
        for(let h of [.64,wall-.52,wall+.1])box(timber,0,h,.02,d+.34,.24,.31);
        const top=wall+rise*1.08;
        box(timber,0,(top+wall)/2,.165,.24,top-wall,.38);
        for(let q of [-1,1]){
          beam(oak,[0,top-.16,.13],[q*edge,wall,.13],.205);
          beam(timber,[q*edge*.35,wall+.08,.14],[0,top-.23,.14],.146);
        }
        windowBox(0,wall*.54,.162,1.37,1.37);
      });
    }
    tiledRoof(w+1.8,d+1.9,wall,rise);
  }

  start(-34,-7,.48,'Clover Mill');
  obstacle(0,0,4.09,15);
  can(stone,0,.285,0,4.05,1.19,'clay',36,.969);
  can(plaster,0,6.77,0,3.93,12.7,'clay',44,.624);
  const radius=y=>3.98-.116*y;
  for(let j=0;j<3;j++)for(let k=0;k<24;k++){
    const y=.18+.4*j;
    local(0,0,0,(k+(j%2)*.5)*TAU/24,()=>{
      box(choose([0x918885,0xb1a699,0xc8b396,0xb89f81]),0,y,radius(y),1.02,.38,.234,'clay',-.11);
    });
  }
  for(const y of [1.3,3.68,4.1,8.44,11.75,12.8,13.09]){
    can(y===4.1?oak:timber,0,y,0,radius(y)+.14,y===3.68?.48:.25,'wood',40,.989);
    if(y===8.44||y===11.75)can(oak,0,y+.21,0,radius(y)+.1,.09,'wood',36);
  }
  for(let i=0;i<12;i++)local(0,0,0,i*PI/6,()=>{
    const r=radius(6.99);
    box(timber,0,7.18,radius(7.18)-.044,.23,11.6,.18,'wood',-.116);
    if(i%2)for(let s of [-1,1]){
      beam(oak,[0,8.52,radius(8.52)],[s*.72,11.72,radius(11.72)-.044],.145);
    }
    if(i!==0&&i%2===0)local(0,6.41,r+.19,0,()=>windowBox(0,0,.036,1.05,1.59),-.116);
    if(i!==0 && i%3===0)windowBox(0,2.46,radius(2.46)+.19,1.18,1.4);
  });
  for(let s of [-1,1]){
    local(0,0,0,s*PI/3,()=>porthole(0,10.04,radius(10.04)+.06,.49));
    vine(s*1.91,4.16,3.31,2.81);
  }
  door(0,.064,3.97,1.79,2.75,teal);
  box(oak,0,3.01,4.18,2.89,.23,1.18,'wood',.22);
  for(let s of [-1,1]){
    beam(timber,[s*1.13,2.11,3.72],[s*1.13,2.98,4.69],.155);
    lantern(s*1.24,2.51,4.24,.85);
  }
  porthole(0,6.26,3.32,.804);
  // Timber lookout gallery. The front of the sails clears its railing.
  can(timber,0,3.82,0,4.24,.29,'wood',36);
  for(let i=0;i<28;i++)local(0,0,0,TAU*i/28,()=>{
    box(oak,0,4.43,4.166,.102,1.12,.124);
    box(brown,0,4.952,4.16,.973,.13,.173);
    box(timber,0,4.44,4.16,.96,.073,.115);
    beam(timber,[0,3,3.52],[0,3.75,4.16],.12);
    if(i%3===1 && i>2 && i<25)planter(0,4.38,4.25,1.36);
  });
  // Bell-shaped cap with overlapping, warm terracotta courses.
  can(dark,0,13.34,0,3.33,.45,'wood',40,.926);
  const capR=f=>.17+3.33*(1-f)**1.55;
  for(let i=0;i<9;i++){
    const r=capR(i/9),R=capR((i+1)/9);
    can([0xca3b25,0xd84824,0xbf3727][i%3],0,13.68+i*.43,0,r,.52,'clay',36,R/r);
    for(let j=0;j<28;j++)local(0,0,0,TAU*(j+(i%2)*.5)/28,()=>{
      beam(choose([0xfb6330,0xb23d28,0xe85123]),[0,13.42+i*.43,r],[0,13.925+i*.43,R],.081,'clay');
    });
  }
  can(bronze,0,17.44,0,.26,.61,'copper',14,.32);
  ball(gold,0,17.73,0,.28);
  can(timber,0,18.49,0,.058,1.52,'wood',8);
  pivot('Mill pennant',0,18.72,0,(p,t)=>p.rotation.y=.29+.22*sin(t*1.69),()=>{
    piece(prism([[0,.34],[2.1,.21],[1.73,-.08],[2.03,-.32],[0,-.43]],.037),vermilion,0,0,0,1,1,1,'cloth');
    box(silk,.44,-.05,0,.14,.71,.055,'cloth');
  });
  can(dark,0,12.47,3.38,.49,3.36,'wood',16,1,PI/2);
  pivot('Four wind sails',0,12.47,5.08,(p,t)=>p.rotation.z=.619-t*.271,()=>{
    const canvas=prism([[-.025,1.81],[-.06,8.28],[-2.047,8.28],[-1.64,4.06],[-1.39,2.21]],.044);
    for(let i=0;i<4;i++)local(0,0,0,0,()=>{
      box(timber,0,4.29,0,.247,8.58,.254);
      piece(canvas,silk,0,0,-.032,1,1,1,'cloth');
      beam(oak,[-1.417,2.15,.02],[-2.04,8.39,.02],.097);
      for(let p=0;p<9;p++){
        const y=2.15+p*.776,w=1.45+p*.078;
        box(timber,-w*.47,y,.024,w+.23,.079,.113);
      }
      for(let p=1;p<=2;p++)beam(0xbd8c5b,[-1.417*p/3,2.08,.043],[-2.04*p/3,8.33,.043],.058);
      box(vermilion,-.997,7.85,.058,1.948,.61,.119,'cloth');
      box(red,-.955,7.29,.048,1.86,.17,.119,'cloth');
      box(bronze,0,1.51,0,.308,.32,.29,'copper');
      box(timber,-1.02,8.338,.028,2.27,.132,.163);
    },0,i*PI/2);
    for(const [c,z,r,h] of [[brown,0,.87,.68],[red,.34,.71,.23],[gold,.51,.469,.19],[dark,.65,.215,.19]])
      can(c,0,0,z,r,h,'copper',20,1,PI/2);
    for(let i=0;i<8;i++)ball(brass,.582*cos(i*PI/4),.582*sin(i*PI/4),.476,.063);
  });
  local(6.687,0,-.68,-.116,()=>{
    cottage(5.47,5.15,3.38,2.16);
    footprint(0,.1,5.68,5.91,5.8);
    box(stone,1.59,5.13,-1.09,.714,3.14,.75,'clay');
    box(red,1.59,6.72,-1.09,.93,.34,.92,'clay');
    can(timber,1.59,7,-1.09,.315,.33,'wood',9);
  });
  finish();

  start(73,22,0,'Orchard House');
  {
    const ivory=0xf9f1cf,acacia=0xd4c79e,rail=0xfff4d9,green=0x859774;
    const bark=0x5a443b,cypress=0x765237,umber=0x372e32,iron=0x34455a;
    const tiles=[0x536d85,0x637a8e,0x4b677e,0x6a8291,0x657c8e,0x536e7d];
    const rust=[0xa43b39,0xa64239,0xbd5146,0xb13a36,0x98403c,0xb54c42];
    const clapboard=[ivory,0xfff6db,0xece4be,0xfff4cf,0xf7edcb,0xf1e6bd];
    const ivy=[0x30653c,0x539150,0x6c9c3d,0x436f35,0x94bb45];
    // Give each strip across a roof its own landing height.
    function body(x,z,width,depth,height){
      const first=solids.length;
      footprint(x,z,width,depth,1);
      for(let i=first;i<solids.length;i++){
        const s=solids[i];
        s.h=site.position.y-terrain.height(s.x,s.z)+height(s.x-site.position.x,s.z-site.position.z);
      }
    }
    // Tiles and folded fan leaves can use the same low-overhead triangle batch.
    function mosaic(key,draw){
      const p=[],uv=[],colors=[];
      function tri(c,a,b,d){
        color.setHex(c);
        for(const pt of [a,b,d]){
          p.push(...pt);uv.push(pt[0],pt[1]+pt[2]*.35);colors.push(color.r,color.g,color.b);
        }
      }
      draw(tri,(c,a,b,d,e)=>{tri(c,a,b,d);tri(c,a,d,e)});
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
      piece(g,0xffffff,0,0,0,1,1,1,key);
      const out=batch.get(key).c,start=out.length-colors.length;
      for(let i=0;i<colors.length;i++)out[start+i]*=colors[i];
      g.dispose();
    }
    // Four gently dished planes. Each row has a shadow lip and half-round tile
    // caps, with the end rows converging at the two points of the ridge.
    function hip(x,z,w,d,y,rise){
      const run=d/2,ridge=w/2-run,rows=Math.ceil(run/.364);
      local(x,y,z,0,()=>{
        box(umber,0,-.08,0,w,.26,d);
        for(const s of [-1,1])for(const end of [false,true]){
          const length=end?d:w,span=length/2;
          local(end?s*w/2:0,0,end?0:s*run,end?s*PI/2:s===1?0:PI,()=>{
            const count=Math.ceil(length/.32);
            const pt=(u,t,lift=0)=>[(span-run*t)*u,rise*t*(.79+.21*t)+.17*u**8*(1-t)+lift,-run*t];
            box(bark,0,-.143,.033,length,.269,.21);
            box(iron,0,-.026,.067,length+.08,.142,.21,'clay');
            for(let j=0;j<count;j+=2)box(cypress,length*((j+.5)/count-.5),-.244,-.352,.108,.146,.935,'wood',.16);
            mosaic('clay',(tri,quad)=>{
              for(let j=0;j<rows;j++){
                const t=j/rows,n=(j+1)/rows;
                for(let k=0;k<count;k++){
                  const left=2*k/count-1,right=2*(k+1)/count-1;
                  const a=pt(left,t,.073),b=pt(right,t,.073),c=pt(right,n,.017),d=pt(left,n,.017);
                  const paint=choose(tiles);
                  tri(paint,a,b,c);
                  if(!end||j!==rows-1)tri(paint,a,c,d);
                  quad(iron,pt(left,t,-.018),pt(right,t,-.018),b,a);
                  // A low rounded seam down every pan.
                  const u=left+.058/count;
                  const m=pt(u,t,.133),M=pt(u,n,.067);
                  quad(0x7e94a1,a,m,M,d);
                  quad(iron,m,pt(left+.27/count,t,.076),pt(left+.27/count,n,.02),M);
                }
              }
            });
            for(let k=0;k<count;k++){
              const [u,h]=pt(2*k/count-1,0,.033);
              can(0x536575,u,h,.044,.092,.305,'clay',7,1,PI/2-.19);
              can(0x96a1a1,u,h-.027,.202,.047,.034,'clay',6,1,PI/2);
            }
            if(!end)for(const q of [-1,1]){
              for(let j=0;j<rows;j++){
                beam(j%2?iron:0x516579,pt(q,j/rows,.107),pt(q,(j+1)/rows,.107),.159,'clay',.159,8);
              }
              const [u,h]=pt(q,0,.1);
              can(iron,u,h,.05,.218,.47,'clay',10,1,PI/2-.32);
            }
          });
        }
        box(iron,0,rise+.113,0,ridge*2+.451,.331,.374,'clay');
        box(0x7d8a8d,0,rise+.254,0,ridge*2+.613,.086,.411,'clay');
        for(let i=-ridge;i<ridge;i+=.418)can(0x495d74,i,rise+.354,0,.155,.408,'clay',9,1,0,0,PI/2);
        for(let s of [-1,1]){
          can(iron,s*ridge,rise+.347,0,.252,.439,'clay',12,1,0,0,PI/2);
          ball(0x505d70,s*(ridge+.034),rise+.527,0,.171,.273,.171);
        }
      });
    }
    function glass(x,y,z,w,h,nx,ny,trim,diamond=false){
      const sw=w/nx,sh=h/ny;
      box(umber,x,y,z,w+.188,h+.165,.131);
      for(let j=0;j<nx;j++)for(let k=0;k<ny;k++){
        const tint=k===ny-1?0x2f4b4f:k===0?choose([0x78a98e,0x598470]):choose([0x43776d,0x46958b,0x487968,0x5d9887]);
        box(tint,x-w/2+sw*(j+.5),y-h/2+sh*(k+.5),z+.078,sw-.035,sh-.038,.037,'copper');
      }
      for(let j=0;j<=nx;j++){
        const wide=j===0||j===nx||j===nx/2;
        box(trim,x-w/2+sw*j,y,z+.134,wide?.118:.057,h+.087,.117);
      }
      for(let j=0;j<=ny;j++)box(trim,x,y-h/2+sh*j,z+.143,w+.12,j===0||j===ny||j===ny-1?.123:.059,.113);
      box(acacia,x,y-h/2-.066,z+.155,w+.342,.152,.328);
      if(diamond)for(const q of [-1,1])for(const s of [-1,1]){
        beam(ivory,[x,y+.437*h*s,z+.201],[x+q*w*.444,y,z+.201],.061);
      }
    }
    function awning(x,y,z,w){
      box(umber,x,y-.054,z+.342,w+.167,.122,1.071,'wood',.239);
      box(0xa44936,x,y+.047,z+.366,w+.223,.104,1.119,'clay',.239);
      for(let j=0;j<=Math.ceil(w/.477);j++){
        const u=(j/Math.ceil(w/.477)-.5)*w;
        box(0x80352e,x+u,y+.114,z+.383,.041,.054,1.121,'clay',.239);
      }
      for(const s of [-1,1])beam(cypress,[x+s*w*.41,y-.803,z+.041],[x+s*w*.41,y-.168,z+.739],.102);
    }
    // Engawa, recessed sliding doors and fine transom slats under long eaves.
    function screens(x,z,width,count){
      const step=width/count;
      box(umber,x,1.943,z,width,3.428,.131);
      for(let i=0;i<count;i++){
        const u=x-width/2+step*(i+.5);
        box(i%3?0xb1a57e:0xb9ac82,u,1.806,z+.087,step-.091,2.376,.124);
        for(let j=1;j<6;j++)box(0x9a8e70,u+(j/6-.5)*step,1.799,z+.154,.018,2.306,.026);
        for(let j=0;j<7;j++)box(cypress,u+(j/7-.435)*step,3.229,z+.117,.057,.514,.103);
        box(bark,u+step*.396,1.745,z+.176,.061,.343,.044);
        box(cypress,u,.687,z+.154,step-.063,.151,.086);
        box(cypress,u,2.936,z+.154,step-.063,.138,.086);
      }
      for(let i=0;i<=count;i++)box(bark,x-width/2+step*i,1.966,z+.145,i%2?.081:.164,3.555,.173);
      box(bark,x,3.562,z+.161,width+.22,.231,.34);
      box(bark,x,.409,z+.31,width+.35,.311,.894);
      for(let i=0;i<=count;i+=2){
        box(bark,x-width/2+step*i,.177,z+.523,.203,.463,.231);
        box(stone,x-width/2+step*i,.035,z+.523,.28,.234,.318,'clay');
      }
    }

    // Wide Japanese main hall and its lower western annex.
    const mainX=1.09,mainZ=-3.94;
    box(0xb1a792,mainX,.256,mainZ,18.887,.811,8.131,'clay');
    box(0xe7d7b0,mainX,2.246,mainZ,18.682,4.137,8.074,'clay');
    hip(mainX,mainZ,20.962,10.304,4.246,4.014);
    body(mainX,mainZ,18.98,8.728,(x,z)=>{
      const t=Math.min(1,(10.481-Math.abs(x-mainX)+.59)/5.152,(5.152-Math.abs(z-mainZ)+.59)/5.152);
      return 4.526+4.188*t;
    });
    for(let s of [-1,1]){
      local(mainX,0,mainZ+s*4.037,s===1?0:PI,()=>{
        box(bark,0,3.847,.071,18.893,.252,.241);
        if(s===1){
          screens(6.08,.096,6.315,6);awning(6.08,3.476,.164,6.654);
        }else{
          screens(-4.724,0,8.779,8);screens(4.635,0,8.831,8);
          for(let i of [-1,1])awning(i*4.688,3.536,.13,9.142);
        }
      });
      local(mainX+s*9.347,0,mainZ,s*PI/2,()=>{
        screens(0,0,7.837,6);awning(0,3.488,.162,8.04);
        box(bark,0,3.891,.031,8.322,.244,.249);
      });
    }
    box(0xe2d6b2,-6.083,1.975,.173,6.244,3.881,4.437,'clay');
    body(-6.083,.173,6.49,4.974,(x,z)=>5.953-.59*Math.max(0,z-.39));
    hip(-6.083,-.058,7.658,6.091,3.832,1.788);
    local(-6.083,0,2.399,0,()=>{
      screens(-.876,.009,4.18,4);awning(-.876,3.211,.136,4.636);
      box(bark,2.081,1.983,.015,.16,3.981,.241);
      box(bark,1.337,1.98,.016,.152,3.974,.237);
      for(let i=0;i<16;i++)box(cypress,1.361+i*.112,.718,.08,.101,1.526,.166);
      box(bark,2.194,1.423,.076,1.906,.184,.228);
      porthole(2.19,2.526,.12,.47,bark);
      box(bark,0,3.598,.08,6.493,.177,.236);
    });
    local(-9.217,0,.26,-PI/2,()=>{screens(0,0,4.109,4);awning(0,3.27,.1,4.322)});
    // Low boarded utility shed on the outside of the east wing.
    local(11.761,0,-4.453,0,()=>{
      box(bark,0,1.372,0,2.584,3.019,5.142);
      for(let j=0;j<19;j++)box(choose([0x977256,0x916549,0x946953]),1.327,1.395,(j-9)*.264,.123,2.875,.25);
      box(iron,0,3.125,0,3.568,.23,5.958,'clay',0,0,-.221);
      for(let j=0;j<14;j++)box(0x465a66,0,3.258,(j-6.5)*.429,3.57,.112,.059,'clay',0,0,-.221);
      for(let s of [-1,1])local(0,0,2.593*s,s===1?0:PI,()=>{
        for(let j=0;j<9;j++)box(j%2?0x845539:0x916641,(j-4)*.287,1.377,.052,.272,2.747,.111);
        glass(0,1.873,.137,1.729,.851,4,2,cypress);
      });
      beam(bark,[1.4,.214,-2.433],[1.4,2.666,2.433],.137);
    });
    body(11.76,-4.453,2.944,5.38,x=>3.383-.218*(x-11.76));

    // Projecting Western study. Long cream clapboards follow the broken roof
    // profile, with little exposed patches in the weathered paint.
    const front=4.786,rear=-2.595,mid=(front+rear)/2,depth=front-rear;
    const outline=[[-3.168,0],[3.168,0],[3.168,4.245],[1.003,9.877],[0,10.741],[-1.003,9.877],[-3.168,4.245]];
    piece(prism(outline,depth),0xd8c59d,0,0,mid,1,1,1,'wood');
    box(stone,0,.093,mid,6.487,.519,depth+.111,'clay');
    body(0,mid,6.76,depth+.37,x=>{
      const r=Math.max(0,Math.abs(x)-.719);
      return 11.171-.839*Math.min(1.253,r)-2.409*Math.max(0,r-1.253);
    });
    for(let s of [-1,1]){
      local(0,0,s===1?front:rear,s===1?0:PI,()=>{
        for(let i=0;i<38;i++){
          const h=.244+i*.273,hw=3.172-Math.max(0,h-4.245)*.384;
          box(choose(clapboard),0,h,.052,hw*2,.293,.099,'wood',-.096);
          if(s===1)for(let j=0;j<3;j++){
            const x=rnd(-.87,.87)*hw;
            box(choose([0xd6c396,0xbca57a,0xe1d0ac]),x,h+rnd(-.113,.111),.108,rnd(.061,.367),rnd(.008,.039),.017,'wood',0,0,rnd(-.028,.028));
          }
        }
        for(let q of [-1,1])box(rail,q*3.128,2.167,.116,.181,4.113,.211);
        // Recessed pair of sage-painted louver shutters in the attic.
        box(umber,0,7.021,.156,2.032,2.521,.107);
        for(let q of [-1,1]){
          box(0x778668,q*.44,7.021,.219,.799,2.092,.181);
          for(let j=0;j<12;j++)box(j%3?0xa9b282:0xb4bb8e,q*.44,6.072+j*.17,.321,.739,.139,.133,'wood',-.38);
          box(ivory,q*.944,7.021,.248,.122,2.457,.209);
          box(acacia,0,7.021+q*1.15,.247,2.017,.139,.225);
        }
        box(acacia,0,7.021,.277,.112,2.249,.159);
        box(rail,0,5.79,.238,2.183,.151,.391);
        box(rail,0,8.293,.248,2.193,.156,.545);
        for(let j=-2;j<=2;j++){
          box(acacia,j*.45,9.684,.372,.131,.169,.779,'wood',.038);
          beam(acacia,[j*.45,9.331,.154],[j*.45,9.693,.628],.139);
        }
      });
      local(s*3.168,0,mid,s*PI/2,()=>{
        for(let j=0;j<16;j++)box(choose(clapboard),0,.226+j*.259,.053,depth,.277,.099,'wood',-.117);
        const u=-s*2.269;
        glass(u,2.732,.106,2.264,1.293,4,3,green,true);
        awning(u,3.656,.117,2.666);
      });
    }
    // Broad terracotta shingles in two pitches, with ivory fascia, a thin
    // copper ridge, and a pointed finial at each end.
    const roofMid=mid+.092,roofD=depth+1.483;
    for(let s of [-1,1]){
      for(const [w,y,W,Y,n] of [[3.729,4.127,1.21,9.937,10],[1.21,9.937,0,10.839,3]]){
        const a=s*atan2(w-W,Y-y),len=Math.hypot(w-W,Y-y);
        local(s*(w+W)/2,(y+Y)/2,roofMid,0,()=>{
          box(0x612e2b,0,0,0,.238,len+.142,roofD+.019);
          for(let i=0;i<n;i++){
            const rowY=len*((i+.5)/n-.5),count=12;
            for(let j=0;j<count;j++){
              box(choose(rust),s*(.141+rnd(0,.019)),rowY,roofD*((j+.5)/count-.5),.104,len/n+.006,roofD/count-.012,'clay',0,0,s*.045);
            }
          }
          for(let q of [-1,1]){
            box(rail,.019*s,0,q*(roofD/2+.049),.312,len+.101,.137);
            box(0x753a32,s*.163,0,q*(roofD/2+.058),.077,len+.081,.145,'clay');
            for(let j=0;j<n;j++)box(acacia,-.159*s,len*((j+.5)/n-.5),q*(roofD/2-.449),.183,.121,.802);
          }
        },0,a);
      }
      box(0x732e2e,s*3.783,4.105,roofMid,.302,.182,roofD+.282,'clay');
      const z=roofMid+s*(roofD/2-.175);
      can(0x753e38,0,11.046,z,.187,.19,'copper',9);
      can(0xb14f44,0,11.431,z,.156,.649,'copper',9,.027);
    }
    box(0x7a332f,0,10.974,roofMid,.297,.241,roofD+.104,'clay');
    // White pergola and paired, tall glazed doors.
    glass(0,2.143,front+.115,4.288,3.671,8,6,ivory);
    for(let q of [-1,1]){
      box(acacia,q*.109,1.691,front+.34,.05,.482,.083,'copper');
      ball(0xbb9750,q*.121,1.705,front+.417,.072,.072,.072,'copper');
      const x=2.561*q;
      obstacle(x,6.624,.222,4.701);
      box(stone,x,.151,6.624,.457,.448,.441,'clay');
      box(rail,x,2.318,6.624,.183,4.211,.194);
      for(let y of [.464,4.103,4.234])box(acacia,x,y,6.624,.295,.11,.29);
      box(rail,x,4.318,5.932,.212,.182,2.592);
      beam(acacia,[x,3.658,6.607],[x,4.31,6.019],.143);
      beam(acacia,[x,3.708,6.607],[x-q*.526,4.299,6.607],.121);
      box(rail,0,4.213,5.79+q*.842,5.962,.212,.196);
    }
    for(let i=-5;i<=5;i++){
      box(rail,i*.516,4.462,5.871,.121,.166,2.312);
      box(acacia,i*.516,4.462,7.057,.144,.19,.107);
    }
    for(let j=0;j<4;j++)box(ivory,0,4.568,5.151+j*.493,5.714,.081,.106);
    for(let j=0;j<15;j++)box(0xc1a47b,(j-7)*.374,.022,5.975,.367,.145,2.182);
    box(bark,0,.025,7.03,5.812,.161,.166);

    // A pair of windmill palms beside the study. Folded fan leaves arch down
    // from the crown and split into long, pointed segments.
    function fanPalm(x,z,h,lean){
      obstacle(x,z,.326,h+.47);
      for(let i=0;i<19;i++){
        const t=i/19;
        const p=u=>[x+lean*u*u,h*u,z-.24*u];
        beam(i%3?0x725338:0x967342,p(t),p(t+.061),.164+.036*t,'wood',.164,8);
        beam(0x62482f,p(t+.043),p(t+.059),.19+.033*t,'wood',.19,8);
      }
      const ax=x+lean,az=z-.24;
      for(let j=0;j<16;j++){
        const a=j*2.401,up=1.021-1.767*j/16,r=rnd(.671,.963),b=rnd(.939,1.372);
        const u=ax+sin(a)*r,v=az+cos(a)*r,y=h+up*r;
        beam(0x839042,[ax,h,az],[u,y,v],.052,'leaf');
        local(u,y,v,a,()=>mosaic('cloth',(tri)=>{
          const base=[0,0,0],ribs=15;
          const pt=(angle,len,lift)=>[sin(angle)*len*b,(up*.58*len+.35*len-.629*len*len+lift)*b,cos(angle)*len*b];
          for(let k=0;k<ribs;k++){
            const angle=(k/ribs-.5)*1.856,w=1.856/ribs;
            const left=pt(angle,.632,-.033),right=pt(angle+w,.632,-.033);
            const ridge=pt(angle+w*.5,.619,.047),tip=pt(angle+w*.5,rnd(.846,1.156),-.031);
            const c=choose([0x316d33,0x388641,0x488b3a,0x599237]),light=choose([0x6f9e37,0x709935,0x8eb23f]);
            tri(c,base,left,ridge);tri(c,ridge,left,tip);tri(light,base,ridge,right);tri(light,right,ridge,tip);
          }
        }));
        if(j%3===0)piece(bud,0xc2862d,ax+.24*sin(a),h-.552,az+.24*cos(a),.132,.284,.137,'leaf');
      }
    }
    fanPalm(-3.783,4.914,5.118,-.491);
    fanPalm(-3.498,4.877,4.183,.286);
    for(const [x,z,n] of [[-4.483,4.176,12],[-7.169,3.431,9],[3.983,3.122,11],[9.822,2.202,9],[12.121,-.191,7],[-7.132,-8.344,6]]){
      for(let j=0;j<n;j++){
        const u=x+rnd(-1.11,1.112),v=z+rnd(-.44,.476),r=rnd(.351,.772);
        leaf(u,r*.519,v,r,choose(ivy),j,rnd(.61,1.07));
        if(j%2===0)flower(u,r*.772,v+.306,rnd(.119,.182));
      }
    }
    for(let j=0;j<27;j++){
      const s=j%2?1:-1;
      flower(s*rnd(3.061,5.353),0,rnd(5.529,6.662),rnd(.097,.221));
    }
    for(let i=0;i<3;i++){
      const x=3.45+i*.449,z=5.408-i*.387;
      can(0xb5573b,x,.232,z,.21,.53,'clay',9,1.32);
      can(0xe58551,x,.482,z,.31,.119,'clay',10);
      for(let j=0;j<6;j++)leaf(x+.184*sin(j),.643,z+.184*cos(j),.237,choose(ivy),j);
      flower(x,.539,z,.177);
    }
  }
  finish();

  start(-86,-70,.11,'Blossom Gate');
  local(0,0,-3.45,0,()=>{
    footprint(0,0,6.66,5.16,6.93);
    for(let i=-1;i<=1;i++)obstacle(i*.99,3.105,.591,.7);
    box(stone,0,.37,0,6.92,.98,5.36,'clay');
    box(dark,0,2.53,0,6.17,3.65,4.61);
    for(let s of [-1,1]){
      for(let j=0;j<11;j++)box(oak,s*3.11,2.57,.395*(j-5),.12,3.28,.3);
      for(let q of [-1,1])can(vermilion,s*3.1,2.62,2.36*q,.22,4.17,'wood',11);
      box(0xffdd9f,s*1.42,2.42,2.357,2.64,2.83,.08,'clay');
      for(let i=0;i<9;i++)box(red,s*(.33+.28*i),2.48,2.45,.086,2.97,.087);
      for(let i=0;i<4;i++)box(red,s*1.45,1.29+i*.741,2.453,2.84,.103,.111);
      lantern(s*2.72,3.355,2.895,1.33);
    }
    door(0,.88,2.49,1.86,2.76,vermilion);
    box(vermilion,0,4.2,0,7.43,.419,5.83);
    box(brass,0,4.49,0,7.62,.118,6.03,'copper');
    tiledRoof(8.32,6.77,4.62,2.25,[deep,0x3b7780,0x355e68,0x367d78],true);
    for(let i=0;i<3;i++)box(stone,0,.126+i*.188,3.452-i*.351,3.31,.242,.528,'clay');
  });
  // The lintel sweeps upward, with plaited rice straw and zigzag papers below.
  local(0,0,4.92,0,()=>{
    for(let s of [-1,1]){
      const x=s*3.08;
      obstacle(x,0,.619,7.18);
      can(stone,x,.255,0,.709,.728,'clay',12,.86);
      can(dark,x,.96,0,.529,.851,'wood',18);
      can(vermilion,x,3.819,0,.472,6.28,'wood',18,.769);
      for(let h of [1.39,5.34,6.81])can(0xb6361b,x,h,0,.506,.163,'wood',16);
      box(red,x,7.065,0,1.14,.37,1.13);
      box(dark,x,7.289,0,1.27,.186,1.26);
      can(gold,x,1.44,0,.488,.051,'copper',16);
      const u=x*1.61;
      obstacle(u,1.57,.62,2.45);
      box(stone,u,.167,1.57,1.067,.533,1.067,'clay');
      can(0x999790,u,.91,1.57,.293,1.12,'clay',8,.87);
      box(0x938a7e,u,1.553,1.57,1.032,.265,1.037,'clay');
      box(peach,u,2.007,1.57,.732,.727,.726,'light');
      for(let q of [-1,1])for(let p of [-1,1])box(0x697577,u+.349*q,2,1.57+.349*p,.125,.803,.125,'clay');
      can(0x618659,u,2.532,1.57,1.073,.45,'clay',4,.34,0,PI/4);
      ball(stone,u,2.908,1.57,.17,.252,.17);
    }
    box(vermilion,0,5.651,0,8.47,.354,.308);
    box(0x872d20,0,5.883,0,8.55,.09,.371);
    const arch=x=>7.471+.552*(x/5.21)**4;
    const line=x=>4.903+.543*(x/3.08)**2;
    for(let i=0;i<18;i++){
      const u=(i-9)*.595,w=u+.595;
      for(let [h,r,d,c] of [[0,.482,.69,vermilion],[.401,.36,.82,deep]]){
        beam(c,[u,arch(u)+h,0],[w,arch(w)+h,0],r,'wood',d);
      }
      const a=3.08*(i/9-1),b=a+3.08/9;
      beam(0xd2a161,[a,line(a),.277],[b,line(b),.277],.12,'wood',.12,8);
      if(i%3===0){
        for(let j=0;j<3;j++){
          box(silk,b-(j%2)*.065,line(b)-.152-j*.208,.362,.148,.269,.031,'cloth',0,0,(j%2?-.45:.45));
        }
      }
    }
    box(red,0,6.611,0,1.01,1.643,.483);
    box(gold,0,6.633,.244,.89,1.52,.083,'copper');
    box(deep,0,6.641,.3,.75,1.384,.063);
    arc(brass,0,6.64,.342,.246,.036,'copper');
    ball(brass,0,6.628,.37,.115);
  });
  finish();

  start(62,-90,-.24,'Sky Observatory');
  obstacle(0,0,5.23,14.1);
  can(stone,0,.462,0,5.301,1.316,'clay',36,.954);
  can(plaster,0,4.04,0,5.03,6.312,'clay',36,.984);
  for(let i=0;i<16;i++)local(0,0,0,i*PI/8,()=>{
    box(oak,0,4.152,4.95,.225,6.48,.29);
    if(i%2===0&&i!==0)porthole(0,3.58,5.062,.768,bronze);
    if(i%2===1){
      box(deep,0,5.71,5.137,1.19,1.566,.101);
      for(let j of [-1,1])box(brass,0,5.76,5.232,.12,.825,.095,'copper',0,0,j*PI/4);
      vine(0,4.993,5.139,2.966);
    }
  });
  for(let y of [1.009,4.961,6.693,7.209]){
    can(deep,0,y,0,5.264,.361,'wood',36);
    can(gold,0,y+.226,0,5.266,.116,'copper',36);
  }
  door(0,.152,5.122,2.56,3.865,teal);
  porthole(0,2.88,5.437,.585,bronze);
  for(let s of [-1,1])lantern(1.566*s,3.436,5.189,1.375);
  const dome=new T.SphereGeometry(5.297,48,15,0,TAU,0,PI/2);
  piece(dome,teal,0,7.466,0,1,1.032,1,'copper');
  for(let j=0;j<12;j++)local(0,7.466,0,TAU*j/12,()=>{
    let p=[0,0,5.349];
    for(let i=1;i<=12;i++){
      const a=PI*i/24,q=[0,5.535*sin(a),5.349*cos(a)];
      beam(j%3?0x387874:brass,p,q,.097,'copper');p=q;
    }
    ball(brass,0,.316,5.366,.127,.127,.127,'copper');
  });
  can(bronze,0,13.011,0,.787,.42,'copper',18,.68);
  ball(gold,0,13.483,0,.376,.46,.376,'copper');
  can(brass,0,14.341,0,.066,1.621,'copper',8);
  arc(brass,0,15.146,0,.659,.052,'copper');
  box(gold,0,15.146,0,.704,.704,.157,'copper',0,0,.786);
  local(0,8.51,0,1.023,()=>{
    can(deep,0,6.43,0,1.21,4.936,'copper',24,.731);
    can(bronze,0,9.48,0,.866,2.5,'copper',24,1.25);
    for(let [h,r] of [[4.98,1.48],[5.64,1.253],[7.66,1.147],[8.78,1.078],[10.76,1.306]]){
      can(gold,0,h,0,r,.25,'copper',24);
      can(0x966231,0,h-.197,0,r*.98,.163,'copper',24);
    }
    can(0x163754,0,10.925,0,1.186,.284,'copper',24);
    ball(0x58dee9,0,11.032,0,.99,.176,.99,'copper');
    ball(0x9afcea,.193,11.191,-.31,.161,.045,.29,'light');
  },.929);
  for(let j=0;j<3;j++){
    const x=6.697+j*.729,z=-2.289+j*2.292;
    obstacle(x,z,.82,1.73);
    can(stone,x,.28,z,.709,.791,'clay',8,.868);
    can(bronze,x,1.046,z,.344,1.18,'copper',8,.45);
    ball(ice,x,1.906,z,.287,.302,.287,'light');
  }
  finish();

  start(-80,85,.0,'Moss Circle');
  for(let j=0;j<10;j++){
    const a=TAU*(j+.5)/10, x=sin(a)*6.96,z=cos(a)*6.96;
    const h=(j===4||j===5)?6.91:3.59+random()*1.94;
    const gray=choose([0x7e8c81,0x778989,0x7c847e,0x78898f]);
    local(x,0,z,a+PI,()=>{
      obstacle(0,0,1.042,h);
      can(gray,0,h*.47,0,1.09,h*1.04,'clay',7,.729);
      can(0x7e897e,0,h*.999,0,.829,.279,'clay',7,.935);
      can(moss,0,h+.172,0,.822,.183,'leaf',7,.712);
      for(let i=0;i<6;i++){
        const q=i*TAU/6;
        leaf(.61*cos(q),h+.214,.61*sin(q),.437,choose([0x639342,0x879e4b,0x8db638]),q);
        piece(pebble,gray,cos(q)*.803,.22,sin(q)*.803,.431,.417,.576,'clay',.19,q,0);
      }
      for(let i of [-1,1])local(0,0,0,i===1?0:PI,()=>{
        const y=h*.592;
        can(0x394e57,0,y,.912,.637,.103,'clay',7,1,PI/2);
        const glyph=j%3===0?ice:0xb6f2ba;
        arc(glyph,0,y,.979,.403,.029,'light');
        for(let m=0;m<4;m++)local(0,y,.988,0,()=>{
          box(glyph,0,.426,0,.045,.243,.061,'light',0,0,j*.02);
        },0,m*PI/2);
        box(glyph,0,y,.994,.196,.196,.097,'light',0,0,.785);
        vine(.489,h+.112,.689,h*.453+rnd(-.27,.271),9);
      });
    });
  }
  box(0x71877f,0,7.219,-6.616,6.459,.826,1.506,'clay');
  box(moss,0,7.649,-6.616,6.516,.189,1.56,'leaf');
  for(let i=-3;i<=3;i++)vine(i*.849,7.675,-5.818,rnd(.77,1.591),9);
  for(let j=0;j<32;j++){
    const a=TAU*j/32;
    box(j%2?0x9fa58c:0x99a48d,3.17*sin(a),.036,3.17*cos(a),.578,.161,.518,'clay',0,a);
  }
  obstacle(0,0,1.142,2.865);
  can(0x7c8f87,0,.216,0,1.31,.592,'clay',8,.829);
  can(0x627371,0,.82,0,.844,.861,'clay',8,.642);
  can(gold,0,1.221,0,.678,.119,'copper',8);
  can(0x859488,0,1.386,0,.938,.225,'clay',8);
  pivot('Dew compass',0,2.675,0,(o,t)=>{
    o.rotation.y=t*.673;o.position.y=2.675+.156*sin(t*1.644);
  },()=>{
    arc(brass,0,0,0,.899,.047,'copper');
    arc(gold,0,0,0,.753,.039,'copper');
    piece(new T.OctahedronGeometry(1),ice,0,0,0,.394,.674,.394,'light');
    for(let i=0;i<4;i++)local(0,0,0,0,()=>{
      box(gold,0,.841,0,.236,.236,.169,'copper',0,0,PI/4);
    },0,i*PI/2);
  });
  finish();
  let elapsed=0,bulb=1.08;
  function update(dt,time,mode=0,cloud=0){
    elapsed=Number.isFinite(time)?time:elapsed+dt;
    // The painted lantern panes are already linear HDR emitters.
    bulb+=([1.08,1.48,2.08][mode]-bulb)*(1-Math.exp(-4*dt));
    const radiance=bulb+cloud*.32+Math.sin(elapsed*2.9)*.024;
    mat.light.color.setRGB(radiance,radiance*.97,radiance*.96);
    for(const apply of animate)apply(elapsed);
  }
  update(0,0);
  // Add the lamps after the breakables are placed, keeping saved item IDs
  // stable. Each post must clear the playable lane and all existing objects.
  function lamps(items,blocks,halo){
    const posts=[],floor=terrain.height(0,0);
    start(0,0,0,'Trail lanterns');
    const glow=halo&&new T.SpriteMaterial({map:halo,color:0xff9428,opacity:.57,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    function pair(idx,at,width){
      const route=terrain.routes[idx];
      const p=route[at],q=route[at+2],yaw=atan2(p.x-q.x,p.z-q.z);
      for(const side of [-1,1]){
        const a=yaw+(side>0?PI:0);
        let selected;
        for(let i=0;i<8;i++){
          const r=width+.22*i,x=p.x-r*cos(a),z=p.z+r*sin(a);
          if(terrain.slope(x,z)>.68||terrain.shore(x,z)<2.2||terrain.path(x,z)>.04)continue;
          const near=b=>Math.hypot(x-b.x,z-b.z)<b.r+1.25;
          if(items.some(near)||blocks.some(near)||posts.some(near))continue;
          selected={x,z,r:.51,h:5.14};break;
        }
        if(!selected)continue;
        const {x,z}=selected;
        const y=terrain.height(x,z);
        posts.push(selected);
        if(inClearing(x,z,.8)){selected.replaced=true;continue}
        local(x,y-floor,z,a,()=>{
          can(0x3f4342,0,.12,0,.56,.73,'clay',8,.81);
          can(stone,0,.48,0,.48,.14,'clay',8,.96);
          box(0x42212a,0,2.67,0,.34,4.46,.38);
          box(0x9d3421,0,2.57,0,.36,3.14,.4);
          for(const h of [.91,1.08,4.05,4.61,4.96])box(h===1.08?bronze:dark,0,h,0,.424,.12,.435);
          box(0x391e20,.6,4.57,0,2.48,.219,.303);
          box(0x8d2915,.6,4.733,0,2.74,.1,.336);
          for(const i of [-1,1])box(0x331c22,.61+i*1.44,4.77,0,.44,.14,.38,'wood',0,0,.24*i);
          beam(timber,[.12,3.88,0],[.79,4.54,0],.122);
          box(bronze,0,5.06,0,.42,.12,.452,'copper');
          const mid=1.39;
          can(dark,mid,4.264,0,.029,.51,'wood',8);
          can(0xffac31,mid,3.538,0,.348,1.01,'light',18,.95);
          for(const h of [3.04,4.044]){
            can(dark,mid,h,0,.412,.114,'wood',12);
            can(gold,mid,h+.04,0,.42,.028,'copper',12);
          }
          for(let j=1;j<7;j++)can(0xa13215,mid,3.04+j*.143,0,.349,.016,'wood',18);
          for(let j=0;j<4;j++){
            const q=j*PI/2;
            box(brown,mid+sin(q)*.34,3.55,cos(q)*.34,.034,.97,.034);
          }
          can(dark,mid,4.149,0,.491,.182,'wood',6,.37);
          can(red,mid,2.843,0,.076,.352,'cloth',9,.41);
          if(glow){
            const dot=new T.Sprite(glow);dot.position.set(x+mid*cos(a),y-floor+3.52,z-mid*sin(a));
            dot.scale.set(3.1,3.8,1);site.add(dot);
          }
        });
      }
    }
    for(const q of [[0,126,4.1],[0,198,3.85],[4,54,3.7],[4,177,3.7],[1,182,3.85],
      [8,101,3.9],[8,232,3.7],[9,78,3.35],[9,199,3.4],[3,96,3.8],[7,102,3.75],[5,82,3.82]])pair(...q);
    finish();
    return posts;
  }
  return {solids,update,lamps};
}
