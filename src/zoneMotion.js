export function zoneStride(g,sprinting=false){
 return (sprinting?7:4.8)*(g.village?.farmstead.active('stride')?1.25:1)
}
const bounds={estate:[14.4,13.9],castle:[11.4,8.9],village:[25.7,18.8],room:[7.2,6.5]}
export const zoneLimits=(zone,region)=>zone==='expedition'?[13,13,region===2?-19:-13]:bounds[zone]||bounds.room
