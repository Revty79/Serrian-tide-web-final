import {communityGallery} from "./community-gallery.mjs";
import {URL} from "node:url";
import {isolated,sparePort} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {bootstrap} from "../src/server/authority.ts";
import {chromium,firefox,webkit} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {randomUUID,randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import {mkdir} from "node:fs/promises";

const out="artifacts/commons/";
await mkdir(out,{recursive:true});
const sizes=[[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,800]];
let stage="setup";
const check=s=>{stage=s;console.log("Checking",s);};
const btn=(p,name)=>p.getByRole("button",{name,exact:true});
const shot=(p,name,fullPage=false)=>p.screenshot({path:out+name+".png",fullPage});
const text=(p,t)=>p.getByText(t,{exact:true}).first().waitFor();
const wait=async f=>{for(let i=0;i<80;i++){if(await f())return;await delay(100);}throw Error("Timed out");};
const chat=p=>p.getByLabel("Write a message",{exact:true});
const enter=async(p,body)=>{await chat(p).fill(body);await chat(p).press("Enter");await text(p,body);};
const join=async p=>{await p.goto("/commons");await text(p,"Live");};
const menu=async(p,body,name)=>{
  const line=p.locator(".chat-line").filter({has:p.locator(".message-text").filter({hasText:body})}).last();
  await line.locator("summary").click();await btn(line,name).click();
};
const live=p=>text(p,"Live");
const errors=[];
let interrupted=false;
function observe(p){
  p.setDefaultTimeout(8000);
  p.on("pageerror",e=>errors.push("runtime "+stage+" "+e.name));
  p.on("console",e=>{
    if(e.type()==="error"&&!interrupted&&!/Failed to load resource.*(401|403)|ERR_(FAILED|INTERNET_DISCONNECTED)/.test(e.text()))
      errors.push("console "+stage+" "+e.text().slice(0,58).replace(/https?:.*/,""));
  });
}
async function tour(p,name){
  await btn(p,"Take a Tour").click();
  const guide=p.getByRole("dialog");
  await guide.waitFor();
  for(let i=0;i<15;i++){
    if(i===1)await shot(p,name);
    const box=await guide.locator("[data-guide-panel]").boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=p.viewportSize().width+1&&box.y+box.height<=p.viewportSize().height+1);
    if(await btn(guide,"Finish").count()){await btn(guide,"Finish").click();return;}
    await btn(guide,"Next").click();
  }
  throw Error("Tour");
}
async function exercise({pool,env}){
  const tx=await pool.connect();
  try{await migration(tx,true);}finally{tx.release();}
  const port=await sparePort(),origin="http://127.0.0.1:"+port;
  const browser=await chromium.launch({args:["--disable-gpu"]});
  const server=spawn(process.execPath,[createRequire(import.meta.url).resolve("next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{
    windowsHide:true,stdio:"ignore",env:{...process.env,...env,NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1"}});
  try{
    await wait(()=>globalThis.fetch(origin).then(r=>r.ok).catch(()=>false));
    const post=(p,data,path="/api/community")=>p.request.post(origin+path,{headers:{origin},data});
    const act=async(p,action,extra={})=>{
      const res=await post(p,{action,...extra});
      assert.equal(res.status(),200);
      return res.json();
    };
    const deny=async(p,action,extra={})=>assert.equal((await post(p,{action,...extra})).status(),403);
    const profile=async name=>{
      const ctx=await browser.newContext({baseURL:origin,hasTouch:true,viewport:{width:1366,height:768}});
      const p=await ctx.newPage();observe(p);
      const password=randomBytes(24).toString("base64url");
      const reply=await post(p,{kind:"create",username:name,name,email:name+"@example.invalid",password,confirmation:password},"/api/account");
      assert.equal((await reply.json()).status,"authenticated");
      return p;
    };
    const [a,b,c,o]=await Promise.all(["Juniper","Kestrel","Lark","Steward"].map(profile));
    const uid=async name=>(await pool.query('SELECT id FROM "user" WHERE "displayUsername"=$1',[name])).rows[0].id;
    const request=(await pool.query(`INSERT INTO owner_request(user_id,session_id) SELECT "userId",id FROM session WHERE "userId"=$1 RETURNING request_id`,[await uid("Steward")])).rows[0].request_id;
    await bootstrap(pool,"Steward",request);
    const manage=async data=>{
      const input={...data,reason:"Community permission exercise"};
      const {preview}=await (await post(o,input,"/api/manage")).json();
      assert.ok(preview);
      assert.ok((await (await post(o,{...input,confirm:preview.stamp},"/api/manage")).json()).ok);
    };
    const general=(await act(a,"snapshot")).room.id;
    const room=p=>p.locator("button.room");
    await pool.query(`INSERT INTO community_message(room,author,request,body,created)
      SELECT $1,$2,gen_random_uuid(),'Archive sample '||n,now()-interval '3 days'+n*interval '1 hour' FROM generate_series(1,41) n`,[general,await uid("Lark")]);
    check("four simultaneous accounts, first invitation and guided tour");
    await Promise.all([join(a),join(b),join(c),join(o)]);
    await shot(a,"welcome");
    await tour(a,"guide");
    for(const p of [b,c,o])await btn(p,"Dismiss tour invitation").click();
    await wait(async()=>Number((await pool.query("SELECT count(*) FROM community_presence")).rows[0].count)===4);
    await a.reload();await live(a);assert.equal(await btn(a,"Dismiss tour invitation").count(),0);
    check("history, search, switching and draft retention");
    await btn(a,"Load older messages").click();await text(a,"Archive sample 1");
    await btn(a,"Jump to latest").click();await text(a,"Archive sample 41");
    await a.getByLabel("Search conversation").fill("sample 10");await btn(a,"Search").click();
    await text(a,"Archive sample 10");await btn(a,"Jump to latest").click();
    await chat(a).fill("A saved draft");
    await room(a).filter({hasText:"Game Discussions"}).click();await text(a,"Game Discussions");
    await wait(async()=>await chat(a).inputValue()==="");
    await room(a).filter({hasText:"General"}).click();await wait(async()=>await chat(a).inputValue()==="A saved draft");
    await room(b).filter({hasText:"World Building"}).click();await text(b,"World Building");
    check("live delivery, unread and editing");
    const greeting="Anyone up for a one-shot this weekend? 🎲";
    await enter(a,greeting);
    await text(c,greeting);
    await room(b).filter({hasText:"General"}).locator("b").waitFor();
    await room(b).filter({hasText:"General"}).click();await text(b,greeting);
    await menu(b,greeting,"Reply");await enter(b,"I can play Saturday!");
    await a.locator(".quote").last().waitFor();
    await menu(a,greeting,"Edit");
    const updated="Anyone up for a one-shot this Saturday? 🎲";
    await a.getByLabel("Message text").fill(updated);await btn(a,"Edit message").click();
    await text(b,updated);await b.getByText(/UTC · edited/).first().waitFor();
    await enter(a,"Remove this");await menu(a,"Remove this","Remove");await btn(a,"Remove message").click();await text(b,"Message removed");
    await chat(b).fill("Let's meet by the hearth.");await chat(b).press("Shift+Enter");await chat(b).pressSequentially("Bring your dice.");await chat(b).press("Enter");
    await a.getByText(/Bring your dice/).waitFor();
    check("response loss, idempotent retry, offline recovery");
    interrupted=true;
    let dropped=false;
    await a.route("**/api/community",async route=>{
      if(!dropped&&route.request().postDataJSON().action==="send"){
        const response=await route.fetch();assert.ok(response.ok());dropped=true;return route.abort();
      }
      await route.continue();
    });
    await chat(a).fill("I’ll bring the map.");await chat(a).press("Enter");
    await btn(a,"Retry").click();await text(a,"Sent");await a.unroute("**/api/community");
    assert.equal((await pool.query("SELECT FROM community_message WHERE body='I’ll bring the map.'")).rowCount,1);
    await b.context().setOffline(true);await text(b,"Reconnecting");
    await enter(c,"I can bring two more players.");
    await b.context().setOffline(false);await live(b);await text(b,"I can bring two more players.");
    assert.equal(await b.getByText("I can bring two more players.",{exact:true}).count(),1);
    interrupted=false;
    check("friend requests and simultaneous tabs");
    const member=(p,name)=>p.locator("button.member").filter({hasText:name}).first();
    await member(a,"Kestrel").click();await btn(a,"Add friend").click();
    await deny(a,"request",{username:"Kestrel"});
    await b.getByRole("button",{name:/^Friends/}).click();await member(b,"Juniper").click();
    await shot(b,"request");await btn(b,"Accept").click();
    await member(a,"Kestrel").filter({hasText:"Online"}).waitFor();
    const extra=await a.context().newPage();observe(extra);await join(extra);
    await wait(async()=>(await pool.query("SELECT FROM community_presence WHERE member=$1",[await uid("Juniper")])).rowCount===2);
    await extra.close();
    await wait(async()=>(await pool.query("SELECT FROM community_presence WHERE member=$1",[await uid("Juniper")])).rowCount===1);
    await member(b,"Juniper").filter({hasText:"Online"}).waitFor();
    await btn(a,"Privacy").click();
    const available=async value=>{
      await a.locator('[name="availability"]').selectOption(value);await btn(a,"Save privacy").click();
      await member(b,"Juniper").filter({hasText:value==="Invisible"?"Offline":value}).waitFor();
    };
    await available("Away");await available("Invisible");await shot(a,"privacy");await available("Online");
    check("direct conversation confinement, refresh, DMs and reports");
    await btn(a,"Members").click();await member(a,"Kestrel").click();await btn(a,"Message").click();
    await btn(a,"Mute").waitFor();await enter(a,"Private sample");
    await room(b).filter({hasText:"Juniper"}).locator("b").waitFor();
    await room(b).filter({hasText:"Juniper"}).click();await text(b,"Private sample");
    await enter(b,"A private reply");await text(a,"A private reply");
    await b.reload();await live(b);await text(b,"Private sample");
    const direct=new URL(b.url()).searchParams.get("room");
    for(const p of [o,c]){
      const data=await act(p,"snapshot",{room:direct});
      assert.ok(!data.room&&!data.messages.length&&!JSON.stringify(data).includes("Private sample"));
      await deny(p,"send",{room:direct,body:"Cannot post",request:randomUUID()});
    }
    await btn(b,"Mute").click();await btn(b,"Unmute").waitFor();await btn(b,"Hide").click();
    await room(b).filter({hasText:"Juniper"}).waitFor({state:"hidden"});
    await enter(a,"Reported excerpt");await room(b).filter({hasText:"Juniper"}).click();await text(b,"Reported excerpt");await shot(b,"direct");
    await menu(b,"Reported excerpt","Report");await b.getByLabel("Reason",{exact:true}).fill("Only this line is relevant");
    await btn(b,"Submit report").click();await b.getByText(/Report sent for review/).waitFor();
    check("blocking, public separation and unblocking");
    await btn(b,"@Juniper").click();await btn(b,"Block").click();await b.getByText(/Member blocked/).waitFor();
    await deny(a,"direct",{username:"Kestrel"});await deny(a,"request",{username:"Kestrel"});
    await room(b).filter({hasText:"General"}).click();await text(b,"General");
    assert.equal(await b.getByText(updated,{exact:true}).count(),0);
    await btn(b,"Privacy").click();await btn(b,"Unblock @Juniper").click();await text(b,updated);
    await room(a).filter({hasText:"General"}).click();await text(a,updated);
    check("staff directory, access control, decision history and reporting");
    await o.goto("/admin");await o.getByRole("link",{name:"Community Management"}).click();await live(o);
    await text(o,"Reported excerpt");
    assert.ok(!(await o.locator("body").innerText()).includes("Private sample"));
    await shot(o,"staff",true);await tour(o,"staff-guide");
    const confirm=async(label,reason)=>{
      const form=o.locator("form").filter({has:btn(o,label)}).first();
      await form.locator("input[name=reason]").fill(reason);
      await btn(form,label).click();await btn(o,"Confirm · "+label).click();
    };
    await confirm("Close report","Case reviewed without disclosure");
    await text(o,"No open reports.");
    await btn(o,"Add room").click();
    await o.getByLabel("Room name").fill("Weekend table");
    await o.getByLabel("Description",{exact:true}).fill("Talk about the next gathering.");
    await o.getByLabel("Display order").fill("15");
    await confirm("Create room","New room exercise");await room(a).filter({hasText:"Weekend table"}).waitFor();
    await btn(o,"Edit Weekend table").click();
    await o.getByLabel("Posting permissions").selectOption("Moderators");
    await o.getByLabel("Room name").fill("Saturday table");
    await o.getByLabel("Archive as read-only").check();
    await confirm("Save room","Limit and archive this room");
    await room(a).filter({hasText:"Saturday table"}).click();await text(a,"Archived · Read only");
    const stable=new URL(a.url()).searchParams.get("room");
    await btn(o,"Edit Saturday table").click();await o.getByLabel("Archive as read-only").uncheck();
    await confirm("Save room","Reopen for moderators");
    await text(a,"Posting is limited to moderators.");
    await deny(a,"send",{room:stable,request:randomUUID(),body:"Not permitted"});
    const rooms=(await act(a,"snapshot")).rooms;assert.equal(rooms[1].id,stable);
    await o.getByRole("link",{name:"Post in Announcements"}).click();await live(o);
    await enter(o,"New tables are open.");
    await room(b).filter({hasText:"Announcements"}).click();await text(b,"New tables are open.");
    assert.equal(await chat(b).count(),0);
    await room(a).filter({hasText:"General"}).click();await text(a,"General");
    await room(b).filter({hasText:"General"}).click();await text(b,"General");
    await enter(a,"A public report sample");await text(b,"A public report sample");
    await menu(b,"A public report sample","Report");
    await b.getByLabel("Reason",{exact:true}).fill("Please check this post");await btn(b,"Submit report").click();
    await o.goto("/admin/community");await live(o);await text(o,"A public report sample");
    await confirm("Remove public message","Unwanted public message");
    await wait(async()=>!await a.getByText("A public report sample",{exact:true}).count());
    await o.getByLabel("Exact username").fill("Juniper");
    await confirm("Restrict communication","Pause communication for review");
    await a.getByText(/Muted until/).first().waitFor();await shot(a,"muted");
    await deny(a,"send",{room:general,request:randomUUID(),body:"Denied"});
    await confirm("Restore access","Review complete");await chat(a).waitFor();
    await text(o,"Review complete");
    check("delegation, live revocation and owner protection");
    const grants=["admin.enter","community.moderate","community.restrict"];
    await manage({action:"role.save",name:"Room steward",description:"Limited public moderation",permissions:grants});
    const role=(await pool.query("SELECT id FROM staff_role WHERE name='Room steward'")).rows[0].id;
    const target=await uid("Lark");
    await manage({action:"role.assign",target,role});
    await c.getByRole("link",{name:"Manage",exact:true}).waitFor();
    await c.goto("/admin");assert.equal(await c.locator("article").count(),1);
    await c.getByRole("link",{name:"Community Management"}).click();await live(c);
    assert.equal((await c.request.get(origin+"/admin/users")).status(),404);
    assert.equal((await c.request.get(origin+"/admin/migration")).status(),404);
    await deny(c,"restrict",{username:"Steward",duration:"15",reason:"Protected"});
    await deny(c,"room",{title:"Denied",description:"",posting:"Members",position:"99",archived:false,reason:"No grant"});
    assert.equal((await act(c,"office")).reports.length,0);
    await shot(c,"delegated");await tour(c,"delegated-guide");
    await manage({action:"role.remove",target,role});
    await c.waitForURL(origin+"/dashboard");
    await deny(c,"office");await deny(c,"restrict",{username:"Juniper",duration:"15",reason:"Revoked"});
    await join(c);await manage({action:"user.status",target,status:"suspended"});
    await c.waitForURL(/\/login/);assert.equal((await post(c,{action:"snapshot"})).status(),401);
    assert.ok((await pool.query("SELECT FROM admin_event WHERE action='community.restore' AND success")).rowCount);
    assert.ok(!(await pool.query("SELECT FROM admin_event e WHERE e::text LIKE '%Reported excerpt%'")).rowCount);
    await a.getByRole("button",{name:/^Notices/}).first().click();
    await a.locator(".notice-item").first().waitFor();await shot(a,"notices");
    await btn(a,"Mark all as read").click();
    await btn(a,"Notices").waitFor();
    await btn(a,"Pause animation").click();
    const frozen=await a.locator("canvas").getAttribute("data-frame");
    await delay(500);assert.equal(await a.locator("canvas").getAttribute("data-frame"),frozen);
    await btn(a,"Resume animation").click();
    check("eight responsive sizes, accessibility, motion and keyboard");
    await btn(a,"Members").click();
    if(await btn(a,"Dismiss feedback").count())await btn(a,"Dismiss feedback").click();
    for(const [width,height] of sizes){
      await a.setViewportSize({width,height});
      if(width<1088)await btn(a,"Chat").click();
      await delay(180);
      const ok=await a.evaluate(()=>{
        const d=globalThis.document,t=d.querySelector("#composer"),box=t.getBoundingClientRect();
        const messages=d.querySelector(".messages");
        return messages.scrollHeight-messages.scrollTop-messages.clientHeight<=2&&d.documentElement.scrollWidth<=globalThis.innerWidth&&box.height>0&&box.bottom<=globalThis.innerHeight+1&&
          ![...d.querySelectorAll(".commons button,.commons a,.chat-line p")].some(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2);
      });
      if(!ok)throw Error("overflow "+width);
      await shot(a,"commons-"+width);
      if([1366,360].includes(width)){
        const result=await new AxeBuilder({page:a}).analyze();
        if(result.violations.length)throw Error("axe "+result.violations.map(v=>v.id+" "+v.nodes[0].target).join(", "));
      }
    }
    await a.getByRole("button",{name:/^Rooms/}).first().tap();await shot(a,"mobile-rooms");
    await a.getByRole("button",{name:/^People/}).first().tap();await shot(a,"mobile-people");
    await btn(a,"Privacy").tap();await shot(a,"mobile-privacy");
    await btn(a,"Chat").tap();await tour(a,"mobile-guide");
    await btn(a,"Help with Message actions").tap();await a.getByRole("dialog").waitFor();await a.keyboard.press("Escape");
    await a.setViewportSize({width:1366,height:768});await a.emulateMedia({reducedMotion:"reduce"});
    await a.locator("canvas[data-frame='0']").waitFor();await delay(550);assert.equal(await a.locator("canvas").getAttribute("data-frame"),"0");
    check("second browser engines");
    for(const engine of [firefox,webkit]){
      const other=await engine.launch();
      try{
        const ctx=await other.newContext({storageState:await b.context().storageState(),baseURL:origin,viewport:{width:1280,height:720}});
        const peer=await ctx.newPage();observe(peer);await join(peer);await text(peer,updated);
        const sample="A new hello from "+engine.name();await enter(peer,sample);await text(a,sample);
      }finally{await other.close();}
    }
    if(errors.length){console.log(errors.slice(0,5));throw Error("Events");}
    await communityGallery(out);
    console.log("PASS multiplayer, authorization, staff actions, live recovery, responsive UI, tours, browsers and console");
  }finally{
    await browser.close();
    if(server.exitCode===null&&!server.signalCode){const ended=once(server,"exit");server.kill();await ended;}
  }
}
try{await isolated(exercise);}
catch(e){console.error("FAILED",stage,e.name,e.stack?.match(/(?:commons|cluster)\.mjs:\d+/g));if(/^axe |^overflow /.test(e.message))console.error(e.message.slice(0,320));process.exitCode=1;}
