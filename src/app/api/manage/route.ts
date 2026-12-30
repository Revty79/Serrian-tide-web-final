import sharp from "sharp";
import {accounts,currentAccount,localOrigin} from "@/server/auth";
import {Refusal,requireThat} from "@/server/authority";
import {textField} from "@/server/changes";
import {manage} from "@/server/manage";
import {allowed} from "@/server/limit";
import {checkSpace} from "@/server/hosting";
import {validLength} from "@/app/login/validation";
import type {Input,Reply} from "@/features/members/model";

function answer(data:Reply,status=200) {
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}
async function read(request:Request):Promise<Input>{
  const reader=request.body?.getReader();
  requireThat(reader);
  let size=0;
  const chunks:Uint8Array[]=[];
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.length;
    if(size>2850000){await reader.cancel();throw new Refusal("Choose an image up to 2 MB.");}
    chunks.push(value);
  }
  const input=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  requireThat(input && typeof input==="object" && !Array.isArray(input));
  return input;
}

async function portrait(value:unknown){
  if(value===null)return null;
  const match=typeof value==="string" && /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(value);
  requireThat(match,"Use a PNG, JPEG or WebP image.");
  try{
    const buffer=Buffer.from(match[2],"base64");
    requireThat(buffer.byteLength<=2097152);
    const image=sharp(buffer,{limitInputPixels:16000000,failOn:"warning"});
    const meta=await image.metadata();
    requireThat(meta.format===match[1] && (meta.pages??1)===1);
    const safe=await image.rotate().resize(320,320,{fit:"cover"}).webp({quality:86}).toBuffer();
    requireThat(safe.length<=262144);
    return safe;
  }catch{throw new Refusal("Use a still PNG, JPEG or WebP up to 2 MB and 16 megapixels.");}
}

export async function POST(request:Request){
  const deny=(message:string,status=403)=>answer({ok:false,message},status);
  try{
    const h=request.headers,{host,origin}=localOrigin();
    if(h.get("host")!==host||h.get("origin")!==origin||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")||
      h.get("content-type")?.split(";")[0].trim()!=="application/json")return deny("Use the local application.");
    const {user,sessionId}=await currentAccount();
    if(!user||!sessionId)return deny("Sign in again to continue.",401);
    const input=await read(request);
    const {pool,auth,requireVerification}=accounts();
    const key=textField(input,"action",48);
    const avatar=key==="profile"&&input.avatar!==undefined?await portrait(input.avatar):undefined;
    if(["password","security","owner.request"].includes(key)&&!await allowed(pool,"confirm",user.id))return deny("Please wait before confirming again.",429);
    const reply=await manage(pool,user.id,sessionId,requireVerification,input,async(tx,actor)=>{
      const id=actor.id;
      if(key==="profile"){
        const name=textField(input,"name",128),bio=textField(input,"bio",500,0);
        await tx.query('UPDATE "user" SET name=$1,"updatedAt"=now() WHERE id=$2',[name,id]);
        await tx.query("UPDATE member_profile SET bio=$1,show_badge=$2 WHERE user_id=$3",[bio,input.showBadge===true,id]);
        if(avatar!==undefined){
          const {rows:[previous]}=await tx.query("SELECT coalesce(octet_length(avatar),0) AS used FROM member_profile WHERE user_id=$1 FOR UPDATE",[id]);
          await checkSpace(tx,id,BigInt(avatar?.byteLength??0)-BigInt(previous.used));
          await tx.query("UPDATE member_profile SET avatar=$1 WHERE user_id=$2",[avatar,id]);
        }
      }else if(key==="preferences"){
        const values=[input.animations,input.reduced,input.hints,input.invitations];
        requireThat(values.every(v=>typeof v==="boolean"));
        await tx.query(`UPDATE member_profile SET animations=$1,reduced=$2,hints=$3,invitations=$4,
          seen=CASE WHEN $5 THEN '{}'::text[] ELSE seen END WHERE user_id=$6`,[...values,input.reset===true,id]);
      }else if(key==="tour"){
        const tour=textField(input,"tour",30);
        requireThat(["dashboard","admin","commons","heavens"].includes(tour));
        await tx.query(`UPDATE member_profile SET seen=array_append(array_remove(coalesce(seen,'{}'),$1),$1)
          WHERE user_id=$2 AND (NOT $3::boolean OR seen IS NULL)`,[tour,id,input.legacy===true]);
      }else{
        requireThat(["password","security","owner.request"].includes(key));
        const current=input.current;
        requireThat(typeof current==="string"&&validLength(current.length),"Enter your current password.");
        const {password}=await auth.$context;
        const {rows:[credential]}=await tx.query(`SELECT password FROM account WHERE "userId"=$1 AND "providerId"='credential' FOR UPDATE`,[id]);
        requireThat(credential?.password && await password.verify({hash:credential.password,password:current}),"Check your current password.");
        if(key==="owner.request"){
          requireThat(!(await tx.query("SELECT FROM website_owner")).rowCount,"Ownership is already established.");
          const {rows:[record]}=await tx.query(`INSERT INTO owner_request(user_id,session_id) VALUES ($1,$2)
            ON CONFLICT (user_id) DO UPDATE SET session_id=$2, request_id=gen_random_uuid(),expires_at=now()+interval '10 minutes'
            RETURNING request_id`,[id,sessionId]);
          return {ok:true,message:"Valid for ten minutes. Use this request ID only in your own local terminal.",request:record.request_id};
        }
        if(key==="password"){
          const next=input.next;
          requireThat(typeof next==="string"&&validLength(next.length)&&next!==current&&next===input.confirmation&&!next.includes("\0"),
            "Use a different password of 8–128 characters and repeat it exactly.");
          await tx.query(`UPDATE account SET password=$1,"updatedAt"=now() WHERE "userId"=$2 AND "providerId"='credential'`,[await password.hash(next),id]);
          await tx.query("DELETE FROM verification WHERE value=$1",[id]);
          await tx.query("DELETE FROM owner_request WHERE user_id=$1",[id]);
        }
        await tx.query('DELETE FROM session WHERE "userId"=$1 AND id<>$2',[id,sessionId]);
        return {ok:true,message:key==="password"?"Password changed. Other sessions ended.":"Other sessions ended."};
      }
      return {ok:true,message:"Saved."};
    });
    return answer(reply);
  }catch(e){
    if(e instanceof Refusal)return deny(e.message);
    return deny("Unable to complete the request. Try again.",400);
  }
}
