import {accounts,currentAccount,localOrigin} from "@/server/auth";
import {requireThat,Refusal} from "@/server/authority";
import {community} from "@/server/community/service";

function answer(data:unknown,status=200){
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:Request){
  try{
    const h=request.headers,{host,origin}=localOrigin();
    requireThat(h.get("host")===host&&h.get("origin")===origin&&(!h.has("sec-fetch-site")||h.get("sec-fetch-site")==="same-origin")&&
      h.get("content-type")?.split(";")[0]==="application/json");
    const {user,sessionId}=await currentAccount();
    if(!user||!sessionId)return answer({error:"Sign in again."},401);
    const reader=request.body?.getReader();
    requireThat(reader);
    const chunks:Uint8Array[]=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>12288){await reader.cancel();return answer({error:"Request too large."},413);}
      chunks.push(value);
    }
    const body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    requireThat(body&&typeof body==="object"&&!Array.isArray(body));
    const {pool,requireVerification}=accounts();
    return answer(await community(pool,user.id,sessionId,requireVerification,body));
  }catch(e){
    if(e instanceof Refusal)return answer({error:e.message},403);
    return answer({error:"Unable to complete this request. Please retry."},400);
  }
}
