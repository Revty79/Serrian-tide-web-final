import {isolated,sparePort} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {chromium} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import {mkdir} from "node:fs/promises";

export const sizes=[[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,800]];
export const btn=(p,name)=>p.getByRole("button",{name,exact:true}).first();
export const label=(p,name)=>p.getByRole("combobox",{name,exact:true}).or(p.getByLabel(name,{exact:true})).filter({visible:true}).first();
export const section=(p,name)=>p.locator("summary").filter({hasText:name}).first().click();
export async function run(area,fn){
  const out="artifacts/"+area+"/";
  await mkdir(out,{recursive:true});
  await isolated(async({pool,env})=>{
    const tx=await pool.connect();
    try{await migration(tx,true);}finally{tx.release();}
    const port=await sparePort(),origin="http://127.0.0.1:"+port;
    const browser=await chromium.launch({args:["--disable-gpu"]});
    let server,stage="setup";
    const errors=[];
    async function start(){
      if(server?.exitCode===null&&!server.signalCode){const ended=once(server,"exit");server.kill();await ended;}
      server=spawn(process.execPath,[createRequire(import.meta.url).resolve("next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(port)],{
        windowsHide:true,stdio:"ignore",env:{...process.env,...env,NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1"}});
      for(let i=0;i<130;i++){
        if(await globalThis.fetch(origin).then(r=>r.ok).catch(()=>false))return;
        await delay(120);
      }
      throw Error("Start");
    }
    const ctx=await browser.newContext({baseURL:origin,hasTouch:true,viewport:{width:1366,height:768},recordVideo:{dir:out,size:{width:1092,height:614}}});
    const p=await ctx.newPage();
    p.setDefaultTimeout(8500);
    const post=(path,data)=>p.request.post(origin+path,{headers:{origin},data});
    const check=s=>{stage=s;console.log("Checking",s);};
    p.on("pageerror",e=>errors.push("runtime "+stage+" "+e.name));
    p.on("console",e=>{if(e.type()==="error"&&!/Failed to load resource.*(401|403)|ERR_(FAILED|INTERNET_DISCONNECTED)/.test(e.text()))errors.push(stage+" "+e.text().slice(0,80).replace(/https?:.*/,""));});
    const shot=async(name,fullPage=false)=>{await p.screenshot({path:out+name+".png",fullPage});};
    const scan=async name=>{
      const issues=(await new AxeBuilder({page:p}).analyze()).violations.filter(v=>["critical","serious"].includes(v.impact));
      for(const v of issues)console.log("axe",name,v.id,JSON.stringify(v.nodes[0].target).slice(0,120));
      assert.equal(issues.length,0);
    };
    const responsive=async name=>{
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});await p.waitForTimeout(240);
        assert.ok(await p.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth+1),"overflow "+name+width);
        await shot(name+"-"+width,true);
      }
      await p.setViewportSize({width:1366,height:768});
    };
    const tour=async()=>{
      await btn(p,"Take a Tour").click();
      const guide=p.getByRole("dialog");await guide.waitFor();
      for(let i=0;i<20;i++){
        const box=await guide.locator("[data-guide-panel]").boundingBox();
        assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=p.viewportSize().width+1&&box.y+box.height<=p.viewportSize().height+1);
        if(await btn(guide,"Finish").count()){await btn(guide,"Finish").click();await guide.waitFor({state:"hidden"});return;}
        await btn(guide,"Next").click();
      }
      throw Error("Tour");
    };
    try{
      await start();
      const password=randomBytes(24).toString("base64url");
      const response=await post("/api/account",{kind:"create",username:"Juniper",name:"Juniper",email:"juniper@example.invalid",password,confirmation:password});
      assert.equal((await response.json()).status,"authenticated");
      const uid=(await pool.query('SELECT id FROM "user" WHERE username=$1',["juniper"])).rows[0].id;
      p.on("dialog",dialog=>dialog.accept());
      await fn({pool,uid,p,post,shot,scan,responsive,tour,start,check});
      assert.deepEqual(errors,[]);
      console.log("PASS",area,"browser walkthrough and console");
    }catch(e){
      await shot("interrupted").catch(()=>{});
      console.log("Failed",stage,e.name,e.stack?.match(/\w+\.mjs:\d+/g),errors.slice(0,5));
      if(e.name==="TimeoutError"||e.name==="AssertionError")console.log(e.message.slice(0,210));
      process.exitCode=1;
    }finally{
      await ctx.close();
      await p.video()?.saveAs(out+"walkthrough.webm");
      await browser.close();
      if(server?.exitCode===null&&!server.signalCode){const ended=once(server,"exit");server.kill();await ended;}
    }
  });
}
