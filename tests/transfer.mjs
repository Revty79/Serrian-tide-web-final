import {register,mapping} from "../src/features/transfer/content.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {ordered} from "../scripts/transfer/framework.mjs";
import {classify,digest} from "../scripts/transfer/plan.mjs";
import {checkSchema,grants} from "../scripts/transfer/extract.mjs";
import {referenceSource} from "../scripts/transfer/link.mjs";
import {modules,operations,permitted} from "../src/features/transfer/catalog.ts";
import catalog from "../scripts/transfer/source.json" with {type:"json"};
const stamp=new Date().toISOString();
function example(){
  const dates={created_at:stamp,updated_at:stamp};
  return {format:1,zone:"UTC",source:"serrian-tide-website",batch:"test",tag:catalog.tag,history:catalog.history,commit:catalog.commit,
    users:[{id:"u",username:"abc",display_username:"Abc",name:"Example",email:"abc@example.invalid",email_verified:false,image:null,...dates}],
    accounts:[{id:"provider",user_id:"u",provider_id:"credential",issuer:"local:credential",account_id:"u",
      password:randomBytes(16).toString("hex")+":"+randomBytes(64).toString("hex"),...dates}],
    roles:[{user_id:"u",role:"admin",created_at:stamp}],preferences:[],links:[]};
}
const empty=()=>({users:[],accounts:[],versions:new Map(),maps:new Map(),protected:new Set()});
test("dependency ordering, future modules unavailable and all eight scopes owner-only",()=>{
  const sorted=ordered(modules);assert.equal(sorted[0].id,"account");
  assert.equal(sorted.filter(m=>m.ready).length,1);
  assert.throws(()=>ordered([{id:"a",depends:["b"]}]));
  assert.throws(()=>ordered([{id:"a",depends:["a"]}]));
  const scopes=new Set(["view",...Object.values(operations)]);assert.equal(scopes.size,8);
  for(const key of scopes){assert.ok(permitted(true,key));assert.ok(!permitted(false,key));}
});
test("source drift, missing identity fields, grants with no recovery or token reads",()=>{
  const rows=Object.entries(catalog.tables).flatMap(([name,t])=>Object.entries(t.signatures).map(([field,type])=>({name,field,type:type==="timestamp"?"timestamp without time zone":type==="serial"?"integer":type})));
  assert.ok(checkSchema(rows,true).length>4);
  assert.throws(()=>checkSchema(rows.filter(r=>r.name!=="account"),true));
  assert.throws(()=>checkSchema([...rows,{name:"user",field:"banned",type:"boolean"}],true));
  assert.doesNotMatch(grants(),/user_password_recovery_code|token|public\."session"|public\."verification"|SELECT \*/i);
});
test("identity and provider collisions never overwrite a credential or infer authority",()=>{
  const d=example(),dest=empty();
  const r=classify(d,dest).records[0];
  assert.equal(r.state,"ready");assert.equal(r.proposed,"player");assert.ok(r.reviewAuthority);
  dest.users.push({username:"ABC",email:"ABC@example.invalid"});
  assert.deepEqual(classify(d,dest).records[0].reasons,["username","email"]);
  dest.accounts.push({provider_id:"credential",account_id:"u"});
  assert.ok(classify(d,dest).records[0].reasons.includes("provider key"));
  d.accounts[0].password=null;
  assert.equal(classify(d,empty()).records[0].state,"incompatible");
  d.accounts=[];assert.equal(classify(d,empty()).records[0].state,"missing");
});
test("missing, archived, one-sided and two-sided changes hold for review",()=>{
  const d=example(),dest=empty(),r=classify(d,dest).records[0];
  dest.maps.set("u",{source_version:r.sourceVersion,target_key:"u",target_version:"A"});
  dest.versions.set("u","A");
  const state=()=>classify(d,dest).records[0];
  assert.equal(state().state,"unchanged");
  dest.versions.set("u","B");assert.ok(state().reasons.includes("destination changed"));
  d.users[0].name="New";assert.ok(state().reasons.includes("both changed"));
  dest.versions.set("u","A");assert.ok(state().reasons.includes("source changed"));
  d.users[0].restriction="archived";assert.ok(state().reasons.includes("archived source"));
  d.users=[];assert.deepEqual(classify(d,dest).missing,["u"]);
});
test("authenticated inspection never provides credentials or accepts arbitrary operations",async()=>{
  const d=example(),source=await referenceSource(d);
  try{
    const result=await source.call({operation:"inspect"});
    assert.ok(!JSON.stringify(result).includes(d.accounts[0].password));
    assert.equal(digest(d.users)===digest(result.users),false);
    await assert.rejects(source.call({operation:"inspect",table:"account"}));
    await assert.rejects(source.call({operation:"write"}));
  }finally{source.close();}
});
test("content readiness preserves stable keys and holds unresolved parents without import",()=>{
  for(const [table] of Object.values(register).flat()){
    const key=catalog.tables[table].pk.map(k=>"test-"+k);
    const input={table,key,revision:"a",creator:"u",dependencies:["parent"]};
    const known=new Map([["u","member"]]);
    const first=mapping(input,known);
    assert.deepEqual(first.missing,["parent"]);assert.equal(first.enabled,false);
    known.set("parent","target");known.set(first.identity,"stable");
    const again=mapping({...input,revision:"b"},known);
    assert.equal(again.identity,first.identity);assert.equal(again.destination,"stable");assert.equal(again.version,"b");
    assert.equal(again.owner,"member");assert.deepEqual(again.missing,[]);assert.equal(again.enabled,false);
  }
});
