import assert from "node:assert/strict";
import {classify,digest} from "./plan.mjs";
import {destination,identity} from "./lab.mjs";

export function ordered(modules){
  const sorted=[],seen=new Set(),active=new Set();
  const registry=new Map(modules.map(m=>[m.id??m.name,m]));
  assert.equal(registry.size,modules.length);
  function add(name){
    if(seen.has(name))return;
    const m=registry.get(name);
    if(!m||active.has(name))throw Error("Missing or cyclic migration dependency");
    active.add(name);
    for(const key of m.depends)add(key);
    active.delete(name);seen.add(name);sorted.push(m);
  }
  modules.forEach(m=>add(m.id??m.name));
  return sorted;
}

export async function transaction(lab,write,fn){
  const tx=await lab.target.connect();
  try{
    await tx.query(write?"BEGIN ISOLATION LEVEL SERIALIZABLE":"BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await identity(tx,destination,"serrian_migration_app",lab.marker);
    if(write)await tx.query("SELECT pg_advisory_xact_lock(70137202)");
    const result=await fn(tx);await tx.query("COMMIT");return result;
  }catch(e){await tx.query("ROLLBACK");throw e;}finally{tx.release();}
}

// Private rehearsal metadata, deliberately absent from the web application's migrations.
export async function initialize(lab){
  return transaction(lab,true,async tx=>{
    await tx.query(`CREATE SCHEMA transfer;
      REVOKE ALL ON SCHEMA transfer FROM PUBLIC;
      CREATE TABLE transfer.identity_map(
        source text NOT NULL, domain text NOT NULL, source_key text NOT NULL, target_key text NOT NULL,
        source_version text NOT NULL,target_version text NOT NULL,source_core text NOT NULL,release text NOT NULL,batch uuid NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY(source,domain,source_key), UNIQUE(domain,target_key));
      CREATE TABLE transfer.account_history(
        user_id text PRIMARY KEY REFERENCES public."user" ON DELETE RESTRICT,
        original_email text NOT NULL, issuer text NOT NULL, image_reference text,
        preferences jsonb NOT NULL, roles jsonb NOT NULL, associations jsonb NOT NULL);`);
  });
}
export async function fullState(db){
  const state={};
  const tables=(await db.query(`SELECT schemaname,tablename FROM pg_tables WHERE schemaname IN ('public','transfer')
    ORDER BY 1,2`)).rows;
  for(const {schemaname,tablename} of tables){
    assert.match(tablename,/^[a-z_]+$/);
    const rows=(await db.query(`SELECT to_jsonb(t)::text AS value FROM ${schemaname}."${tablename}" t ORDER BY 1`)).rows;
    state[tablename]=[rows.length,digest(rows)];
  }
  state.sequences=digest((await db.query("SELECT sequencename,last_value FROM pg_sequences WHERE schemaname='public' ORDER BY 1")).rows);
  return state;
}
export async function current(tx){
  const maps=new Map((await tx.query("SELECT *,applied_at::text AS applied_at FROM transfer.identity_map WHERE domain='account' AND source='serrian-tide-website'")).rows.map(r=>[r.source_key,r]));
  const accounts=(await tx.query('SELECT id,"providerId" AS provider_id,"accountId" AS account_id FROM account')).rows;
  const users=(await tx.query(`SELECT u.id,u.username,u.email,u.name AS display,u."emailVerified" AS verified,p.status,u."updatedAt"::text AS updated,
    (EXISTS(SELECT FROM website_owner WHERE user_id=u.id) OR EXISTS(SELECT FROM staff_assignment WHERE user_id=u.id)
      OR EXISTS(SELECT FROM membership_term WHERE user_id=u.id)) AS protected,
    jsonb_build_array(to_jsonb(u),to_jsonb(p),to_jsonb(h),
      (SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id) FROM account a WHERE a."userId"=u.id),
      (SELECT jsonb_agg(to_jsonb(m) ORDER BY m.id) FROM membership_term m WHERE m.user_id=u.id),
      (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.role_id) FROM staff_assignment s WHERE s.user_id=u.id),
      (SELECT to_jsonb(o) FROM website_owner o WHERE o.user_id=u.id))::text AS snapshot
    FROM "user" u LEFT JOIN member_profile p ON p.user_id=u.id LEFT JOIN transfer.account_history h ON h.user_id=u.id`)).rows;
  return {maps,accounts,users,versions:new Map(users.map(r=>[r.id,digest(r.snapshot)])),protected:new Set(users.filter(u=>u.protected).map(u=>u.id))};
}

async function insert(tx,r){
  const u=r.user,a=r.credentials[0];
  await tx.query(`INSERT INTO "user"(id,username,"displayUsername",name,email,"emailVerified","createdAt","updatedAt")
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[u.id,u.username,u.display_username,u.name,u.email.trim().toLowerCase(),u.email_verified,u.created_at,u.updated_at]);
  await tx.query(`INSERT INTO account(id,"userId","providerId","accountId",password,"createdAt","updatedAt")
    VALUES($1,$2,$3,$4,$5,$6,$7)`,[a.id,u.id,a.provider_id,a.account_id,a.password,a.created_at,a.updated_at]);
  await tx.query("INSERT INTO transfer.account_history VALUES ($1,$2,$3,$4,$5,$6,$7)",
    [u.id,u.email,a.issuer,u.image,JSON.stringify(r.prefs),JSON.stringify(r.roles),JSON.stringify(r.links)]);
}
async function reconcile(tx,plan,before){
  const now=await current(tx);
  const added=plan.records.filter(r=>r.state==="ready");
  assert.equal(now.users.length,before.users.length+added.length);
  assert.equal(now.accounts.length,before.accounts.length+added.length);
  for(const [k,v] of before.versions)assert.ok(now.versions.get(k)===v);
  for(const r of added){
    const u=r.user,a=r.credentials[0];
    const {rowCount}=await tx.query(`SELECT FROM "user" u JOIN account a ON a."userId"=u.id
      JOIN member_profile p ON p.user_id=u.id JOIN effective_membership m ON m.user_id=u.id
      JOIN transfer.account_history h ON h.user_id=u.id
      WHERE u.id=$1 AND u.username=$2 AND u."displayUsername"=$3 AND u.name=$4 AND u."emailVerified"=$5
      AND u."createdAt"=$6 AND u."updatedAt"=$7 AND u.image IS NULL AND p.avatar IS NULL AND p.status='active'
      AND a.id=$8 AND a.password=$9 AND a."accountId"=u.id AND a."providerId"='credential' AND a."createdAt"=$10 AND a."updatedAt"=$11
      AND h.roles=$12::jsonb AND h.preferences=$13::jsonb AND h.associations=$14::jsonb AND u.email=$15
      AND m.plan='player' AND m.source='free' AND (SELECT count(*) FROM membership_term WHERE user_id=u.id)=1
      AND NOT EXISTS(SELECT FROM staff_assignment WHERE user_id=u.id) AND NOT EXISTS(SELECT FROM website_owner WHERE user_id=u.id)
      AND NOT EXISTS(SELECT FROM allowance_grant WHERE user_id=u.id) AND NOT EXISTS(SELECT FROM world_license WHERE user_id=u.id)
      AND NOT EXISTS(SELECT FROM hosting_term WHERE user_id=u.id) AND NOT EXISTS(SELECT FROM session WHERE "userId"=u.id)`,
      [u.id,u.username,u.display_username,u.name,u.email_verified,u.created_at,u.updated_at,a.id,a.password,a.created_at,a.updated_at,
       JSON.stringify(r.roles),JSON.stringify(r.prefs),JSON.stringify(r.links),u.email.trim().toLowerCase()]);
    assert.equal(rowCount,1);
  }
  return now;
}
export function core(r){
  return digest([{...r.user,name:null,updated_at:null},r.credentials,r.roles,r.prefs,r.links]);
}
export async function record(tx,data,module,r,version){
  await tx.query(`INSERT INTO transfer.identity_map (source,domain,source_key,target_key,source_version,target_version,source_core,release,batch)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[data.source,module.name,r.id,r.id,r.sourceVersion,version,core(r),data.commit,data.batch]);
}
export async function unresolved(tx,requirements){
  const missing=[];
  for(const {domain,id} of requirements){
    const {rowCount}=await tx.query("SELECT FROM transfer.identity_map WHERE source='serrian-tide-website' AND domain=$1 AND source_key=$2",[domain,id]);
    if(!rowCount)missing.push({domain,id});
  }
  return missing;
}
export const accountModule={name:"account",depends:[],classify,insert,reconcile};
export async function execute(lab,module,data,{write=false,interrupt=false}={}){
  return transaction(lab,write,async tx=>{
    const before=await current(tx);
    const plan=module.classify(data,before);
    if(!write)return {plan,before,added:0};
    const additions=plan.records.filter(r=>r.state==="ready");
    for(const r of additions){
      await module.insert(tx,r);
      if(interrupt)throw Error("Simulated interruption");
    }
    const now=await module.reconcile(tx,plan,before);
    for(const r of additions){
      await record(tx,data,module,r,now.versions.get(r.id));
    }
    return {plan,before,added:additions.length};
  });
}
