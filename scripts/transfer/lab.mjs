import pg from "pg";
import {randomBytes} from "node:crypto";
import {join} from "node:path";
import assert from "node:assert/strict";
import {temporaryPostgres} from "../../tests/cluster.mjs";
import {migration} from "../migrations.mjs";

export const source="serrian_tide_migration_source",destination="serrian_tide_migration_rehearsal";
const restored="serrian_tide_migration_restored",writer="serrian_migration_app",reader="serrian_migration_reader";
export const random=()=>randomBytes(32).toString("hex");

export async function identity(db,name,user,marker){
  const {rows:[r]}=await db.query(`SELECT current_database() AS db,current_user AS actor,
    current_setting('serrian.rehearsal',true) AS marker,inet_server_addr()=inet '127.0.0.1' AS local`);
  if(r.db!==name||r.actor!==user||!r.local||!marker||r.marker!==marker)throw Error("Unexpected rehearsal destination");
}

export async function lab(run){
 return temporaryPostgres(async({root,host,port,user,key,pg:command,connect})=>{
  const marker=random(),password=random(),readKey=random();
  const pools=[];
  function db(database,login=user,secret=key){
    const pool=new pg.Pool({host,port,database,user:login,password:secret,ssl:false,max:4,
      options:"-c search_path=public -c timezone=UTC"+(login===reader?" -c default_transaction_read_only=on":""),
      async onConnect(c){if(database!=="postgres")await identity(c,database,login,marker);}});
    pool.on("error",()=>{});pools.push(pool);return pool;
  }
  const admin=db("postgres");
  try{
    // This newly initialized, private cluster must match the temporary directory.
    const {rows:[info]}=await admin.query("SELECT current_setting('data_directory') AS dir, current_user AS u, current_database() AS db");
    assert.equal(info.dir.replaceAll("\\","/"),join(root,"data").replaceAll("\\","/"));
    assert.ok(info.u===user&&info.db==="postgres");
    for(const [role,secret] of [[writer,password],[reader,readKey]]){
      await admin.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '${secret}'`);
    }
    async function fresh(name,owner){
      assert.ok([source,destination,restored].includes(name));
      command("createdb",[...connect,"--owner="+owner,name]);
      await admin.query(`ALTER DATABASE ${name} SET serrian.rehearsal='${marker}'`);
      await admin.query(`REVOKE CONNECT ON DATABASE ${name} FROM PUBLIC`);
    }
    await fresh(source,user);await fresh(destination,writer);
    await admin.query("GRANT CONNECT ON DATABASE "+source+" TO "+reader);
    const setup=db(source),target=db(destination,writer,password),inspect=db(source,reader,readKey);
    const client=await target.connect();
    try{await migration(client,true);assert.deepEqual(await migration(client,false),[]);}finally{client.release();}
    const verify=async(tx=target)=>identity(tx,destination,writer,marker);
    const dump=join(root,"prior.dump");
    await run({setup,inspect,target,verify,root,port,password,writer,marker,reader,
      async backup(){
        await verify();
        command("pg_dump",[...connect,"--format=custom","--file="+dump,destination]);
        command("pg_restore",["--list",dump]);
        command("pg_restore",["--file=NUL",dump]);
      },
      async rollback(){
        await verify();await fresh(restored,writer);
        const restoredDb=db(restored,writer,password);
        await identity(restoredDb,restored,writer,marker);
        assert.equal((await restoredDb.query("SELECT FROM pg_tables WHERE schemaname='public'")).rowCount,0);
        command("pg_restore",[...connect,"--exit-on-error","--single-transaction","--no-owner","--role="+writer,"--dbname="+restored,dump]);
        await identity(restoredDb,restored,writer,marker);
        return restoredDb;
      }
    });
  }finally{await Promise.all(pools.map(p=>p.end()));}
 });
}
