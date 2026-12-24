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
export function relief(n,height,{name,strength,repeat=1,polish=.3}){
 const normals=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
 const at=(x,y)=>height[((y+n)%n)*n+(x+n)%n]
 const unit=v=>Math.max(0,Math.min(1,v))
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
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
 const params=tiled(surface,n,name+' · occlusion and roughness',repeat)
 return {normalMap:tiled(normals,n,name+' · normal',repeat),roughnessMap:params,aoMap:params}
}

export function groundRelief(noise){
 const n=384,height=new Float32Array(n*n)
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  const u=x/n,v=y/n
  const warp=noise(u*8,v*8,7)-.5
  const shale=noise(u*16+warp*.7,v*16+warp*.6,15)
  const ridge=Math.abs(noise(u*32+warp,v*32,31)-.48)
  const stones=noise(u*64+warp,v*64+shale,63)
  const sand=noise(u*128,v*128,127)
  // Metre-scale undulations, rounded pebbles and the grit between them.
  height[i]=.32*shale+.31*ridge+.43*stones+.14*sand+.13*Math.max(0,1-13*ridge)
 }
 return relief(n,height,{name:'Meadow earth',strength:1.65,repeat:64,polish:.48})
}
export function paintedRelief(map,wood){
 const {data,width:n}=map.image
 const field=Float32Array.from({length:n*n},(_,i)=>Math.max(0,(data[4*i]-(wood?190:204))/(wood?65:51)))
 return relief(n,field,{name:wood?'Cedar grain':'Stone and plaster',strength:wood?.73:.55,polish:wood?.34:.23})
}
