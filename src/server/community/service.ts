import type {Pool} from "pg";
import {principal,requireThat,Refusal,audit} from "../authority.ts";
import {textField} from "../changes.ts";
import type {Input} from "../../features/members/model.ts";
import {snapshot,profile} from "./read.ts";
import {connect,markNotice,preferences} from "./social.ts";
import {conversation,report} from "./messages.ts";
import {office,administer} from "./staff.ts";

export const channel="community_update";
const staff=["resolve","room","restrict","restore"];
const social=["request","accept","cancel","decline","removeFriend","direct","block","unblock"];
const messages=["read","mute","hide","send","edit","remove","moderate"];
export async function community(pool:Pool,id:string,session:string,verified:boolean,input:Input){
  const action=textField(input,"action",32);
  const read=["snapshot","profile","office"].includes(action);
  const db=await pool.connect();
  let authenticated=false;
  try{
    await db.query(read?"BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY":"BEGIN");
    if(!read){
      // Match Phase 1 staff changes. Order writes before evaluating blocks, pairs, rate limits and sequence IDs.
      await db.query("SELECT pg_advisory_xact_lock_shared(70137202)");
      await db.query("SELECT pg_advisory_xact_lock(70137204)");
    }
    const actor=await principal(db,id,session,verified);
    requireThat(actor,"Sign in again.");
    authenticated=true;
    const targets=new Set([id]);
    let result:unknown={};
    if(action==="snapshot")result=await snapshot(db,actor,input);
    else if(action==="profile")result=await profile(db,id,input);
    else if(action==="office")result=await office(db,actor,input);
    else if(action==="preferences"){await preferences(db,id,input);targets.clear();}
    else if(action==="notice")await markNotice(db,id,input);
    else if(action==="report")await report(db,id,input);
    else if(staff.includes(action))result=await administer(db,actor,input,targets);
    else if(social.includes(action))result=await connect(db,id,input,targets);
    else if(messages.includes(action))result=await conversation(db,actor,input,targets);
    else throw new Refusal("Unsupported action.");
    if(action==="report"||action==="resolve"||action==="restore"||action==="restrict"){
      const need=action==="report"||action==="resolve"?"community.reports":"community.restrict";
      const reviewers=await db.query(`SELECT user_id FROM website_owner UNION SELECT a.user_id FROM staff_assignment a
        JOIN staff_role r ON a.role_id=r.id WHERE NOT r.retired GROUP BY a.user_id
        HAVING bool_or('admin.enter'=ANY(r.permissions)) AND bool_or($1=ANY(r.permissions))`,[need]);
      for(const row of reviewers.rows)targets.add(row.user_id);
    }
    if(!read){
      // Stay below PostgreSQL's per-notification payload limit even with many reviewers.
      if(!targets.size)await db.query("SELECT pg_notify($1,'[]')",[channel]);
      else for(const member of targets)await db.query("SELECT pg_notify($1,$2)",[channel,JSON.stringify([member])]);
    }
    await db.query("COMMIT");
    return result;
  }catch(error){
    await db.query("ROLLBACK");
    if(authenticated&&(staff.includes(action)||action==="moderate"))
      await audit(db,id,"community."+action,null,null,"Request declined",null,null,false);
    if((error as {code?:string}).code==="23505")throw new Refusal("That name or request is already in use.");
    throw error;
  }finally{db.release();}
}
