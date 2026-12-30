import {URL} from "node:url";
import fs from "node:fs";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import process from "node:process";
import console from "node:console";
import assert from "node:assert/strict";

const root=process.argv[2];
const git=(...args)=>execFileSync("git",["-C",root,...args],{encoding:"utf8"}).trim();
const commit=git("rev-parse","HEAD");
assert.equal(git("status","--porcelain","--","drizzle","src/db","src/lib/auth.ts"),"","Review source changes first");
const dir=join(root,"drizzle");
const json=file=>JSON.parse(fs.readFileSync(join(dir,"meta",file),"utf8"));
const journal=json("_journal.json").entries;
const tag=journal.at(-1).tag;
const snapshot=json(tag.slice(0,4)+"_snapshot.json");
const tables=Object.values(snapshot.tables).sort((a,b)=>a.name.localeCompare(b.name,"en"));
const actual=new Set();
const hash=createHash("sha256");
for(const entry of journal){
  const sql=fs.readFileSync(join(dir,entry.tag+".sql"),"utf8").replaceAll("\r\n","\n");
  hash.update(sql);
  for(const [,op,name] of sql.matchAll(/(CREATE|DROP) TABLE (?:IF (?:NOT )?EXISTS )?(?:public\.)?"?(\w+)/ig)){
    if(op.toUpperCase()==="CREATE")actual.add(name);else actual.delete(name);
  }
}
assert.deepEqual(actual,new Set(tables.map(t=>t.name)),"SQL and snapshot differ. Review the register.");
const graph={commit,tag,history:hash.digest("hex"),version:1,tables:{},views:Object.keys(snapshot.views),enums:Object.keys(snapshot.enums)};
const ownership=[],rows=[],edges=[];
const excluded=["verification","session","user_password_recovery_code"];
const account=["user","account","user_role","user_catalog_preferences"];
function domain(n){
  if(account.includes(n)||excluded.includes(n))return "Accounts";
  if(/artwork|sprite|pixel_asset|appearance/.test(n))return "Art and licenses";
  if(/terrain|raster|atlas|map|pixel|hydrology|geograph/.test(n))return "Atlas";
  if(/^world/.test(n))return "Worlds";
  if(/chat/.test(n))return "Chat";
  if(/session|tabletop/.test(n))return "Tabletop";
  if(/character|form_|companion/.test(n))return "Characters";
  if(/campaign/.test(n))return "Campaigns";
  if(/shop|town/.test(n))return "Town and commerce";
  if(/inventory|magazine|container/.test(n))return "Inventory";
  if(/lifecycle|audit|operation/.test(n))return "History";
  if(/catalog_visibility|site_/.test(n))return "Site configuration";
  return "Game catalogs";
}
function purpose(n,k){
  if(n==="user_role")return "Historical role only";
  if(n==="account")return "Provider identity";
  if(n==="user_catalog_preferences")return "Personal visibility choices";
  if(excluded.includes(n))return "Exclude sensitive authentication artifacts";
  if(/archiv|delet|retir/.test(k))return "Archive or deletion actor";
  if(/access|collabor|invitation|grant/.test(n))return "Scoped grant or invitation";
  if(/owner|player/.test(k))return "Owner or participant";
  if(/author|created/.test(k))return "Creator or author";
  if(/audit|event|history|version|operation/.test(n))return "Recorded historical actor";
  return "Account association";
}
for(const t of tables){
  const n=t.name,cols=Object.keys(t.columns),fks=Object.values(t.foreignKeys);
  const pk=Object.values(t.columns).filter(c=>c.primaryKey).map(c=>c.name).concat(...Object.values(t.compositePrimaryKeys).map(p=>p.columns));
  const refs=fks.filter(f=>f.tableTo==="user").flatMap(f=>f.columnsFrom);
  const soft=cols.filter(c=>!refs.includes(c)&&/^(actor_user_id|author_id|owner_user_id_snapshot)$/.test(c));
  const markers=cols.filter(c=>["archived_at","is_npc","archived","deleted_at"].includes(c));
  const flags=[];
  if(/history|version|event|receipt|audit|decision|revision|operation|log/.test(n))flags.push("retain timeline");
  if(markers.length)flags.push(markers.join(", "));
  if(cols.some(c=>t.columns[c].type.startsWith("json")))flags.push("review embedded IDs");
  if(/terrain|raster|asset|artwork|sprite|appearance/.test(n)||cols.some(c=>/image|url|sha256|file_path/.test(c)))flags.push("pair files and rights");
  const disposition=excluded.includes(n)?"R":account.includes(n)?"T":n==="world_pixel_chunk_overview"?"B":
    flags.includes("retain timeline")?"P":"D";
  const selected=account.includes(n);
  const refTable=!selected&&!excluded.includes(n)&&!!(refs.length||soft.length);
  if(refTable)assert.ok(pk.length);
  const signatures=Object.fromEntries(cols.filter(c=>selected||refTable&&[...pk,...refs,...soft,...markers].includes(c)).map(c=>[c,t.columns[c].type]));
  graph.tables[n]={pk,refs,soft,markers,signatures,disposition};
  const parents=[...new Set(fks.map(f=>f.tableTo))];
  rows.push([n,domain(n),disposition,pk.join(", ")||"composite review",parents.join(", ")||"—",flags.join(", ")||"retain keys"]);
  for(const f of fks)edges.push([n,f.columnsFrom.join(", "),f.tableTo,f.columnsTo.join(", "),f.onDelete]);
  for(const c of [...new Set([...refs,...soft])])ownership.push([n,c,purpose(n,c),domain(n),soft.includes(c)?"Review unbound ID":excluded.includes(n)?"Exclude values":"user → stable ID",soft.includes(c)?"Confirm actor semantics":/grant|access/.test(n)?"Recheck scope":"Keep provenance"]);
}
const table=(headers,data)=>[headers,headers.map(()=>"---"),...data].map(r=>"| "+r.join(" | ")+" |").join("\n");
const report=`# Source migration register

Source ${commit}, ${tag}. Reviewed ${journal.length} ledger entries as source text only. The SQL table set matches the current Drizzle snapshot. This inventory has ${rows.length} tables, ${edges.length} foreign keys, ${ownership.length} account references including unbound candidates, ${graph.enums.length} enum types and ${graph.views.length} view. It does not assert the state of a live database.

| Code | Proposed disposition |
| --- | --- |
| T | Transform and migrate through the account adapter. Retain original role and preference history privately. |
| P | Preserve and migrate historical facts when the owning module is ready. |
| B | Reconstruct derived information after comparing retained originals. Keep source evidence. |
| D | Defer until destination functionality exists. Preserve every source version and reference. |
| R | Candidate for retirement pending owner approval. Exclude authentication artifacts from transfer. No source deletion. |

The view ${graph.views.join(", ")} is a B candidate. Keep its definition with the source release. The Drizzle migration ledger remains source provenance only. No legacy DDL or migration sequence is applied to the destination. Review soft links and payloads before enabling another module. See [the runbook](migration.md) for external roots and ordering.

## Tables

${table(["Source","Future domain","Plan","Source key","Depends on","Preservation"],rows)}

## Account dependencies

Resolve all retained references through the account crosswalk and retain the original row key. Unresolved or deleted actors stay unresolved. Historical authority never grants new access. Session and recovery rows are listed only for scope review.

${table(["Table","Account field","Purpose","Destination domain","Mapping","Risk or requirement"],ownership)}

## Foreign key register

Source deletion rules are recorded for dependency analysis only. Do not propagate deletes.

${table(["From","Fields","To","Referenced fields","Source delete rule"],edges)}
`;
fs.writeFileSync("docs/migration-register.md",report);
fs.writeFileSync(new URL("./source.json",import.meta.url),JSON.stringify(graph,null,1)+"\n");
console.log({commit,tag,tables:rows.length,edges:edges.length,accountFields:ownership.length});
