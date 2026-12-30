// This process runs only a disposable development copy for synthetic browser tests.
import next from "next";
import {createServer} from "node:http";
import {homedir} from "node:os";
import process from "node:process";
if(homedir()!==process.env.USERPROFILE||process.cwd()!==process.env.SERRIAN_TEST_DIR)process.exit(1);
const hostname="127.0.0.1",port=Number(process.env.PORT);
const app=next({dir:process.cwd(),dev:true,webpack:true,hostname,port});
await app.prepare();
const server=createServer(app.getRequestHandler());
server.listen(port,hostname,()=>process.send("ready"));
process.on("disconnect",()=>process.exit(0));
