import {accounts,currentAccount,localOrigin} from "@/server/auth";
import {principal} from "@/server/authority";
import {channel} from "@/server/community/service";
import type {Pool,PoolClient} from "pg";

type Subscription={member:string;signal:(event:string)=>void};
const clients=new Set<Subscription>();
let listener:Promise<PoolClient>|undefined;
async function listen(pool:Pool){
  const client=await pool.connect();
  const lost=()=>{
    if(!retired){
      retired=true;
      listener=undefined;
      client.release(true);
      for(const sub of clients)sub.signal("retry");
    }
  };
  let retired=false;
  client.once("error",lost);
  client.on("notification",event=>{
    if(event.channel!==channel)return;
    try{
      const ids=JSON.parse(event.payload??"[]");
      if(Array.isArray(ids))for(const sub of clients)if(!ids.length||ids.includes(sub.member))sub.signal("change");
    }catch{/* No unvalidated database payload reaches a browser. */}
  });
  try{await client.query("LISTEN "+channel);return client;}
  catch{lost();throw Error("Live connection unavailable");}
}
async function releaseIdle(){
  const current=listener;
  if(!current)return;
  const client=await current.catch(()=>null);
  if(client&&!clients.size&&current===listener){listener=undefined;client.release(true);}
}
export async function GET(request:Request){
  const {host,origin}=localOrigin(),h=request.headers;
  if(h.get("host")!==host||(h.has("origin")&&h.get("origin")!==origin)||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin"))
    return new Response(null,{status:403});
  const {user,sessionId}=await currentAccount();
  if(!user||!sessionId)return new Response(null,{status:401});
  const {pool,requireVerification}=accounts();
  const member=user.id,lease=crypto.randomUUID();
  let close:()=>void;
  const stream=new ReadableStream<Uint8Array>({
    start(controller){
      let closed=false,busy=false,timer:ReturnType<typeof setInterval>|undefined;
      const encode=new TextEncoder();
      const sub:Subscription={member,signal(event){
        if(closed)return;
        try{controller.enqueue(encode.encode("data: "+event+"\n\n"));}catch{close();}
        if(event==="expired"||event==="retry")close();
      }};
      close=()=>{
        if(closed)return;
        closed=true;
        clients.delete(sub);
        request.signal.removeEventListener("abort",close);
        clearInterval(timer);
        try{controller.close();}catch{/* Already disconnected. */}
        void releaseIdle();
        void pool.query(`WITH gone AS (DELETE FROM community_presence WHERE lease=$1 RETURNING member)
          SELECT pg_notify($2,'[]') FROM gone WHERE NOT EXISTS(SELECT FROM community_presence WHERE member=$3 AND lease<>$1 AND expires>now())`,
          [lease,channel,member]).catch(()=>{});
      };
      const beat=async(first=false)=>{
        if(closed||busy)return;
        busy=true;
        try{
          if(!await principal(pool,member,sessionId,requireVerification)){sub.signal("expired");return;}
          if(closed)return;
          const {rows:[row]}=await pool.query(`WITH stale AS (DELETE FROM community_presence WHERE expires<=now() AND lease<>$1 RETURNING member),
            renewal AS (INSERT INTO community_presence(lease,member,session_id,expires) VALUES($1,$2,$3,now()+interval '55 seconds')
              ON CONFLICT(lease) DO UPDATE SET expires=excluded.expires)
            SELECT EXISTS(SELECT FROM stale) OR NOT EXISTS(SELECT FROM community_presence WHERE member=$2 AND expires>now()) AS changed`,
            [lease,member,sessionId]);
          if(closed){await pool.query("DELETE FROM community_presence WHERE lease=$1",[lease]);return;}
          if(row.changed)await pool.query("SELECT pg_notify($1,'[]')",[channel]);
          sub.signal(first?"ready":"pulse");
        }catch{sub.signal("retry");}
        finally{busy=false;}
      };
      if(request.signal.aborted){close();return;}
      request.signal.addEventListener("abort",close,{once:true});
      clients.add(sub);
      const pending=listener??=listen(pool);
      void pending.then(()=>{
        if(closed)return;
        timer=setInterval(()=>void beat(),20000);
        void beat(true);
      }).catch(()=>{if(listener===pending)listener=undefined;sub.signal("retry");});
    },
    cancel(){close();}
  });
  return new Response(stream,{headers:{"Content-Type":"text/event-stream","Cache-Control":"private, no-store, no-transform","X-Accel-Buffering":"no"}});
}
