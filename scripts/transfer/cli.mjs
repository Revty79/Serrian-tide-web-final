import {lab,source} from "./lab.mjs";
import {fixtures,anomalies} from "./fixtures.mjs";
import {accountModule,execute,initialize,fullState,ordered,transaction,unresolved} from "./framework.mjs";
import {extract,grants} from "./extract.mjs";
import {keys,receive,savePackage,saveReview} from "./package.mjs";
import {manifest,summary} from "./plan.mjs";
import {center} from "./center.mjs";
import {exerciseCenter} from "./center-test.mjs";
import {browserCheck} from "./browser.mjs";
import catalog from "./source.json" with {type:"json"};
import {modules} from "../../src/features/transfer/catalog.ts";
import {mkdir,writeFile,unlink} from "node:fs/promises";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";

const [mode,arg]=process.argv.slice(2);
const modes=["inspect","schema","dry-run","conflicts","plan","rehearse","validate","reconcile","retry","rollback","verify","test-center","center"];
let stage="initializing";
function step(name){stage=name;console.log(name);}
async function run(l){
  step("Creating isolated source and target fixtures");
  const fx=await fixtures(l,resolve(arg??"D:/serrian-tide-website"));
  await initialize(l);
  ordered(modules);
  const reader=await l.inspect.connect();
  let sourceData;
  try{
    sourceData=await extract(reader,{database:source,role:l.reader,zone:"UTC",commit:catalog.commit,synthetic:true});
  }finally{reader.release();}
  console.log("Verified synthetic source",sourceData.tag,sourceData.users.length,"accounts and",sourceData.links.length,"references");
  anomalies(sourceData,fx);
  step("Verifying protected selective export");
  const pin=await keys(l.root);
  const receipt=await savePackage(l.root,sourceData,pin);
  await assert.rejects(receive(l.root,"wrong"));
  const data=await receive(l.root,receipt);
  if(mode==="test-center")return exerciseCenter(l,fx,data,receipt);
  if(mode==="center"){
    const ctl=await center(l,receipt,data);
    const dir=join(homedir(),".serrian-tide-web-final");
    const file=join(dir,"transfer-worker.json");
    await mkdir(dir,{recursive:true,mode:0o700});
    try{
      await writeFile(file,JSON.stringify(ctl.control.config),{flag:"wx",mode:0o600});
      try{
        step("Isolated synthetic rehearsal ready. Open Admin, Migration Center and select the prepared package. Ctrl+C ends this temporary lab.");
        await once(process,"SIGINT");
      }finally{await unlink(file);}
    }finally{await ctl.close();}
    return;
  }
  if(["inspect","schema"].includes(mode))return;
  const before=await fullState(l.target);
  step("Dry run and conflict reconciliation");
  const check=await execute(l,accountModule,data);
  const totals=summary(check.plan,data);
  console.log(totals);
  assert.ok(totals.eligible===6&&totals.source===21&&totals.unresolved===15&&totals.orphanRecords===2);
  assert.equal(Object.values(totals.outcomes).reduce((a,b)=>a+b,0),data.users.length);
  if(["conflicts","plan","verify"].includes(mode))for(const r of check.plan.records)console.log(r.ref,r.state,r.reasons.join(", ")||"Eligible for Player",r.reviewAuthority?"Historical role review":"");
  assert.deepEqual(before,await fullState(l.target));
  if(["dry-run","conflicts","plan"].includes(mode))return;
  await l.backup();
  step("Testing atomic failure recovery");
  await assert.rejects(execute(l,accountModule,data,{write:true,interrupt:true}),/Simulated interruption/);
  assert.ok(JSON.stringify(before)===JSON.stringify(await fullState(l.target)));
  step("Importing selected identities");
  const first=await execute(l,accountModule,data,{write:true});
  assert.equal(first.added,6);
  const after=await fullState(l.target);
  for(const table of ["staff_assignment","website_owner","membership_plan","hosting_product","world_license","hosting_term","allowance_grant","session","verification"]){
    assert.ok(after[table][1]===before[table][1]);
  }
  const again=await execute(l,accountModule,data,{write:true});
  assert.equal(again.added,0);
  assert.equal(again.before.maps.size,6);
  assert.equal(summary(again.plan,data).previous,6);
  assert.ok(JSON.stringify(after)===JSON.stringify(await fullState(l.target)));
  const missing=await transaction(l,false,tx=>unresolved(tx,[{domain:"account",id:fx.src.HarborFox.id},{domain:"account",id:"orphan"}]));
  assert.equal(missing.length,1);
  await saveReview(l.root,receipt,manifest(data,first.plan,again.before.maps));
  if(mode==="verify"){
    const folder=join(homedir(),".serrian-tide-web-final","rehearsals",data.batch);
    await mkdir(folder,{recursive:true,mode:0o700});
    await keys(folder);
    await saveReview(folder,receipt,manifest(data,first.plan,again.before.maps));
    console.log("Protected synthetic mapping saved under the private profile's rehearsals folder",data.batch);
  }
  console.log("PASS imported 6, retained 4 destination identities, 15 held, 6 unchanged on retry, no duplicate grants, missing dependency reported");
  if(mode==="verify")await browserCheck(l,fx);
  step("Restoring pre-import archive into a new database");
  const restored=await l.rollback();
  assert.ok(JSON.stringify(before)===JSON.stringify(await fullState(restored)));
  console.log("PASS full table and sequence reconciliation after isolated restore");
}
try{
  if(mode==="keys")console.log("Receiver public fingerprint",await keys(arg));
  else if(mode==="grants")console.log(grants());
  else if(mode==="export"){const {ownerExport}=await import("./owner-export.mjs");await ownerExport(arg);}
  else if(modes.includes(mode))await lab(run);
  else throw Error();
}catch(e){
  console.error("FAILED",stage,e.name,/^[A-Z0-9_]+$/.test(e.code)?e.code:"",e.stack?.match(/[a-z-]+\.mjs:\d+/g)?.slice(0,6));
  process.exitCode=1;
}
