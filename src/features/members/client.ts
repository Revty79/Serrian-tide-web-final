import type {Input,Reply} from "./model";

export async function submit(input:Input):Promise<Reply>{
  try{
    const response=await fetch("/api/manage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),
      credentials:"same-origin",redirect:"error",keepalive:input.action==="tour"});
    return await response.json();
  }catch{return {ok:false,message:"Connection interrupted. Check the saved state before trying again."};}
}
