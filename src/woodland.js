import {rng,TAU} from './land.js'

// The same ink drawings are used on the canvas and the HTML menu pages.
export const bodyFace='Nunito,"Trebuchet MS",sans-serif',titleFace='Fraunces,Georgia,serif'
function paint(w,h,k,fn){
 const c=document.createElement('canvas')
 c.width=w*k;c.height=h*k
 const p=c.getContext('2d')
 p.scale(k,k);p.lineJoin='round';p.lineCap='round'
 fn(p);return c
}
function ellipse(p,x,y,a,b,fill,ang=0){
 p.beginPath();p.ellipse(x,y,a,b,ang,0,TAU)
 p.fillStyle=fill;p.fill()
}
function ink(p,d,fill,stroke,w=1){
 const path=new Path2D(d)
 if(fill){p.fillStyle=fill;p.fill(path)}
 if(stroke){p.strokeStyle=stroke;p.lineWidth=w;p.stroke(path)}
}
export function sprig(p,x,y,s=1){
 p.save();p.translate(x,y);p.scale(s,s)
 ink(p,'M-9 7Q-1 -1 10 -4',null,'#514e2b',1.6)
 ink(p,'M-4 2Q-11 -2 -6 -10Q2 -5 -4 2Z','#96a957','#586539')
 ink(p,'M-2 1Q1 -9 12 -5Q7 4 -2 1Z','#628151','#415f39')
 ink(p,'M-4 5Q2 0 7 7Q-2 10 -4 5Z','#a1b950','#617032')
 p.restore()
}
// Miniature companions for the page edge and the tutorial key.
function companion(p,x,y,s,coat){
 p.save();p.translate(x,y);p.scale(s,s)
 const edge='#343e39',tiny=coat==='white',grey=coat==='grey'
 ink(p,'M-13 -4 Q-17 -12 -12 -21 Q-8 -19 -8 -7 L7 -7 Q9 -20 12 -21 Q17 -11 13 -4 Q19 0 22 15 Q27 31 15 34 Q0 37 -15 34 Q-29 31 -21 13 Q-18 2 -13 -4Z',
 tiny?'#fffef3':grey?'#767469':'#4a80a1',edge,1.25)
 if(!tiny){
  ink(p,'M-18 27 C-18 5 18 5 18 27 Q15 35 0 35 Q-19 36 -18 27Z','#fff0c4')
  for(let i=-1;i<=1;i++){
   p.save();p.translate(i*8,16+Math.abs(i)*2)
   ink(p,'M-3 2 Q0 -4 3 2 Q0 0 -3 2Z',grey?'#686259':'#396887')
   p.restore()
  }
 }
 for(const m of [-1,1]){
  ellipse(p,m*9,2,3.45,3.62,'#333d35')
  ellipse(p,m*9,2,2.95,3.1,'#fffef1')
  ellipse(p,m*8.55,2.1,1.42,1.65,'#232b2b')
  if(grey){
   p.save();p.scale(m,1)
   ink(p,'M15 5L29 2M16 7L30 8M16 9L26 13',null,'#353a30',1.1)
   p.restore()
  }
 }
 if(!tiny)ink(p,'M-2.6 2 Q0 .4 2.6 2 Q1 5 0 4Q-2 3 -2.6 2Z','#252c2d')
 if(grey){
  ink(p,'M-7 -7 Q1 -15 11 -7 Q7 -3 -7 -7Z','#87a444','#424d31',.9)
  ink(p,'M-2 -7L6 -9M-2 -7 Q-5 -8 -4 -13',null,'#4d5a37')
 }
 p.restore()
}
function panorama(p){
 const rand=rng(882),pick=a=>a[Math.floor(rand()*a.length)]
 const sky=p.createLinearGradient(0,0,0,88)
 sky.addColorStop(0,'#8dcedf');sky.addColorStop(.74,'#fff7ca')
 p.fillStyle=sky;p.fillRect(0,0,380,100)
 for(const [x,y,s] of [[125,30,1.2],[226,27,.59],[264,27,.34],[50,42,.53]]){
  for(let i=0;i<44;i++){
   const a=rand()*2-1
   ellipse(p,x+a*34*s,y+Math.abs(a)*6*s,4+rand()*13*s,2+rand()*14*s*(1-Math.abs(a)),i<22?'#f8ffff99':'#fffbe7df')
  }
 }
 ink(p,'M0 52 Q75 32 104 43 Q127 27 143 37 L170 29 Q195 29 236 47 Q268 14 328 26 L380 23 V92 H0Z','#7fa6a0')
 ink(p,'M0 56 Q34 25 124 53 Q172 31 214 57 Q279 32 328 27 L380 18 V100 H0Z','#6f9b73')
 for(let i=0;i<260;i++){
  const x=rand()*380,y=56-8*Math.sin(x*.043)+rand()*5
  ellipse(p,x,y,rand()*7+4,rand()*8+2,pick(['#688f55','#648966','#457861','#96ac5f']))
 }
 ink(p,'M0 64 Q61 53 191 66 T380 55 V100 H0Z','#d4d673')
 ink(p,'M0 90 Q66 46 177 72 T380 43 V100 H0Z','#93ac48')
 for(let i=0;i<4;i++){
  const x=142+i*14,y=13+Math.sin(i*1.7)*5
  p.save();p.translate(x,y);p.scale(.55+i*.07,.58)
  ink(p,'M-5 -2Q-1 -2 0 2Q1 -2 5 -3',null,'#435749',1.6);p.restore()
 }
 // Old camphor at the edge of the hill
 ink(p,'M316 83 Q338 64 330 42 L290 24 L300 20 L335 34 L331 0 H356 L351 40 L380 17 L380 30 Q343 54 359 85Z','#685331')
 ink(p,'M324 79Q347 57 337 16 M342 79L346 47L369 28',null,'#997538',3)
 for(let i=0;i<370;i++){
  const x=332+rand()*154-77,y=-10+rand()*47-Math.pow((x-330)/18,2)
  ellipse(p,x,y,4+rand()*14,3+rand()*12,pick(y>21?['#426b49','#3f6a47','#335d45']:['#629545','#7eaa4b','#9eb94e','#6c953f','#47734b']))
 }
 for(let i=0;i<40;i++)ellipse(p,264+rand()*106,rand()*16,2+rand()*4,2,'#cad865aa',-.5)
 companion(p,245,56,.93,'blue')
 companion(p,208,68,.55,'white')
 ink(p,'M225 79 Q220 58 215 27',null,'#546535',2)
 ink(p,'M181 38Q192 19 225 22Q249 22 257 31Q228 40 181 38Z','#88bc47','#405c38',1.4)
 ink(p,'M182 37L215 29L246 29 M216 29L229 35 M215 29L205 23',null,'#537532')
 ink(p,'M0 90 Q95 64 160 77 T287 77 Q323 65 380 70 V100 H0Z','#6c943f')
 for(let i=0;i<1100;i++){
  const x=rand()*380,y=80+rand()*28-7*Math.sin(.022*x)-Math.max(0,x-280)*.1
  ellipse(p,x,y,1+rand()*2,2+rand()*7,pick(['#789b41','#4d783b','#b3c44f','#518246','#90b044']),rand()*1.7-1)
 }
 for(let i=0;i<73;i++){
  const x=20+rand()*357,y=84+rand()*21-(x>289?14:0)
  ellipse(p,x,y,1.3+rand()*1.4,1.6,pick(['#fff9d8','#ffe16a','#ffbe49','#fff7d9','#f19a65']),rand())
 }
 const fade=p.createLinearGradient(0,0,150,0)
 fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000')
 p.globalCompositeOperation='destination-in';p.fillStyle=fade;p.fillRect(0,0,380,100)
}
export function stationery(ctx){
 const grain=paint(156,138,1,p=>{
  const rand=rng(2073)
  for(let i=0;i<5100;i++){
   p.fillStyle=i%3?'#7a50210c':'#fffef746'
   p.fillRect(rand()*156,rand()*138,1+rand()*2,1)
  }
 })
 const texture=ctx.createPattern(grain,'repeat')
 const banner=paint(380,100,3,panorama)
 const friend=paint(72,62,3,p=>companion(p,36,25,1.13,'grey'))
 const root=document.documentElement.style
 root.setProperty('--vista','url("'+banner.toDataURL()+'")')
 root.setProperty('--grain','url("'+grain.toDataURL()+'")')
 function page(x,y,w,h,r=16,trim='#785632',graphic=false){
  const p=ctx
  p.save()
  p.beginPath();p.roundRect(x,y,w,h,[r,r*.84,r*1.05,r*.89])
  p.shadowColor='#35201366';p.shadowBlur=9;p.shadowOffsetY=3
  p.fillStyle='#fcf3d9';p.fill();p.shadowColor='transparent';p.shadowOffsetY=0;p.shadowBlur=0
  const light=p.createLinearGradient(x,y,x+w*.21,y+h)
  light.addColorStop(0,'#fff9e3');light.addColorStop(.82,'#fbf1d4');light.addColorStop(1,'#f6e8c3')
  p.fillStyle=light;p.fill()
  if(graphic){
   p.save();p.clip()
   const k=Math.min(1,w/825)
   p.drawImage(banner,x+w-364*k,y,364*k,96*k)
   p.restore()
  }
  p.fillStyle=texture;p.fill()
  p.strokeStyle=trim;p.lineWidth=1.8;p.stroke()
  p.beginPath();p.roundRect(x+3,y+3,w-6,h-6,Math.max(4,r-3))
  p.strokeStyle='#fffbe9b0';p.lineWidth=1;p.stroke();p.restore()
 }
 return {page,friend}
}
