import type {PoolClient} from "pg";
import {createHash} from "node:crypto";
import {audit,limits,permit,requireThat,rights,type Actor} from "./authority.ts";
import {amount,benefits,codes,permissions,prerequisites,resourceLabels,resources,sources,states,
  type Input,type Plan,type Preview,type Role} from "../features/members/model.ts";

export function textField(input:Input,key:string,max:number,min=1){
  const raw=input[key];
  requireThat(typeof raw==="string" && !raw.includes("\0") && raw.trim().length>=min && raw.trim().length<=max,
    "Check the required fields and text lengths.");
  return raw.trim();
}
function pick<T extends string>(input:Input,key:string,choices:readonly T[]):T{
  const value=textField(input,key,80) as T;
  requireThat(choices.includes(value),"Choose a supported option.");
  return value;
}
function list<T extends string>(input:Input,key:string,choices:readonly T[]):T[]{
  const values=input[key];
  requireThat(Array.isArray(values)&&values.every(v=>choices.includes(v)),"Unsupported selection.");
  return [...new Set<T>(values)].sort();
}
function number(input:Input,key:string,min=0) {
  const n=textField(input,key,7);
  requireThat(/^\d+$/.test(n)&&Number(n)>=min&&Number(n)<=1000000,"Check the slot quantity.");
  return Number(n);
}
function endDate(input:Input,required=false){
  if(!input.until && !required)return null;
  const date=new Date(textField(input,"until",32));
  requireThat(date.getTime()>Date.now()+1000,"Choose a future expiration time.");
  return date.toISOString();
}
export const changes=["role.save","role.assign","role.remove","plan.save","membership.set","membership.cancel",
  "grant.add","grant.reverse","user.status","user.correct","user.revoke"] as const;
