import {browse,protectedRead} from "@/server/queries";
import {localOrigin} from "@/server/auth";

export async function POST(request:Request){
  try{
    const {host,origin}=localOrigin();
    const headers=request.headers;
    if(headers.get("origin")!==origin||headers.get("host")!==host||headers.get("content-type")!=="application/json"||
      Number(headers.get("content-length")??Infinity)>4096)throw Error();
    const filters=await request.json();
    return Response.json(await protectedRead((db,actor)=>browse(db,actor,filters),true),{headers:{"Cache-Control":"private, no-store"}});
  }catch{return Response.json({message:"Search unavailable."},{status:403});}
}
