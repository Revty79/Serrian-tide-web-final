import {run,btn,label,section} from "./author-browser.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";

await run("heavens",async({p,shot,scan,responsive,tour,start,check})=>{
  const button=name=>btn(p,name).click();
  const field=name=>label(p,name);
  const named=name=>field("Name").fill(name);
  const open=async kind=>{await p.goto("/heavens/"+kind);await p.locator("#create").waitFor();};
  const create=async name=>{await p.locator("#create").click();await named(name);};
  const save=async(kind,name)=>{await button("Save "+kind);await p.locator("#inspector h2").filter({hasText:name}).waitFor();};
  check("directory and invitation");
  await p.goto("/dashboard");await p.locator("#card-heavens a").click();await p.locator("#card-races").waitFor();
  await button("Dismiss tour invitation");await p.waitForTimeout(400);
  await responsive("windows");await shot("directory");await scan("windows");await tour();
  check("seven idle and focus sequences");
  for(const card of await p.locator("article").all()){
    await card.scrollIntoViewIfNeeded();await p.mouse.move(0,0);await p.waitForTimeout(450);
    const sample=()=>card.locator("canvas").evaluate(el=>el.toDataURL());
    const id=await card.getAttribute("id");check("animation "+id);
    const idle=await sample();let changed=false;
    for(let i=0;i<9&&!changed;i++){await p.waitForTimeout(150);changed=(await sample())!==idle;}
    assert.ok(changed);
    await card.locator("a,button").first().focus();await p.waitForTimeout(800);assert.ok(Number(await card.locator("canvas").getAttribute("data-frame"))>=8);assert.notEqual((await sample())===idle,true);
    await p.keyboard.press("Tab");
  }
  await p.emulateMedia({reducedMotion:"reduce"});await p.waitForTimeout(450);
  const still=()=>p.locator("canvas").first().evaluate(c=>c.toDataURL());
  const frozen=await still();await p.waitForTimeout(440);assert.equal((await still())===frozen,true);
  await p.emulateMedia({reducedMotion:"no-preference"});
  check("specialization");
  await open("skills");await create("Training");await field("Primary attribute").selectOption("STR");await field("Tier").fill("1");
  await save("Skill","Training");await button("Add specialization");await named("Blades");await field("Tier").fill("2");
  await save("Skill","Blades");await shot("branch",true);
  check("sprite preview");
  await open("art");await create("Blue glass");
  await p.locator("input[type=file]").setInputFiles({name:"sheet.png",mimeType:"image/png",buffer:await sharp({create:{width:48,height:48,channels:4,background:"#30c0ea99"}}).png().toBuffer()});
  await p.locator("canvas.sprite").first().waitFor();await save("Artwork","Blue glass");
  check("race, inline skill and cancel");
  await open("races");await create("People");await field("Size").selectOption("Medium");await section(p,"Skills & attacks");
  await button("Add skill link");await button("Create Skill");await named("Canceled");await button("Cancel");assert.equal(await field("Name").inputValue(),"People");
  await button("Create Skill");await named("Heritage");await button("Save Skill");await field("Link type").selectOption("Granted");
  await section(p,"Artwork & Sprite");await button("Add sprite layer");await field("Sprite sheet").selectOption({index:1});
  await p.waitForFunction(()=>Array.from(globalThis.document.querySelectorAll("canvas.sprite")).some(c=>c.width===160));await shot("race",true);await save("Race","People");await button("Create variant");await named("Variant");await save("Race","Variant");
  check("creature form");
  await open("creatures");await create("Beast");await section(p,"Forms & evolution");await button("Add form");await p.getByLabel("Name",{exact:true}).nth(1).fill("Second form");
  await save("Creature","Beast");await shot("creature",true);
  check("derived constructor");
  await open("derived-abilities");await create("Threshold");await p.locator(".author .panel").filter({hasText:"Qualification preview"}).last().getByLabel("STR",{exact:true}).fill("40");
  await shot("derived",true);await save("Derived Ability","Threshold");
  check("items and weapon");
  await open("inventory");await create("Supply");await save("Item","Supply");await button("Duplicate");await save("Item","Supply copy");await button("Archive");await button("Restore");
  await open("equipment");await create("Iron sword");await field("Equipment group").selectOption("weapon");await section(p,"Weapon & armor");
  await button("Add skill path");await field("Skill").selectOption({index:1});await field("Range mode").selectOption("melee");await field("Reach").fill("1");await field("Distance unit").fill("m");
  await scan("equipment");await responsive("equipment");await save("Equipment","Iron sword");
  await create("Mail");await field("Equipment group").selectOption("armor");await section(p,"Weapon & armor");await button("Add location");await field("Location").selectOption("Chest");await save("Equipment","Mail");
  check("restart and tour");await start();await open("equipment");await p.locator("button.entry").filter({hasText:"Iron sword"}).click();await p.locator("#inspector h2").filter({hasText:"Iron sword"}).waitFor();await tour();await shot("reopened",true);
})
