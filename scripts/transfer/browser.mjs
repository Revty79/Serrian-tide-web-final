import {URL} from "node:url";
import {chromium} from "@playwright/test";
import {fork} from "node:child_process";
import {once} from "node:events";
import {join,resolve} from "node:path";
import {cp,mkdir,readFile,readdir,writeFile,mkdtemp,rm} from "node:fs/promises";
import {setTimeout as wait} from "node:timers/promises";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import {sparePort} from "../../tests/cluster.mjs";
import {destination,random} from "./lab.mjs";

export async function browserCheck(lab,fx,scenario){
  await lab.verify();
  await mkdir("artifacts/phase1m",{recursive:true});
  const site=await mkdtemp(resolve("artifacts/phase1m/app-"));
  const profile=join(lab.root,"profile"),port=await sparePort();
  const out="artifacts/phase1m/";
  const origin="http://127.0.0.1:"+port;
  await mkdir(profile);await mkdir(out,{recursive:true});
  for(const part of ["src","public","next.config.ts","tsconfig.json","package.json","package-lock.json"]){
    await cp(part,join(site,part),{recursive:true});
  }
  // Keep the installed application guard intact. The test copy requires the
  // rehearsal database and role instead, and refuses every other identity.
  const guard=join(site,"src/server/database.ts");
  const original=await readFile(guard,"utf8");
  const scoped=original.replace('const database = "serrian_tide_dev_rebuild";','const database = "'+destination+'";')
    .replace('const user = "serrian_tide_app";','const user = "'+lab.writer+'";');
  assert.ok(scoped.includes(destination)&&scoped.includes(lab.writer)&&!scoped.includes("serrian_tide_dev_rebuild"));
  await writeFile(guard,scoped);
  const appEnv={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:lab.root,TMP:lab.root,HOME:profile,USERPROFILE:profile,
    NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1",SERRIAN_TEST_DIR:site,SERRIAN_ENV:"local-development",PORT:String(port),
    AUTH_LOCAL_INBOX:"true",AUTH_HTTPS:"false",AUTH_REQUIRE_VERIFICATION:"false",BETTER_AUTH_SECRET:random(),
    DATABASE_URL:"postgresql://"+lab.writer+":"+lab.password+"@127.0.0.1:"+lab.port+"/"+destination};
  let server,browser;
  async function stop(){
    if(server&&server.exitCode===null&&!server.signalCode){
      const ended=once(server,"exit");server.kill();await ended;
    }
  }
  async function start(){
    await lab.verify();
    server=fork(new URL("./web.mjs",import.meta.url),[],{cwd:site,env:appEnv,execArgv:[],stdio:["ignore","ignore","pipe","ipc"],windowsHide:true});
    server.stderr.on("data",data=>{
      const t=data.toString();
      const kind=t.match(/Module not found|Can't resolve|Invalid|SyntaxError|Error: [a-zA-Z ]{3,65}|Module parse failed|Cannot find module|ENOENT|TypeError|ReferenceError|WebpackError|Build Error/);
      if(kind?.[0]==="Module not found")console.log(t.match(/resolve [\x27"]([A-Za-z0-9.@/_-]+)[\x27"]/g));if(kind)console.log("Dev diagnostic",kind[0],t.match(/(?:[a-z_-]+\.)+(?:ts|tsx|js|mjs|woff2)/ig)?.slice(0,4));
    });
    let ready=false;
    server.on("message",m=>{if(m==="ready")ready=true;});
    for(let n=0;n<400&&!ready&&server.exitCode===null;n++)await wait(200);
    if(!ready)throw Error("Isolated app unavailable");
  }

  try{
    await start();
    browser=await chromium.launch({args:["--disable-gpu"]});
    const page=async()=>{const p=await browser.newPage({baseURL:origin,viewport:{width:1280,height:800}});
      p.setDefaultTimeout(45000);p.on("pageerror",()=>{failed=true;});return p;};
    let failed=false;
    async function sign(p,u,id=u.username,pw=u.password){
      const resp=await p.goto("/login").catch(()=>p.goto("/login"));if(resp.status()!==200){console.log("login HTTP",resp.status());throw Error();}
      await p.locator("#account-identifier").fill(id);
      await p.locator("#account-password").fill(pw);await p.locator("#account-password").press("Enter");
      await p.getByText("Welcome, "+u.username,{exact:true}).waitFor();
      assert.equal(await p.getByRole("link",{name:"ADMIN",exact:true}).count(),0);
      assert.equal((await p.request.get(origin+"/admin")).status(),404);
    }
    async function logout(p){
      await p.getByRole("button",{name:"Logout",exact:true}).click();
      await p.waitForURL(origin+"/");
      await blocked(p);
    }
    async function blocked(p){
      assert.equal((await p.request.get(origin+"/dashboard",{maxRedirects:0})).status(),307);
    }
    if(scenario){
      return await scenario({page,profile,origin,out});
    }
    const u=fx.src.HarborFox;
    console.log("Browser checking source username, profile, isolation and free membership");
    const a=await page();
    await sign(a,u);
    await a.getByRole("link",{name:"My Account"}).click();
    const display=a.getByRole("textbox",{name:"Display name",exact:true});
    await display.waitFor();assert.ok(await display.inputValue()===u.name);
    assert.equal(await a.getByText("@"+u.username,{exact:true}).count(),1);
    await a.screenshot({path:out+"synthetic-profile.png"});
    await a.goto("/account/membership");
    await a.getByRole("heading",{name:"Player",level:2,exact:true}).waitFor();
    await a.screenshot({path:out+"synthetic-player.png"});
    await logout(a);await sign(a,u,u.email);await logout(a);
    for(const test of [fx.src.LegacyAdmin,fx.src.CampaignHost,fx.src.ManyRoles,fx.src.NoPicture,fx.src.ChangedLater,fx.dest.DestinationOnly]){
      await sign(a,test);
      await a.goto("/account/profile?user="+u.id);
      assert.ok(await display.inputValue()===test.name);
      await logout(a);
    }
    console.log("Browser checking restart, local recovery, password change and session revocation");
    await a.close();await stop();await start();
    const b=await page(),other=await page();await sign(b,u);await sign(other,u);
    const recovery=await page();
    await recovery.goto("/login?tab=recover");
    await recovery.locator("#account-email").fill(u.email);await recovery.locator("#account-email").press("Enter");
    await recovery.getByRole("heading",{name:"Check your email"}).waitFor();
    const inbox=join(profile,".serrian-tide-web-final","inbox");
    const files=await readdir(inbox);
    assert.equal(files.length,1);
    const html=await readFile(join(inbox,files[0]),"utf8");
    const link=html.match(/href="([^"]+)"/)?.[1];
    assert.ok(link?.startsWith(origin+"/login?tab=recover#reset="));
    const reset=random(),next=random();
    await recovery.goto(link);
    await recovery.locator("#account-password").fill(reset);
    await recovery.locator("#account-confirmation").fill(reset);await recovery.locator("#account-confirmation").press("Enter");
    await recovery.getByRole("heading",{name:"Password reset",exact:true}).waitFor();
    await blocked(b);await blocked(other);
    await sign(b,u,u.email,reset);await sign(other,u,u.username,reset);
    await b.waitForLoadState("networkidle");
    await b.goto("/account/security").catch(()=>b.goto("/account/security"));
    const form=b.getByRole("button",{name:"Change password",exact:true}).locator("xpath=ancestor::form");
    for(const [k,v] of [["current",reset],["next",next],["confirmation",next]])await form.locator("input[name="+k+"]").fill(v);
    await form.getByRole("button",{name:"Change password",exact:true}).click();
    await b.getByText(/Password changed/).waitFor();await blocked(other);
    await logout(b);await sign(b,u,u.username,next);await logout(b);
    assert.equal(failed,false);
    console.log("PASS browser migration, six imported identities, destination-only login, restart, isolated recovery and session revocation");
  }finally{
    await browser?.close();await stop();
    if(site.startsWith(resolve("artifacts/phase1m/app-")))await rm(site,{recursive:true,maxRetries:5});
  }
}
