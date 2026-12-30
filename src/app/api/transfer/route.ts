import {readFile} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {CompactEncrypt,compactDecrypt} from "jose";
import {accounts,localOrigin} from "@/server/auth";
import {protectedRead} from "@/server/queries";
import {allowed} from "@/server/limit";
import {operations,permitted,type Operation} from "@/features/transfer/catalog";

const respond=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const offline={online:false,message:"Source unavailable. Start the private rehearsal worker on this machine."};
async function control(payload:object){
  if(process.env.NODE_ENV!=="development")return offline;
  const path=join(homedir(),".serrian-tide-web-final","transfer-worker.json");
  const {port,key:encoded}=JSON.parse(await readFile(path,"utf8"));
  if(!Number.isInteger(port)||port<1024||port>65535||typeof encoded!=="string")return offline;
  const key=Buffer.from(encoded,"base64url"),nonce=randomUUID();
  const body=await new CompactEncrypt(Buffer.from(JSON.stringify({payload,nonce,expires:Date.now()+30000})))
    .setProtectedHeader({alg:"dir",enc:"A256GCM"}).encrypt(key);
  const r=await fetch("http://127.0.0.1:"+port+"/v1/accounts",{method:"POST",body,cache:"no-store",
    redirect:"error",signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error();
  const decoded=await compactDecrypt(await r.text(),key,{keyManagementAlgorithms:["dir"],contentEncryptionAlgorithms:["A256GCM"]});
  const reply=JSON.parse(Buffer.from(decoded.plaintext).toString("utf8"));
  if(reply.nonce!==nonce)throw Error();
  return reply.value;
}
export async function POST(request:Request){
  const {host,origin}=localOrigin(),h=request.headers;
  const denied=()=>respond({message:"Website Owner access required."},403);
  if(h.get("host")!==host||h.get("origin")!==origin||h.get("content-type")!=="application/json"||
     Number(h.get("content-length")??Infinity)>8*1024*1024||h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")return denied();
  try{
    return await protectedRead(async(db,actor,sid)=>{
      if(!actor.owner)return denied();
      const input=await request.json();
      const action:Operation=input.action;
      if(typeof action!=="string"||!Object.hasOwn(operations,action)||!permitted(actor.owner,operations[action]))return denied();
      if(["configure","execute","rollback","conflicts"].includes(operations[action])&&action!=="stop"){
        const {rowCount}=await db.query('SELECT FROM session WHERE id=$1 AND "createdAt">clock_timestamp()-interval \'5 minutes\'',[sid]);
        if(!rowCount){
          const confirm=input.current;
          if(typeof confirm!=="string"||confirm.length<8||confirm.length>128)return respond({reauth:true,message:"Confirm your current password to continue."});
          const {auth,pool}=accounts();
          if(!await allowed(pool,"confirm",actor.id))return respond({reauth:true,message:"Wait before confirming again."});
          const {rows:[c]}=await db.query("SELECT password FROM account WHERE \"userId\"=$1 AND \"providerId\"='credential'",[actor.id]);
          if(!c||!await (await auth.$context).password.verify({hash:c.password,password:confirm}))return respond({reauth:true,message:"Check your current password."});
        }
      }
      const {id,refs,note,ack,files,choice,correction}=input;
      try{return respond(await control({actor:actor.id,action,id,refs,note,ack,files,choice,correction}));}
      catch{return respond(offline);}
    },true);
  }catch{return denied();}
}
