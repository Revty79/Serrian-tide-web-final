"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import type {AdminData} from "@/server/queries";
import {benefits,can,codes,gb,usd,permissions,resources,resourceLabels,type Plan,type Permission,type Role} from "./model";
import {Products} from "./hosting";
import {Action,Check,PlanCard,Tip} from "./workspace";

function EditorTitle({title}:{title:string}){
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus();},[]);
  return <h2 ref={heading} tabIndex={-1}>{title}</h2>;
}

function RoleEditor({role,close}:{role?:Role;close:()=>void}){
  const [q,filter]=useState("");
  const [selected,select]=useState<Permission[]>(role?.permissions??[]);
  const items=codes.filter(k=>permissions[k].join(" ").toLowerCase().includes(q.toLowerCase())||k.includes(q.toLowerCase()));
  return <section className="panel stack">
    <EditorTitle title={role?"Edit "+role.name:"Create custom role"}/>
    <p>Only implemented permissions are listed. Include Open Admin for independent entry. A name alone never grants authority.</p>
    <Action label="Save role" action="role.save" extra={{role:role?.id,permissions:selected}} cancel={close} onSuccess={close}>
      <div className="grid">
        <label>Role name<input name="name" required maxLength={48} defaultValue={role?.name}/></label>
        <label>Description<input name="description" required maxLength={400} defaultValue={role?.description}/></label>
      </div>
      <label>Search permissions<input type="search" value={q} onChange={e=>filter(e.target.value)} placeholder="Search by name, area or purpose"/></label>
      <small>{selected.length} selected · {role?.count??0} assigned accounts</small>
      {!items.length&&<p>No permissions matched.</p>}
      {[...new Set(items.map(k=>permissions[k][0]))].map(group=><div className="stack" key={group}>
        <h3>{group}</h3><div className="grid">
          {items.filter(k=>permissions[k][0]===group).map(key=>{
            const [,title,description,sensitive]=permissions[key];
            return <div key={key} className={"tile permission"+(selected.includes(key)?" selected":"")}>
              <label className="check"><input type="checkbox" checked={selected.includes(key)}
                onChange={e=>select(e.target.checked?[...selected,key]:selected.filter(k=>k!==key))}/>{title}</label>
              <small>{description}</small>{sensitive&&<strong>Sensitive</strong>}
            </div>;
          })}
        </div>
      </div>)}
      {role&&<Check name="retired" label="Retire role and stop its permissions for every assignee" checked={role.retired}/>}
    </Action>
  </section>;
}
export function Roles({data}:{data:AdminData}){
  const [editing,set]=useState<Role|"new"|null>(null);
  return <>
    <section className="panel stack">
      <div className="row"><h2 id="definitions">Staff roles</h2><Tip label="Staff roles">Membership and staff authority are separate. Permissions combine across active roles. The Website Owner alone edits roles or assigns Administrator.</Tip>
        {data.access.owner&&!editing&&<button className="primary" onClick={()=>set("new")}>Create role</button>}</div>
      {can(data.access,"roles.assign")&&<div className="notice">
        <p>To assign a role, open <Link prefetch={false} href="/admin/users">User Management</Link>, choose Inspect on another account and find Administrative roles.</p>
        {!data.access.owner&&<p>Only the Website Owner can grant Administrator or create custom roles. You can assign custom roles within your own permissions.</p>}
        {!data.access.owner&&!data.roles.some(r=>!r.protected&&!r.retired)&&<p>There are no active custom roles yet.</p>}
      </div>}
      <div className="grid">
        {data.roles.map(role=><div className="tile stack" key={role.id}>
          <h3>{role.name}</h3><p>{role.description}</p><small>{role.count} assigned · {role.protected?"Protected":role.retired?"Retired":"Active"}</small>
          <details><summary>{role.permissions.length} permissions</summary>
            {role.permissions.map(key=><p key={key}><strong>{permissions[key][1]}</strong> · {permissions[key][2]}</p>)}
          </details>
          <div className="row">
            {can(data.access,"users.read")&&<a href={"/admin/users?role="+role.id}>Assigned users</a>}
            {data.access.owner&&!role.protected&&<button onClick={()=>set(role)}>Edit {role.name}</button>}
          </div>
        </div>)}
      </div>
    </section>
    {editing&&<RoleEditor role={editing==="new"?undefined:editing} key={editing==="new"?"new":editing.id} close={()=>set(null)}/>}
  </>;
}
function Quota({plan,field}:{plan:Plan;field:typeof resources[number]}){
  const [all,set]=useState(plan[field]===null);
  return <div><label>{resourceLabels[field]}<input type="number" name={field} min={field==="campaigns"&&plan.id==="player"?1:0}
    max={1000000} defaultValue={plan[field]??0} disabled={all} required/></label>
    <label className="check"><input type="checkbox" checked={all} name={field==="campaigns"?"unlimitedCampaigns":"unlimitedWorlds"}
      onChange={e=>set(e.target.checked)}/>Unlimited {resourceLabels[field]}</label></div>;
}
export function Plans({data}:{data:AdminData}){
  const [edit,set]=useState<Plan>();
  return <>
    <div className="row"><h2 id="definitions">Included benefits</h2>
      <Tip label="Included benefits">Changes affect all current members of this plan. Additional slots are separate. Retirement stops new grants and preserves existing terms. Unlimited removes the numeric cap.</Tip></div>
    <div className="grid">
      {data.definitions.map(p=><PlanCard key={p.id} plan={p}>
        <strong>{data.counts.find(c=>c.plan===p.id)?.count??0} current members</strong>
        {can(data.access,"users.read")&&<a href={"/admin/users?plan="+p.id}>Review accounts</a>}
        {can(data.access,"plans.manage")&&(p.id!=="ascendant"||data.access.owner)&&
          <button onClick={()=>set(p)}>Edit {p.name}</button>}
      </PlanCard>)}
    </div>
    <Products products={data.products} edit={can(data.access,"plans.manage")}/>
    {edit&&<section className="panel stack" key={edit.id}>
      <EditorTitle title={"Edit "+edit.name}/>
      <Action label="Preview impact" action="plan.save" extra={{plan:edit.id}} onSuccess={()=>set(undefined)} cancel={()=>set(undefined)}>
        <div className="grid">
          <label>Membership name<input name="name" required maxLength={40} defaultValue={edit.name}/></label>
          <label>Badge<input name="badge" required maxLength={32} defaultValue={edit.badge}/></label>
        </div>
        <label>Plan description<textarea name="description" required maxLength={500} defaultValue={edit.description}/></label>
        <div className="grid">{resources.map(k=><Quota key={k} plan={edit} field={k}/>)}</div>
        <div className="grid">
          <label>Pooled storage (GB)<input inputMode="decimal" name="storage" defaultValue={gb(edit.storage_bytes??"0").split(" ")[0]}/></label>
          <Check name="unlimitedStorage" label="Unlimited storage" checked={edit.storage_bytes===null}/>
          {edit.monthly_cents!==null&&edit.annual_cents!==null&&<>
            <label>Monthly price (USD)<input name="monthly" inputMode="decimal" required defaultValue={usd(edit.monthly_cents).slice(1)}/></label>
            <label>Annual price (USD)<input name="annual" inputMode="decimal" required defaultValue={usd(edit.annual_cents).slice(1)}/></label>
          </>}
        </div>
        <div className="grid">{(Object.keys(benefits) as (keyof typeof benefits)[]).map(k=>
          <Check key={k} name={"benefit-"+k} label={benefits[k]} checked={edit.benefits.includes(k)}/>)}
          <Check name="publishing" label="Eligible to publish authorized content" checked={edit.publishing}/>
          <Check name="subscribable" label="Eligible for future subscriptions" checked={edit.subscribable} disabled={["player","ascendant"].includes(edit.id)}/>
          <Check name="active" label="Active for new grants" checked={edit.active} disabled={edit.id==="player"}/>
        </div>
      </Action>
    </section>}
  </>;
}
