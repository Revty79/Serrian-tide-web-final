import {Buffer} from "node:buffer";
// Loopback only. Both directions are authenticated and encrypted. No URL or
// method is accepted from the client. A fresh challenge binds every response.
import {CompactEncrypt,compactDecrypt} from "jose";
import {createServer} from "node:http";
import {randomBytes,randomUUID} from "node:crypto";
import {once} from "node:events";

const encode=async(key,payload)=>new CompactEncrypt(Buffer.from(JSON.stringify(payload)))
  .setProtectedHeader({alg:"dir",enc:"A256GCM"}).encrypt(key);
const decode=async(key,message)=>JSON.parse(Buffer.from((await compactDecrypt(message,key,
  {keyManagementAlgorithms:["dir"],contentEncryptionAlgorithms:["A256GCM"]})).plaintext).toString("utf8"));
export async function endpoint(handle){
  const key=randomBytes(32);
  const used=new Map();
  const server=createServer(async(req,res)=>{
    try{
      if(req.method!=="POST"||req.url!=="/v1/accounts"||Number(req.headers["content-length"]??Infinity)>12*1024*1024)throw Error();
      const body=[];
      for await(const chunk of req)body.push(chunk);
      const {payload,nonce,expires}=await decode(key,Buffer.concat(body));
      const now=Date.now();
      for(const [n,e] of used)if(e<=now)used.delete(n);
      if(!nonce||used.has(nonce)||!Number.isFinite(expires)||expires<=now||expires>now+60000)throw Error();
      used.set(nonce,expires);
      const value=await handle(payload);
      res.end(await encode(key,{nonce,value}));
    }catch{res.writeHead(403);res.end();}
  });
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const port=server.address().port;
  return {config:{port,key:key.toString("base64url")},close:()=>server.close(),async call(payload){
    const nonce=randomUUID();
    const body=await encode(key,{nonce,expires:Date.now()+30000,payload});
    const response=await globalThis.fetch("http://127.0.0.1:"+port+"/v1/accounts",{method:"POST",body,redirect:"error",signal:globalThis.AbortSignal.timeout(20000)});
    if(!response.ok)throw Error("Source declined");
    const reply=await decode(key,await response.text());
    if(reply.nonce!==nonce)throw Error("Mismatched source response");
    return reply.value;
  }};
}
export function referenceSource(data){
  return endpoint(async input=>{
    if(input?.operation!=="inspect"||Object.keys(input).length!==1)throw Error();
    return {source:data.source,commit:data.commit,format:data.format,tag:data.tag,captured:data.captured,
      users:data.users.map(u=>({id:u.id,username:u.display_username||u.username||"Missing",name:u.name,verified:u.email_verified,
        updated:u.updated_at,restriction:u.restriction??null,roles:data.roles.filter(r=>r.user_id===u.id).map(r=>r.role)}))};
  });
}
