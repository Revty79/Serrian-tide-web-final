import type {Pool,PoolClient} from "pg";
import {createHash} from "node:crypto";
import sharp from "sharp";
import {audit,principal,requireThat,Refusal,type Actor,type Connection} from "./authority.ts";
import {checkSpace} from "./hosting.ts";
import {authority} from "../features/members/ownership.ts";
import {can} from "../features/members/model.ts";
import {kinds,pin,validateFields,type Entry,type Data,type Kind,type Pin} from "../features/library/model.ts";
import {sections,normalize,embedded,frameworks} from "../features/library/definitions.ts";

const hash=(value:Buffer|string)=>createHash("sha256").update(value).digest("hex");
export type RequestBody={action:string;id?:number;rev?:number;kind:Kind;name:string;body:Data;upload?:string;official?:boolean;request:string;username:string;mode:string;source?:Pin};

export async function catalog(db:Connection,actor:Actor,id?:number,rev?:number,search=""):Promise<Entry[]>{
  const result=await db.query(`SELECT r.*,v.rev,v.name,v.body,u."displayUsername" AS username,g.mode
    FROM library_record r JOIN library_revision v ON v.record=r.id AND v.rev=coalesce($3,r.head)
    JOIN "user" u ON u.id=r.owner LEFT JOIN library_access g ON g.record=r.id AND g.member=$1
    WHERE (r.official OR r.owner=$1 OR g.member IS NOT NULL) AND ($2::int IS NULL OR r.id=$2)
    AND strpos(lower(v.name),lower($4))>0 ORDER BY lower(v.name),r.id`,[actor.id,id,rev,search]);
  return result.rows.map(r=>{
    const rights=authority({actor:actor.id,creator:r.owner,owner:r.owner,official:r.official,published:false,
      rights:new Set(r.mode==="redistribute"?["use","redistribute"]:r.mode?[r.mode]:[])});
    const manage=r.official?can(actor,"library.official"):rights.owns;
    return {id:r.id,rev:r.rev,head:r.head,name:r.name,body:r.body,kind:r.kind,owner:r.username,archived:r.archived,official:r.official,
      mine:!r.official&&rights.owns,manage,edit:r.official?manage:rights.edit,use:r.official||rights.use,
      redistribute:r.official?manage:rights.owns||rights.redistribute,copy:manage||rights.redistribute,
      source:r.official?"Official":rights.owns?"Mine":"Shared"};
  });
}
export async function lookup(db:Connection,actor:Actor,ref:Pin,allowed:Kind[]=kinds,purpose:"view"|"use"|"redistribute"="view"){
  requireThat(Number.isSafeInteger(ref.id)&&ref.id>0&&Number.isSafeInteger(ref.rev)&&ref.rev>0);
  const [item]=await catalog(db,actor,ref.id,ref.rev);
  requireThat(item&&allowed.includes(item.kind)&&(purpose==="view"||(!item.archived&&item[purpose])),"Missing, archived or restricted definition. Check the selected revision and permission.");
  return item;
}
export async function artBytes(db:Connection,actor:Actor,ref:Pin){
  await lookup(db,actor,ref,["art"]);
  const {rows:[asset]}=await db.query(`SELECT a.bytes FROM library_record r JOIN library_revision v ON r.id=v.record
    JOIN library_asset a ON a.owner=r.owner AND a.official=r.official AND a.digest=v.digest WHERE r.id=$1 AND v.rev=$2`,[ref.id,ref.rev]);
  requireThat(asset);
  return asset.bytes as Buffer;
}
async function inspect(db:Connection,actor:Actor,entry:Entry){
  const history=(await db.query("SELECT rev,name,saved FROM library_revision WHERE record=$1 ORDER BY rev DESC",[entry.id])).rows;
  const access=entry.manage?(await db.query(`SELECT u."displayUsername" AS username,mode FROM library_access JOIN "user" u ON member=u.id WHERE record=$1`,[entry.id])).rows:[];
  const usage=(await db.query(`SELECT DISTINCT CASE WHEN r.owner=$2 OR r.official OR g.member IS NOT NULL THEN v.name||' · #'||r.id ELSE 'Restricted definition' END AS caption
    FROM library_link l JOIN library_record r ON r.id=l.record JOIN library_revision v ON v.record=r.id AND v.rev=l.rev
    LEFT JOIN library_access g ON g.record=r.id AND g.member=$2 WHERE l.target=$1`,[entry.id,actor.id])).rows.map(x=>x.caption);
  return {entry,history,access,usage};
}
async function checkLinks(tx:PoolClient,actor:Actor,data:Data,kind:Kind,before?:Entry,official=false){
  const links:{path:string;value:string;kinds:Kind[]}[]=[];
  try{validateFields(sections(kind).flatMap(g=>g.fields),data,(field,value,path)=>{
    if(field.type==="link")links.push({path,value,kinds:field.kinds!});
  });}catch(e){throw new Refusal((e as Error).message);}
  const previous=before?(await tx.query("SELECT field,target||'@'||version AS value FROM library_link WHERE record=$1 AND rev=$2",[before.id,before.rev])).rows:[];
  if(data.mechanics||data.spell||data.ability||data.effects||data.passive||data.powers){
    const entries=await catalog(tx,actor);
    for(const [i,ref] of embedded(data).entries()){
      const current=entries.find(e=>e.id===ref.id&&(e.kind===ref.kind||ref.kind==="equipment"&&e.kind==="inventory"));
      requireThat(current&&(!ref.tradition||frameworks(entries,ref.tradition).some(x=>x.id===ref.id)),"Check the mechanics and framework references.");
      const path="construction."+i;
      const old=previous.find(l=>l.field===path&&pin(l.value).id===current.id);
      links.push({path,value:old?.value??current.id+"@"+current.rev,kinds:[current.kind]});
    }
  }
  for(const {value,path,kinds:allowed} of links){
    const p=pin(value);
    const parts=path.split(".");
    const parent=parts.slice(0,-1).reduce<Data>((obj,key)=>Reflect.get(obj,key) as unknown as Data,data);
    requireThat(p.id!==before?.id,"A definition cannot link to itself.");
    const retained=previous.some(l=>l.field===path&&l.value===value);
    if(retained&&parts.at(-1)!=="art"&&parts.at(-1)!=="skill")continue;
    const dep=await lookup(tx,actor,p,allowed,retained?"view":"use");
    if(kind==="races"&&parent?.linkType==="Granted")requireThat(dep.body.classification==="special ability","Granted links require a Special Ability.");
    if(parts.at(-1)==="art")requireThat((+parent.frame||0)<(+dep.body.frames||1)&&(+parent.direction||0)<(+dep.body.directions||1),"Check the sprite frame and direction.");
    requireThat(!official||dep.official,"Official definitions can only reference official content.");
    if(before&&(["parent","evolution"].includes(parts[0])||kind==="derived-abilities"&&dep.kind==="derived-abilities")){
      const cyclic=await tx.query(`WITH RECURSIVE chain(id) AS (
        SELECT $1::integer UNION SELECT l.target FROM chain c JOIN library_record r ON r.id=c.id
          JOIN library_link l ON l.record=c.id AND l.rev=r.head WHERE split_part(l.field,'.',1)=$3
        ) SELECT 1 FROM chain WHERE id=$2`,[p.id,before.id,path.split(".")[0]]);
      requireThat(!cyclic.rowCount,"This would create a cycle.");
    }
  }
  return links;
}
async function image(tx:PoolClient,owner:string,official:boolean,body:Data,upload?:string,prior?:string){
  if(!upload)requireThat(prior,"Choose a still PNG, JPEG or WebP file first.");
  const bytes:Buffer=upload?Buffer.from(upload,"base64"):(await tx.query("SELECT bytes FROM library_asset WHERE owner=$1 AND digest=$2 AND official=$3",[owner,prior,official])).rows[0].bytes;
  requireThat(bytes.length<=8*1024*1024,"Use a file up to 8 MB.");
  try{
    const decoder=sharp(bytes,{limitInputPixels:16777216,failOn:"error"});
    const meta=await decoder.metadata();
    requireThat(["png","webp","jpeg"].includes(meta.format)&&!(meta.pages&&meta.pages>1));
    await decoder.stats();
    requireThat(meta.width%(Number(body.frames)||1)===0&&meta.height%(Number(body.directions)||1)===0);
  }catch{throw new Refusal("Use a still PNG, WebP or JPEG up to 16 megapixels. Frame columns and direction rows must divide the sheet evenly.");}
  const digest=hash(bytes);
  if(!(await tx.query("SELECT FROM library_asset WHERE owner=$1 AND digest=$2 AND official=$3",[owner,digest,official])).rowCount){
    if(!official)await checkSpace(tx,owner,BigInt(bytes.length));
    await tx.query("INSERT INTO library_asset VALUES ($1,$2,$3,$4)",[owner,digest,official,bytes]);
  }
  return digest;
}
async function mutate(tx:PoolClient,actor:Actor,b:RequestBody){
  const fingerprint=hash(JSON.stringify(b));
  const replay=(await tx.query("SELECT record AS id,rev,fingerprint FROM library_revision WHERE author=$1 AND request=$2",[actor.id,b.request])).rows[0];
  if(replay){
    requireThat(replay.fingerprint===fingerprint,"The previous save succeeded. Reopen it before making changes.");
    return lookup(tx,actor,replay);
  }
  const before=b.id===undefined?undefined:await lookup(tx,actor,{id:b.id,rev:b.rev!});
  if(before)requireThat(before.rev===before.head,"Another revision was saved. Keep your draft and compare the latest before retrying.");
  if(b.action==="grant"){
    requireThat(before?.manage&&!before.official);
    const target=(await tx.query(`SELECT id FROM "user" WHERE username=lower($1)`,[b.username.trim()])).rows[0];
    requireThat(target&&target.id!==actor.id,"Check the member username.");
    requireThat(["view","edit","use","redistribute","revoke"].includes(b.mode));
    if(b.mode==="revoke")await tx.query("DELETE FROM library_access WHERE record=$1 AND member=$2",[before.id,target.id]);
    else await tx.query("INSERT INTO library_access VALUES($1,$2,$3) ON CONFLICT(record,member) DO UPDATE SET mode=excluded.mode",[before.id,target.id,b.mode]);
    await audit(tx,actor.id,"library.grant",target.id,String(before.id),"Definition access",null,{mode:b.mode});
    return before;
  }
  const state=b.action==="archive"||b.action==="restore";
  requireThat(state?before?.manage&&before.archived===(b.action==="restore"):b.action==="save"&&(!before||before.edit&&!before.archived));
  const official=before?.official??b.official===true;
  requireThat(!official||can(actor,"library.official"));
  const kind=before?.kind??b.kind;
  requireThat(kinds.includes(kind));
  if(!state&&b.source){
    const original=await lookup(tx,actor,b.source,[kind]);
    requireThat(original.copy&&!original.archived&&!before);
  }
  const name=state?before!.name:b.name.trim();
  requireThat(name.length&&name.length<=200,"Enter a name of up to 200 characters.");
  const body=state?before!.body:b.body;
  if(!state)try{normalize(kind,body,name,before?.id);}catch(e){throw new Refusal((e as Error).message);}
  const links=state?(await tx.query("SELECT field AS path,target||'@'||version AS value FROM library_link WHERE record=$1 AND rev=$2",[before!.id,before!.rev])).rows:await checkLinks(tx,actor,body,kind,before,official);
  const rev=(before?.rev??0)+1;
  const id:number=before?.id??(await tx.query("INSERT INTO library_record(kind,owner,official) VALUES($1,$2,$3) RETURNING id",[kind,actor.id,official])).rows[0].id;
  const {rows:[parent]}=await tx.query(`SELECT r.owner,v.digest FROM library_record r LEFT JOIN library_revision v ON v.record=r.id AND v.rev=r.head WHERE r.id=$1`,[id]);
  const digest=kind==="art"?await image(tx,parent.owner,official,body,state?undefined:b.upload,parent.digest):null;
  await tx.query("INSERT INTO library_revision(record,rev,author,request,fingerprint,name,body,digest) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[id,rev,actor.id,b.request,fingerprint,name,body,digest]);
  for(const {path,value} of links)await tx.query("INSERT INTO library_link VALUES($1,$2,$3,$4,$5)",[id,rev,path,pin(value).id,pin(value).rev]);
  await tx.query("UPDATE library_record SET head=$2,archived=$3 WHERE id=$1",[id,rev,b.action==="archive"]);
  await audit(tx,actor.id,"library."+b.action,parent.owner,String(id),kind,before?{rev:before.rev}:null,{rev,official});
  return lookup(tx,actor,{id,rev});
}
export async function work<T>(pool:Pool,user:string,sid:string,verified:boolean,write:boolean,fn:(db:PoolClient,a:Actor)=>Promise<T>){
  const db=await pool.connect();
  try{
    await db.query(write?"BEGIN":"BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    if(write){
      await db.query("SELECT pg_advisory_xact_lock_shared(70137202)");
      await db.query("SELECT pg_advisory_xact_lock(70137206)");
    }
    const actor=await principal(db,user,sid,verified);
    requireThat(actor,"Sign in with an active account.");
    const result=await fn(db,actor);
    await db.query("COMMIT");
    return result;
  }catch(e){await db.query("ROLLBACK");throw e;}finally{db.release();}
}
export function library(pool:Pool,user:string,sid:string,verified:boolean,b:RequestBody){
  return work(pool,user,sid,verified,!["list","inspect"].includes(b.action),async(db,a)=>{
    if(b.action==="list")return {entries:await catalog(db,a,undefined,undefined,b.name)};
    const entry=b.action==="inspect"?await lookup(db,a,{id:b.id!,rev:b.rev!}):await mutate(db,a,b);
    return {details:await inspect(db,a,entry),entries:await catalog(db,a)};
  });
}
