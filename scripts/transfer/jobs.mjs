import {randomUUID} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import {accountModule,current,core,transaction,record} from "./framework.mjs";
import {digest,classify} from "./plan.mjs";
import {destination} from "./lab.mjs";
import {audit} from "../../src/server/authority.ts";

const ensure=value=>{if(!value)throw Error("Review required");};
export async function journal(lab){
  await transaction(lab,true,tx=>tx.query(`
    CREATE TABLE transfer.job(
      id uuid PRIMARY KEY,actor text NOT NULL,batch uuid NOT NULL,started timestamptz DEFAULT clock_timestamp(),
      state text NOT NULL,stage text NOT NULL,total int NOT NULL,processed int NOT NULL DEFAULT 0,
      deferred int NOT NULL,conflicts int NOT NULL,finished timestamptz,stop boolean DEFAULT false,
      result jsonb,reason text NOT NULL);
    CREATE UNIQUE INDEX one_running ON transfer.job((true)) WHERE state='running';
    CREATE TABLE transfer.progress(id uuid PRIMARY KEY,done int NOT NULL DEFAULT 0);
    CREATE TABLE transfer.decision(batch uuid,source_key text,action text NOT NULL,note text NOT NULL,correction text,
      PRIMARY KEY(batch,source_key));`));
}
export async function event(tx,actor,action,data,details,ok=true){
  const exists=(await tx.query('SELECT FROM website_owner WHERE user_id=$1',[actor])).rowCount;
  await audit(tx,exists?actor:null,"migration."+action,null,data.batch,"Isolated account rehearsal",null,
    {module:"account",source:data.source,release:data.commit,destination,operator:exists?"Website Owner":digest(actor).slice(0,16),...details},ok);
}

export async function compare(tx,data){
  const before=await current(tx);
  const choices=(await tx.query("SELECT * FROM transfer.decision WHERE batch=$1",[data.batch])).rows;
  const decisions=new Map(choices.map(d=>[d.source_key,d]));
  const source={...data,users:data.users.map(u=>{
    const d=decisions.get(u.id);
    return d?.action==="correct"?{...u,display_username:d.correction}:u;
  })};
  const plan=classify(source,before);
  const rows=plan.records.map(r=>{
    const prior=before.maps.get(r.id),decision=decisions.get(r.id)?.action;
    const target=before.users.find(u=>u.id===(prior?.target_key??r.id))??
      before.users.find(u=>u.username===r.user.username||u.email===r.user.email?.trim().toLowerCase());
    const associate=!!(target&&target.verified&&target.status==="active"&&r.user.email_verified&&
      r.user.username===target.username&&r.user.email?.trim().toLowerCase()===target.email&&
      r.state==="conflict"&&!r.reviewAuthority&&r.reasons.every(s=>["username","email","user ID","prior benefits or authority"].includes(s))&&
      ![...before.maps.values()].some(m=>m.target_key===target.id)&&
      plan.records.filter(other=>other.user.username===target.username||other.user.email?.toLowerCase()===target.email).length===1);
    const update=r.reasons.includes("source changed")&&prior?.target_key===r.id&&prior?.source_core===core(r)&&r.user.name?.trim()&&
      r.user.name.length<=128&&!r.user.restriction&&!!target;
    const skip=["skip","defer","preserve"].includes(decision);
    const eligible=!skip&&(r.state==="ready"||!!update);
    return {ref:r.ref,id:r.id,username:r.user.display_username||r.user.username||"Missing",name:r.user.name,
      priorName:target?.display,other:target?.username,target:target?.id,status:target?.status,associate,
      roles:r.roles.map(k=>k.role),proposed:r.proposed,eligible,decision,review:r.reviewAuthority,
      state:r.state,reasons:r.reasons,operation:skip?"Preserve destination":r.state==="ready"?"Create Player":update?"Update display name":
        r.state==="unchanged"?"Keep existing":"Hold for review",
      correctable:!r.user.display_username&&!!r.user.username,
      compatible:r.credentials.length===1&&!r.reasons.some(s=>/credential|provider/.test(s)),
      links:r.links.length};
  });
  for(const id of plan.missing)rows.push({ref:"M"+rows.length,id,target:id,username:"Missing from source",roles:[],eligible:false,
    operation:"Keep existing",state:"missing source",reasons:["Source absent. Never delete."]});
  const conflict=rows.filter(r=>!r.eligible&&r.state!=="unchanged").length;
  return {rows,plan,before,conflict,decisions,stamp:digest([data.batch,rows,plan.records.map(r=>r.sourceVersion),[...before.versions].sort()])};
}

