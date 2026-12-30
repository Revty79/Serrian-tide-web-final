import type {Pool, PoolClient} from "pg";
import {audit,principal,Refusal,requireThat,type Actor} from "./authority.ts";
import {change,changes} from "./changes.ts";
import type {Input,Reply} from "../features/members/model.ts";

export async function manage(pool:Pool,id:string,session:string,verified:boolean,input:Input,
  personal?:(tx:PoolClient,actor:Actor)=>Promise<Reply>):Promise<Reply>{
  const tx=await pool.connect();
  const action=changes.find(a=>a===input.action);
  let authenticated=false;
  try{
    await tx.query("BEGIN");
    await tx.query(action?"SELECT pg_advisory_xact_lock(70137202)":"SELECT pg_advisory_xact_lock_shared(70137202)");
    await tx.query("SELECT FROM member_profile WHERE user_id=$1 FOR UPDATE",[id]);
    const actor=await principal(tx,id,session,verified);
    requireThat(actor,"Sign in again to continue.");
    authenticated=true;
    if(action){
      const preview=await change(tx,actor,input);
      if(input.confirm===undefined){
        await tx.query("ROLLBACK");
        return {ok:true,message:"Review this change.",preview};
      }
      await tx.query("SELECT pg_notify('community_update','[]')");
      await tx.query("COMMIT");
      return {ok:true,message:"Change saved and recorded."};
    }
    requireThat(personal);
    const reply=await personal(tx,actor);
    if(input.action!=="tour")await tx.query("SELECT pg_notify('community_update','[]')");
    await tx.query("COMMIT");
    return reply;
  }catch(error){
    await tx.query("ROLLBACK");
    if(action&&authenticated){
      await audit(tx,id,action,null,null,"Request declined or could not be applied",null,null,false);
    }
    if(error instanceof Refusal)throw error;
    if((error as {code?:string}).code==="23505")throw new Refusal("This name or grant reference is already in use. Check the current records.");
    throw new Refusal("The change could not be saved. Check the form and try again.");
  }finally{tx.release();}
}
