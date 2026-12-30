"use client";
import Link from "next/link";
import {useState} from "react";
import {Shell,Tip,stepsFor} from "../members/workspace";
import type {Settings} from "../members/model";
import {ancestry,keyOf,kinds,names,pin,str,titleOf,tools,type Details,type Entry,type Kind} from "./model";
import {post,useLibrary,FileView,type Result} from "./editor";
import {Readout} from "./fields";
import {sections} from "./definitions";
import {Preview} from "./preview";

const facets:Partial<Record<Kind,string[]>>={skills:["classification","tier","primary","secondary"],races:["size"],creatures:["family","type","size","rating"],"derived-abilities":["acquisition","activation"],equipment:["group","category","recordType"],inventory:["category","recordType"]};
export function Catalog({kind,entries,official,settings,username}:{kind:Kind;entries:Entry[];official:boolean;settings:Settings;username:string}){
  const [search,find]=useState(""),[source,filter]=useState("All"),[archived,archive]=useState(false);
  const [criteria,narrow]=useState<Record<string,string>>({});
  const [details,inspect]=useState<Details>(),[error,report]=useState("");
  const [member,to]=useState(""),[mode,grant]=useState("view");
  const [busy,wait]=useState(false);
  const lib=useLibrary(entries,official,r=>{inspect(r.details);archive(false);report("");});
  const items=lib.items.filter(x=>x.kind===kind);
  const visible=items.filter(x=>x.archived===archived&&(source==="All"||x.source===source)&&Object.entries(criteria).every(([k,v])=>!v||x.body[k]===v)&&
    [x.name,x.owner,"#"+x.id,...Object.values(x.body).map(v=>typeof v==="string"?v:v.map(t=>t.tag).join(" "))].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  async function act(action:string,item:Entry,rev=item.rev,extra={}){
    report("");wait(true);
    try{
      const r=await post<Result>("library",{action,id:item.id,rev,request:crypto.randomUUID(),...extra});
      inspect(r.details);lib.set(r.entries);if(action==="archive"||action==="restore")archive(r.details.entry.archived);
      if(action==="inspect"&&matchMedia("(max-width:800px)").matches)requestAnimationFrame(()=>document.getElementById("inspector")?.scrollIntoView());
    }catch(e){report((e as Error).message);}finally{wait(false);}
  }
  const x=details?.entry;
  const steps=stepsFor(tools[kind][0],tools[kind][2],[
    ["libraries","Switch library","Keep personal game definitions here. Individual people and merchants belong in Worlds."],
    ["browse","Find a revision","Search by name or ID. Use source filters or switch to the archive."],
    ["inspector","Inspect and edit","Open a record for history, usage and access. A duplicate has its own identity."],
    ["create","Create","Use the section headings to expand related fields. Create a linked definition and save it to return with it selected."],
    ["draft","Save a draft","Check the preview. Save writes one revision. Cancel returns without modifying the record."]
  ]);
  return <Shell {...{settings,username,steps}} section="The Heavens" admin={false} title={tools[kind][0]}>
    <div className="stack author">
    <nav className="row tabs" id="libraries"><Link prefetch={false} href="/heavens">The Heavens</Link>{kinds.map(k=><a key={k} aria-current={kind===k?"page":undefined} href={"/heavens/"+k}>{tools[k][0]}</a>)}</nav>
    <div hidden={!lib.editing}><div id="draft">{lib.editor}</div></div>
    <div hidden={lib.editing}><div className="stack">
      <div className="row apart"><p>{tools[kind][2]}</p><button id="create" className="primary" onClick={()=>lib.launch({kind})}>Create {names[kind]}</button></div>
      {error&&<p role="alert" className="warning">{error}</p>}
      <div className="split"><aside className="stack panel" id="browse">
        <label>Search<input type="search" value={search} onChange={e=>find(e.target.value)} placeholder="Name, tag or #ID"/></label>
        <label>Source<select value={source} onChange={e=>filter(e.target.value)}>{["All","Mine","Official","Shared"].map(x=><option key={x}>{x}</option>)}</select></label>
        <details><summary>More filters</summary>{facets[kind]?.map(key=><label key={key}>{key}<select value={criteria[key]??""} onChange={e=>narrow({...criteria,[key]:e.target.value})}><option value="">Any</option>
          {[...new Set(items.map(i=>str(i.body,key)).filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></label>)}<label><input type="checkbox" checked={archived} onChange={()=>archive(!archived)}/> Archived only</label></details>
        <div className="row apart"><strong>{visible.length} results</strong><button onClick={()=>{find("");narrow({});filter("All");archive(false);}}>Clear filters</button></div>
        {visible.length===0&&<p>{items.length?"No matches. Try clearing the filters.":"This library is empty. Create your first definition above."}</p>}
        {visible.map(i=><button className="entry" aria-pressed={i.id===x?.id} key={i.id} disabled={busy} onClick={()=>act("inspect",i)}>
          <small>{i.source} · @{i.owner}</small><strong>{titleOf(i)}</strong>
          {i.body.parent&&<small>{ancestry(i,items).slice(0,-1).map(p=>p.name+" › ")}#{pin(str(i.body,"parent")).id}</small>}</button>)}
      </aside>
      <section className="stack panel" id="inspector">
        {!x||!details?<><span className="eyebrow">Your library</span><h2>Inspect a definition</h2><p>Select a result to review its details, linked records and earlier versions.</p></>:<>
          <div className="row apart"><h2>{titleOf(x)}</h2><span>{x.source} · @{x.owner} {x.archived&&"· Archived"}</span></div>
          <div className="row">
          {x.edit&&!x.archived&&x.rev===x.head&&<button className="primary" onClick={()=>lib.launch({kind,initial:x})}>Edit</button>}
          {x.copy&&!x.archived&&kind!=="art"&&<button onClick={()=>lib.launch({kind,initial:x,copy:true})}>Duplicate</button>}
          {x.use&&!x.archived&&["races","creatures","skills","equipment","inventory"].includes(kind)&&<button onClick={()=>lib.launch({kind,body:{...(kind==="skills"?{primary:str(x.body,"primary"),classification:str(x.body,"classification")}:x.body),parent:keyOf(x)}})}>{kind==="skills"?"Add specialization":"Create variant"}</button>}
          <Tip label="Revision">Each save preserves previous values. A duplicate is independent. An archived definition keeps its existing links and history.</Tip></div>
          <label>Revision<select value={x.rev} onChange={e=>act("inspect",x,+e.target.value)}>{details.history.map(h=><option key={h.rev} value={h.rev}>v{h.rev} · {h.name}</option>)}</select></label>
          <FileView entry={x} key={keyOf(x)}><Readout d={x.body} fields={sections(kind).flatMap(x=>x.fields)} entries={lib.items}/></FileView>
          <Preview kind={kind} d={x.body} entries={lib.items}/>
          <div className="tile stack"><h3>Usage including retained revisions</h3><p>{details.usage.join(", ")||"No references."}</p>
          {x.manage&&x.rev===x.head&&<div><button disabled={busy} onClick={()=>{if(confirm(x.archived?"Make this definition available again?":"Archive this definition? Existing references remain. New selections will be blocked."))void act(x.archived?"restore":"archive",x);}}>{x.archived?"Restore":"Archive"}</button></div>}</div>
          {x.manage&&!x.official&&<details><summary>Manage access</summary><div className="stack">
            <p>View includes history. Edit allows changes. Use permits new links. Redistribute includes use and permission to copy. Grant each linked dependency separately.</p>
            {details.access.map(a=><div className="row" key={a.username}>@{a.username} · {a.mode}<button onClick={()=>act("grant",x,x.rev,{username:a.username,mode:"revoke"})}>Revoke</button></div>)}
            <label>Member username<input value={member} onChange={e=>to(e.target.value)}/></label>
            <label>Permission<select value={mode} onChange={e=>grant(e.target.value)}>{["view","edit","use","redistribute"].map(v=><option key={v}>{v}</option>)}</select></label>
            <button disabled={busy} onClick={()=>act("grant",x,x.rev,{username:member,mode})}>Set access</button>
          </div></details>}
        </>}
      </section></div>
    </div></div></div>
  </Shell>;
}
