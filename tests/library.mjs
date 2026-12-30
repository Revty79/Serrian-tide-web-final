import {isolated} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {bootstrap,principal} from "../src/server/authority.ts";
import {library,lookup,catalog} from "../src/server/library.ts";
import {keyOf} from "../src/features/library/model.ts";
import {skillOptions} from "../src/features/library/definitions.ts";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import console from "node:console";

export async function setup(pool){
  const tx=await pool.connect();
  try{await migration(tx,true);}finally{tx.release();}
  for(const name of ["owner","river","sun","moon"]){
    await pool.query(`INSERT INTO "user"(id,name,email,username,"displayUsername") VALUES ($1,$1,$1||'@example.invalid',$1,$1)`,[name]);
    await pool.query(`INSERT INTO session(id,"userId",token,"expiresAt","updatedAt") VALUES ($1,$1,$2,now()+interval '1 hour',now())`,[name,randomUUID()]);
  }
  await bootstrap(pool,"owner",(await pool.query("INSERT INTO owner_request(user_id,session_id) VALUES('owner','owner') RETURNING request_id")).rows[0].request_id);
}
export function helpers(pool){
  const act=(id,action,data)=>library(pool,id,id,false,{action,request:randomUUID(),...data});
  const save=async(kind,name,body={},extra={},user="river")=>(await act(user,"save",{kind,name,body,...extra})).details.entry;
  return {act,save};
}
export async function exercise({pool,restart}){
  await setup(pool);
  const {act,save}=helpers(pool);
  const skill=(name,body={},extra={})=>save("skills",name,{primary:"STR",tier:"1",...body},extra);
  const root=await skill("Family"),branch=await skill("Branch",{parent:keyOf(root)}),sibling=await skill("Branch",{parent:keyOf(root)});
  assert.notEqual(branch.id,sibling.id);
  let child=branch;
  for(let n=0;n<9;n++)child=await skill("Depth "+n,{parent:keyOf(child)});
  const actor=await principal(pool,"river","river",false);
  const visible=await catalog(pool,actor);
  assert.equal(skillOptions(visible).find(x=>x.id===child.id).canonicalPath.rootToEndpoint.length,11);
  await assert.rejects(skill("Cycle",{parent:keyOf(child)},{id:root.id,rev:1}),/cycle/);
  await assert.rejects(skill("Bad",{tier:"0"}),/Tier/);
  await assert.rejects(skill("Missing",{parent:"777@1"}));
  assert.equal((await save("skills","Gift",{tier:"2"})).body.classification,"special ability");
  const request=randomUUID();
  const [one,two]=await Promise.all([skill("Retry",{},{request}),skill("Retry",{},{request})]);
  assert.equal(one.id,two.id);
  await assert.rejects(skill("Changed",{},{request}));
  await assert.rejects(act("owner","inspect",one));
  await assert.rejects(act("moon","inspect",one));
  await assert.rejects(skill("Official",{},{official:true}));
  const official=await save("skills","Official",{},{official:true},"owner");
  assert.equal((await act("sun","inspect",official)).details.entry.edit,false);
  await assert.rejects(skill("Official change",{},{id:official.id,rev:1}));
  const grant=mode=>act("river","grant",{id:one.id,rev:1,username:"sun",mode});
  await grant("view");
  assert.equal((await act("sun","inspect",one)).details.entry.use,false);
  const edit=()=>save("skills","Editor",{},{id:one.id,rev:1},"sun");
  await assert.rejects(edit());
  await grant("edit");
  const edits=await Promise.allSettled([edit(),edit()]);
  assert.equal(edits.filter(e=>e.status==="fulfilled").length,1);
  await act("river","grant",{id:one.id,rev:2,username:"sun",mode:"revoke"});
  await assert.rejects(act("sun","inspect",one));
  const closed=await act("river","archive",root);
  assert.ok(closed.details.usage.some(x=>x.includes("Branch")));
  await assert.rejects(skill("Bad",{parent:keyOf(root)}),/archived/);
  await act("river","restore",closed.details.entry);
  await assert.rejects(pool.query("UPDATE library_revision SET name='tamper'"));
  console.log("PASS Player paths, siblings, cycles, classification, retry, stale edits, private, official, view, edit, revoke, archive and retention");
  pool=await restart();
  assert.equal((await lookup(pool,actor,branch,["skills"],"use")).body.parent,keyOf(root));
  console.log("PASS independent revision consumer after PostgreSQL restart");
}
await isolated(exercise);
