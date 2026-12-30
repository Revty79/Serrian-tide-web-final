// Operator-run only after separate authorization, on the original installation's
// PostgreSQL host. This adapter has no SQL input, network URL or write path.
import pg from "pg";
import {resolve,join} from "node:path";
import {readFile,stat} from "node:fs/promises";
import process from "node:process";
import console from "node:console";
import {extract} from "./extract.mjs";
import {savePackage} from "./package.mjs";
import catalog from "./source.json" with {type:"json"};
export async function ownerExport(directory){
  if(process.platform!=="linux"||!directory||resolve(directory)!==directory||
     process.env.PGPASSWORD||process.env.PGOPTIONS||process.env.PGSERVICE||process.env.DATABASE_URL)throw Error();
  const info=await stat(directory);
  if(info.uid!==process.getuid()||(info.mode&0o077)!==0)throw Error();
  const {database,port,zone,commit,fingerprint,approved}=JSON.parse(await readFile(join(directory,"source.json"),"utf8"));
  if(!/^[a-z][a-z0-9_]{0,62}$/.test(database)||!Number.isInteger(port)||port<1||port>65535||!zone||
    commit!==catalog.commit||approved!=="SELECTIVE READ ONLY"||!/^[0-9a-f]{64}$/.test(fingerprint))throw Error();
  const role="serrian_export_reader";
  const client=new pg.Client({host:"/var/run/postgresql",port,user:role,database,ssl:false,connectionTimeoutMillis:5000,
    application_name:"serrian-selective-export",options:"-c default_transaction_read_only=on -c timezone=UTC -c search_path=pg_catalog,public"});
  await client.connect();
  try{
    const data=await extract(client,{database,role,zone,commit});
    const receipt=await savePackage(directory,data,fingerprint);
    console.log("Encrypted pair ready. Compare this receipt through a separate trusted channel.",receipt);
    console.log("Account count",data.users.length,"Reference count",data.links.length);
  }finally{await client.end();}
}
