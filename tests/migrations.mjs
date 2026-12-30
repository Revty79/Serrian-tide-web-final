import { isolated } from "./cluster.mjs";
import { migration,files } from "../scripts/migrations.mjs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import process from "node:process";
import console from "node:console";

for (const upgrade of [false,true]) {
  let step="cluster";
  try{
    await isolated(async({pool,restart})=>{
      const c=await pool.connect();
      try{
        if(upgrade){
          step="previous schema";
          const sql=(await readFile("migrations/"+files[0],"utf8")).replaceAll("\r\n","\n");
          await c.query(sql);
          await c.query("INSERT INTO auth_migration(version,checksum) VALUES($1,$2)",[files[0],createHash("sha256").update(sql).digest("hex")]);
          await c.query(`INSERT INTO "user"(id,name,email,username,"displayUsername") VALUES ('fixture','QA','qa@example.invalid','fixture','Fixture')`);
          const second=(await readFile("migrations/"+files[1],"utf8")).replaceAll("\r\n","\n");
          await c.query(second);
          await c.query("INSERT INTO auth_migration(version,checksum) VALUES($1,$2)",[files[1],createHash("sha256").update(second).digest("hex")]);
          await c.query("INSERT INTO allowance_grant(reference,user_id,resource,quantity,source,reason) VALUES('existing','fixture','worlds',2,'development','Preserve grant')");
        }
        step="apply";
        if((await migration(c,true)).length!==(files.length-(upgrade?2:0)))throw Error();
        if(upgrade&&(!(await c.query("SELECT FROM allowance_grant WHERE reference='existing' AND source='development' AND quantity=2 AND ends_at IS NULL")).rowCount||
          (await c.query("SELECT FROM hosting_term")).rowCount))throw Error();
        if((await migration(c,true)).length)throw Error();
        step="integrity";
        if ((await c.query("SELECT FROM community_room WHERE scope='global'")).rowCount!==6 ||
            !(await c.query("SELECT FROM staff_role WHERE protected AND cardinality(permissions)=20")).rowCount) throw Error();
        if(!upgrade)await c.query(`INSERT INTO "user"(id,name,email,username,"displayUsername") VALUES ('fixture','QA','qa@example.invalid','fixture','Fixture')`);
        await c.query("BEGIN");
        await c.query("UPDATE auth_migration SET checksum='invalid'");
        await c.query("COMMIT");
        let blocked=false;
        try{await migration(c,true);}catch{blocked=true;}
        if(!blocked)throw Error();
      } finally{c.release();}
      step="restart";
      const next=await restart();
      if((await next.query("SELECT 1 FROM effective_membership WHERE plan='player' AND user_id='fixture'")).rowCount!==1)throw Error();
    });
    console.log("PASS",upgrade?"upgrade":"clean","idempotence, user, checksum rejection, isolated PostgreSQL restart");
  }catch(e){
    console.error("FAILED",step,e.name,/^[a-z_]+ failed$/.test(e.message)?e.message:"",e.stack?.match(/[a-z]+\.mjs:\d+/g));process.exitCode=1;break;
  }
}
