"use client";
import {useState} from "react";
import type {AdminData} from "@/server/queries";
import {can,date,permissions,units,gb,sections,sources,states,type Detail,type Section} from "./model";
import {Action,Allowances,Shell,stepsFor,Tip} from "./workspace";
import {Browse,Events} from "./records";
import {HostingPanel} from "./hosting";
import {Roles,Plans} from "./editors";

function Membership({data,user}:{data:AdminData;user:Detail}){
  const current=user.membership!;
  const defs=data.definitions;
  const name=(id:string)=>defs.find(p=>p.id===id)?.name;
  const [plan,select]=useState(current.plan);
  const [kind,source]=useState("development");
  const special=plan==="ascendant"||plan==="player";
  const editable=can(data.access,"plans.assign")&&!user.protectedStaff&&current.source!=="subscription"&&
    (current.plan!=="ascendant"||data.access.owner);
  return <section className="panel stack">
    <div className="row"><h2 id="term">Membership</h2><Tip label="Membership terms">Manual terms are never payments. Ending a term restores free Player benefits. Permanent additional slots stay with the account. Ascendant is a lifetime award from the Website Owner.</Tip></div>
    <p><strong>{name(current.plan)}</strong> · {sources[current.source]}</p>
    {current.ends_at&&<p>{current.cancel_at_end?"Cancellation scheduled":"Expires"} · {date(current.ends_at)}</p>}
    <details><summary>Membership history</summary>
      {user.history?.map((term,i)=><p key={i}>{name(term.plan)} · {sources[term.source]} · {date(term.starts_at)}
        {term.closed_at?" · Closed "+date(term.closed_at):term.ends_at?" · Ends "+date(term.ends_at):""}</p>)}
    </details>
    {editable&&<>
      <Action action="membership.set" extra={{target:user.userId,plan,source:kind}} label="Review membership">
        <label>New membership<select value={plan} onChange={e=>select(e.target.value)}>
          {defs.filter(p=>p.active&&(p.id!=="ascendant"||data.access.owner)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        {special?<small>{plan==="ascendant"?"Complimentary lifetime · owner only":"Return to free Player access"}</small>:
          <><label>Grant type<select value={kind} onChange={e=>source(e.target.value)}>
            <option value="development">Development grant</option><option value="complimentary">Complimentary temporary</option>
            <option value="lifetime">Complimentary lifetime</option>
          </select></label>
          {kind!=="lifetime"&&<label>End time · local {kind==="development"?"(optional)":""}<input type="datetime-local" name="until" required={kind==="complimentary"}/></label>}</>}
      </Action>
      {current.ends_at&&!current.cancel_at_end&&<Action action="membership.cancel" extra={{target:user.userId}} label="Schedule end at expiration"/>}
    </>}
  </section>;
}
function Extras({data,user}:{data:AdminData;user:Detail}){
  const editable=can(data.access,"slots.manage")&&!user.protectedStaff;
  return <>
    <section className="panel stack"><Allowances limits={user.limits!}/></section>
    {user.hosting&&<HostingPanel info={user.hosting} target={editable?user.userId:undefined}/>}
    <section className="panel stack">
    <h3 id="grants">Administrative grant history</h3>
    {!user.grants?.length&&<p>No separate administrative grants.</p>}
    {user.grants?.map(g=><div className="tile stack" key={g.id}>
      <p><strong>+{g.resource==="storage"?gb(g.quantity):g.quantity} {units[g.resource]}</strong> · {sources[g.source]} · {g.ends_at?"Temporary":"Permanent"}</p>
      <small>{date(g.starts_at)} {g.ends_at?" through "+date(g.ends_at):""}</small><p>{g.reason}</p>
      {g.reversed_at?<p>Reversed {date(g.reversed_at)} · {g.reversal_reason}</p>:editable&&g.source!=="purchase"&&
        <details><summary>Reverse grant</summary>
          <Action label="Review reversal" action="grant.reverse" extra={{grant:g.id,target:user.userId}}/>
        </details>}
    </div>)}
    {editable&&<details><summary>Additional administrative grant</summary>
      <div className="row"><h3>Manual exception</h3><Tip label="Grant duration">Use recurring hosting above for ordinary add-ons. Only leave the end time blank for an authorized permanent grant. Development grants exercise capacity without recording a purchase or payment. Reversing a grant never deletes existing content.</Tip></div>
      <Action key={user.grants?.length} action="grant.add" extra={{target:user.userId}} label="Preview allowance">
        <div className="grid">
          <label>Resource<select name="resource"><option value="worlds">World slots</option><option value="campaigns">Active Campaign slots</option><option value="storage">Storage (GB)</option></select></label>
          <label>Quantity<input type="number" name="quantity" min="0.000000001" step="any" max={1000000} required defaultValue={1}/></label>
          <label>Allowance source<select name="source"><option value="development">Development grant</option><option value="complimentary">Complimentary</option><option value="correction">Administrative correction</option></select></label>
          <label>End time · local (blank for permanent)<input type="datetime-local" name="until"/></label>
        </div>
      </Action>
    </details>}
  </section></>;
}
function Assignments({data,user}:{data:AdminData;user:Detail}){
  const {access}=data;
  function allowed(id:string){
    const r=data.roles.find(role=>role.id===id);
    return r&&!user.protectedStaff&&can(access,"roles.assign")&&(access.owner||!r.protected&&
      !r.permissions.includes("roles.assign")&&r.permissions.every(k=>access.permissions.includes(k)));
  }
  const choices=data.roles.filter(r=>!r.retired&&!user.rolesList?.some(k=>r.id===k.id)&&allowed(r.id));
  return <section className="panel stack">
    <div className="row"><h2 id="assignments">Administrative roles</h2><Tip label="Administrative roles">Roles combine. Removing one role does not remove rights supplied by another. Only the owner may assign Administrator. You cannot edit your own access.</Tip></div>
    {!user.rolesList?.length&&<p>No staff role assigned.</p>}
    {user.rolesList?.map(role=><div className="tile stack" key={role.id}>
      <h3>{role.name}{role.retired?" · Retired":""}</h3>
      {allowed(role.id)&&<details><summary>Remove {role.name}</summary>
        <Action label="Review removal" action="role.remove" extra={{role:role.id,target:user.userId}}/>
      </details>}
    </div>)}
    <details><summary>Effective permissions ({user.effective?.length})</summary>
      <small>Current role grants apply only while the account is active.</small>
      {user.effective?.map(code=><p key={code}>{permissions[code][1]}</p>)}
    </details>
    {choices.length>0&&<Action action="role.assign" label="Review assignment" extra={{target:user.userId}}>
      <label>Assign role<select name="role" required defaultValue=""><option value="">Choose a role</option>
        {choices.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
      </select></label>
    </Action>}
    {choices.length===0&&can(access,"roles.assign")&&<p className="notice">
      {user.protectedStaff?"You cannot assign roles to yourself or to a protected account.":
        access.owner?"All active roles are already assigned. You can create roles in Roles & Permissions.":
        "No other roles are available to assign. Only the Website Owner can grant Administrator or create custom roles. You can assign custom roles within your own permissions."}
    </p>}
  </section>;
}

function AccountDetail({data,user,area}:{data:AdminData;user:Detail;area:Section}){
  const editable=!user.protectedStaff&&can(data.access,"users.manage");
  const target=user.userId;
  return <>
    <section className="panel stack">
      <div className="row"><h2 id="identity">@{user.username}</h2><span className="badge">{states[user.status]}</span>
        {user.owner&&<strong>Website Owner</strong>}
        <Tip label="Account status">Suspended and disabled accounts keep their data but cannot sign in. Reinstatement requires an explicit action. Pending accounts require email verification.</Tip></div>
      <p>{user.name}{user.email?" · "+user.email:""} · {user.verified?"Email verified":"Email unverified"}</p>
      <small>Created {date(user.created)} · Last sign-in {date(user.last_login)}</small>
      {user.communication&&<p>Community · {user.communication} · <a href={"/admin/community?member="+encodeURIComponent(user.username)}>Review communication access</a></p>}
      {user.protectedStaff&&<p>Your current authority does not permit changes to this account.</p>}
      <div className="row"><a href={"/admin/"+area}>← Back to results</a>
        {area==="users"&&user.limits&&<a href={"/admin/allowances?user="+encodeURIComponent(target)}>Manage allowances</a>}
        {area==="allowances"&&<a href={"/admin/users?user="+encodeURIComponent(target)}>Open account details</a>}</div>
    </section>
    {area==="users"&&<div className="grid">
      {user.membership&&<Membership data={data} user={user}/>}
      {user.rolesList&&<Assignments data={data} user={user}/>}
      {editable&&<section className="panel stack">
        <h2 id="account-action">Account access</h2>
        {user.status!=="pending"&&<Action key={user.status} label="Review status" action="user.status" extra={{target}}>
          <label>New account status<select required name="status" defaultValue=""><option value="">Choose status</option>
            {["active","suspended","disabled"].filter(s=>s!==user.status).map(s=><option key={s} value={s}>{states[s]}</option>)}
          </select></label>
          <small>Suspension and disabling end all active sessions. Restoring access requires a fresh sign-in.</small>
        </Action>}
        <details><summary>Revoke all sessions</summary><Action label="Review session revocation" action="user.revoke" extra={{target}}/></details>
        <details><summary>Correct display name</summary><Action label="Review correction" action="user.correct" extra={{target}}>
          <label>Display name<input name="name" required defaultValue={user.name} maxLength={128}/></label>
        </Action></details>
      </section>}
    </div>}
    {user.limits&&<Extras user={user} data={data}/>}
    {user.events&&<section className="panel stack"><h2>Recent activity</h2><Events events={user.events}/></section>}
  </>;
}

function Overview({data}:{data:AdminData}){
  const t=data.totals!;
  const metrics=[["Registered accounts",t.accounts],...Object.entries(states).map(([k,label])=>[label,t.status[k]??0]),
    ["Active Admin access",t.admins],["Additional World slots",t.worlds],["Additional Campaign slots",t.campaigns]];
  return <>
    <section className="panel stack">
      <h2 id="health">Service health</h2>
      <p>Account database responding · Authenticated session verified</p>
      <div className="grid">{metrics.map(([k,n])=><div key={k} className="tile">{k}<p className="amount">{n}</p></div>)}</div>
      <small>Active additional grants only. Usage tracking and commercial activity are unavailable.</small>
    </section>
    <section className="panel stack"><h2 id="distribution">Current memberships</h2><div className="grid">{data.definitions.map(p=>
      <div key={p.id} className="tile">{p.name}<p className="amount">{t.members[p.id]??0}</p></div>)}</div></section>
    {can(data.access,"audit.read")&&<section className="panel stack"><h2>Recent activity</h2><Events events={data.activity}/></section>}
  </>;
}

export function Office({data,area,role,plan}:{data:AdminData;area:Section;role?:string;plan?:string}){
  const [title,intro]=sections[area];
  const items:[string,string,string][]=[];
  if(data.detail){
    items.push(["identity","Check the account","Confirm the username and status before making changes. Your permissions determine what you can inspect."]);
    if(data.detail.membership&&area==="users")items.push(["term","Membership","Review the current plan and previous terms. Manual grants are separate from paid subscriptions."]);
    if(data.detail.rolesList&&area==="users")items.push(["assignments","Staff responsibilities","Inspect effective permissions across all assigned roles. Membership grants no staff privileges."]);
    if(data.detail.limits)items.push(["grants","Additional allowances","Check recurring terms, separately pooled storage and edition-specific licenses. Permanent exceptions stay independent of the plan."]);
  }else{
    if(area==="roles")items.push(["definitions","Staff roles","Expand a role to see what it allows. Only the Website Owner creates, edits or retires roles."]);
    if(area==="memberships")items.push(["definitions","Plan benefits","Compare USD rates, included slots, pooled storage and publishing eligibility. Existing resources survive reductions. Ascendant awards are owner-only."]);
    if(area==="overview")items.push(["health","Account health","Counts come from current records. Additional grants exclude reversed or expired slots."],
      ["distribution","Membership distribution","Includes the effective membership of each registered account."]);
    if(area==="memberships")items.push(["products","Monthly hosting","Review the monthly rates and package sizes, independent of membership. There is no billing."]);
    if(data.list)items.push(["search-title","Narrow the results",area==="activity"?"Filter by actor, subject, action or outcome. Records are read-only.":"Use the filters to find the correct account. Choose Search to apply them."],
      ["results","Review results",area==="activity"?"Expand a recorded decision for its prior and resulting state.":area==="allowances"?"Inspect an account to see included, permanent and temporary slots. Every adjustment requires a reason and review.":"Use Inspect for details when permitted. Confirm the username before taking action."]);
  }
  return <Shell title={data.detail?"Account · "+data.detail.username:title} username={data.username} settings={data.settings}
    admin steps={stepsFor(title,intro,items)}>
    <div className="stack">
      {data.detail?<AccountDetail area={area} data={data} user={data.detail}/>:<>
        {area==="roles"&&<Roles data={data}/>}
        {area==="memberships"&&<Plans data={data}/>}
        {area==="overview"?<Overview data={data}/>:<Browse area={area} data={data} role={role} plan={plan}/>}
      </>}
    </div>
  </Shell>;
}
