import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import console from "node:console";
import { parseEnv } from "node:util";
import { createPool, databaseConfig } from "../src/server/database.ts";

let pool;
try {
  const local = parseEnv(await readFile(".env.local","utf8"));
  if (process.env.NODE_ENV==="production" || (process.env.DATABASE_URL && process.env.DATABASE_URL!==local.DATABASE_URL)) throw Error();
  const config = databaseConfig(local);
  pool = createPool(local,true);
  const names = (await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public'")).rows;
  if (!names.some(r=>r.tablename==="auth_migration")) throw Error();
  const dir = join(homedir(),".serrian-tide-web-final","backups");
  await mkdir(dir,{recursive:true,mode:0o700});
  const path = join(dir,"rebuild-"+Date.now()+".dump");
  function run(cmd,args) {
    const exe = join(process.env.ProgramFiles,"PostgreSQL","18","bin",cmd+".exe");
    const result = spawnSync(exe,args,{windowsHide:true,encoding:"utf8",env:{
      SystemRoot:process.env.SystemRoot, TEMP:process.env.TEMP, PGPASSWORD:config.password, PGSSLMODE:"disable",
    }});
    if (result.status!==0) throw Error();
    return result.stdout;
  }
  run("pg_dump",["-Fc","--no-password","-h",config.host,"-p",String(config.port),"-U",config.user,"-d",config.database,"-f",path]);
  const list = run("pg_restore",["--list",path]);
  if (!names.every(({tablename})=>list.includes("TABLE DATA public "+tablename+" "))) throw Error();
  run("pg_restore",["--file=NUL",path]);
  console.log("Verified private archive",path,"tables",names.length,"bytes",(await stat(path)).size,
    "SHA256",createHash("sha256").update(await readFile(path)).digest("hex"));
} catch {
  console.error("Backup failed or incomplete. Do not migrate.");
  process.exitCode=1;
} finally { await pool?.end(); }
