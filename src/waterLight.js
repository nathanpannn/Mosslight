import * as T from 'three'

// Tileable cellular ridges concentrate the light into irregular, connected
// filaments. Build them once instead of searching for neighbours per fragment.
function causticTile(){
 const n=256,grid=12,bytes=new Uint8Array(n*n)
 let seed=1722
 const sites=Float32Array.from({length:grid*grid*2},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return .12+.76*seed/4294967296
 })
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  const u=x*grid/n,v=y*grid/n
  let d0=4,d1=4
  for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++)for(let k=Math.floor(u)-1;k<=Math.floor(u)+1;k++){
   const id=((j+grid)%grid*grid+(k+grid)%grid)*2
   const dx=k+sites[id]-u,dy=j+sites[id+1]-v,d=dx*dx+dy*dy
   if(d<d0){d1=d0;d0=d}else if(d<d1)d1=d
  }
  const gap=Math.sqrt(d1)-Math.sqrt(d0)
  bytes[i]=255*(.76*Math.exp(-gap*gap*168)+.24*Math.exp(-gap*gap*19))
 }
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.name='Refracted sunlight';tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

export function waterLight(scene){
 return scene.userData.waterLight??={
  lightWeb:{value:causticTile()},waterTime:{value:0},waterSun:{value:new T.Vector3()},
  waterPower:{value:0}
 }
}

export const caustics=`
 uniform sampler2D lightWeb;
 uniform vec3 waterSun;
 uniform float waterTime,waterPower;
 float focusLight(vec2 p,float depth,vec2 wave){
  vec2 bend=p+waterSun.xz*depth*.49+wave*.28;
  vec2 a=bend*.118+vec2(.008,-.012)*waterTime;
  vec2 b=mat2(.8,.6,-.6,.8)*bend*.145+vec2(-.009,.006)*waterTime;
  float l=texture2D(lightWeb,a).r,r=texture2D(lightWeb,b).r;
  float sharp=(l+r)*.23+1.5*l*r;
  return sharp*smoothstep(.035,.31,depth)*(1.-smoothstep(1.41,3.24,depth))*waterPower;
 }
`
