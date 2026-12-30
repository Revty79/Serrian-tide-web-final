import { chromium, firefox, webkit } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomBytes } from "node:crypto";
import console from "node:console";
import process from "node:process";
import { readFile } from "node:fs/promises";
import { removeFixtures } from "./fixtures.mjs";
import { directory } from "../src/features/directory/destinations.ts";

const { hostname, port } = JSON.parse(await readFile(".next/dev/lock", "utf8"));
if (hostname !== "127.0.0.1" || !Number.isInteger(port)) throw new Error("Run npm run dev first");
const origin = "http://" + hostname + ":" + port;
const sizes = [[1920,1080],[1600,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844],[360,800]];
const out = "artifacts/phase1/";
const profiles = [];
const failures = [];
const engines = { chromium, firefox, webkit };
let stage;
function check(value, message) {
  if (!value) throw new Error(message);
}
async function register(context) {
  const username = "QA_" + randomBytes(7).toString("hex");
  profiles.push(username);
  const password = randomBytes(20).toString("base64url");
  const result = await context.request.post(origin + "/api/account", {
    headers: { origin }, data: { kind: "create", name: "Disposable QA", username, password, confirmation: password,
      email: username.toLowerCase()+"@example.invalid" },
  });
  check((await result.json()).status === "authenticated", "Account creation failed");
  return username;
}

