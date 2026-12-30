import {createInterface} from "node:readline/promises";
import process from "node:process";
import console from "node:console";
import {parseEnv} from "node:util";
import {readFile} from "node:fs/promises";
import {bootstrap} from "../src/server/authority.ts";
import {createPool} from "../src/server/database.ts";

let pool;
const prompt=createInterface({input:process.stdin,output:process.stdout});
try {
  if(!process.stdin.isTTY||process.env.NODE_ENV==="production")throw Error();
  const env=parseEnv(await readFile(".env.local","utf8"));
  if(process.env.DATABASE_URL&&process.env.DATABASE_URL!==env.DATABASE_URL)throw Error();
  const username=await prompt.question("Your exact signed-in username, including capitalization: ");
  if(!/^[a-zA-Z0-9_.]{3,30}$/.test(username))throw Error();
  const request=await prompt.question("Request ID from your own Account Settings: ");
  if(!/^[a-f0-9-]{36}$/.test(request))throw Error();
  const confirm="ASSIGN "+username;
  if(await prompt.question("Permanent single Website Owner. Type "+confirm+" to proceed: ")!==confirm)throw Error();
  pool=createPool(env);
  await bootstrap(pool,username,request);
  console.log("Website Owner assigned and recorded. Refresh the dashboard.");
}catch{
  console.error("No assignment confirmed. Verify the username, active request and existing ownership.");
  process.exitCode=1;
}finally{prompt.close();await pool?.end();}
