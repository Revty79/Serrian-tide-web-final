import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {Buffer} from "node:buffer";
import assert from "node:assert/strict";
import console from "node:console";
import {browserCheck} from "./browser.mjs";
import {center} from "./center.mjs";
import {execute,accountModule} from "./framework.mjs";

export async function exerciseCenter(lab,fx,data,receipt){
  await lab.target.query("UPDATE member_profile SET hints=true WHERE user_id=$1",[fx.existing]);
  const ctl=await center(lab,receipt,data);
  await lab.target.query("INSERT INTO staff_assignment(user_id,role_id) SELECT $1,id FROM staff_role WHERE protected",[fx.dest.SAMENAME.id]);
  try{
    await browserCheck(lab,fx,async({page,profile,origin,out})=>{
      const dir=join(profile,".serrian-tide-web-final");
      await mkdir(dir,{recursive:true});
      await writeFile(join(dir,"transfer-worker.json"),JSON.stringify(ctl.control.config),{flag:"wx"});
      const p=await page();
      const errors=[];
      p.on("pageerror",()=>errors.push("runtime"));p.setDefaultTimeout(20000);
      const btn=name=>p.getByRole("button",{name,exact:true});
      const click=async name=>btn(name).click({timeout:12000});
      const text=msg=>p.getByText(msg).first().waitFor({timeout:13000});
      const call=async label=>{
        const r=p.waitForResponse(r=>r.url()===origin+"/api/transfer"&&r.request().method()==="POST"&&
          r.request().postDataJSON().action!=="status",{timeout:30000});
        await click(label);
        const answer=await (await r).json();
        console.log("Checked",label,answer.denied?"declined":answer.unsafe?"unsafe":answer.jobs?.[0]?.state??"ready");
        if(!answer.online||answer.reauth)throw Error("Request unavailable");
        await p.waitForTimeout(160);
        return answer;
      };
      const shot=async(name,fullPage=false)=>{
        assert.ok(!await p.locator('input[type=password]').count());
        await p.screenshot({path:out+name+".png",fullPage});
      };
      async function sign(tab,u){
        await tab.goto("/login");await tab.locator("#account-identifier").fill(u.username);
        await tab.locator("#account-password").fill(u.password);await tab.locator("#account-password").press("Enter");
        await tab.getByText("Welcome, "+u.username,{exact:true}).waitFor();
      }
      console.log("Checking private owner directory and denials");
      await sign(p,fx.dest.ProtectedTarget);
      await p.getByRole("link",{name:"ADMIN",exact:true}).click();
      await p.getByRole("link",{name:"MIGRATION CENTER"}).waitFor();
      await p.setViewportSize({width:1600,height:1450});
      await p.locator('[data-scene="office-migration"][data-frame]').waitFor();
      await shot("owner-directory",true);
      await p.getByRole("link",{name:"MIGRATION CENTER"}).click();
      await text("Select prepared package");
      await p.setViewportSize({width:1366,height:768});
      for(const user of [fx.dest.SAMENAME,fx.dest.DestinationOnly]){
        const tab=await page();await sign(tab,user);
        assert.equal((await tab.request.get(origin+"/admin/migration")).status(),404);
        assert.equal((await tab.request.post(origin+"/api/transfer",{headers:{origin},data:{action:"start"}})).status(),403);
        await tab.close();
      }
      console.log("Checking real encrypted reference channel and protected package pair");
      await call("Connect Source");await call("Inspect Source");
      const connection=await call("Compare Records");assert.ok(connection.rows.every(r=>!r.eligible));
      await shot("connection");
      await p.getByText("Choose encrypted files",{exact:true}).click();
      const input=p.locator('input[type=file]');
      await input.setInputFiles(["accounts","references"].map(n=>({name:n+".jwe",mimeType:"application/octet-stream",buffer:Buffer.from("invalid")})));
      assert.ok((await call("Use selected package")).denied);
      await input.setInputFiles(["accounts","references"].map(n=>join(lab.root,"export",n+".jwe")));
      assert.ok(!(await call("Use selected package")).denied);
      await p.getByText("Choose encrypted files",{exact:true}).click();
      await call("Inspect Source");await call("Compare Records");
      await p.evaluate(()=>globalThis.scrollTo(0,0));await shot("center");
      await btn("Help with Source").hover();await p.getByRole("tooltip").waitFor({timeout:6000});await p.keyboard.press("Escape");
      await click("Take a Tour");await p.getByRole("dialog").waitFor();
      await shot("center-tour");
      for(let n=0;n<10&&await btn("Next").count();n++)await click("Next");
      await click("Finish");
      await click("Review Conflicts");await p.getByLabel("Search records").fill("OldFormat");
      await click("Review OldFormat");await p.getByText("credential format",{exact:true}).first().waitFor();
      await shot("conflict");
      await p.getByLabel("Reason for this decision").fill("Hold for owner review");
      await call("Save decision");await p.getByLabel("Search records").clear();
      await p.getByLabel("Show records").selectOption("all");
      await click("Next page");await click("Previous page");
      await p.getByLabel("Sort by").selectOption("state");
      await p.getByLabel("Search records").fill("HarborFox");
      await p.getByRole("checkbox",{name:"HarborFox"}).check();
      assert.equal((await call("Review Changes")).selected.length,1);
      await p.getByLabel("Search records").clear();await click("Select all eligible");
      const before=await execute(lab,accountModule,data);
      async function start(n){
        const review=await call("Review Changes");assert.equal(review.selected.length,n);
        const dry=await call("Test Migration");assert.ok(dry.validated);
        await p.getByLabel("Reason for this decision").fill("Isolated rehearsal");
        await p.getByLabel("Type MIGRATE to confirm").fill("MIGRATE");
        await shot("confirmation");
        const result=await call("Start Migration");assert.ok(result.running);
      }
      console.log("Checking selection, interrupted transaction, retry and history");
      await start(6);await call("Stop migration");await text(/Stopped safely/);
      assert.equal((await execute(lab,accountModule,data)).before.users.length,before.before.users.length);
      await call("Compare Records");await click("New accounts only");await start(6);
      await p.reload();await text("Verify Results");
      await call("Verify Results");
      await shot("verified");
      const after=await call("Compare Records");assert.equal(after.rows.filter(r=>r.eligible).length,0);
      for(const [width,height] of [[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,800]]){
        await p.setViewportSize({width,height});
        assert.ok(await p.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1));
        if(width===360){await p.evaluate(()=>globalThis.scrollTo(0,0));await shot("center-mobile");}
      }
      await p.setViewportSize({width:1366,height:768});
      console.log("Checking eligible rollback and subsequent source and destination changes");
      await call("Review Rollback");await p.getByLabel("Type ROLL BACK to confirm").fill("ROLL BACK");
      await call("Confirm Rollback");
      assert.equal((await execute(lab,accountModule,data)).before.users.length,before.before.users.length);
      await call("Compare Records");await click("Select all eligible");await start(6);await text("Verify Results");await call("Verify Results");
      ctl.changes.set(fx.src.ChangedLater.id,{name:"Revised source label"});
      ctl.changes.set(fx.src.NoPicture.id,{name:"Edit on both sides"});
      await lab.target.query("UPDATE member_profile SET bio='Later activity' WHERE user_id=ANY($1)",[[fx.src.NoPicture.id,fx.src.CampaignHost.id]]);
      await call("Select prepared package");await call("Inspect Source");
      const compared=await call("Compare Records");
      for(const reason of ["source changed","destination changed","both changed"])assert.ok(compared.rows.some(r=>r.reasons.includes(reason)));
      await p.getByLabel("Show records").selectOption("changed");
      await p.locator("#compare").scrollIntoViewIfNeeded();await shot("incremental");
      assert.ok((await call("Review Rollback")).unsafe);
      await click("Eligible changes");await start(1);await text("Verify Results");await call("Verify Results");
      const transferred=await page();await sign(transferred,fx.src.HarborFox);await transferred.close();
      assert.equal(errors.length,0);
      assert.ok((await lab.target.query("SELECT count(*)::int AS n FROM admin_event WHERE action LIKE 'migration.%'")).rows[0].n>10);
      console.log("PASS owner workflow, recovery, history, incremental comparison, correction, login and guarded reversal");
    });
  }finally{await ctl.close();}
}
