import {Fragment,useCallback,useEffect,useLayoutEffect,useRef,useState,type FormEvent} from "react";
import {Tip} from "../members/workspace";
import {call,type Run} from "./live";
import type {Filter,Message,Room,Snapshot} from "./model";
import type {Input} from "../members/model";

export type Decision={action:"report"|"edit"|"remove"|"moderate";message?:Message;username?:string;room?:string};
type Decide=(request:Decision)=>void;
export function Confirm({request,run,close}:{request:Decision;run:Run;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [busy,set]=useState(false);
  const {message,action,room,username}=request;
  const title={edit:"Edit message",remove:"Remove message",report:"Submit report",moderate:"Remove as moderator"}[action];
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close();},[]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();set(true);
    const values=Object.fromEntries(new FormData(e.currentTarget));
    const result=await run({action,room,username,id:message?.id,...values},action==="report"?"Report sent for review.":"Change saved.");
    set(false);close();
    return result;
  }
  return <dialog ref={dialog} aria-labelledby="decision" onCancel={close}>
    <form className="stack" onSubmit={submit}>
      <h2 id="decision">{title}</h2>
      <strong>@{message?.username??username}</strong>
      {message&&action!=="edit"&&<p className="message-text">{message.body}</p>}
      {action==="remove"&&<p>Others will see a removal marker. A copy stays on record for abuse investigations.</p>}
      {action==="report"&&<p>Reviewers receive your reason{message?" and this message only":""}. Leave out unrelated private details.</p>}
      {action==="moderate"&&<p>Your reason goes to this member and the activity log. Leave out private details.</p>}
      {action!=="remove"&&<label>{action==="edit"?"Message text":"Reason"}<textarea required name={action==="edit"?"body":"reason"} minLength={action==="edit"?1:3} maxLength={action==="edit"?1000:400} defaultValue={action==="edit"?message?.body??"":""}/></label>}
      <div className="row"><button type="button" onClick={close}>Cancel</button><button disabled={busy} className="primary">{title}</button></div>
    </form>
  </dialog>;
}
type Draft={body:string;reply?:string;request?:string};
export type Drafts=Record<string,Draft>;
const day=(m?:Message)=>m&&new Date(m.created).toISOString().slice(0,10);
function Line({msg,own,moderate,show,decide,reply,writable}:{msg:Message;own:boolean;moderate:boolean;show:(name:string)=>void;decide:Decide;reply:()=>void;writable:boolean}){
  return <article className="chat-line" data-message={msg.id}>
    <div className="byline">
      <button onClick={()=>show(msg.username)}>{msg.name} <span>@{msg.username}</span></button>
      <time dateTime={new Date(msg.created).toISOString()}>{new Date(msg.created).toISOString().slice(11,16)} UTC{msg.edited&&!msg.removed&&" · edited"}</time>
      {!msg.removed&&<details>
        <summary aria-label={"Message actions for "+msg.username}>•••</summary>
        <div className="row" onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>
          {writable&&<button onClick={reply}>Reply</button>}
          {own?<>{writable&&<button onClick={()=>decide({action:"edit",message:msg})}>Edit</button>}
            <button onClick={()=>decide({action:"remove",message:msg})}>Remove</button></>:<>
            <button onClick={()=>decide({action:"report",message:msg})}>Report</button>
            {moderate&&<button onClick={()=>decide({action:"moderate",message:msg})}>Moderate</button>}
          </>}
        </div>
      </details>}
    </div>
    {msg.reply&&<div className="quote">{msg.quote?"@"+msg.original+" · "+msg.quote:"Original message unavailable"}</div>}
    {msg.removed?<small>Message removed</small>:<p className="message-text">{msg.body}</p>}
  </article>;
}
export function Thread({data,room,filter,refresh,run,show,decide,drafts,save,visible}:{data:Snapshot;room:Room;filter:Filter;
  refresh:(filter:Filter)=>Promise<void>;run:Run;show:(name:string)=>void;decide:Decide;drafts:Drafts;
  save:(id:string,value:Draft)=>void;visible:string}){
  const list=useRef<HTMLDivElement>(null),composer=useRef<HTMLTextAreaElement>(null),pending=useRef(false);
  const [busy,set]=useState(false),[status,label]=useState(""),[near,follow]=useState(true);
  const [failed,retry]=useState(false);
  const draft=drafts[room.id]??{body:""};
  const change=(next:Draft)=>{save(room.id,next);label("");retry(false);};
  const historical=!!(filter.search||filter.before||filter.around);
  const newest=data.messages.at(-1)?.id;
  const lastRead=useRef<string|null>(null);
  const read=useCallback(()=>{
    const el=list.current;
    if(!el||!el.offsetHeight||document.hidden||historical||!newest||!room.unread||!near||newest===lastRead.current)return;
    lastRead.current=newest;
    void call({action:"read",room:room.id,id:newest}).catch(()=>{lastRead.current=null;});
  },[historical,newest,room.id,room.unread,near]);
  useLayoutEffect(()=>{
    const el=list.current;
    if(el&&near&&el.offsetHeight&&!filter.search)el.scrollTop=el.scrollHeight;
  },[newest,near,visible,filter.search,filter.before,filter.around]);
  useLayoutEffect(()=>{
    const el=list.current!;
    const resize=new ResizeObserver(()=>{
      if(near&&!filter.search&&el.offsetHeight)el.scrollTop=el.scrollHeight;
    });
    resize.observe(el);
    return ()=>resize.disconnect();
  },[near,filter.search]);
  useEffect(()=>{
    read();document.addEventListener("visibilitychange",read);window.addEventListener("resize",read);
    return ()=>{document.removeEventListener("visibilitychange",read);window.removeEventListener("resize",read);};
  },[read,visible,data]);
  const latest=()=>{
    follow(true);if(list.current)list.current.scrollTop=list.current.scrollHeight;
    return refresh({room:room.id,find:filter.find});
  };
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(pending.current||!draft.body.trim())return;
    pending.current=true;set(true);label("Sending…");
    const request=draft.request??crypto.randomUUID();
    const input:Input={action:"send",room:room.id,request,body:draft.body,reply:draft.reply};
    save(room.id,{...draft,request});
    try{
      await call(input);
      save(room.id,{body:""});label("Sent");retry(false);
      if(list.current)await latest();
    }catch(error){label((error as Error).message);retry(true);}
    finally{pending.current=false;set(false);requestAnimationFrame(()=>composer.current?.focus());}
  }
  return <>
    <header className="thread-head">
      <div className="row"><h2>{room.scope==="direct"?<button onClick={()=>show(room.title)}>@{room.title}</button>:room.title}</h2>
        <Tip label="Message actions">Open the three dots beside a message to reply, edit or remove your own text, or report another member’s message. Times are in UTC.</Tip>
        {room.scope==="direct"&&<>
          <button onClick={()=>run({action:"mute",room:room.id,value:!room.muted})}>{room.muted?"Unmute":"Mute"}</button>
          <button onClick={async()=>{if(await run({action:"hide",room:room.id,value:true}))await refresh({});}}>Hide</button>
        </>}
      </div>
      <p>{room.scope==="direct"?"Private conversation · Only the two of you can open this thread.":room.description}</p>
      <form className="finder" onSubmit={e=>{
        e.preventDefault();follow(true);
        void refresh({room:room.id,find:filter.find,search:String(new FormData(e.currentTarget).get("query")).trim()});
      }} key={filter.search??""}>
        <input type="search" name="query" aria-label="Search conversation" maxLength={100} placeholder="Search this conversation" defaultValue={filter.search}/>
        <button>Search</button>
      </form>
    </header>
    <div className="messages" ref={list} tabIndex={0} role="region" aria-label="Message history"
      onScroll={e=>{const el=e.currentTarget;follow(el.scrollHeight-el.scrollTop-el.clientHeight<42);}}>
      {data.older&&<button className="older" onClick={()=>{follow(true);void refresh({...filter,before:data.messages[0].id,around:undefined});}}>Load older messages</button>}
      {!data.messages.length&&<div className="empty"><h3>{filter.search?"No matches":"No messages yet"}</h3>
        <p>{filter.search?"Try a shorter search.":room.writable?"Start the conversation below.":"New messages will appear here."}</p></div>}
      {data.messages.map((msg,i)=><Fragment key={msg.id}>
        {day(msg)!==day(data.messages[i-1])&&<div className="date-rule">{day(msg)}</div>}
        <Line msg={msg} own={msg.username===data.username} show={show} writable={room.writable}
          moderate={room.scope==="global"&&data.access.includes("community.moderate")} decide={req=>decide({...req,room:room.id})}
          reply={()=>{change({...draft,request:undefined,reply:msg.id});composer.current?.focus();}}/>
      </Fragment>)}
    </div>
    {(historical||!near)&&<button className="jump" onClick={latest}>{room.unread?room.unread+" new · ":""}Jump to latest</button>}
    {room.writable?<form id="composer" onSubmit={send}>
      {draft.reply&&<div className="row"><small>Replying to message #{draft.reply}</small><button onClick={()=>change({body:draft.body})} type="button">Cancel reply</button></div>}
      <textarea ref={composer} maxLength={1000} rows={2} aria-label="Write a message" value={draft.body} disabled={busy}
        onChange={e=>change({body:e.target.value,reply:draft.reply})} placeholder="Write a message…"
        onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
      <div className="composer-foot">
        <button aria-label="Add a smile" type="button" disabled={busy||draft.body.length>998} onClick={()=>{change({body:draft.body+"🙂",reply:draft.reply});composer.current?.focus();}}>🙂</button>
        <span>{draft.body.length}/1000</span><span className="keys">Shift + Enter for a new line</span>
        <button className="primary" disabled={busy||!draft.body.trim()}>{failed?"Retry":"Send"}</button>
      </div>
      <small role="status">{status}</small>
    </form>:<p className="read-only">{data.restriction??(room.archived?"Archived · Read only":room.scope==="direct"?"This member is not accepting messages.":room.posting==="Closed"?"Posting is closed.":"Posting is limited to "+room.posting.toLowerCase()+".")}</p>}
  </>;
}