export function selection(view,refs){
  ensure(Array.isArray(refs)&&refs.length&&new Set(refs).size===refs.length);
  const picked=view.rows.filter(r=>refs.includes(r.ref)&&r.eligible);
  ensure(picked.length===refs.length);
  return picked;
}

async function independent(tx,id){
  // Refuse unknown inbound dependencies, including cascades from later modules.
  const extra=(await tx.query(`SELECT c.conrelid::regclass::text AS rel,a.attname AS col FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=c.conkey[1]
    WHERE c.contype='f' AND c.confrelid='public."user"'::regclass AND
    c.conrelid NOT IN ('account'::regclass,'member_profile'::regclass,'membership_term'::regclass,
      'transfer.account_history'::regclass)`)).rows;
  for(const {rel,col} of extra){
    if(!/^[a-z_]+$/.test(rel)||!/^\w+$/.test(col))return false;
    if((await tx.query('SELECT FROM "' + rel + '" WHERE "' + col + '"=$1 LIMIT 1',[id])).rowCount)return false;
  }
  const {rows:[r]}=await tx.query(`SELECT NOT EXISTS(SELECT FROM website_owner WHERE user_id=$1) AND
   NOT EXISTS(SELECT FROM staff_assignment WHERE user_id=$1) AND NOT EXISTS(SELECT FROM session WHERE "userId"=$1) AND
   NOT EXISTS(SELECT FROM verification WHERE value=$1) AND NOT EXISTS(SELECT FROM admin_event WHERE target=$1 OR actor=$1) AND
   NOT EXISTS(SELECT FROM hosting_term WHERE user_id=$1 OR actor=$1) AND NOT EXISTS(SELECT FROM allowance_grant WHERE user_id=$1 OR actor=$1) AND
   NOT EXISTS(SELECT FROM world_license WHERE user_id=$1 OR granted_by=$1) AND
   NOT EXISTS(SELECT FROM membership_term WHERE (user_id=$1 AND source<>'free') OR granted_by=$1)
   AND NOT EXISTS(SELECT FROM staff_assignment WHERE assigned_by=$1) AS safe`,[id]);
  return r.safe;
}
export async function associate(tx,data,actor,ref,confirmed){
  const view=await compare(tx,data);
  const row=view.rows.find(r=>r.ref===ref),source=view.plan.records.find(r=>r.ref===ref);
  ensure(row?.associate&&confirmed===row.target&&await independent(tx,row.target));
  await tx.query(`INSERT INTO transfer.identity_map(source,domain,source_key,target_key,source_version,target_version,source_core,release,batch)
    VALUES($1,'account',$2,$3,$4,$5,$6,$7,$8)`,[data.source,row.id,row.target,source.sourceVersion,view.before.versions.get(row.target),"association",data.commit,data.batch]);
  await event(tx,actor,"associate",data,{record:ref,credentialsReplaced:false});
}
export async function launch(lab,data,actor,proof){
  const id=randomUUID();
  await lab.backup();
  await transaction(lab,true,async tx=>{
    const view=await compare(tx,data);
    ensure(view.stamp===proof.stamp);
    const chosen=selection(view,proof.refs);
    await tx.query(`INSERT INTO transfer.job(id,actor,batch,state,stage,total,deferred,conflicts,reason)
      VALUES($1,$2,$3,'running','Checking selection',$4,$5,$6,$7)`,
      [id,actor,data.batch,chosen.length,view.rows.length-chosen.length,view.conflict,proof.reason]);
    await tx.query("INSERT INTO transfer.progress(id) VALUES ($1)",[id]);
    await event(tx,actor,"start",data,{job:id,eligible:view.rows.filter(r=>r.eligible).length,selected:chosen.length,conflicts:view.conflict});
  });
  const work=async()=>{
    try{
      await transaction(lab,true,async tx=>{
        const view=await compare(tx,data);
        ensure(view.stamp===proof.stamp);
        const picks=selection(view,proof.refs);
        const changed=[],adds=[];
        for(const pick of picks){
          const r=view.plan.records.find(r=>r.ref===pick.ref);
          if(r.state==="ready"){
            await accountModule.insert(tx,r);adds.push(r);
          }else{
            ensure(await independent(tx,r.id));
            const old=view.before.users.find(u=>u.id===r.id);
            changed.push({id:r.id,name:old.display,updated:old.updated,prior:view.before.maps.get(r.id)});
            await tx.query('UPDATE "user" SET name=$2,"updatedAt"=now() WHERE id=$1',[r.id,r.user.name]);
          }
          if(picks.length<=20)await delay(200);
          const progress=await lab.target.query("UPDATE transfer.progress SET done=done+1 WHERE id=$1 AND EXISTS(SELECT FROM transfer.job WHERE id=$1 AND NOT stop)",[id]);
          ensure(progress.rowCount);
        }
        const baseline={...view.before,versions:new Map(view.before.versions)};
        for(const c of changed)baseline.versions.delete(c.id);
        const now=await accountModule.reconcile(tx,{records:adds},baseline);
        const result=[];
        for(const pick of picks){
          const r=view.plan.records.find(r=>r.ref===pick.ref);
          const edit=changed.find(c=>c.id===r.id);
          if(edit){
            ensure(now.users.find(u=>u.id===r.id).display===r.user.name);
            await tx.query("DELETE FROM transfer.identity_map WHERE domain='account' AND source_key=$1",[r.id]);
          }
          const version=now.versions.get(r.id);
          await record(tx,data,accountModule,r,version);
          result.push({id:r.id,after:version,edit});
        }
        const done=await tx.query(`UPDATE transfer.job SET state='pending',stage='Verification pending',result=$2,finished=clock_timestamp()
          WHERE id=$1 AND NOT stop`,[id,JSON.stringify(result)]);
        ensure(done.rowCount);
        await event(tx,actor,"import",data,{id,imported:adds.length,updated:changed.length,failed:0});
      });
    }catch{
      await transaction(lab,true,async tx=>{
        await tx.query("UPDATE transfer.job SET state='failed',stage='Stopped safely. Review and test again.',finished=clock_timestamp() WHERE id=$1 AND state='running'",[id]);
        await event(tx,actor,"interrupted",data,{id,committed:0},false);
      });
    }
  };
  return {id,work};
}

