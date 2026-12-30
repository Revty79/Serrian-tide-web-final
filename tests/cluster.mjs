import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { once } from "node:events";
import { createServer } from "node:net";
import process from "node:process";
import { createPool } from "../src/server/database.ts";

export async function sparePort(){
  const listener=createServer();
  listener.listen(0,"127.0.0.1");
  await once(listener,"listening");
  const port=listener.address().port;
  listener.close();
  await once(listener,"close");
  return port;
}

// Test-only cluster. Never reuse a service, its files, credentials or inherited PG settings.
export async function temporaryPostgres(run) {
  const root=await mkdtemp(join(tmpdir(),"serrian-phase1-"));
  const data=join(root,"data");
  const port=await sparePort();
  const key=randomBytes(32).toString("hex");
  const host="127.0.0.1",user="serrian_tide_app";
  const database="serrian_tide_dev_rebuild";
  const env={SERRIAN_ENV:"local-development",DATABASE_URL:"postgresql://"+user+":"+key+"@"+host+":"+port+"/"+database,
    BETTER_AUTH_SECRET:randomBytes(48).toString("base64url"),AUTH_LOCAL_INBOX:"false",AUTH_REQUIRE_VERIFICATION:"false",AUTH_HTTPS:"false"};
  function pg(command,args,input) {
    const p=spawnSync(join(process.env.ProgramFiles,"PostgreSQL","18","bin",command+".exe"),args,{
      windowsHide:true,encoding:"utf8",input,stdio:"ignore",
      env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,PATH:process.env.PATH,PGPASSWORD:key}
    });
    if(p.status!==0)throw Error(command+" failed");
  }
  let up=false;
  function start(){
    pg("pg_ctl",["-D",data,"-l",join(root,"test.log"),"-o","-h "+host+" -p "+port+" -c log_min_error_statement=panic","-w","start"]);
    up=true;
  }
  function stop(){
    pg("pg_ctl",["-D",data,"-m","fast","-w","stop"]);
    up=false;
  }
  try{
    const temp=join(root,"private");
    await writeFile(temp,key+"\n",{mode:0o600});
    pg("initdb",["-D",data,"--auth=scram-sha-256","-U",user,"--pwfile="+temp,"--locale=C","-E","UTF8","--no-sync"]);
    await unlink(temp);
    start();
    const connect=["-h",host,"-p",String(port),"-U",user,"--no-password"];
    await run({root,pg,host,port,key,user,connect,start,stop,env});
  }finally{
    if(up)stop();
    if(!up&&dirname(root)===tmpdir()&&/^serrian-phase1-[\w-]+$/.test(basename(root)))await rm(root,{recursive:true,maxRetries:5});
  }
}

export async function isolated(run){
 return temporaryPostgres(async({pg,user,connect,start,stop,env})=>{
  let pool;
  try{
    pg("createdb",[...connect,"--owner="+user,"serrian_tide_dev_rebuild"]);
    pool=createPool(env);
    await run({pool,env,async restart(){
      await pool.end();stop();start();pool=createPool(env);return pool;
    }});
  }finally{
    if(pool&&!pool.ended)await pool.end();
  }
 });
}
