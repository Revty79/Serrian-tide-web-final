import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {join} from "node:path";
import {readFile} from "node:fs/promises";
import {random} from "./lab.mjs";
import assert from "node:assert/strict";
import {betterAuth} from "better-auth";
import {username} from "better-auth/plugins/username";
import catalog from "./source.json" with {type:"json"};

const refs=["campaign","campaign_character","campaign_player","world","world_access_participant","world_usage_grant","chat_message","artwork_collection"];
export const fixtureTables=["user","session","account","verification","user_role","user_catalog_preferences",...refs];
const quote=n=>'"'+n+'"';

async function createFixture(db,root,reader){
  const snapshot=JSON.parse(await readFile(join(root,"drizzle/meta",catalog.tag.slice(0,4)+"_snapshot.json"),"utf8"));
  await db.query("CREATE TYPE serrian_role AS ENUM ('admin','god','player')");
  for(const name of fixtureTables){
    const t=snapshot.tables["public."+name];
    const partial=refs.includes(name);
    const cols=Object.values(t.columns).filter(c=>!partial||Object.hasOwn(catalog.tables[name].signatures,c.name));
    const ddl=cols.map(c=>{
      assert.match(c.type,/^(text|integer|serial|timestamp|boolean|serrian_role)$/);
      const def=c.default==="now()"?" DEFAULT now()":c.default===false?" DEFAULT false":"";
      return quote(c.name)+" "+c.type+def+(c.notNull?" NOT NULL":"");
    });
    const pk=catalog.tables[name].pk;
    ddl.push("PRIMARY KEY ("+pk.map(quote).join(",")+")");
    if(name==="user")ddl.push("UNIQUE(email)","UNIQUE(username)");
    if(name==="account")ddl.push("UNIQUE(issuer,account_id)");
    if(["session","user_role","user_catalog_preferences","account"].includes(name))ddl.push('FOREIGN KEY(user_id) REFERENCES "user"(id)');
    await db.query("CREATE TABLE "+quote(name)+" ("+ddl.join(",")+")");
    if(!["session","verification"].includes(name)){
      const readable=cols.map(c=>c.name).filter(k=>!k.includes("token")&&k!=="scope");
      await db.query("GRANT SELECT ("+readable.map(quote).join(",")+") ON "+quote(name)+" TO "+reader);
    }
  }
}
const sourceUsers=["HarborFox","CampaignHost","LegacyAdmin","ManyRoles","NoPicture","SameName","EmailSource","SameID","ProviderMatch","MissingUsername","MissingCase","MalformedMail","ForeignIssuer","UnicodeCase","NoSecret","OldFormat","TwoProviders","DoubleRecord","FutureHold","WrongProvider","ChangedLater"];
export async function fixtures(lab,root){
  const {setup,target,reader}=lab;
  await createFixture(setup,root,reader);
  const req=createRequire(join(root,"package.json"));
  assert.equal(req("./node_modules/better-auth/package.json").version,"1.7.1");
  const load=rel=>import(pathToFileURL(join(root,"node_modules/better-auth/dist",rel)).href);
  const {betterAuth:legacy}=await load("index.mjs");
  const {username:oldUsername}=await load("plugins/username/index.mjs");
  const {drizzleAdapter}=await load("adapters/drizzle-adapter/index.mjs");
  const {drizzle}=req("drizzle-orm/node-postgres");
  const schema=await import(pathToFileURL(join(root,"src/db/auth-schema.ts")).href);
  const common={baseURL:"http://127.0.0.1:39870",logger:{disabled:true},emailAndPassword:{enabled:true,minPasswordLength:8,maxPasswordLength:128}};
  const old=legacy({...common,secret:random(),database:drizzleAdapter(drizzle(setup),{provider:"pg",schema}),
    databaseHooks:{user:{create:{after:async u=>{await setup.query("INSERT INTO user_role(user_id,role) VALUES($1,'player')",[u.id]);}}}},
    plugins:[oldUsername({immutableUsername:true})]});
  const fresh=betterAuth({...common,secret:random(),database:target,plugins:[username({immutableUsername:true})]});
  const src={},dest={};
  for(const username of sourceUsers){
    const p={name:"Profile "+username,username,email:username.toLowerCase()+"@example.invalid",password:random()+(username==="HarborFox"?"夜雪":"")};
    const {user}=await old.api.signUpEmail({body:p});
    src[username]={...p,id:user.id};
  }
  for(const username of ["DestinationOnly","SAMENAME","TargetMail","ProtectedTarget"]){
    const p={name:"Profile "+username,username,email:(username==="TargetMail"?"emailsource":username.toLowerCase())+"@example.invalid",password:random()};
    const {user}=await fresh.api.signUpEmail({body:p});
    dest[username]={...p,id:user.id};
  }
  // Existing destination roles, membership and newer preferences must survive.
  const existing=dest.ProtectedTarget.id;
  await target.query("INSERT INTO website_owner(user_id) VALUES ($1)",[existing]);
  await target.query("INSERT INTO membership_term(user_id,plan,source,reason) VALUES ($1,'creator','development','Preexisting isolated record')",[existing]);
  await target.query("UPDATE member_profile SET bio='Existing target',hints=false WHERE user_id=$1",[existing]);
  const primary=src.HarborFox.id,host=src.CampaignHost.id;
  await setup.query(`UPDATE "user" SET email_verified=true,image='https://invalid.example/untrusted' WHERE id=$1`,[primary]);
  await setup.query(`INSERT INTO user_catalog_preferences VALUES ($1,'mine','canon','mine','canon','mine','canon',now(),now())`,[primary]);
  await setup.query(`INSERT INTO user_role(user_id,role) VALUES ($1,'god'),($2,'admin'),($3,'admin'),($3,'god')`,[host,src.LegacyAdmin.id,src.ManyRoles.id]);
  await setup.query("INSERT INTO campaign(id,created_by_user_id,archived_by_user_id,archived_at) VALUES (1,$1,$2,now())",[host,src.LegacyAdmin.id]);
  await setup.query("INSERT INTO campaign_player VALUES(1,$1)",[primary]);
  await setup.query("INSERT INTO campaign_character(id,player_user_id,is_npc) VALUES(1,$1,false),(2,$2,true)",[primary,host]);
  await setup.query("INSERT INTO world(id,owner_id) VALUES('world-a',$1)",[host]);
  await setup.query("INSERT INTO world_access_participant(world_id,user_id,granted_by) VALUES('world-a',$1,$2)",[primary,host]);
  await setup.query("INSERT INTO world_usage_grant(id,recipient_id,issuer_id) VALUES('use-a',$1,$2)",[primary,host]);
  await setup.query("INSERT INTO artwork_collection(id,owner_id,archived) VALUES('art',$1,true)",[primary]);
  await setup.query("INSERT INTO chat_message(id,author_user_id) VALUES(1,$1),(2,'orphan')",[primary]);
  const {rows:[provider]}=await target.query('SELECT id FROM account WHERE "userId"=$1',[existing]);
  return {src,dest,existing,provider:provider.id};
}

