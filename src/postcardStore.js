export const limit=12
// The gallery is optional local media. Keep large images out of the save,
// which needs to remain writable even on a device with limited storage.
export function library(id=''){
 let opening
 function database(){
  return opening??=new Promise((resolve,reject)=>{
   const request=indexedDB.open('mosslight-postcards'+(id?'-'+id:''),1)
   request.onupgradeneeded=()=>request.result.createObjectStore('prints',{keyPath:'id',autoIncrement:true})
   request.onerror=()=>reject(request.error)
   request.onblocked=()=>reject(Error('Busy'))
   request.onsuccess=()=>{
    const db=request.result
    db.onversionchange=()=>{db.close();opening=null}
    resolve(db)
   }
  })
 }
 return async (op,item,old)=>{
  let db
  try{db=await database()}catch(e){opening=null;throw e}
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('prints',op==='list'?'readonly':'readwrite'),store=tx.objectStore('prints')
   let result,reason
   if(op==='list')result=store.getAll()
   else if(op==='delete'||op==='replace'){
    const selected=op==='delete'?item:old,lookup=store.get(selected.id)
    lookup.onsuccess=()=>{
     if(!samePrint(lookup.result,selected)){reason='Changed';tx.abort();return}
     result=op==='delete'?store.delete(selected.id):store.put({...item,id:selected.id})
    }
   }
   else{
    // Count and insert in one transaction, even with two windows open.
    const count=store.count()
    count.onsuccess=()=>{
     if(count.result>=limit){reason="Full";tx.abort();return}
     result=store.add(item)
    }
   }
   tx.onabort=()=>reject(tx.error||Error(reason||'Unavailable'))
   tx.oncomplete=()=>resolve(result?.result)
  })
 }
}

const samePrint=(a,b)=>a&&JSON.stringify(a)===JSON.stringify(b)
export function memoryLibrary(){
 const records=new Map()
 let next=1
 return async(op,item,old)=>{
  if(op==='list')return [...records.values()].map(p=>({...p}))
  if(op==='add'){
   if(records.size>=limit)throw Error('Full')
   records.set(next,{...item,id:next});return next++
  }
  const selected=op==='delete'?item:old
  if(!samePrint(records.get(selected.id),selected))throw Error('Changed')
  if(op==='delete')return records.delete(selected.id)
  records.set(old.id,{...item,id:old.id});return old.id
 }
}
