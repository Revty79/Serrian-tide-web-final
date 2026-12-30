import {isolated} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {bootstrap,rights,principal,limits,withSlot} from "../src/server/authority.ts";
import {manage} from "../src/server/manage.ts";
import {authority,eligibleForReview} from "../src/features/members/ownership.ts";
import {capacity,can} from "../src/features/members/model.ts";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import console from "node:console";
import process from "node:process";

let stage="startup";
function pass(label){console.log("PASS",label);stage=label;}
try{
 await isolated(async({pool,restart})=>{
  const db=await pool.connect();
  try{await migration(db,true);}finally{db.release();}
  for(const name of ["owner","admin","player","god","creator","ascendant","disabled","suspended","expired","extra","limited"]){
    await pool.query(`INSERT INTO "user"(id,name,email,username,"displayUsername") VALUES ($1,$1,$1||'@example.invalid',$1,$1)`,[name]);
    await pool.query(`INSERT INTO session(id,"userId",token,"expiresAt","updatedAt") VALUES ($1,$1,$2,now()+interval '1 hour',now())`,[name,randomUUID()]);
  }
  const term=async id=>(await pool.query("SELECT * FROM effective_membership WHERE user_id=$1",[id])).rows[0];
  assert.equal((await term("player")).plan,"player");
  assert.equal((await rights(pool,"owner")).owner,false);
  const req=(await pool.query("INSERT INTO owner_request(user_id,session_id) VALUES ('owner','owner') RETURNING request_id")).rows[0].request_id;
  await assert.rejects(bootstrap(pool,"admin",req));
  await bootstrap(pool,"owner",req);
  await assert.rejects(bootstrap(pool,"owner",req));
  const act=async (input,id="owner")=>{
    const body={...input,reason:"Isolated acceptance fixture"};
    const {preview}=await manage(pool,id,id,false,body);
    return manage(pool,id,id,false,{...body,confirm:preview.stamp});
  };
  const role=(await pool.query("SELECT id FROM staff_role WHERE protected")).rows[0].id;
  await act({action:"role.assign",role,target:"admin"});
  await assert.rejects(act({action:"role.assign",role,target:"player"},"admin"));
  await assert.rejects(act({action:"user.status",target:"owner",status:"disabled"},"admin"));
  await assert.rejects(act({action:"membership.set",plan:"ascendant",target:"creator"},"admin"));
  pass("single owner, exact identity, protected admin, Ascendant and owner");
  for(const plan of ["god","creator","ascendant"])await act({action:"membership.set",target:plan,plan,source:"development"});
  assert.equal((await limits(pool,"god")).worlds.total,1);
  assert.equal((await limits(pool,"creator")).campaigns.total,7);
  assert.equal((await term("ascendant")).source,"lifetime");
  assert.equal((await limits(pool,"ascendant")).campaigns.unlimited,true);
  assert.equal(can(await rights(pool,"ascendant"),"admin.enter"),false);
  assert.equal((await pool.query("SELECT publishing FROM membership_plan WHERE id='creator'")).rows[0].publishing,true);
  assert.equal((await limits(pool,"player")).campaigns.total,1);
  assert.equal((await limits(pool,"player")).campaigns.used,null);
  const grant={action:"grant.add",target:"extra",reference:randomUUID(),resource:"worlds",source:"development",quantity:"2"};
  await assert.rejects(act(grant,"player"));
  await act(grant);
  await assert.rejects(act(grant));
  await act({...grant,resource:"campaigns",quantity:"3",reference:randomUUID()});
  for(const [plan,w,c] of [["player",2,4],["god",3,6],["creator",5,10],["player",2,4]]){
    await act({action:"membership.set",source:"development",target:"extra",plan});
    const current=await limits(pool,"extra");
    assert.deepEqual([current.worlds.total,current.campaigns.total],[w,c]);
  }
  await act({action:"membership.set",plan:"creator",source:"complimentary",target:"expired",until:new Date(Date.now()+60000).toISOString()});
  await act({action:"membership.cancel",target:"expired"});
  assert.equal((await term("expired")).cancel_at_end,true);
  await pool.query("UPDATE membership_term SET starts_at=now()-interval '2 days',ends_at=now()-interval '1 day' WHERE user_id='expired' AND plan='creator'");
  assert.equal((await term("expired")).plan,"player");
  await act({...grant,target:"expired",source:"complimentary",reference:randomUUID(),until:new Date(Date.now()+60000).toISOString()});
  assert.equal((await limits(pool,"expired")).worlds.temporary,2);
  const gid=(await pool.query("SELECT id FROM allowance_grant WHERE user_id='expired'")).rows[0].id;
  await act({action:"grant.reverse",target:"expired",grant:gid});
  assert.equal((await limits(pool,"expired")).worlds.total,0);
  assert.equal(capacity(1,0,0,2).over,true);
  pass("all four plans, 2/4 3/6 5/10 2/4, expiry, cancellation, temporary and permanent grants, duplicate rejection and reversal");
  const custom={action:"role.save",name:"QA limited",description:"Isolated role",permissions:["admin.enter","users.read"]};
  await act(custom);
  const limited=(await pool.query("SELECT id FROM staff_role WHERE name='QA limited'")).rows[0].id;
  await act({action:"role.assign",role:limited,target:"limited"});
  await assert.rejects(act({...custom,role:limited},"limited"));
  await assert.rejects(act({action:"role.assign",role,target:"limited"},"limited"));
  await assert.rejects(act(grant,"limited"));
  await act({action:"role.assign",role:limited,target:"admin"});
  await act({action:"role.remove",role,target:"admin"});
  assert.equal(can(await rights(pool,"admin"),"users.read"),true);
  assert.equal(can(await rights(pool,"admin"),"slots.manage"),false);
  await act({...custom,role:limited,retired:true});
  assert.equal(can(await rights(pool,"limited"),"admin.enter"),false);
  for(const status of ["suspended","disabled"]){
    await act({action:"user.status",target:status,status});
    assert.equal(await principal(pool,status,status,false),null);
    await assert.rejects(pool.query(`INSERT INTO session(id,"userId",token,"expiresAt","updatedAt") VALUES ($1,$1,$2,now()+interval '1 hour',now())`,[status,randomUUID()]));
  }
  pass("multiple roles, revocation, retirement, self-assignment denial and session invalidation");
  await pool.query("CREATE TABLE test_usage(id int GENERATED ALWAYS AS IDENTITY)");
  const use=()=>withSlot(pool,"player","campaigns",async tx=>(await tx.query("SELECT count(*)::int AS n FROM test_usage")).rows[0].n,tx=>tx.query("INSERT INTO test_usage DEFAULT VALUES"));
  const results=await Promise.allSettled(Array.from({length:8},use));
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  await act({action:"membership.set",target:"player",source:"development",plan:"creator"});
  await use();
  await act({action:"membership.set",target:"player",plan:"player"});
  await assert.rejects(use());
  assert.equal((await pool.query("SELECT * FROM test_usage")).rowCount,2);
  await act({action:"membership.set",target:"player",source:"development",plan:"god"});
  await use();
  const c={owner:"player",creator:"owner",actor:"creator",official:false,published:true,rights:new Set(["purchase.use"])};
  assert.equal(authority(c).use,true);assert.equal(authority(c).edit,false);
  assert.equal(authority({...c,actor:"player"}).host,true);
  assert.equal(eligibleForReview({...c,owner:"creator",rights:new Set(["redistribute"])},[c],true),false);
  pass("eight concurrent attempts for one slot, preserved test usage over limit, restored capacity and ownership policy");
  const next=await restart();
  assert.equal((await limits(next,"extra")).campaigns.total,4);
  assert.equal((await limits(next,"extra")).worlds.total,2);
  assert.ok((await next.query("SELECT FROM admin_event WHERE NOT success")).rowCount>=5);
  pass("database restart preserves entitlements and denied activity");
 });
}catch(e){console.error("FAILED after",stage,e.name,e.code??"",e.stack?.match(/[a-z]+\.(?:ts|mjs):\d+/g));process.exitCode=1;}
