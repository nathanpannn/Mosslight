import http from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
await mkdir('qa/captures',{recursive:true});
const host='127.0.0.1',port=47027;
http.createServer(async(req,res)=>{
 try{
  const path=req.url.split('?')[0];
  if(req.method==='GET'&&['/','/play'].includes(path)){
   res.setHeader('content-type','text/html; charset=utf-8');res.setHeader('cache-control','no-store');
   res.end(await readFile(path==='/'?'qa/runtime.html':'Mosslight.html'));return
  }
  if(req.method==='POST'&&req.headers.origin==='http://'+host+':'+port&&/^\/(?:[a-z0-9-]+\.jpg|report\.json|error\.txt)$/.test(path)){
   const parts=[];let total=0;for await(const s of req){total+=s.length;if(total>6000000)throw Error('too large');parts.push(s)}
   await writeFile('qa/captures'+path,Buffer.concat(parts));console.log(path,total);res.end('ok');return
  }
  res.writeHead(404).end()
 }catch(e){console.log(e.message);res.writeHead(500).end()}
}).listen(port,host,()=>console.log('http://127.0.0.1:'+port))

