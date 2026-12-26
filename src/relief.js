import * as T from 'three'

// Data textures contain linear values. Derive both maps from the same relief
// so recesses are shaded and peaks catch smaller, sharper highlights.
function tiled(bytes,n,name,repeat){
 const map=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 map.name=name
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.anisotropy=4;map.repeat.set(repeat,repeat);map.needsUpdate=true
 return map
}
export function finishRows(rows){
 let step
 do step=rows.next();while(!step.done)
 return step.value
}
export function relief(n,height,options){return finishRows(reliefRows(n,height,options))}
function* reliefRows(n,height,{name,strength,repeat=1,polish=.3}){
 const normals=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
 const at=(x,y)=>height[((y+n)%n)*n+(x+n)%n]
 const unit=v=>Math.max(0,Math.min(1,v))
 for(let y=0,k=0;y<n;y++){
  if(y&&y%4===0)yield
  for(let x=0;x<n;x++,k+=4){
  const h=at(x,y),a=at(x-1,y),b=at(x+1,y),c=at(x,y-1),d=at(x,y+1)
  const dx=(a-b)*strength,dy=(c-d)*strength,len=1/Math.hypot(dx,dy,1)
  normals[k]=Math.round(127.5*(1+dx*len))
  normals[k+1]=Math.round(127.5*(1+dy*len))
  normals[k+2]=Math.round(127.5*(1+len))
  normals[k+3]=255
  const cavity=unit((a+b+c+d-4*h)*1.8)
  surface[k]=255*(1-.37*cavity)
  surface[k+1]=255*(1-polish*unit(h*1.26-.07-.2*cavity))
  surface[k+2]=0;surface[k+3]=255
 }
 }
 const params=tiled(surface,n,name+' · occlusion and roughness',repeat)
 return {normalMap:tiled(normals,n,name+' · normal',repeat),roughnessMap:params,aoMap:params}
}

export function groundRelief(noise,n){return finishRows(groundRows(noise,n))}
export function* groundRows(noise,n=384){
 const height=new Float32Array(n*n)
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  if(!x&&y%4===0)yield
  const u=x/n,v=y/n
  const warp=noise(u*8,v*8,7)-.5
  const shale=noise(u*16+warp*.7,v*16+warp*.6,15)
  const ridge=Math.abs(noise(u*32+warp,v*32,31)-.48)
  const stones=noise(u*64+warp,v*64+shale,63)
  const sand=noise(u*128,v*128,127)
  // Metre-scale undulations, rounded pebbles and the grit between them.
  height[i]=.32*shale+.31*ridge+.43*stones+.14*sand+.13*Math.max(0,1-13*ridge)
 }
 return yield* reliefRows(n,height,{name:'Meadow earth',strength:1.65*n/384,repeat:64,polish:.48})
}
export function paintedRelief(map,wood){return finishRows(paintedReliefRows(map,wood))}
export function* paintedReliefRows(map,wood){
 const {data,width:n}=map.image
 const field=new Float32Array(n*n)
 for(let i=0;i<field.length;i++){
  if(i&&i%8192===0)yield
  field[i]=Math.max(0,(data[4*i]-(wood?190:204))/(wood?65:51))
 }
 return yield* reliefRows(n,field,{name:wood?'Cedar grain':'Stone and plaster',strength:(wood?.73:.55)*Math.sqrt(n/256),polish:wood?.34:.23})
}

// A periodically wrapped four-metre patch of gravel. RG encode the slope,
// blue is stone colour, alpha is coverage including a narrow contact rim.
export function address(x,y,n){
 return (x%n+n)%n+((y%n+n)%n)*n
}
export function gravel(n){return finishRows(gravelRows(n))}
export function* gravelRows(n=256){
 const bytes=new Uint8Array(4*n*n)
 let state=18423
 const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<bytes.length;i+=4){bytes[i]=128;bytes[i+1]=128}
 for(let j=0;j<680;j++){
  if(j%16===0)yield
  const cx=rand()*n,cz=rand()*n,a=rand()*6.283,s=Math.sin(a),c=Math.cos(a)
  const r=(1.3+4.3*rand()**3)*n/256,t=r*(.54+.45*rand()),tone=rand()*.63+.35
  for(let z=Math.floor(cz-r-1);z<=cz+r+1;z++)for(let x=Math.floor(cx-r-1);x<=cx+r+1;x++){
   const u=((x-cx)*c-(z-cz)*s)/r,v=((x-cx)*s+(z-cz)*c)/t
   const h=u*u+v*v+.13*u*v-.19*u*u*v
   if(h>=1.23)continue
   const k=4*address(x,z,n)
   const edge=Math.max(0,Math.min(1,(h-.47)*1.72))
   bytes[k]=128+Math.round((u*c+v*s)*69)
   bytes[k+1]=128+Math.round((v*c-u*s)*69)
   bytes[k+2]=Math.round(255*tone*(1-.73*edge))
   bytes[k+3]=Math.round(255*Math.min(1,(1.23-h)*3))
  }
 }
 return tiled(bytes,n,'Trail gravel · relief and coverage',1)
}