export async function finish(tx,actor,data,id,action){
  const {rows:[job]}=await tx.query("SELECT * FROM transfer.job WHERE id=$1 AND batch=$2 FOR UPDATE",[id,data.batch]);
  ensure(job&&["pending","verified"].includes(job.state));
  const now=await current(tx);
  for(const item of job.result){
    const map=now.maps.get(item.id);
    if(item.after!==now.versions.get(item.id)||map?.batch!==data.batch||map.target_version!==item.after||
      !await independent(tx,item.id))return false;
  }
  if(action==="reviewRollback")return true;
  if(action==="rollback"){
    for(const item of job.result){
      await tx.query("DELETE FROM transfer.identity_map WHERE domain='account' AND source_key=$1",[item.id]);
      if(item.edit){
        const {name,updated,prior}=item.edit;
        await tx.query('UPDATE "user" SET name=$1,"updatedAt"=$2 WHERE id=$3',[name,updated,item.id]);
        await tx.query("INSERT INTO transfer.identity_map SELECT * FROM jsonb_populate_record(NULL::transfer.identity_map,$1)",[prior]);
      }else{
        await tx.query("DELETE FROM transfer.account_history WHERE user_id=$1",[item.id]);
        await tx.query('DELETE FROM "user" WHERE id=$1',[item.id]);
      }
    }
  }
  const state=action==="rollback"?"rolled back":"verified";
  await tx.query("UPDATE transfer.job SET state=$2,stage=$2 WHERE id=$1",[id,state]);
  await event(tx,actor,action,data,{id,records:job.total,state});
  return true;
}
