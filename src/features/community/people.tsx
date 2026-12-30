import Image from "next/image";
import Link from "next/link";
import {type FormEvent} from "react";
import {Tip} from "../members/workspace";
import {audiences,presence,type Person,type Profile,type Snapshot,type Notice,type Filter} from "./model";
import type {Run} from "./live";

export type Tab="Members"|"Friends"|"Notices"|"Privacy";
const types:Record<string,string>={direct:"New private message",request:"Friend request",accepted:"Friend request accepted",mention:"Mentioned you",reply:"Replied to you",moderation:"Community decision"};
const groups={incoming:"Incoming requests",outgoing:"Sent requests",friend:"Your friends"};
const options={requests:"Receive friend requests",alerts:"Receive communication notices",publish:"Share my profile biography",portrait:"Share my profile portrait",badge:"Share my enabled profile badge"};
export function Privacy({data,run}:{data:Snapshot;run:Run}){
  const p=data.prefs;
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    await run({action:"preferences",...Object.fromEntries(fields),...Object.fromEntries(Object.keys(options).map(k=>[k,fields.has(k)]))},"Privacy saved.");
  }
  return <div className="stack">
    <form className="stack" key={JSON.stringify(p)} onSubmit={save}>
      <div className="row"><h2>Privacy</h2><Tip label="Privacy settings">Friends is the default for messages and presence. Everyone includes all active members. Nobody closes access even to friends. Your username and display name remain visible.</Tip></div>
      <label>My availability <Tip label="Presence">Invisible looks offline. Do Not Disturb pauses optional notices. You appear offline after your last live tab disconnects.</Tip>
        <select name="availability" defaultValue={p.availability}>{presence.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Who can see my presence<select name="audience" defaultValue={p.audience}>{audiences.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Who can message me<select name="direct" defaultValue={p.direct}>{audiences.map(k=><option key={k}>{k}</option>)}</select></label>
      {Object.entries(options).map(([key,label])=><label className="check" key={key}><input type="checkbox" name={key} defaultChecked={!!p[key as keyof typeof p]}/>{label}</label>)}
      <small>Notices stay here. Moderation decisions always arrive. Manage shared details in <Link prefetch={false} href="/account/profile">My Profile</Link>.</small>
      <button className="primary">Save privacy</button>
    </form>
    <h2>Blocked members</h2>
    {data.blocked.length===0&&<small>No blocked members.</small>}
    {data.blocked.map(username=><button key={username} onClick={()=>run({action:"unblock",username},"Block removed. Friendships stay separate.")}>Unblock @{username}</button>)}
  </div>;
}
export function Summary({person,run,open,close,report,self}:{person:Profile;run:Run;open:(id:string)=>void;close:()=>void;report:()=>void;self:boolean}){
  const {username,relation}=person;
  async function act(action:string){
    const result=await run({action,username},action==="request"?"Friend request sent.":action==="block"?"Member blocked.":"");
    if(result?.room)open(result.room);
    if(result)close();
  }
  const portrait=person.appearance.kind==="profile"?person.appearance.portrait:null;
  return <div className="stack">
    <button onClick={close}>← Back to list</button>
    <Image unoptimized width={88} height={88} className="social-art" src={portrait||"/alchemy.png"} alt=""/>
    <div><h2>{person.name}</h2><p>@{username} · {person.presence}</p></div>
    {person.badge&&<span className="badge">{person.badge}</span>}
    <p className="message-text">{person.bio||"No public biography."}</p>
    {self?<Link prefetch={false} href="/account/profile">Edit my profile</Link>:<>
      <button className="primary" onClick={()=>act("direct")}>{person.contact?"Message":"Open existing conversation"}</button>
      {!person.contact&&<small>New messages are closed by this member’s privacy settings.</small>}
      {relation==="friend"&&<button onClick={()=>act("removeFriend")}>Remove friend</button>}
      {relation==="none"&&(person.requests?<button onClick={()=>act("request")}>Add friend</button>:<small>Friend requests closed.</small>)}
      {relation==="incoming"&&<div className="row"><button onClick={()=>act("accept")}>Accept</button><button onClick={()=>act("decline")}>Decline</button></div>}
      {relation==="outgoing"&&<button onClick={()=>act("cancel")}>Cancel request</button>}
      <div className="row"><button onClick={()=>act("block")}>Block</button><Tip label="Blocking">End the friendship, stop private contact and hide each other’s public messages. Unblock in Privacy.</Tip></div>
      <div className="row"><button onClick={report}>Report member</button><Tip label="Reporting">Tell reviewers what happened. Report a specific message from its own menu to include that excerpt.</Tip></div>
    </>}
  </div>;
}
export function People({data,run,tab,filter,refresh,show,visit}:{data:Snapshot;run:Run;tab:Tab;filter:Filter;
  refresh:(filter:Filter)=>void;show:(username:string)=>void;visit:(n:Notice)=>void}){
  const one=(p:Person)=><button className="member" key={p.username} onClick={()=>show(p.username)}>
    <span className="presence" data-state={p.presence} aria-hidden="true"/>
    <span>{p.name}<small>@{p.username} · {p.presence}</small></span></button>;
  if(tab==="Privacy")return <Privacy data={data} run={run}/>;
  if(tab==="Notices")return <div className="stack">
    <div className="row"><h2>Notices · {data.unseen}</h2><Tip label="Notifications">Open a notice to visit the message or your Friends list. Choose Privacy to stop optional notices or mute one direct conversation in its header.</Tip></div>
    <button onClick={()=>run({action:"notice",all:true})}>Mark all as read</button>
    {!data.notices.length&&<small>No notices here.</small>}
    {data.notices.map(n=><div key={n.id} className="notice-item">
      <button onClick={()=>visit(n)}>{n.seen?"":"● "}{types[n.kind]} {n.sender&&"· @"+n.sender}{n.detail&&" · "+n.detail}</button>
      {!n.seen&&<button onClick={()=>run({action:"notice",id:n.id})}>Mark as read</button>}
    </div>)}
    {data.notices.length===20&&<button onClick={()=>refresh({...filter,noticeBefore:data.notices.at(-1)?.id})}>Older notices</button>}
    {filter.noticeBefore&&<button onClick={()=>refresh({...filter,noticeBefore:undefined})}>Newest notices</button>}
  </div>;
  if(tab==="Friends")return <>
    <div className="row"><h2>Friends</h2><Tip label="Friend requests">Open a name to accept, decline, cancel or remove. Find new friends under Members. Friendship grants no access to private games.</Tip></div>
    {Object.entries(groups).map(([kind,title])=>{
      const rows=data.friends.filter(f=>f.relation===kind);
      return <div className="group" key={kind}><h3>{title}</h3>{rows.length?rows.map(one):<small>None yet</small>}</div>;
    })}
  </>;
  return <>
    <div className="row"><h2>Members</h2><Tip label="Starting conversations">Search by display name or username. Select a member, then Message or Add friend. Each member chooses who can contact them.</Tip></div>
    <form className="finder" onSubmit={e=>{e.preventDefault();refresh({...filter,find:String(new FormData(e.currentTarget).get("find"))});}}>
      <input name="find" aria-label="Find a member" type="search" placeholder="Name or username" maxLength={80} defaultValue={filter.find}/>
      <button>Find</button>
    </form>
    {data.people.map(one)}
    {!data.people.length&&<p className="muted">No matching members.</p>}
    {data.people.length===40&&<small>Showing the first 40 matches. Narrow your search.</small>}
  </>;
}
