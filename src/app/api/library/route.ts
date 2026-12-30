import {authorRoute} from "@/server/author-route";
import {library,artBytes} from "@/server/library";
import {protectedRead} from "@/server/queries";

export const POST=authorRoute(library);
export async function GET(request:Request){
  try{
    const q=new URL(request.url).searchParams;
    const bytes=await protectedRead((db,a)=>artBytes(db,a,{id:Number(q.get("id")),rev:Number(q.get("rev"))}),true);
    const mime=bytes[0]===137?"png":bytes[0]===255?"jpeg":"webp";
    return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"image/"+mime,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin"}});
  }catch{return new Response(null,{status:404});}
}