const counts=`SELECT r.*,(SELECT count(*)::int FROM staff_assignment WHERE role_id=r.id) AS count FROM staff_role r`;
export async function roleList(db:PoolClient) {
  return (await db.query<Role>(counts+" ORDER BY protected DESC,name")).rows;
}
export async function change(db:PoolClient,actor:Actor,input:Input):Promise<Preview>{
  permit(actor,"admin.enter");
  const action=pick(input,"action",changes);
  const reason=textField(input,"reason",300,3);
  let target:string|null=null, resource:string|null=null;
  // All previews run inside a rolled-back transaction. Confirmation recomputes
  // the impact under the same authorization lock and rejects stale previews.
  async function review(title:string,impact:string,summary:string[],before:unknown,after:unknown){
    const stamp=createHash("sha256").update(JSON.stringify([actor.id,action,target,resource,reason,before,after,impact,summary])).digest("hex");
    if(input.confirm!==undefined){
      requireThat(input.confirm===stamp,"The proposed change has changed. Review it again.");
      await audit(db,actor.id,action,target,resource,reason,before,after);
    }
    return {title,impact,summary,stamp};
  }
  if(action==="role.save"){
    requireThat(actor.owner);
    const id=input.role?textField(input,"role",36):null;
    const old=id?(await db.query<Role>(counts+" WHERE r.id=$1",[id])).rows[0]:null;
    requireThat(!id||old&&!old.protected);
    const name=textField(input,"name",48),description=textField(input,"description",400);
    requireThat(!/^(website owner|owner|administrator)$/i.test(name),"This role name is reserved.");
    const selected=list(input,"permissions",codes);
    for(const p of selected){
      for(const needed of prerequisites[p]??[])requireThat(selected.includes(needed),"Also select "+permissions[needed][1]+".");
    }
    const retired=input.retired===true;
    requireThat(!retired||!!old);
    const values=[name,description,selected,retired];
    if(id)await db.query("UPDATE staff_role SET name=$1,description=$2,permissions=$3,retired=$4 WHERE id=$5 AND NOT protected",[...values,id]);
    else await db.query("INSERT INTO staff_role(name,description,permissions,retired) VALUES ($1,$2,$3,$4)",values);
    resource=id??name;
    return review(retired?"Retire "+name:"Save "+name,(old?.count??0)+" assigned accounts",
      [description,retired?"Permissions will stop immediately.":selected.map(p=>permissions[p][1]).join(", ")||"No permissions",
        selected.includes("admin.enter")?"Includes administrative entry when active.":"No independent administrative entry."],
      old,{name,description,permissions:selected,retired});
  }
  if(action==="plan.save"){
    permit(actor,"plans.manage");
    resource=textField(input,"plan",40);
    requireThat(resource!=="ascendant"||actor.owner);
    const old=(await db.query<Plan>("SELECT * FROM membership_plan WHERE id=$1 FOR UPDATE",[resource])).rows[0];
    requireThat(old);
    const name=textField(input,"name",40),description=textField(input,"description",500),badge=textField(input,"badge",32);
    const campaigns=input.unlimitedCampaigns===true?null:number(input,"campaigns");
    const worlds=input.unlimitedWorlds===true?null:number(input,"worlds");
    const features=list(input,"benefits",Object.keys(benefits) as (keyof typeof benefits)[]);
    const publishing=input.publishing===true,subscribable=input.subscribable===true,active=input.active===true;
    requireThat(resource!=="player"||active&&(campaigns===null||campaigns>=1),"Player must remain active with at least one Campaign.");
    requireThat(!subscribable||active&&!["ascendant","player"].includes(resource),"This plan cannot be offered for subscription.");
    const count=(await db.query("SELECT count(*)::int AS n FROM effective_membership WHERE plan=$1",[resource])).rows[0].n;
    await db.query(`UPDATE membership_plan SET name=$1,description=$2,badge=$3,campaigns=$4,worlds=$5,benefits=$6,
      publishing=$7,subscribable=$8,active=$9 WHERE id=$10`,[name,description,badge,campaigns,worlds,features,publishing,subscribable,active,resource]);
    return review("Update "+old.name,count+" current members",[
      name+" · "+badge,description,"Active Campaigns: "+amount(old.campaigns)+" → "+amount(campaigns),
      "Worlds: "+amount(old.worlds)+" → "+amount(worlds),features.map(k=>benefits[k]).join(", ")||"No optional benefits",
      publishing?"Publishing eligible":"No publishing eligibility",subscribable?"Future subscriptions enabled":"No subscription offer",
      active?"Active":"Retired for new grants. Current terms will continue.","Existing resources are preserved."],
      old,{name,description,badge,campaigns,worlds,benefits:features,publishing,subscribable,active});
  }
  permit(actor,"users.detail");
  target=textField(input,"target",128);
  requireThat(target!==actor.id,"You cannot administer your own account.");
  const person=(await db.query(`SELECT p.status,u.name,u."displayUsername" AS username FROM member_profile p
    JOIN "user" u ON u.id=p.user_id WHERE p.user_id=$1 FOR UPDATE OF p`,[target])).rows[0];
  requireThat(person);
  const other=await rights(db,target);
  requireThat(!other.owner && (actor.owner || other.permissions.every(p=>actor.permissions.includes(p)) &&
    !other.permissions.includes("roles.assign") && !(await db.query("SELECT FROM staff_assignment a JOIN staff_role r ON r.id=a.role_id WHERE a.user_id=$1 AND r.protected",[target])).rowCount));
  const who="@"+person.username+" · one account";
  if(action==="role.assign"||action==="role.remove"){
    permit(actor,"roles.assign");
    resource=textField(input,"role",36);
    const role=(await db.query<Role>(counts+" WHERE r.id=$1",[resource])).rows[0];
    const add=action==="role.assign";
    requireThat(role&&(!add||!role.retired));
    requireThat(actor.owner||!role.protected&&!role.permissions.includes("roles.assign")&&role.permissions.every(p=>actor.permissions.includes(p)));
    const result=add?await db.query("INSERT INTO staff_assignment(user_id,role_id,assigned_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",[target,resource,actor.id]):
      await db.query("DELETE FROM staff_assignment WHERE user_id=$1 AND role_id=$2",[target,resource]);
    requireThat(result.rowCount,"The role assignment has changed. Reload the account.");
    return review((add?"Assign ":"Remove ")+role.name,who,[role.permissions.map(p=>permissions[p][1]).join(", ")||"No permissions"],
      {assigned:!add,permissions:other.permissions},{assigned:add,permissions:(await rights(db,target)).permissions});
  }
  if(action.startsWith("user.")){
    permit(actor,"users.manage");
    if(action==="user.correct"){
      const name=textField(input,"name",128);
      await db.query('UPDATE "user" SET name=$1,"updatedAt"=now() WHERE id=$2',[name,target]);
      return review("Correct display name",who,[person.name+" → "+name],{name:person.name},{name});
    }
    const status=action==="user.status"?pick(input,"status",["active","suspended","disabled"] as const):person.status;
    if(action==="user.status"){
      requireThat(status!==person.status && person.status!=="pending","Choose a different valid status.");
      await db.query("UPDATE member_profile SET status=$1 WHERE user_id=$2",[status,target]);
    }
    const remove=status!=="active"||action==="user.revoke";
    const revoked=remove?(await db.query('DELETE FROM session WHERE "userId"=$1',[target])).rowCount:0;
    return review(action==="user.revoke"?"Revoke sessions":"Set status to "+states[status],who,
      [states[person.status]+" → "+states[status],revoked+" sessions will end."],{status:person.status},{status,revoked});
  }
  const before=await limits(db,target);
  let description:string,previous:unknown,result:unknown;
  if(action.startsWith("membership.")){
    permit(actor,"plans.assign");
    const term=(await db.query("SELECT plan,source,ends_at,cancel_at_end,id FROM effective_membership WHERE user_id=$1",[target])).rows[0];
    requireThat(actor.owner||term.plan!=="ascendant");
    requireThat(term.source!=="subscription","Verified subscriptions require the future billing workflow.");
    previous=term;
    if(action==="membership.cancel"){
      requireThat(term.ends_at&&!term.cancel_at_end,"Only a current term with an end date can be scheduled to end.");
      await db.query("UPDATE membership_term SET cancel_at_end=true WHERE id=$1",[term.id]);
      resource=term.plan;
      description="End membership on "+term.ends_at.toISOString();
      result={...term,cancel_at_end:true};
    }else{
      resource=textField(input,"plan",40);
      const plan=(await db.query<Plan>("SELECT * FROM membership_plan WHERE id=$1 AND active",[resource])).rows[0];
      requireThat(plan && (resource!=="ascendant"||actor.owner));
      const source=resource==="player"?"free":resource==="ascendant"?"lifetime":
        pick(input,"source",["complimentary","development","lifetime"] as const);
      const until=["free","lifetime"].includes(source)?null:endDate(input,source==="complimentary");
      await db.query("UPDATE membership_term SET closed_at=now() WHERE user_id=$1 AND source<>'free' AND closed_at IS NULL",[target]);
      if(source!=="free")await db.query(`INSERT INTO membership_term(user_id,plan,source,ends_at,granted_by,reason)
        VALUES ($1,$2,$3,$4,$5,$6)`,[target,resource,source,until,actor.id,reason]);
      result={plan:resource,source,until};
      description=plan.name+" · "+sources[source]+(until?" through "+until:"");
    }
  }else{
    permit(actor,"slots.manage");
    if(action==="grant.add"){
      const key=pick(input,"resource",resources),quantity=number(input,"quantity",1);
      const source=pick(input,"source",["development","complimentary","correction"] as const);
      const until=endDate(input);
      const ref=textField(input,"reference",64);
      requireThat(/^[a-f0-9-]{36}$/.test(ref));
      resource="manual:"+ref;
      await db.query(`INSERT INTO allowance_grant(reference,user_id,resource,quantity,source,ends_at,actor,reason)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,[resource,target,key,quantity,source,until,actor.id,reason]);
      description="Add "+quantity+" · "+resourceLabels[key]+" · "+sources[source]+(until?" through "+until:" · Permanent");
      previous=null; result={key,quantity,source,until};
    }else{
      resource=textField(input,"grant",36);
      const {rows:[g]}=await db.query(`UPDATE allowance_grant SET reversed_at=now(), reversed_by=$1,reversal_reason=$2
        WHERE id=$3 AND user_id=$4 AND reversed_at IS NULL AND source<>'purchase'
        RETURNING source,resource,quantity,ends_at`,[actor.id,reason,resource,target]);
      requireThat(g);
      previous=g;result={reversed:true};
      description="Reverse "+g.quantity+" · "+resourceLabels[g.resource as keyof typeof resourceLabels];
    }
  }
  const after=await limits(db,target);
  return review(description,who,resources.map(k=>resourceLabels[k]+": "+amount(before[k].total)+" → "+amount(after[k].total))
    .concat("Owned resources will be preserved."),{value:previous,limits:before},{value:result,limits:after});
}
