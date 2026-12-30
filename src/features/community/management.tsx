"use client";
import Link from "next/link";
import {useState,type ReactNode,type FormEvent} from "react";
import {date,type Settings,type Input} from "../members/model";
import {Shell,Tip,stepsFor} from "../members/workspace";
import {policies,type Office,type Room} from "./model";
import {useLive,type Run} from "./live";

function Change({children,run,extra,label,done}:{children?:ReactNode;run:Run;extra:Input;label:string;done?:()=>void}){
  const [busy,set]=useState(false),[review,confirm]=useState<Input>(),[error,fail]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    if(!review){
      const data=Object.fromEntries(new FormData(form));
      confirm({...extra,...data,...(extra.action==="room"?{archived:!!data.archived}:{})});
      return;
    }
    set(true);
    const ok=await run(review,"Change saved and recorded.");
    set(false);confirm(undefined);fail(!ok);
    if(ok){form.reset();done?.();}
  }
  return <form className="stack" onSubmit={submit}>
    <fieldset disabled={!!review} style={{padding:0,border:0,margin:0,minWidth:0}} className="stack">
      {children}
      <label>Reason<input name="reason" required minLength={3} maxLength={400}/></label>
      <small>{extra.action==="resolve"?"Case notes stay with this report.":"Use a public-safe reason. Members may see this explanation."}</small>
    </fieldset>
    {error&&<p role="alert">Could not save. Check the notice at the top and review current permissions.</p>}
    <div className="row">{review&&<button type="button" onClick={()=>confirm(undefined)}>Cancel</button>}
      <button className="primary" disabled={busy}>{review?"Confirm · "+label:label}</button></div>
  </form>;
}
function EditRoom({room,run,close}:{room?:Room;run:Run;close:()=>void}){
  return <section className="tile stack">
    <h3>{room?"Edit "+room.title:"New public room"}</h3>
    <Change run={run} extra={{action:"room",room:room?.id}} label={room?"Save room":"Create room"} done={close}>
      <label>Room name<input required name="title" maxLength={64} defaultValue={room?.title}/></label>
      <label>Description<textarea name="description" maxLength={240} defaultValue={room?.description}/></label>
      <div className="grid">
        <label>Display order<input required type="number" min="0" max="999999" name="position" defaultValue={room?.position??70}/></label>
        <label>Posting permissions<select name="posting" defaultValue={room?.posting}>{policies.map(p=><option key={p}>{p}</option>)}</select></label>
      </div>
      <label className="check"><input type="checkbox" name="archived" defaultChecked={room?.archived}/>Archive as read-only</label>
    </Change>
    <button onClick={close}>Close editor</button>
  </section>;
}
export function CommunityOffice({first,settings,username,member}:{first:Office;settings:Settings;username:string;member:string}){
  const {data,run,status,feedback,refresh,filter}=useLive(first,"office",{});
  const [editor,edit]=useState<string>(),[selected,target]=useState(member);
  const can=data.access;
  const announcements=data.rooms.filter(r=>r.posting==="Announcers"&&!r.archived);
  const steps=stepsFor("Community Management","Your assigned permissions determine which tools appear. Public activity covers the last 24 hours.",[
    ["room-management","Manage rooms","Lower numbers appear first. Archive to keep the history readable. Clear Archive to restore posting."],
    ["announcement-management","Announcements","Open a restricted room and send an update from the usual composer."],
    ["report-management","Review reports","Read the submitted excerpt. An authorized moderator can remove a public message. Record the decision separately to close a case."],
    ["restriction-management","Communication access","Check the exact username. Choose a timed mute or a restriction until you restore access. Give a reason and confirm."],
    ["moderation-log","Moderation history","Review recent community actions and outcomes. Private messages stay out of this history."]
  ]);
  return <Shell title="Community Management" admin {...{settings,username,steps}}>
    <div className="stack">
      <section className="panel stack">
        <div className="row"><h2>Public activity</h2><span className="badge">{status}</span></div>
        <p>{data.totals.rooms} active rooms · {data.totals.posts} posts by {data.totals.authors} members in the last 24 hours</p>
        <div className="row"><Link prefetch={false} className="link" href="/commons">The Commons</Link>
          {can.includes("community.moderate")&&<span>Open a public message’s three dots and choose Moderate to remove it.</span>}</div>
        {feedback&&<p role="status" className="notice">{feedback}</p>}
      </section>
      {can.includes("community.reports")&&<section className="panel stack">
        <div className="row"><h2 id="report-management">Open reports</h2><Tip label="Report review">Review up to 50 cases in arrival order. Close the case after deciding what to do. A private report contains just the reported excerpt. Ask a different reviewer to handle reports involving you.</Tip></div>
        {!data.reports.length&&<p>No open reports.</p>}
        {data.reports.map(r=><div key={r.id} className="tile stack">
          <h3>#{r.id} · @{r.subject} · {r.scope??"member"}</h3>
          <small>From @{r.reporter} · {date(r.created)}</small>
          <p>{r.reason}</p>{r.evidence&&<pre>{r.evidence}</pre>}
          {r.room&&can.includes("community.moderate")&&<Change run={run} extra={{action:"moderate",room:r.room,id:r.message}} label="Remove public message"/>}
          {can.includes("community.restrict")&&<a href="#restriction-management" onClick={()=>target(r.subject)}>Review communication access for @{r.subject}</a>}
          <Change run={run} extra={{action:"resolve",id:r.id}} label="Close report">
            <label>Outcome<select name="outcome"><option>Reviewed</option><option>Dismissed</option><option>Action taken</option></select></label>
          </Change>
        </div>)}
      </section>}
      {can.includes("community.restrict")&&<section className="panel stack">
        <div className="row"><h2 id="restriction-management">Communication restrictions</h2><Tip label="Restrictions">Restrict new messages and friend requests. Reading, blocking and reporting remain available. Remove a restriction early with Restore access.</Tip></div>
        <Change key={selected} run={run} extra={{action:"restrict"}} label="Restrict communication">
          <div className="grid">
            <label>Exact username<input name="username" required maxLength={30} defaultValue={selected}/></label>
            <label>Duration<select name="duration"><option value="15">Mute for 15 minutes</option><option value="60">Mute for an hour</option><option value="1440">Mute for a day</option><option value="indefinite">Until restored</option></select></label>
          </div>
        </Change>
        {data.restrictions.map(r=><div className="tile stack" key={r.id}>
          <h3>@{r.username} · {r.expires?date(r.expires):"Until restored"}</h3><p>{r.reason}</p>
          <Change run={run} extra={{action:"restore",id:r.id,username:r.username}} label="Restore access"/>
        </div>)}
      </section>}
      {can.includes("community.rooms")&&<section className="panel stack">
        <div className="row"><h2 id="room-management">Public rooms</h2><Tip label="Room permissions">Smaller order numbers appear first. Choose Announcers or Moderators to limit posting to that permission. Closed stops posting. Delegate through Roles &amp; Permissions and User Management.</Tip></div>
        <button onClick={()=>edit("new")}>Add room</button>
        {editor&&<EditRoom key={editor} room={data.rooms.find(r=>r.id===editor)} run={run} close={()=>edit(undefined)}/>}
        {data.rooms.map(r=><div className="tile row" key={r.id}><strong>{r.position} · {r.title}</strong>
          <small>{r.archived?"Archived":r.posting}</small>
          <button onClick={()=>{edit(r.id);document.getElementById("room-management")?.scrollIntoView();}}>Edit {r.title}</button></div>)}
      </section>}
      {can.includes("community.announce")&&<section className="panel stack">
        <h2 id="announcement-management">Announcements</h2>
        {announcements.length?announcements.map(r=><Link prefetch={false} key={r.id} href={"/commons?room="+r.id}>Post in {r.title}</Link>):<p>No open announcement room.</p>}
      </section>}
      {can.includes("community.history")&&<section className="panel stack">
        <h2 id="moderation-log">Moderation history</h2>
        {data.history.map(row=><div className="tile" key={row.id}><strong>{row.action} · {row.success?"Applied":"Declined"}</strong>
          <p>@{row.actor} {row.subject&&"· @"+row.subject} · {date(row.occurred_at)}</p><p>{row.reason}</p></div>)}
        {data.history.length===30&&<button onClick={()=>refresh({before:data.history.at(-1)?.id})}>Older decisions</button>}
        {filter.before&&<button onClick={()=>refresh({})}>Latest decisions</button>}
      </section>}
    </div>
  </Shell>;
}
