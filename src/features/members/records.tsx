"use client";
import {useRef,useState,type FormEvent} from "react";
import type {AdminData} from "@/server/queries";
import {can,date,states,type EventRow,type Section} from "./model";
import {Tip,useReady} from "./workspace";

export const actions:Record<string,string>={
  "product.save":"Hosting product","hosting.add":"Hosting term","hosting.end":"Hosting ended","hosting.cancel":"Hosting cancellation",
  "license.add":"Dedicated World granted","license.reverse":"Dedicated World reversed",
  "role.save":"Role definition","role.assign":"Role assigned","role.remove":"Role removed",
  "membership.set":"Membership assigned","membership.cancel":"Cancellation scheduled","plan.save":"Membership definition",
  "user.status":"Account status","user.revoke":"Sessions revoked","user.correct":"Display name corrected",
  "grant.add":"Allowance granted","grant.reverse":"Allowance reversed","owner.bootstrap":"Website Owner assigned",
};
export function Events({events}:{events:EventRow[]}){
  return <div className="events">
    {!events.length&&<p>No matching activity.</p>}
    {events.map(item=><div key={item.id}>
      <div className="row"><strong>{actions[item.action]??item.action}</strong>
        <span className="badge">{item.success?"Applied":"Declined"}</span><small>{date(item.occurred_at)}</small></div>
      <p>{item.actor??"Local operator or former account"}{item.target?" → "+item.target:""} · {item.reason}</p>
      {item.success&&<details><summary>Review recorded change</summary>
        {item.resource&&<small>Reference · {item.resource}</small>}
        <div className="grid">{[["Before",item.previous],["After",item.resulting]].map(([name,value])=>
          <div key={String(name)}><h3>{String(name)}</h3><pre>{value?JSON.stringify(value,null,2):"None"}</pre></div>)}</div>
      </details>}
    </div>)}
  </div>;
}
export function Browse({data,area,plan,role}:{data:AdminData;area:Section;plan?:string;role?:string}){
  const logs=area==="activity";
  const ready=useReady();
  const [changed,set]=useState<AdminData["list"]>(null);
  const list=changed??data.list;
  const [busy,waiting]=useState(false),[error,fail]=useState(false);
  const form=useRef<HTMLFormElement>(null);
  const email=can(data.access,"users.email");
  async function search(page:number,event?:FormEvent){
    event?.preventDefault();
    waiting(true);fail(false);
    try{
      const response=await fetch("/api/browse",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...Object.fromEntries(new FormData(form.current!)),area,page})});
      if(!response.ok)throw Error();
      set(await response.json());
    }catch{fail(true);}finally{waiting(false);}
  }
  if(!list)return <p className="notice">Browsing accounts requires separate access to User Management.</p>;
  return <section className="panel stack">
    <div className="row"><h2 id="search-title">{logs?"Search activity":"Find an account"}</h2>
      <Tip label="Search">{logs?"Search decisions by actor, affected account, reference or reason. History is read-only.":
        "Filter by name and the fields you have permission to inspect. An account can have multiple staff roles."}</Tip></div>
    <form className="filters" method="post" ref={form} onSubmit={e=>search(1,e)}>
      <label>{logs?"Account or reason":email?"Name, username or email":"Name or username"}
        <input name="q" type="search" maxLength={254} placeholder="Search…"/></label>
      {logs?<><label>Activity<select name="event"><option value="">All actions</option>
        {data.eventNames.map(a=><option key={a} value={a}>{actions[a]??a}</option>)}</select></label>
        <label>Outcome<select name="success"><option value="">Any outcome</option><option value="true">Applied</option>
          <option value="false">Declined</option></select></label></>:
        <><label>Status<select name="status"><option value="">Any status</option>
          {Object.entries(states).map(([k,label])=><option value={k} key={k}>{label}</option>)}</select></label>
          {can(data.access,"plans.read")&&<label>Membership<select name="plan" defaultValue={plan}><option value="">Any membership</option>
            {data.definitions.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
          {can(data.access,"roles.read")&&<label>Staff role<select name="role" defaultValue={role}><option value="">Any role</option>
            {data.roles.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select></label>}</>}
      <button disabled={!ready||busy} className="primary">{busy?"Searching…":"Search"}</button>
    </form>
    {error?<p role="alert">Search unavailable. Reload the page to check access.</p>:<>
      <div className="row apart"><h3 id="results" aria-live="polite">{list.total} {list.total===1?"result":"results"} · Page {list.page} of {list.pages}</h3>
        <div className="row"><button disabled={busy||list.page<=1} onClick={()=>search(list.page-1)}>Previous page</button>
          <button disabled={busy||list.page>=list.pages} onClick={()=>search(list.page+1)}>Next page</button></div></div>
      {logs?<Events events={list.activity}/>:<div className="events">
        {!list.accounts.length&&<p>No accounts matched. Try fewer filters.</p>}
        {list.accounts.map(u=><div className="row apart" key={u.userId}>
          <div><strong>@{u.username}</strong> · {u.name}{u.email&&<p className="muted">{u.email}</p>}
            {u.roles&&<small>Staff · {u.roles}</small>}</div>
          <div className="row"><span className="badge">{states[u.status]}</span>
            {u.plan&&<span>{data.definitions.find(p=>p.id===u.plan)?.name}</span>}
            {can(data.access,"users.detail")&&<a className="link" href={"/admin/"+(area==="allowances"?"allowances":"users")+"?user="+encodeURIComponent(u.userId)}>Inspect {u.username}</a>}
          </div>
        </div>)}
      </div>}
    </>}
  </section>;
}
