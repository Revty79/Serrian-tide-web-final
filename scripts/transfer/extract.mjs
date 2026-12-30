import {randomUUID} from "node:crypto";
import catalog from "./source.json" with {type:"json"};

const fields={
  users:["user","id","username","display_username","name","email","email_verified","image","created_at","updated_at"],
  accounts:["account","id","user_id","account_id","provider_id","issuer","password","created_at","updated_at"],
  preferences:["user_catalog_preferences",...Object.keys(catalog.tables.user_catalog_preferences.signatures)],
  roles:["user_role","user_id","role","created_at"]
};
const quote=s=>{if(!/^[a-z][a-z0-9_]*$/.test(s))throw Error("Unknown identifier");return '"'+s+'"';};
const types={serial:"integer",timestamp:"timestamp without time zone"};
export function checkSchema(rows,synthetic=false){
  const found=new Map();
  for(const c of rows){
    if(!found.has(c.name))found.set(c.name,new Map());
    found.get(c.name).set(c.field,c.type);
  }
  const mismatches=[];
  for(const [name,{signatures,disposition}] of Object.entries(catalog.tables)){
    const cols=found.get(name);
    if(!cols){if(!synthetic||disposition==="T")mismatches.push("missing table");continue;}
    for(const [k,t] of Object.entries(signatures))if(cols.get(k)!==(types[t]??t))mismatches.push("column drift");
    if(disposition==="T"&&cols.size!==Object.keys(signatures).length)mismatches.push("unexpected identity fields");
  }
  for(const k of found.keys())if(!Object.hasOwn(catalog.tables,k))mismatches.push("unreviewed domain");
  if(mismatches.length)throw Error("Schema drift");
  return [...found.keys()];
}

export async function extract(client,{database,role,zone,commit,synthetic=false}){
  if(commit!==catalog.commit||!zone||!database||!role)throw Error("Review source release and time zone");
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try{
    const {rows:[identity]}=await client.query(`SELECT current_database() AS db,current_user AS actor,current_setting('transaction_read_only') AS ro,
      r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolbypassrls OR r.rolreplication AS privileged,
      EXISTS(SELECT FROM pg_timezone_names WHERE name=$1) AS zone,
      EXISTS(SELECT FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p') AND
       (has_table_privilege(c.oid,'INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(c.oid,'UPDATE,INSERT') OR c.relrowsecurity)) AS unsafe
      FROM pg_roles r WHERE r.rolname=current_user`,[zone]);
    if(identity.db!==database||identity.actor!==role||identity.ro!=="on"||identity.privileged||identity.unsafe||!identity.zone)throw Error("Source privilege or identity mismatch");
    await client.query("SET LOCAL search_path=pg_catalog,public");
    await client.query("SET LOCAL statement_timeout='60s'");
    const meta=(await client.query(`SELECT c.relname AS name,a.attname AS field,format_type(a.atttypid,a.atttypmod) AS type
      FROM pg_class c JOIN pg_attribute a ON a.attrelid=c.oid WHERE c.relnamespace='public'::regnamespace
      AND c.relkind IN ('r','p') AND a.attnum>0 AND NOT a.attisdropped ORDER BY 1,2`)).rows;
    const tables=checkSchema(meta,synthetic);
    const data={format:1,source:"serrian-tide-website",commit,tag:catalog.tag,history:catalog.history,synthetic,zone,
      batch:randomUUID(),captured:new Date().toISOString(),tables:tables.length,links:[]};
    for(const [label,[table,...cols]] of Object.entries(fields)){
      const select=cols.map(k=>k.endsWith("_at")?`(${quote(k)} AT TIME ZONE $1)::text AS ${quote(k)}`:quote(k));
      data[label]=(await client.query("SELECT "+select.join(",")+" FROM public."+quote(table)+" ORDER BY 1,2",[zone])).rows;
    }
    for(const name of tables){
      const {pk,refs,soft,markers,disposition}=catalog.tables[name];
      if(["T","R"].includes(disposition)||!refs.length&&!soft.length)continue;
      const owners=[...new Set([...refs,...soft])];
      const cols=[...new Set([...pk,...owners,...markers])];
      const select=cols.map(c=>c.endsWith("_at")?quote(c)+" IS NOT NULL AS "+quote(c):quote(c));
      const rows=(await client.query("SELECT "+select.join(",")+" FROM public."+quote(name)+" WHERE "+
        owners.map(c=>quote(c)+" IS NOT NULL").join(" OR ")+" ORDER BY "+pk.map(quote).join(","))).rows;
      for(const row of rows)for(const field of owners)if(row[field]!=null)data.links.push({table:name,field,user_id:row[field],
        key:pk.map(k=>row[k]),soft:soft.includes(field),flags:Object.fromEntries(markers.map(k=>[k,row[k]]))});
    }
    await client.query("COMMIT");
    return data;
  }catch(e){await client.query("ROLLBACK");throw e;}
}

export function assertSource(data){
  if(data.format!==1||data.source!=="serrian-tide-website"||data.commit!==catalog.commit||data.history!==catalog.history||
    data.tag!==catalog.tag||!data.batch||!data.zone||!Array.isArray(data.links))throw Error("Unknown source version");
  for(const [name,[,...keys]] of Object.entries(fields)){
    if(!Array.isArray(data[name])||data[name].some(row=>keys.some(k=>!Object.hasOwn(row,k))||
      Object.keys(row).some(k=>!keys.includes(k)&&!(name==="users"&&k==="restriction"))))throw Error("Unexpected fields");
  }
  for(const link of data.links){
    const t=catalog.tables[link.table];
    if(!t||["R","T"].includes(t.disposition)||![...t.refs,...t.soft].includes(link.field)||link.key.length!==t.pk.length||
      Object.keys(link.flags).some(k=>!t.markers.includes(k))||Object.keys(link).some(k=>!["table","field","user_id","key","soft","flags"].includes(k)))throw Error("Unexpected reference");
  }
}
export function grants(){
  const statements=[];
  for(const [table,...keys] of Object.values(fields))statements.push([table,keys]);
  for(const [table,{signatures,disposition}] of Object.entries(catalog.tables)){
    if(!["R","T"].includes(disposition)&&Object.keys(signatures).length)statements.push([table,Object.keys(signatures)]);
  }
  return statements.map(([table,keys])=>"GRANT SELECT ("+keys.map(quote).join(",")+") ON public."+quote(table)+" TO serrian_export_reader;").join("\n");
}
