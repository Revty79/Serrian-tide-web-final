import {isolated,sparePort} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {bootstrap,limits} from "../src/server/authority.ts";
import {chromium,firefox,webkit} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import sharp from "sharp";
import {mkdir} from "node:fs/promises";
import {review} from "./review.mjs";

const out="artifacts/phase1/";
const sizes=[[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,800]];
await mkdir(out,{recursive:true});
let stage="isolated setup";
const step=s=>{stage=s;console.log("Checking",s);};
const errors=[];
const fresh=()=>randomBytes(24).toString("base64url");
const username="QA_Western_Warden";
const other="QA_This_is_a_long_user_name_01";
const current=fresh(),next=fresh();

async function exercise({pool,env,restart}){
  const tx=await pool.connect();
  try{await migration(tx,true);}finally{tx.release();}
  const port=await sparePort(),origin="http://127.0.0.1:"+port;
  let server;
  const browser=await chromium.launch({args:["--disable-gpu"]});
  async function start(){
    server=spawn(process.execPath,[createRequire(import.meta.url).resolve("next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{
      windowsHide:true,stdio:"ignore",env:{...process.env,...env,NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1"}});
    for(let i=0;i<60;i++){
      if(await globalThis.fetch(origin).then(r=>r.ok).catch(()=>false))return;
      await delay(200);
    }
    throw Error();
  }
  async function stop(){
    if(server&&server.exitCode===null&&!server.signalCode){const wait=once(server,"exit");server.kill();await wait;}
  }
  try{
    await start();
    const context=()=>browser.newContext({baseURL:origin,hasTouch:true,viewport:{width:1366,height:768}});
    const owner=await context(),player=await context(),second=await context();
    const post=async(ctx,path,data)=>ctx.request.post(origin+path,{headers:{origin},data});
    const api=async(ctx,data)=>post(ctx,"/api/manage",data);
    const sign=async(ctx,data)=> (await (await post(ctx,"/api/account",data)).json()).status;
    const register=async(ctx,name,pw)=>{
      const email=name.toLowerCase()+(name===other?"verylongemailaddress".repeat(3):"")+"@example.invalid";
      assert.equal(await sign(ctx,{kind:"create",username:name,name:"Disposable QA",email,password:pw,confirmation:pw}),"authenticated");
      const {rows:[u]}=await pool.query('SELECT id FROM "user" WHERE username=$1',[name.toLowerCase()]);
      assert.ok(u);
      return u.id;
    };
    assert.equal((await api(second,{action:"profile"})).status(),401);
    const ownerID=await register(owner,username,current);
    const target=await register(player,other,current);
    const page=await owner.newPage();
    page.setDefaultTimeout(8000);
    page.on("console",msg=>{if(msg.type()==="error")errors.push("console:"+stage);});
    page.on("pageerror",()=>errors.push("runtime:"+stage));
    page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+":"+stage);});
    const btn=name=>page.getByRole("button",{name,exact:true});
    const field=name=>page.getByLabel(name,{exact:true});
    const click=async name=>btn(name).click();
    const go=async path=>{
      const response=await page.goto(path,{waitUntil:"networkidle"});
      assert.ok(response?.ok());
      assert.equal(page.url(),origin+path);
      await page.evaluate(()=>globalThis.document.fonts.ready);
    };
    const shot=async name=>{
      assert.equal(await page.locator('input[type="password"]').evaluateAll(nodes=>nodes.some(n=>n.value.length)),false);
      await page.screenshot({path:out+name+".png",fullPage:!await page.getByRole("dialog").count()});
    };
    const select=name=>page.getByRole("combobox",{name,exact:true});
    const saved=async label=>{
      const response=page.waitForResponse(r=>r.url()===origin+"/api/manage");
      await click(label);
      const body=await (await response).json();
      assert.equal(body.ok,true);
      await page.waitForLoadState("networkidle");
      return body;
    };
    const commit=async (label,caption)=>{
      const form=btn(label).locator("xpath=ancestor::form");
      await form.locator("input[name=reason]").fill("Review of development access");
      const body=await saved(label);
      assert.ok(body.preview);
      await page.getByRole("dialog").waitFor();
      if(caption)await shot(caption);
      if(caption==="confirm-storage"){
        await page.setViewportSize({width:360,height:800});
        const box=await page.getByRole("dialog").boundingBox();
        assert.ok(box&&box.x>=0&&box.y>=0&&box.width+box.x<=361&&box.height+box.y<=801);
        await shot("mobile-confirm");
        await page.setViewportSize({width:1366,height:768});
      }
      await saved("Confirm change");
      await page.getByRole("dialog").waitFor({state:"hidden"});
      await page.waitForTimeout(180);
    };
    async function tour(){
      await click("Take a Tour");
      const modal=page.getByRole("dialog");
      await modal.waitFor();
      let count=0;
      for(;;){
        assert.ok(++count<=14);
        const fits=await page.evaluate(()=>{
          const d=globalThis.document,p=d.querySelector("[data-guide-panel]"),r=p.getBoundingClientRect();
          const outline=p.previousElementSibling.getBoundingClientRect();
          return r.x>=0&&r.y>=0&&r.right<=globalThis.innerWidth+1&&r.bottom<=globalThis.innerHeight+1&&
            (r.left>=outline.right||r.right<=outline.left||r.top>=outline.bottom||r.bottom<=outline.top)&&!!d.activeElement.closest("dialog");
        });
        assert.ok(fits);
        if(count===2&&page.url().endsWith("/admin/users"))await page.screenshot({path:out+"user-tour-"+page.viewportSize().width+".png"});
        if(await btn("Finish").count()){await click("Finish");break;}
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(75);
      }
      await modal.waitFor({state:"hidden"});
      assert.ok(await btn("Take a Tour").evaluate(el=>el===globalThis.document.activeElement));
    }
    step("Administrator setup guidance, migration denial and deliberate owner request");
    await pool.query("INSERT INTO staff_assignment(user_id,role_id) SELECT $1,id FROM staff_role WHERE protected",[ownerID]);
    await go("/admin");
    assert.equal(await page.locator('a[href="/admin/migration"]').count(),0);
    assert.equal((await owner.request.get(origin+"/admin/migration")).status(),404);
    assert.equal((await post(owner,"/api/transfer",{action:"status"})).status(),403);
    await page.getByRole("link",{name:"Open Website Owner setup"}).click();
    await page.waitForURL(origin+"/account/settings#owner-setup");
    await field("Current password").waitFor();
    await shot("settings");
    await field("Current password").fill(current);
    const request=(await saved("Request local confirmation")).request;
    await bootstrap(pool,username,request);
    await assert.rejects(bootstrap(pool,username,request));
    assert.equal((await pool.query("SELECT user_id FROM website_owner")).rows[0].user_id,ownerID);
    assert.equal((await pool.query("SELECT FROM staff_assignment WHERE user_id=$1",[ownerID])).rowCount,1);
    await go("/account/settings");
    await page.getByRole("link",{name:"Open Migration Center"}).click();
    await page.waitForURL(origin+"/admin/migration");
    await page.getByRole("heading",{name:/Migration Center/i}).first().waitFor();
    await go("/admin");
    assert.equal(await page.locator('a[href="/account/settings#owner-setup"]').count(),0);
    await page.getByRole("link",{name:"MIGRATION CENTER",exact:true}).waitFor();
    step("profile edit, preview, replacement, removal and account isolation");
    await go("/account/profile");await tour();
    await field("Display name").fill("Western Warden");
    await field("Short biography").fill("A keeper of stories and maps.");
    const upload=async path=>{
      const bytes=await sharp(path).resize(200,200).png().toBuffer();
      await field("Profile image").setInputFiles({name:"art.png",mimeType:"image/png",buffer:bytes});
      await page.locator('img[src^="data:image/png"]').waitFor();await saved("Save profile");
      await page.locator('img[src^="data:image/webp"]').waitFor();
    };
    await upload("public/alchemy.png");await upload("public/nebula.png");
    await click("Remove image");await saved("Save profile");await page.reload();
    assert.equal(await btn("Remove image").count(),0);
    await upload("public/nebula.png");await go("/account/profile");await shot("profile");
    assert.equal((await api(player,{action:"profile",name:"Test",bio:"",avatar:"data:image/jpeg;base64,YWJj"})).status(),403);
    assert.ok(!(await (await player.request.get(origin+"/account/profile")).text()).includes("A keeper of stories"));
    step("membership, preferences and password reauthentication");
    await go("/account/membership");await tour();await shot("benefits");
    await go("/account/preferences");await tour();
    await field("Reduce motion").check();await field("Show tooltips on hover and focus").uncheck();
    await saved("Save preferences");await go("/account/preferences");await shot("preferences");
    await go("/dashboard");await btn("Reduced motion").waitFor();
    await page.getByRole("link",{name:"ADMIN",exact:true}).hover();
    await page.waitForTimeout(500);
    assert.equal(await page.getByRole("tooltip").count(),0);
    await go("/account/preferences");await field("Reduce motion").uncheck();
    await field("Show tooltips on hover and focus").check();
    await field("Reset tour invitations when I save").check();await saved("Save preferences");
    const login=(ctx,identifier,password)=>sign(ctx,{kind:"login",identifier,password,remember:true});
    assert.equal(await login(second,username,current),"authenticated");
    await go("/account/security");await shot("security");
    await btn("End other sessions").locator("xpath=ancestor::form").locator("input").fill(current);
    await saved("End other sessions");
    const blocked=async ctx=>assert.equal((await ctx.request.get(origin+"/dashboard",{maxRedirects:0})).status(),307);
    await blocked(second);
    assert.equal(await login(second,username,current),"authenticated");
    await go("/account/security");
    const security=btn("Change password").locator("xpath=ancestor::form");
    for(const [key,value] of [["current",current],["next",next],["confirmation",next]])await security.locator("input[name="+key+"]").fill(value);
    await saved("Change password");
    await blocked(second);
    assert.notEqual(await login(second,username,current),"authenticated");
    assert.equal(await login(second,username,next),"authenticated");
    step("staff-only destination and eight animation cycles");
    await go("/dashboard");await shot("staff-dashboard");
    await page.getByRole("link",{name:"ADMIN",exact:true}).click();
    await page.waitForURL(origin+"/admin");
    await page.waitForFunction(()=>globalThis.document.querySelectorAll("canvas[data-frame]").length===8);
    await page.setViewportSize({width:1600,height:1520});await page.mouse.move(0,0);
    await click("Dismiss tour invitation");
    await page.waitForTimeout(500);
    await shot("admin");
    await page.evaluate(()=>{
      globalThis.cycles=[];
      globalThis.document.querySelectorAll("canvas").forEach((c,i)=>{
        const frames=globalThis.cycles[i]=[];
        new globalThis.MutationObserver(()=>frames.push(Number(c.dataset.frame))).observe(c,{attributes:true,attributeFilter:["data-frame"]});
      });
    });
    await page.waitForTimeout(1300);
    for(const link of await page.locator("article a").all()){await link.hover();await page.waitForTimeout(170);}
    await page.mouse.move(0,0);await page.waitForTimeout(3500);
    assert.ok(await page.evaluate(()=>globalThis.cycles.every(a=>new Set(a).size===32&&a.at(-1)<8)));
    await tour();
    await page.setViewportSize({width:1366,height:768});
    const detail="/admin/users?user="+target;
    step("user search, membership and additional slots");
    await go("/admin/users");await tour();await shot("users");
    await btn("Help").focus();await page.keyboard.press("Tab");
    assert.ok(await btn("Help with Search").evaluate(el=>globalThis.document.activeElement===el));
    await page.getByRole("tooltip").waitFor();await shot("search-tip");
    await page.keyboard.press("Escape");await page.getByRole("tooltip").waitFor({state:"hidden"});
    await btn("Help with Search").tap();await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");await page.getByRole("dialog").waitFor({state:"hidden"});
    await page.locator("input[type=search]").fill("no matching account");
    await click("Search");await page.getByText(/No accounts matched/).waitFor();
    await page.locator("input[type=search]").fill(other);
    await click("Search");await page.getByRole("link",{name:"Inspect "+other}).click();
    await page.waitForURL(origin+detail);await page.waitForLoadState("networkidle");
    await shot("initial-detail");
    for(const [resource,quantity] of [["worlds","2"],["campaigns","3"],["storage","3"]]){
      await select("Hosting product").selectOption(resource);
      await field("Units").fill(quantity);
      await page.locator('input[name=until]').filter({visible:true}).last().fill("2038-01-02T12:30");
      await commit("Preview hosting term","confirm-"+resource);
    }
    assert.equal((await limits(pool,target)).worlds.total,2);
    assert.equal((await limits(pool,target)).campaigns.total,4);
    await go(detail);
    await select("New membership").selectOption("creator");
    await commit("Review membership","confirm");
    await go(detail);
    await page.getByText("Grant a dedicated World license",{exact:true}).click();
    await field("World edition reference").fill("QA-edition-01");
    await field("License reference").fill("QA-license-01");
    await commit("Preview license");
    assert.equal((await pool.query("SELECT FROM world_license WHERE user_id=$1 AND reversed_at IS NULL",[target])).rowCount,1);
    await go(detail);
    await page.getByText("Additional administrative grant",{exact:true}).click();
    await select("Resource").selectOption("storage");await field("Quantity").fill("0.5");
    await commit("Preview allowance","manual");
    await go(detail);
    await page.getByText("Reverse grant",{exact:true}).click();await commit("Review reversal");
    const capacity=await limits(pool,target);
    assert.equal(capacity.worlds.total,5);assert.equal(capacity.campaigns.total,10);
    await go(detail);await shot("detail");
    await go("/admin/allowances?user="+target);await shot("allowance-detail");
    step("role editor and delegation");
    await go("/admin/roles");await tour();await click("Create role");
    await field("Role name").fill("Directory reader");
    await field("Description").fill("Review account names without private details.");
    await field("Open Admin").check();await field("Browse accounts").check();
    await field("Search permissions").fill("Browse");await field("Search permissions").clear();
    await shot("role-editor");await commit("Save role");await go("/admin/roles");await shot("roles");
    await go(detail);await select("Assign role").selectOption({label:"Directory reader"});
    await commit("Review assignment");
    assert.equal((await player.request.get(origin+"/admin/users")).status(),200);
    assert.equal((await player.request.get(origin+"/admin/activity")).status(),404);
    const list=(await (await post(player,"/api/browse",{area:"users"})).json()).accounts;
    assert.ok(list.every(a=>!a.email&&!a.plan&&!a.roles));
    const deny={action:"membership.set",plan:"ascendant",target:ownerID,reason:"Denied fixture"};
    assert.equal((await api(player,deny)).status(),403);
    assert.equal((await api(player,{...deny,action:"role.save",name:"Escalation",permissions:["admin.enter"]})).status(),403);
    await go(detail);await page.getByText("Remove Directory reader").click();await commit("Review removal");
    assert.equal((await player.request.get(origin+"/admin")).status(),404);
    step("suspension, restoration and forced logout");
    await go(detail);await select("New account status").selectOption("suspended");await commit("Review status");
    await blocked(player);assert.notEqual(await login(player,other,current),"authenticated");
    await go(detail);await select("New account status").selectOption("active");await commit("Review status");
    assert.equal(await login(player,other,current),"authenticated");
    const customer=await player.newPage();
    await customer.goto("/account/membership",{waitUntil:"networkidle"});
    await customer.getByText("40 GB",{exact:true}).waitFor({timeout:4500});
    await customer.screenshot({path:out+"creator-hosting.png",fullPage:true});
    await customer.close();
    step("definition impact, availability, audit and totals");
    await go("/admin/memberships");await tour();await shot("plans");await click("Edit G.O.D.");
    await field("Active Campaigns").fill("4");await commit("Preview impact","impact");
    assert.equal((await pool.query("SELECT campaigns FROM membership_plan WHERE id='god'")).rows[0].campaigns,4);
    await go("/admin/memberships");await page.getByText("Edit hosting rate").first().click();
    await field("Monthly rate (USD)").first().fill("3.01");
    await commit("Preview rate","rate-impact");
    assert.equal((await pool.query("SELECT monthly_cents FROM hosting_product WHERE resource='campaigns'")).rows[0].monthly_cents,301);
    await go("/admin/allowances");await shot("allowances");await tour();
    await go("/admin/activity");await shot("activity");await tour();
    await select("Activity").selectOption("user.status");await click("Search");
    await page.getByText(/2 results/).waitFor();
    await go("/admin/overview");await shot("overview");await tour();
    for(const [label,n] of [["Registered accounts",2],["Active Admin access",1],["Additional World slots",2],["Additional Campaign slots",3]]){
      const metric=page.locator(".tile").filter({hasText:label});
      assert.equal(await metric.locator("p").textContent(),String(n));
    }
    step("Administrator delegates a custom role but cannot grant Administrator");
    const third=await context(),thirdId=await register(third,"QA_Campaign_Reader",fresh());
    await go(detail);await select("Assign role").selectOption({label:"Administrator"});
    await commit("Review assignment");
    const staff=await player.newPage();
    staff.setDefaultTimeout(8000);
    await staff.goto(origin+"/admin/roles",{waitUntil:"networkidle"});
    assert.equal(await staff.getByRole("button",{name:"Create role"}).count(),0);
    await staff.getByRole("link",{name:"User Management",exact:true}).click();
    await staff.getByRole("link",{name:"Inspect QA_Campaign_Reader"}).click();
    const picker=staff.getByRole("combobox",{name:"Assign role",exact:true});
    await picker.waitFor();
    assert.deepEqual(await picker.locator("option").allTextContents(),["Choose a role","Directory reader"]);
    await picker.selectOption({label:"Directory reader"});
    const assignment=staff.getByRole("button",{name:"Review assignment"});
    await assignment.locator("xpath=ancestor::form").locator("input[name=reason]").fill("Delegate directory review");
    await staff.locator("section").filter({has:staff.locator("#assignments")}).screenshot({path:out+"assign-role.png"});
    await assignment.click();await staff.getByRole("button",{name:"Confirm change"}).click();
    await staff.getByText(/No other roles are available/).waitFor();
    await staff.locator("section").filter({has:staff.locator("#assignments")}).screenshot({path:out+"assigned-role.png"});
    assert.equal((await third.request.get(origin+"/admin/users")).status(),200);
    const protectedRole=(await pool.query("SELECT id FROM staff_role WHERE protected")).rows[0].id;
    assert.equal((await api(player,{action:"role.assign",role:protectedRole,target:thirdId,reason:"Denied fixture"})).status(),403);
    await staff.close();
    step("responsive inspection and keyboard tours");
    for(const area of ["account/profile","account/settings","account/security","account/membership","account/preferences","admin","admin/users","admin/roles","admin/memberships","admin/allowances","admin/activity","admin/overview",detail.slice(1)]){
      const label=area.includes("?")?"account-detail":area.replace("/","-");
      stage="responsive "+label;
      await go("/"+area);
      if(label==="admin-roles")await click("Create role");
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});await page.waitForTimeout(70);
        const fits=await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1&&
          ![...globalThis.document.querySelectorAll("button,h1,h2,.tile,.panel")].some(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+2));
        if(!fits)throw Error("overflow "+width);
        if(width===360){
          await shot(label+"-mobile");
          if(label==="account-detail"||label==="admin-roles"){
            const heading=page.getByRole("heading",{name:label==="admin-roles"?"Create custom role":"Administrative roles",exact:true});
            await heading.evaluate(n=>n.scrollIntoView({block:"start"}));
            await page.screenshot({path:out+label+"-controls-mobile.png"});
          }
        }
      }
      await tour();
      if(["account-profile","admin-roles","account-detail","admin"].includes(label)){
        const result=await new AxeBuilder({page}).analyze();
        if(result.violations.length)throw Error("axe "+result.violations.map(v=>v.id).join(","));
      }
    }
    step("Firefox and WebKit staff and profile smoke tests");
    for(const engine of [firefox,webkit]){
      const extra=await engine.launch();
      try{
        const ctx=await extra.newContext({baseURL:origin,viewport:{width:390,height:844},reducedMotion:"reduce",storageState:await player.storageState()});
        const sheet=await ctx.newPage();
        sheet.setDefaultTimeout(10000);
        sheet.on("pageerror",()=>errors.push("runtime:"+engine.name()));
        for(const path of ["/account/membership","/admin","/admin/users"]){
          await sheet.goto(origin+path,{waitUntil:"networkidle"});
          assert.equal(sheet.url(),origin+path);
          if(path==="/admin")await sheet.getByRole("button",{name:"Reduced motion",exact:true}).waitFor();
          assert.ok(await sheet.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1));
        }
      }finally{await extra.close();}
    }
    step("application and database restart");
    await stop();pool=await restart();await start();
    await go("/account/profile");assert.equal(await field("Display name").inputValue(),"Western Warden");
    assert.equal(await page.getByRole("textbox",{name:"Short biography",exact:true}).inputValue(),"A keeper of stories and maps.");
    await page.locator('img[src^="data:image/webp"]').waitFor();
    await go("/account/preferences");assert.ok(await field("Show tooltips on hover and focus").isChecked());
    await go("/admin/overview");assert.equal((await limits(pool,target)).worlds.total,5);
    assert.equal((await pool.query("SELECT plan FROM effective_membership WHERE user_id=$1",[target])).rows[0].plan,"creator");
    await click("Logout");await page.waitForURL(origin+"/");
    await blocked(owner);
    if(errors.length)throw Error("events "+errors.join(","));
    await review(out);
    console.log("PASS account, security, ownership, administration, authorization, all eight responsive sizes, tours, animations and restarts");
  }finally{await stop();await browser.close();}
}
try{await isolated(exercise);}
catch(e){
  console.error("FAILED",stage,e.name,e.stack?.match(/(?:phase1|cluster)\.mjs:\d+/g));
  if(/^(overflow |axe |events )/.test(e.message))console.error(e.message.slice(0,240));
  process.exitCode=1;
}