async function verify(engine) {
  const browser = await engines[engine].launch(engine === "chromium" ? {args:["--disable-gpu"]} : {});
  try {
    const context = await browser.newContext({baseURL: origin, reducedMotion: "no-preference", hasTouch: true});
    const username = await register(context);
    const page = await context.newPage();
    page.setDefaultTimeout(6500);
    const assets = [];
    page.on("pageerror",()=>failures.push("runtime"));
    page.on("console",m=>{ if(m.type()==="error") failures.push("console"); });
    page.on("response",r=>{
      if (r.status()>=400) failures.push("HTTP " + r.status());
      if (r.url().endsWith(".webp")) assets.push(r.url());
    });
    const ready = () => page.waitForFunction(()=>globalThis.document.querySelectorAll("canvas[data-frame]").length===7);
    const button = name => page.getByRole("button", {name,exact:true});
    const shot = async name => {
      if (engine==="chromium") await page.screenshot({path:out + name + ".png"});
    };
    async function checkWindows() {
      await ready();
      await page.getByText("Welcome, " + username, {exact:true}).waitFor();
      check(await page.locator("canvas").evaluateAll(nodes =>
        nodes.every(node => node.width===176 && node.height===96)), "expected full environments");
      check(await page.getByText("Dev preview", {exact:true}).count()===0, "obsolete layout controls");
    }
    stage = "first invitation and Animated Windows";
    await page.goto("/dashboard"); await checkWindows();
    await page.evaluate(()=>globalThis.document.fonts.ready);
    const invitation = button("Dismiss tour invitation");
    await invitation.waitFor();
    await shot("invitation");
    const saved=page.waitForResponse(r=>r.url()===origin+"/api/manage");
    await invitation.click();
    check((await (await saved).json()).ok,"save tour invitation");
    stage = "saved compact preference cannot override Animated Windows";
    await page.evaluate(()=>globalThis.localStorage.setItem("serrian.dashboard.layout","A"));
    await page.reload(); await checkWindows();
    await invitation.waitFor({state:"hidden"});
    const before = assets.length;
    check(before===14,"unexpected initial asset request count " + before);
    for (const [width,height] of sizes) {
      stage = engine + " " + width + "x" + height;
      await page.setViewportSize({width,height});
      await page.evaluate(()=>globalThis.scrollTo(0,0));
      await page.waitForTimeout(100);
      const measurement = await page.evaluate(()=>{
        const d=globalThis.document;
        const cards=[...d.querySelectorAll("article")];
        const bounds=cards.map(el=>el.getBoundingClientRect());
        const last=bounds.filter(b=>b.top===bounds.at(-1).top);
        return {
          width:d.documentElement.scrollWidth,
          titles:cards.map(el=>el.querySelector("h2").innerText),
          badges:cards.every(el=>el.querySelector("button span")?.innerText===(el.id==="card-admin"?"STAFF ONLY":["card-commons","card-heavens"].includes(el.id)?"IN DEVELOPMENT":"COMING SOON")),
          centered:Math.abs(last[0].left+last.at(-1).right-d.documentElement.clientWidth)<2,
          clipped:[...d.querySelectorAll("button,article,h2,article p")].some(el=>el.offsetWidth && el.scrollWidth>el.clientWidth+1),
          equal: Math.max(...bounds.map(b=>b.height))-Math.min(...bounds.map(b=>b.height))<2,
          windows:cards.every((card,i)=>{
            const scene=card.querySelector("canvas").getBoundingClientRect();
            return Math.abs(scene.width-(bounds[i].width-2))<1 && Math.abs(scene.height-scene.width*96/176)<1;
          }),
          ratio:cards[0].querySelector("canvas").getBoundingClientRect().height/bounds[0].height,
          bottom:Math.round(bounds.at(-1).bottom),
        };
      });
      check(measurement.width<=width && measurement.badges && measurement.centered && !measurement.clipped && measurement.equal, "geometry "+JSON.stringify(measurement));
      check(measurement.titles.join("|")===directory.map(d=>d.title).join("|"),"order");
      check(measurement.windows,"scene proportions");
      if (engine==="chromium") {
        console.log(stage, measurement.bottom, "art %", Math.round(measurement.ratio*100));
        await shot("viewport-"+width+"x"+height);
        await page.screenshot({path:out+"dashboard-"+width+"x"+height+".png",fullPage:true});
      }
    }
    check(assets.length===before,"duplicated artwork on resize");
    for (const [width,height] of [[360,800],[768,1024],[1366,768],[1920,1080]]) {
      stage=engine+" guided tour "+width;
      await page.setViewportSize({width,height});
      await page.evaluate(()=>globalThis.scrollTo(0,0));
      const tour=button("Take a Tour");
      await tour.focus();await page.keyboard.press("Enter");
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      for(let n=1;n<=10;n++){
        stage=engine+" tour "+width+" step "+n;
        await dialog.getByText("Step "+n+" of 10",{exact:true}).waitFor();
        if (n===3) {
          await page.keyboard.press("ArrowLeft");
          await dialog.getByText("Step 2 of 10").waitFor();
          await button("Next").click();
          await dialog.getByText("Step 3 of 10").waitFor();
        }
        const target=["welcome","my-account",...directory.filter(d=>d.id!=="admin").map(d=>"card-"+d.id),"dashboard-help","start-tour"][n-1];
        const positions=await page.evaluate(id=>{
          const d=globalThis.document;
          const a=d.getElementById(id).getBoundingClientRect(), b=d.querySelector("[data-guide-panel]").getBoundingClientRect();
          return {
            target:[a.top,a.bottom],panel:[b.top,b.bottom],
            fits:b.left>=0 && b.right<=globalThis.innerWidth+1 && b.top>=0 && b.bottom<=globalThis.innerHeight+1 &&
              a.top>=-1 && a.bottom<=globalThis.innerHeight+1,
            separate:b.right<=a.left || b.left>=a.right || b.top>=a.bottom || b.bottom<=a.top,
            focus:d.activeElement.closest("dialog")!==null,
          };
        },target);
        check(positions.fits && positions.separate && positions.focus, "tour placement "+JSON.stringify(positions));
        if (n===4) await shot("tour-"+width);
        if (n===10) await button("Finish").click();
        else if(n%2) await page.keyboard.press("ArrowRight");
        else await button("Next").click();
      }
      await dialog.waitFor({state:"hidden"});
      check(await tour.evaluate(el=>el===globalThis.document.activeElement),"focus not restored");
      await tour.click(); await button("Skip").click();
      await tour.click(); await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
    }
    stage = engine + " refresh and contextual help";
    await page.reload(); await checkWindows();
    await page.setViewportSize({width:360,height:800});
    await button("Help").tap();
    await page.getByText("Finding your way").waitFor();
    await shot("help");
    await button("Close").click();
    for (const item of directory) {
      stage = engine + " help " + item.id;
      const card=button(["commons","heavens"].includes(item.id)?"IN DEVELOPMENT · "+item.title:item.title);
      await card.tap();
      await page.getByRole("dialog").getByText(["commons","heavens"].includes(item.id)?/authorized testing/:item.id==="admin"?/requires access/:/This area is under construction/).waitFor();
      if(item.id==="realms") await shot("coming-soon");
      await page.keyboard.press("Escape");
      await button("Help with "+item.title).tap();
      await page.getByRole("dialog").getByText(item.help,{exact:true}).waitFor();
      if(item.id==="worlds") await shot("card-help");
      await button("Close").click();
      check(page.url()===origin+"/dashboard","navigated");
    }
    stage=engine+" positioned hints";
    await page.reload();
    await ready();
    await page.evaluate(()=>globalThis.scrollTo(0,0));
    // Leave the pointer over a card while switching to keyboard navigation.
    await page.getByRole("link",{name:"THE HEAVENS",exact:true}).hover();
    await page.getByRole("tooltip", {name:"Enter THE HEAVENS"}).waitFor();
    await button("Take a Tour").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    for(const label of ["Take a Tour","Help","Pause animations","Logout","THE HEAVENS","IN DEVELOPMENT · THE HEAVENS","Help with THE HEAVENS"]){
      stage=engine+" hint "+label;
      if(label !== "Take a Tour") await page.keyboard.press("Tab");
      check(await (label==="THE HEAVENS"?page.getByRole("link",{name:label,exact:true}):button(label)).evaluate(el=>globalThis.document.activeElement===el),"Tab order");
      const hint=page.getByRole("tooltip");
      // Floating UI closes the previous focus hint on a deferred blur.
      await page.waitForFunction(()=>globalThis.document.querySelectorAll('[role="tooltip"]:not([hidden])').length===1);
      await hint.waitFor();
      await page.waitForTimeout(80);
      const describedBy=await button(label).getAttribute("aria-describedby");
      check(describedBy.split(" ").includes(await hint.getAttribute("id")), "hint belongs to focused control");
      const bounds = await hint.boundingBox();
      check(bounds && bounds.x>=-1 && bounds.y>=-1 && bounds.x+bounds.width<=361 && bounds.y+bounds.height<=801, "hint "+label);
      await page.keyboard.press("Escape");
      await hint.waitFor({state:"hidden"});
    }
    await page.setViewportSize({width:1600,height:1000});
    await page.mouse.move(0,0);
    await page.evaluate(()=>globalThis.document.activeElement?.blur());
    await page.evaluate(()=>globalThis.scrollTo(0,0));
    stage=engine+" accessibility";
    if(engine==="chromium") {
      const result = await new AxeBuilder({page}).analyze();
      check(result.violations.length===0, "accessibility "+result.violations.map(v=>v.id+" "+v.nodes[0].target).join(", "));
    }
    stage=engine+" pause and reduced motion";
    const frames = () => page.locator("canvas").evaluateAll(nodes=>nodes.map(node=>node.dataset.frame).join("/"));
    await button("Pause animations").click();
    const still=await frames(); await page.waitForTimeout(500);
    check(still===await frames(),"pause");
    await button("Resume animations").click();await page.waitForTimeout(450);
    check(still!==await frames(),"resume");
    await page.emulateMedia({reducedMotion:"reduce"});
    await button("Reduced motion").waitFor();
    await page.getByRole("link",{name:"THE HEAVENS",exact:true}).hover();
    await page.waitForTimeout(400);
    check(await frames()==="0/0/0/0/0/0/0","reduced motion");
    await page.reload(); await checkWindows();
    await button("Reduced motion").waitFor();
    check(await frames()==="0/0/0/0/0/0/0","initial reduced motion");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.mouse.move(0,0);
    await button("Pause animations").waitFor();
    stage=engine+" playback";
    await page.waitForTimeout(3200);
    await page.evaluate(()=>{
      const all=[...globalThis.document.querySelectorAll("canvas")];
      globalThis.samples=all.map(()=>[]);
      all.forEach((node,i)=>new globalThis.MutationObserver(()=>{
        globalThis.samples[i].push(Number(node.dataset.frame));
      }).observe(node,{attributes:true,attributeFilter:["data-frame"]}));
    });
    await page.waitForTimeout(1300);
    const idle=await page.evaluate(()=>globalThis.samples.map(a=>new Set(a).size));
    check(idle.every(n=>n===8),"idle frames "+idle);
    for(const item of directory) {
      const card=["commons","heavens"].includes(item.id)?page.getByRole("link",{name:item.title}):button(item.title);
      if(item.order%2===1) await card.hover();
      else await card.focus();
      await page.waitForTimeout(160);
    }
    await page.waitForTimeout(3500);
    const actions=await page.evaluate(()=>globalThis.samples.map(a=>[a.filter(n=>n>=8).join(","),a.at(-1)]));
    check(actions.every(([list,n])=>list===Array.from({length:24},(_,i)=>i+8).join(",")&&n<8),"active clips "+JSON.stringify(actions));
    await page.setViewportSize({width:360,height:800});
    await page.evaluate(()=>globalThis.scrollTo(0,0));await page.waitForTimeout(300);
    const first=await frames();await page.waitForTimeout(440);
    const later=await frames();
    check(first.split("/").at(-1)===later.split("/").at(-1) && first!==later,"offscreen playback");
    stage=engine+" logout and account-local invitation";
    await button("Logout").click();
    await page.waitForURL(origin+"/");
    await page.goto("/dashboard");
    await page.waitForURL(origin+"/login");
    await register(context);
    await page.goto("/dashboard");await ready();
    await invitation.waitFor();
    await page.getByRole("button",{name:/New here/}).click();
    await button("Skip").click();
    check(await button("Take a Tour").evaluate(el=>el===globalThis.document.activeElement),"invitation focus return");
    await page.reload();await ready();
    await invitation.waitFor({state:"hidden"});
    check(!failures.length, "browser errors "+failures.join(","));
    console.log("PASS",engine,"Animated Windows, legacy preference ignored, 8 viewports, tours, controls, all 7 idle/action cycles, logout");
  } finally { await browser.close(); }
}

try {
  for(const engine of process.argv.length>2?process.argv.slice(2):Object.keys(engines)) await verify(engine);
} catch (error) {
  console.error("FAILED", stage, error.name, error.stack?.match(/dashboard\.mjs:\d+/g));
  if (error.name==="Error" && !error.message.includes("http") && error.message.length<950) console.error(error.message);
  process.exitCode = 1;
} finally {
  if (profiles.length) await removeFixtures(profiles);
}
