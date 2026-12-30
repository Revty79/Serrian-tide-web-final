import {isolated,sparePort} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {mkdir,cp,mkdtemp,rm} from "node:fs/promises";
import {resolve,join,dirname} from "node:path";
import {fork} from "node:child_process";
import {once} from "node:events";
import {URL} from "node:url";
import {setTimeout as wait} from "node:timers/promises";
import process from "node:process";

export function localPreview(run){
  return isolated(async({pool,env})=>{
    const tx=await pool.connect();
    try{await migration(tx,true);}finally{tx.release();}
    const base=resolve("artifacts"),root=await mkdtemp(join(base,"preview-"));
    const profile=join(root,"home"),site=join(root,"site");
    const port=await sparePort();
    let server;
    try{
      await mkdir(profile);await mkdir(site);
      for(const part of ["src","public","next.config.ts","tsconfig.json","package.json","package-lock.json"])await cp(part,join(site,part),{recursive:true});
      server=fork(new URL("../scripts/transfer/web.mjs",import.meta.url),[],{cwd:site,execArgv:[],windowsHide:true,stdio:["ignore","ignore","ignore","ipc"],
        env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:root,TMP:root,HOME:profile,USERPROFILE:profile,
          NODE_ENV:"development",NEXT_TELEMETRY_DISABLED:"1",SERRIAN_TEST_DIR:site,PORT:String(port),...env}});
      let ready=false;
      server.on("message",m=>{if(m==="ready")ready=true;});
      for(let i=0;i<400&&!ready&&server.exitCode===null;i++)await wait(200);
      if(!ready)throw Error("Isolated preview failed to start");
      const origin="http://127.0.0.1:"+port;
      for(const route of ["/","/dashboard","/api/account","/api/manage"])await globalThis.fetch(origin+route);
      await run(origin);
    }finally{
      if(server?.exitCode===null&&!server.signalCode){const ended=once(server,"exit");server.kill();await ended;}
      if(dirname(root)===base&&root.startsWith(join(base,"preview-")))await rm(root,{recursive:true,maxRetries:5});
    }
  });
}
