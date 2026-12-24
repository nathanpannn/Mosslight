import http from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const shop=process.argv.includes('--shop')
const valley=process.argv.includes('--valley')
const woodland=process.argv.includes('--woodland')
const hotbar=process.argv.includes('--hotbar')
const workshop=process.argv.includes('--workshop')
const output=shop?'qa/shop':valley?'qa/valley':woodland?'qa/woodland':hotbar?'qa/hotbar':workshop?'qa/workshop':process.argv.includes('--garden')?'qa/garden':'qa/captures'
await mkdir(output,{recursive:true});
const host='127.0.0.1',port=shop?47032:valley?47031:woodland?47030:hotbar?47029:workshop?47028:47027;
http.createServer(async(req,res)=>{
 try{
  const path=req.url.split('?')[0];
  if(req.method==='GET'&&['/','/play'].includes(path)){
   res.setHeader('content-type','text/html; charset=utf-8');res.setHeader('cache-control','no-store');
   res.end(await readFile(path==='/'?'qa/runtime.html':'Mosslight.html'));return
  }
  if(req.method==='POST'&&req.headers.origin==='http://'+host+':'+port&&/^\/(?:[a-z0-9-]+\.jpg|report\.json|error\.txt)$/.test(path)){
   const parts=[];let total=0;for await(const s of req){total+=s.length;if(total>6000000)throw Error('too large');parts.push(s)}
   await writeFile(output+path,Buffer.concat(parts));console.log(path,total);res.end('ok');return
  }
  res.writeHead(404).end()
 }catch(e){console.log(e.message);res.writeHead(500).end()}
}).listen(port,host,()=>console.log('http://127.0.0.1:'+port))

