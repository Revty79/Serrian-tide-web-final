import {createHash} from "node:crypto";
import {assertSource} from "./extract.mjs";
import {validate} from "../../src/app/login/validation.ts";

export const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const normalize=x=>typeof x==="string"?x.trim().toLowerCase():"";
const empty=x=>typeof x!=="string"||!x.trim();
function index(rows,key){
  const out=new Map();
  for(const row of rows){
    const k=key(row);
    if(!out.has(k))out.set(k,[]);
    out.get(k).push(row);
  }
  return out;
}
const group=(rows)=>index(rows,r=>r.user_id);
const repeated=(map,k)=>(map.get(k)?.length??0)>1;
const byProvider=a=>JSON.stringify([a.provider_id,a.account_id]);
const validDate=d=>typeof d==="string"&&Number.isFinite(Date.parse(d))&&/(Z|[+-]\d{2}(:?\d{2})?)$/.test(d);
export function classify(data,current){
  assertSource(data);
  const users=index(data.users,u=>u.id),credentials=group(data.accounts),roles=group(data.roles),preferences=group(data.preferences);
  const refs=group(data.links);
  const names=index(data.users,u=>normalize(u.username)),emails=index(data.users,u=>normalize(u.email));
  const providers=index(data.accounts,byProvider),accountIDs=index(data.accounts,a=>a.id);
  const destNames=index(current.users,u=>normalize(u.username)),destEmails=index(current.users,u=>normalize(u.email));
  const destProviders=index(current.accounts,byProvider),destKeys=index(current.accounts,a=>a.id);
  const orphans=[...data.accounts,...data.roles,...data.preferences,...data.links].filter(x=>!users.has(x.user_id));
  const records=data.users.map((user,i)=>{
    const {id}=user;
    const list=credentials.get(id)??[],staff=roles.get(id)??[],prefs=preferences.get(id)??[],links=refs.get(id)??[];
    const sourceVersion=digest([user,list,staff,prefs,links]);
    const prior=current.maps.get(id);
    const reasons=new Set();
    let state="ready";
    const flag=(kind,reason)=>{if(state==="ready")state=kind;reasons.add(reason);};
    if(user.restriction==="archived")flag("review","archived source");
    else if(prior){
      if(prior.source_version!==sourceVersion||prior.target_version!==current.versions.get(prior.target_key)){
        const from=prior.source_version!==sourceVersion,to=prior.target_version!==current.versions.get(prior.target_key);
        flag("changed",from&&to?"both changed":from?"source changed":"destination changed");
      }else state="unchanged";
    }else{
      const name=normalize(user.username),email=normalize(user.email);
      if(empty(id)||empty(name)||empty(user.display_username)||empty(user.name)||empty(email))flag("missing","missing identity");
      if(repeated(users,id)||current.versions.has(id))flag("conflict","user ID");
      if(name&&(repeated(names,name)||destNames.has(name)))flag("conflict","username");
      if(email&&(repeated(emails,email)||destEmails.has(email)))flag("conflict","email");
      if(current.protected.has(id))flag("conflict","prior benefits or authority");
      const form=new globalThis.FormData();
      form.set("email",email);form.set("username",name);form.set("name",user.name??"");
      const {errors}=validate("create",form);
      if(errors.email||errors.username||errors.name||name!==user.username||user.display_username?.toLowerCase()!==name||
         user.name?.length>128||typeof user.email_verified!=="boolean"||!validDate(user.created_at)||!validDate(user.updated_at))flag("review","identity format");
      if(user.restriction!=null)flag("review","restriction");
      if(links.some(l=>l.soft))flag("review","unconfirmed account reference");
      if(!list.length)flag("missing","credential missing");
      if(list.length>1)flag("conflict","multiple providers or records");
      for(const a of list){
        if(empty(a.id)||a.account_id!==id||!validDate(a.created_at)||!validDate(a.updated_at))flag("invalid","provider relationship");
        if(a.provider_id!=="credential"||a.issuer!=="local:credential")flag("review","provider or issuer");
        if(destKeys.has(a.id)||destProviders.has(byProvider(a))||repeated(providers,byProvider(a))||repeated(accountIDs,a.id))flag("conflict","provider key");
        if(typeof a.password!=="string"||!/^([a-f0-9]{32}):([a-f0-9]{128})$/.test(a.password))flag("incompatible","credential format");
      }
      if(staff.some(r=>!["admin","god","player"].includes(r.role)||!validDate(r.created_at))||
        staff.length!==new Set(staff.map(r=>r.role)).size||!staff.length)flag("review","role exception");
      if(prefs.length>1||prefs.some(p=>Object.entries(p).some(([k,v])=>k.endsWith("_visibility")&&!["canon","canon-and-mine","mine"].includes(v))))flag("review","preference exception");
    }
    return {ref:"U"+String(i+1).padStart(4,"0"),state,reasons:[...reasons],id,sourceVersion,user,
      credentials:list,roles:staff,prefs,links,prior:prior?.target_key,
      reviewAuthority:staff.some(r=>r.role!=="player"),proposed:["ready","unchanged"].includes(state)?"player":"hold"};
  });
  const missing=[...current.maps.keys()].filter(id=>!users.has(id));
  return {records,orphans,missing};
}
export function summary({records,orphans,missing},data){
  const count=fn=>records.filter(fn).length;
  const outcomes={};
  for(const r of records)outcomes[r.state]=(outcomes[r.state]??0)+1;
  const reason=k=>count(r=>r.reasons.includes(k));
  return {source:records.length,outcomes,eligible:outcomes.ready??0,previous:outcomes.unchanged??0,
    unresolved:records.length-(outcomes.ready??0)-(outcomes.unchanged??0),missingSource:missing.length,
    usernameConflicts:reason("username"),emailConflicts:reason("email"),idConflicts:reason("user ID"),
    credentialExceptions:count(r=>r.reasons.some(k=>k.startsWith("credential"))),
    providerExceptions:count(r=>r.reasons.some(k=>k.includes("provider"))),
    missingInformation:count(r=>r.reasons.some(k=>k.startsWith("missing")||k==="credential missing")),
    roles:data.roles.length,privilegeReviews:count(r=>r.reviewAuthority),ownershipReferences:data.links.length,
    orphanRecords:orphans.length,orphanProviders:orphans.filter(r=>r.provider_id).length};
}
export function manifest(data,plan,maps){
  return {batch:data.batch,commit:data.commit,history:data.history,zone:data.zone,captured:data.captured,source:data.source,
    missingSource:plan.missing,orphanReferences:plan.orphans.map(r=>({user:r.user_id,table:r.table??(r.provider_id?"account":r.role?"user_role":"preferences"),key:r.key??r.id,reason:"missing identity"})),
    identities:plan.records.map(r=>({ref:r.ref,id:r.id,state:r.state,reasons:r.reasons,version:r.sourceVersion,target:maps.get(r.id)?.target_key??null,
      membership:r.proposed,staff:[],review:r.reviewAuthority,roles:r.roles,preferences:r.prefs,imageReference:r.user.image,
      originalEmail:r.user.email,providers:r.credentials.map(p=>({id:p.id,issuer:p.issuer,provider:p.provider_id,account:p.account_id})),links:r.links}))};
}
