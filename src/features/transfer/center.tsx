"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {Shell,stepsFor,Tip} from "../members/workspace";
import {date,type Settings} from "../members/model";
import {register} from "./content";
import {modules,type Operation} from "./catalog";
import "./center.css";

type Row={ref:string;id:string;username:string;name:string;priorName?:string;target?:string;other?:string;status?:string;associate?:boolean;
  state:string;roles:string[];eligible:boolean;operation:string;decision?:string;reasons:string[];compatible?:boolean;correctable?:boolean;review?:boolean;links?:number};
type Job={id:string;started:string;finished:string|null;state:string;stage:string;done:number;total:number;deferred:number;conflicts:number};
type View={online:boolean;message:string;method?:string;inspected?:string;compared?:string;records?:number;jobs?:Job[];format?:number;
  verified?:string;release?:string;dependencies?:number;captured?:string;rows?:Row[];selected?:Row[];validated?:boolean;reverse?:string;
  reauth?:boolean;denied?:boolean;unsafe?:boolean;held?:number;running?:string};
const guidance=stepsFor("Migration Center","Only the Website Owner can rehearse transfers. The original website and the development account database stay untouched.",[
  ["source","Choose a source","Use the approved encrypted pair for credentials. The isolated connection is read-only and never sends credentials."],
  ["categories","Dependencies","Only Accounts & Identity is ready. Future categories need verified destinations and identity links."],
  ["compare","Check records","Compare stable identities. Matching names or email alone never merges accounts. Keep unresolved access for review."],
  ["review","Test first","Choose accounts, review changes and run the dry run. Confirm only the exact selection you tested."],
  ["history","Verify and recover","Return to history after refreshing. Verify the result. Rollback is refused after activity or dependent changes."]
]);
const blank:View={online:false,message:"Checking private worker…"};
const file=async(f:File)=>{if(f.size>5000000||!f.name.endsWith(".jwe"))throw Error();return f.text();};
const describe=(r:Row)=>r.state==="ready"?"New":r.state==="unchanged"?"Previously imported":r.reasons.join(" · ")||r.state;
export function MigrationCenter({username,settings}:{username:string;settings:Settings}){
  const [view,update]=useState<View>(blank),[busy,wait]=useState(false),[rows,setRows]=useState<Row[]>([]);
  const [q,query]=useState(""),[filter,show]=useState("all"),[sort,order]=useState("username"),[page,turn]=useState(1);
  const [picked,select]=useState<string[]>([]),[preview,review]=useState<Row[]>([]),[tested,test]=useState(false);
  const [note,reason]=useState(""),[ack,confirm]=useState(""),[files,attach]=useState<File[]>([]);
  const [details,inspect]=useState<Row>(),[choice,choose]=useState("defer"),[correction,correct]=useState("");
  const secret=useRef<HTMLInputElement>(null);
  const reset=useCallback(()=>{review([]);test(false);confirm("");},[]);
  const running=view.jobs?.find(j=>j.state==="running");
  const call=useCallback(async(action:Operation,extra:object={})=>{
    wait(true);
    try{
      const current=secret.current?.value;
      if(secret.current)secret.current.value="";
      const r=await fetch("/api/transfer",{method:"POST",headers:{"Content-Type":"application/json"},redirect:"error",
        body:JSON.stringify({action,...extra,current})});
      const v:View=await r.json();
      if(v.reauth){update(old=>({...old,reauth:true,message:v.message}));return;}
      if(!r.ok)throw Error();
      if(!v.online||["connect","package","upload","compare","decide","start","rollback","verify"].includes(action)){
        reset();select([]);turn(1);setRows(v.rows??[]);inspect(undefined);
      }
      if(v.denied)reset();
      if(v.selected){review(v.selected);test(!!v.validated);}
      update(v);
    }catch{update({...blank,message:"Unavailable. Refresh and check your access and job history."});reset();}
    finally{wait(false);}
  },[reset]);
  useEffect(()=>{const t=setTimeout(()=>{void call("status");},0);return()=>clearTimeout(t);},[call]);
  useEffect(()=>{if(!running)return;const t=setTimeout(()=>{void call("status");},600);return()=>clearTimeout(t);},[running,call]);
  const count=(s:string)=>rows.filter(r=>r.state===s).length;
  const ready=rows.filter(r=>r.eligible);
  const unresolved=(r:Row)=>!r.eligible&&r.state!=="unchanged";
  const filtered=rows.filter(r=>(filter==="all"||filter==="conflict"&&unresolved(r)||filter==="prior"&&r.decision||
    filter==="eligible"&&r.eligible||filter!=="conflict"&&r.state===filter)&&
    [r.username,r.name,r.id,r.other,r.target,...r.roles].join(" ").toLowerCase().includes(q.toLowerCase()))
    .sort((a,b)=>(sort==="username"?a.username:a.state).localeCompare(sort==="username"?b.username:b.state));
  const pages=Math.max(1,Math.ceil(filtered.length/8));
  function pick(ids:string[]){select(ids);reset();}
  function mode(value:string){show(value);turn(1);}
  const action=(op:Operation,extra:object={})=>void call(op,{refs:picked,note,ack,...extra});
  const step=(op:Operation,label:string,disabled=false)=><button type="button" disabled={busy||disabled} onClick={()=>action(op)}>{label}</button>;
  const noteBox=<label>Reason for this decision<input maxLength={200} value={note} onChange={e=>reason(e.target.value)}/></label>;
  return <Shell title="Migration Center" username={username} settings={settings} admin steps={guidance}>
    <div className="stack transfer">
      <section className="panel stack">
        <div className="row"><span className="badge">Owner only</span><strong>Isolated rehearsal · Accounts & Identity</strong></div>
        <p>Destination · Private rehearsal database. No live transfer or development account import.</p>
        <div className="row"><h2 id="source">Source</h2><Tip label="Source">Use only the encrypted files approved by this workstation. The reference connection allows inspection without transferring credentials.</Tip></div>
        <div className="grid">
          <div className="tile"><strong>{!view.online?"Source unavailable":!view.method?"Available for inspection":view.method==="package"?"Selective account package":"Read-only reference connection"}</strong>
            <p>{view.method?"Serrian Tide · isolated reference":"No source selected"}</p>
            {view.release&&<small>Format {view.format} · {view.release} · {date(view.captured??null)}</small>}</div>
          <div className="tile"><strong>{view.inspected?"Compatible":"Awaiting inspection"}</strong>
            <p>Inspected · {date(view.inspected??null)}</p><p>Compared · {date(view.compared??null)}</p><p>Last verified · {date(view.verified??null)}</p></div>
        </div>
        {view.online?<><div className="row">{step("package","Select prepared package",!!running)}{step("connect","Connect Source",!!running)}</div>
          <details><summary>Choose encrypted files</summary>
            <p>Select accounts.jwe and references.jwe from the same approved export. SQL files and unmatched packages are rejected.</p>
            <label>Encrypted pair<input type="file" multiple accept=".jwe" onChange={e=>attach(Array.from(e.target.files??[]))}/></label>
            <button disabled={files.length!==2||busy||!!running} onClick={async()=>{
              try{const pair=await Promise.all([...files].sort((a,b)=>a.name.localeCompare(b.name)).map(file));action("upload",{files:pair});}
              catch{update({...view,message:"Choose two supported encrypted files."});}
            }}>Use selected package</button>
          </details>
          <div className="row">{step("inspect","Inspect Source",!view.method||!!running)}{step("compare","Compare Records",!view.inspected||!!running)}</div></>:
          <p>Start <code>npm run transfer -- center</code> locally, then refresh. Only synthetic rehearsals are enabled.</p>}
        {view.method==="connection"&&<p>This connection permits inspection only. Select a protected package for credential transfer.</p>}
        <div className="notice" role="status">{busy?"Working…":view.message}</div>
        {view.reauth&&<label>Current password<input ref={secret} type="password" autoComplete="current-password"/><small>Enter it and repeat the action. It stays with the sign-in service.</small></label>}
      </section>
      <section className="panel stack">
        <div className="row"><h2 id="categories">Migration categories</h2><Tip label="Dependencies">Later transfers must resolve every required parent identity and preserve original authorship.</Tip></div>
        <div className="grid">{modules.map(m=><div key={m.id} className="tile stack"><h3>{m.name}</h3><p>{m.description}</p>
          <small>{("ready" in m&&m.ready)?"Account module available":m.id in register||m.id==="community"?"Historical transfer disabled":"Destination pending"}</small>
          {m.id in register&&<details><summary>Migration register</summary><p>Resolve creator accounts and ownership first. Reserve stable source keys, map child revisions and hold missing, changed or restricted references for review.</p>
            {register[m.id as keyof typeof register].map(([table,name,step])=><p key={table}><strong>{name}</strong> · {table} · {step}</p>)}</details>}
          {("ready" in m&&m.ready)?<a href="#compare">Review accounts</a>:<small>Requires {m.depends.map(id=>modules.find(k=>k.id===id)?.name).join(", ")}</small>}</div>)}</div>
      </section>
      <section className="panel stack">
        <div className="row"><h2 id="compare">Accounts & Identity</h2><Tip label="Record matching">Only a prior identity mapping establishes a match. Source changes, destination changes and simultaneous edits are checked separately. Credential compatibility describes the supported format only.</Tip></div>
        {view.inspected&&<p>{view.records} source records · {view.method==="package"?view.dependencies+" references":"Private references withheld"}</p>}
        {rows.length?<><div className="row">{view.method==="package"&&<strong>{count("ready")} new · {count("unchanged")} previously imported · {count("changed")} changed · {rows.filter(unresolved).length} unresolved</strong>}</div>
          <div className="grid"><label>Search records<input type="search" value={q} onChange={e=>{query(e.target.value);turn(1);}}/></label>
            <label>Show records<select value={filter} onChange={e=>mode(e.target.value)}>{Object.entries({all:"All records",eligible:"Eligible",ready:"New",changed:"Changes available",unchanged:"Previously imported",conflict:"Conflicts requiring review",prior:"Previous decisions"}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Sort by<select value={sort} onChange={e=>order(e.target.value)}><option value="username">Username</option><option value="state">Comparison</option></select></label></div>
          <div className="row"><button onClick={()=>mode("conflict")}>Review Conflicts</button>
          {view.method==="package"&&<><button onClick={()=>pick(ready.map(r=>r.ref))}>Select all eligible</button>
            <button onClick={()=>pick(ready.filter(r=>r.state==="ready").map(r=>r.ref))}>New accounts only</button>
            <button onClick={()=>pick(ready.filter(r=>r.state==="changed").map(r=>r.ref))}>Eligible changes</button>
            <button onClick={()=>pick([])}>Clear selection</button></>}</div>
          {!filtered.length&&<p>No matching accounts.</p>}
          {filtered.slice((page-1)*8,page*8).map(r=><div key={r.ref} className="tile stack">
            <div className="row apart">{r.eligible?<label className="check"><input type="checkbox" checked={picked.includes(r.ref)}
              onChange={e=>pick(e.target.checked?[...picked,r.ref]:picked.filter(k=>k!==r.ref))}/>{r.username}</label>:<strong>{r.username}</strong>}
              <span className="badge">{r.operation}</span></div>
            <p>{describe(r)}{r.decision?" · "+r.decision:""}</p>
            {r.review&&<small>Historical authority requires review. No staff or subscription rights transfer.</small>}
            <button onClick={()=>{inspect(r);choose("defer");correct("");}}>Review {r.username}</button>
            {details===r&&<div className="stack">
              <p>Original · {r.name} · {r.id}</p><p>Destination · {r.other??"No ID match"} · {r.target??"—"} · {r.status??"—"}</p>
              <p>Historical roles · {r.roles.join(", ")||"None"} · References · {r.links??"Unavailable"}</p>
              <p>Credential · {r.compatible?"Supported format":"Needs protected review"} · {r.operation==="Create Player"?"Proposed Player":"Preserve destination membership"}</p>
              {view.method==="package"&&r.state!=="missing source"&&<><label>Review decision<select value={choice} onChange={e=>choose(e.target.value)}>
                <option value="defer">Defer</option><option value="skip">Skip</option><option value="preserve">Preserve destination</option><option value="reopen">Reopen review</option>
                {r.correctable&&<option value="correct">Approve verified capitalization</option>}
                {r.associate&&<option value="associate">Associate independently verified identity</option>}
              </select></label>
              {choice==="correct"&&<label>Verified display username<input value={correction} onChange={e=>correct(e.target.value)}/></label>}
              {choice==="associate"&&<label>After verifying ownership independently, type the destination ID to link references only<input value={correction} onChange={e=>correct(e.target.value)}/></label>}
              <small>Identity association requires independent proof. A matching email or username is insufficient.</small>
              {noteBox}<button disabled={busy||note.trim().length<3} onClick={()=>action("decide",{id:r.ref,choice,correction})}>Save decision</button></>}
            </div>}
          </div>)}
          <div className="row"><button disabled={page===1} onClick={()=>turn(page-1)}>Previous page</button><span>Page {page} of {pages}</span>
            <button disabled={page>=pages} onClick={()=>turn(page+1)}>Next page</button></div></>:<p>Inspect a source and compare records to see matches and conflicts.</p>}
      </section>
      <section className="panel stack">
        <div className="row"><h2 id="review">Review and test</h2><Tip label="Dry run">Compare the selected account versions and proposed actions without changing destination accounts. Repeat the test after changing the selection.</Tip></div>
        <p>{picked.length} selected. Only eligible records can be transferred. A reference connection alone cannot transfer credentials.</p>
        <div className="row">{step("preview","Review Changes",!picked.length||!!running)}{step("test","Test Migration",!preview.length||!!running)}</div>
        {!!preview.length&&<><p>{view.held} unselected or held. All unrelated records and privileges remain unchanged.</p>
          {preview.map(r=><p key={r.ref}>{r.username} · {r.operation} · {r.priorName?r.priorName+" → ":""}{r.name} · {r.id}</p>)}
          <strong>{tested?"Dry run passed":"Dry run required"}</strong>
          {tested&&<>{noteBox}<label>Type MIGRATE to confirm<input value={ack} onChange={e=>confirm(e.target.value)}/></label>
            <button className="primary" disabled={busy||note.trim().length<3||ack!=="MIGRATE"} onClick={()=>action("start")}>Start Migration</button></>}
        </>}
      </section>
      <section className="panel stack">
        <div className="row"><h2 id="history">Migration History</h2><Tip label="Rollback">Only this job’s unchanged imports and safe corrections can be reversed. Subsequent edits, use or dependencies require manual review.</Tip></div>
        {!view.jobs?.length&&<p>No jobs in the current rehearsal.</p>}
        {view.jobs?.map(j=><div key={j.id} className="tile stack">
          <strong>Accounts · Protected package → Isolated rehearsal</strong><small>{date(j.started)} · {j.id.slice(0,8)}</small>
          <p>{j.state==="running"?"Migration in progress":j.state} · {j.stage}</p>
          <progress value={j.done} max={j.total} aria-label="Records processed"/>
          <p>{j.done} processed · {j.total-j.done} remaining · {j.deferred} deferred · {j.conflicts} conflicts · {j.state==="failed"?j.total:0} failed · {["pending","verified"].includes(j.state)?j.total:0} committed</p>
          {j.state==="running"&&<button onClick={()=>action("stop",{id:j.id})}>Stop migration</button>}
          {["pending","verified"].includes(j.state)&&<div className="row">
            {j.state==="pending"&&<button disabled={busy} onClick={()=>action("verify",{id:j.id})}>Verify Results</button>}
            <button disabled={busy} onClick={()=>action("reviewRollback",{id:j.id})}>Review Rollback</button>
          </div>}
          {view.reverse===j.id&&<><label>Type ROLL BACK to confirm<input value={ack} onChange={e=>confirm(e.target.value)}/></label>
            <button disabled={busy||ack!=="ROLL BACK"} onClick={()=>action("rollback",{id:j.id})}>Confirm Rollback</button></>}
        </div>)}
      </section>
    </div>
  </Shell>;
}
