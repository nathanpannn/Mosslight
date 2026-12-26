// World detail is independent of the device's pixel budget. Only sustained
// pressure on a phone shortens Ultra's far range and limits secondary passes.
const tiers={
 performance:{ground:16,bounce:0,glow:0,water:null,pool:null},
 balanced:{ground:29,bounce:0,glow:5,water:[.5,1024,576],pool:[.43,896,540]},
 high:{ground:42,bounce:1,glow:4,water:[.667,1344,756],pool:[.55,1088,612]},
 anime:{ground:42,bounce:0,glow:5,water:[.5,1024,576],pool:[.43,896,540]},
 ultra:{ground:52,bounce:1,glow:3,water:[.75,1536,864],pool:[.625,1152,648]}
}
const phoneBalanced={...tiers.balanced,water:[.36,512,512],pool:[.32,448,448]}
const phoneAnime={...tiers.anime,water:phoneBalanced.water,pool:phoneBalanced.pool}
const phoneLight={...phoneAnime,ground:29,water:null,pool:null}
const phoneUltra={...tiers.ultra,glow:4,water:tiers.high.water,pool:tiers.high.pool}
const recovery={...tiers.high,water:tiers.balanced.water,pool:tiers.balanced.pool}
export function renderProfile(g){
 const name=g.options.quality
 if(g.renderInfo){
  if(name==='anime')return g.renderInfo.pressure?phoneLight:phoneAnime
  if(name==='balanced')return phoneBalanced
  if(name==='ultra')return g.renderInfo.pressure?recovery:phoneUltra
 }
 return tiers[name]||tiers.high
}
export function mirrorScale(profile,pool,w,h){
 const settings=typeof profile==='boolean'?(profile?tiers.high:tiers.balanced):profile
 const bounds=pool?settings.pool:settings.water
 if(!bounds)return 0
 const [scale,long,short]=bounds
 return Math.min(scale,long/Math.max(w,h),short/Math.min(w,h))
}
