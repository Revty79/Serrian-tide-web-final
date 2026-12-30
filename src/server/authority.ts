import type {Pool,PoolClient} from "pg";
import {can,codes,capacity,type Resource,type Plan,type Rights,type Settings,type Permission} from "../features/members/model.ts";

export type Connection=Pool|PoolClient;
export type Actor=Rights&{id:string;settings:Settings};
export class Refusal extends Error {}
export function requireThat(ok:unknown,message="This action is unavailable."):asserts ok {
  if(!ok)throw new Refusal(message);
}
export async function rights(db:Connection,id:string):Promise<Rights>{
  const {rows:[row]}=await db.query(`SELECT EXISTS(SELECT FROM website_owner WHERE user_id=$1) AS owner,
    ARRAY(SELECT DISTINCT unnest(r.permissions) FROM staff_assignment a JOIN staff_role r ON r.id=a.role_id
      WHERE a.user_id=$1 AND NOT r.retired) AS permissions`,[id]);
  return {owner:row.owner, permissions:codes.filter(key=>row.permissions.includes(key))};
}
export async function principal(db:Connection,id:string,session:string,verified:boolean):Promise<Actor|null>{
  const {rows:[settings]}=await db.query<Settings>(`SELECT animations,reduced,hints,invitations,seen FROM member_profile p
    JOIN session s ON s."userId"=p.user_id JOIN "user" u ON u.id=p.user_id
    WHERE s.id=$2 AND p.user_id=$1 AND s."expiresAt">clock_timestamp() AND p.status='active'
    AND (NOT $3::boolean OR u."emailVerified")`,[id,session,verified]);
  return settings?{id,settings,...await rights(db,id)}:null;
}
export function permit(actor:Rights,permission:Permission) {
  requireThat(can(actor,permission),"You do not have permission for this action.");
}
export async function plans(db:Connection) {
  return (await db.query<Plan>(`SELECT * FROM membership_plan ORDER BY array_position(ARRAY['player','god','creator','ascendant'],id)`)).rows;
}
export async function limits(db:Connection,id:string,usage:Partial<Record<Resource,number>>={}) {
  const {rows:[row]}=await db.query(`SELECT p.campaigns,p.worlds,
    coalesce(sum(quantity) FILTER(WHERE resource='worlds' AND g.ends_at IS NULL),0) AS worlds_owned,
    coalesce(sum(quantity) FILTER(WHERE resource='worlds' AND g.ends_at IS NOT NULL),0) AS worlds_extra,
    coalesce(sum(quantity) FILTER(WHERE resource='campaigns' AND g.ends_at IS NULL),0) AS campaigns_owned,
    coalesce(sum(quantity) FILTER(WHERE resource='campaigns' AND g.ends_at IS NOT NULL),0) AS campaigns_extra
    FROM effective_membership m JOIN membership_plan p ON p.id=m.plan
    LEFT JOIN allowance_grant g ON g.user_id=m.user_id AND g.reversed_at IS NULL
    AND g.starts_at<=statement_timestamp() AND (g.ends_at IS NULL OR g.ends_at>statement_timestamp())
    WHERE m.user_id=$1 GROUP BY p.id`,[id]);
  requireThat(row);
  const {rows:[recurring]}=await db.query(`SELECT coalesce(sum(effective) FILTER(WHERE resource='worlds'),0) AS worlds,
    coalesce(sum(effective) FILTER(WHERE resource='campaigns'),0) AS campaigns FROM active_hosting WHERE user_id=$1`,[id]);
  function count(key:Resource){return capacity(row[key],Number(row[key+"_owned"]),Number(row[key+"_extra"]),usage[key],Number(recurring[key]));}
  return {worlds:count("worlds"),campaigns:count("campaigns")};
}
// The count and insertion must use this connection. Target changes also lock the profile.
export async function withSlot<T>(pool:Pool,id:string,key:Resource,count:(tx:PoolClient)=>Promise<number>,insert:(tx:PoolClient)=>Promise<T>){
  const tx=await pool.connect();
  try {
    await tx.query("BEGIN");
    await tx.query("SELECT pg_advisory_xact_lock_shared(70137202)");
    requireThat((await tx.query("SELECT FROM member_profile WHERE user_id=$1 AND status='active' FOR UPDATE",[id])).rowCount);
    const available=(await limits(tx,id,{[key]:await count(tx)}))[key];
    requireThat(available.allowed,available.reason);
    const result=await insert(tx);
    await tx.query("COMMIT");
    return result;
  }catch(error){await tx.query("ROLLBACK");throw error;}finally{tx.release();}
}

export async function audit(db:Connection,actor:string,action:string,target:string|null,resource:string|null,
  reason:string,before:unknown,after:unknown,success=true){
  await db.query(`INSERT INTO admin_event(actor,action,target,resource,reason,previous,resulting,success)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[actor,action,target,resource,reason,JSON.stringify(before),JSON.stringify(after),success]);
}
export async function bootstrap(pool:Pool,username:string,request:string) {
  const tx=await pool.connect();
  try {
    await tx.query("BEGIN");
    await tx.query("SELECT pg_advisory_xact_lock(70137202)");
    const {rows:[row]}=await tx.query(`SELECT r.user_id FROM owner_request r JOIN "user" u ON u.id=r.user_id
      JOIN member_profile p ON p.user_id=u.id JOIN session s ON s.id=r.session_id AND s."userId"=u.id
      WHERE u."displayUsername"=$1 AND r.request_id::text=$2 AND r.expires_at>clock_timestamp()
      AND s."expiresAt">clock_timestamp() AND p.status='active' AND NOT EXISTS(SELECT FROM website_owner)
      FOR UPDATE OF p,r,s`,[username,request]);
    requireThat(row);
    await tx.query("INSERT INTO website_owner(user_id) VALUES ($1)",[row.user_id]);
    await audit(tx,row.user_id,"owner.bootstrap",row.user_id,null,"Local operator confirmed an authenticated request",null,{owner:true});
    await tx.query("DELETE FROM owner_request");
    await tx.query("COMMIT");
  }catch{await tx.query("ROLLBACK");throw new Refusal("Assignment refused. Check the request, exact username and existing ownership.");}
  finally{tx.release();}
}