// Invalid historical combinations are injected into an isolated export copy.
// Do not weaken source or destination constraints to create damaged records.
export function anomalies(data,fixture){
  const {src,existing,provider}=fixture;
  const user=n=>data.users.find(u=>u.id===src[n].id);
  const account=n=>data.accounts.find(a=>a.user_id===src[n].id);
  const collide=src.SameID.id;
  for(const row of [...data.roles,...data.accounts])if(row.user_id===collide)row.user_id=existing;
  data.accounts.find(a=>a.user_id===existing).account_id=existing;
  user("SameID").id=existing;
  account("ProviderMatch").id=provider;
  user("MissingUsername").username=null;user("MissingCase").display_username=null;
  user("MalformedMail").email="not-an-address";
  account("ForeignIssuer").issuer="unsupported";
  Object.assign(user("UnicodeCase"),{username:"雪の山",display_username:"雪の山"});
  account("NoSecret").password=null;account("OldFormat").password="unsupported";
  data.accounts.push({...account("TwoProviders"),id:random(),provider_id:"other",issuer:"other",password:null});
  data.accounts.push({...account("DoubleRecord"),id:random()});
  data.accounts.push({...account("NoSecret"),id:random(),account_id:"missing-parent",user_id:"missing-parent"});
  user("FutureHold").restriction="unconfirmed";
  account("WrongProvider").account_id="different";
}
