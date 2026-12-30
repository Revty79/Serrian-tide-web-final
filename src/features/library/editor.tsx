"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {Tip} from "../members/workspace";
import {defaults,names,str,tools,type Data,type Details,type Entry,type Kind} from "./model";
import {Fields,Sprite,type Create} from "./fields";
import {sections} from "./definitions";
import {Preview} from "./preview";

export async function post<T>(path:string,body:unknown):Promise<T>{
  const response=await fetch("/api/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok||result.error)throw Error(result.error??"Could not save. Please retry.");
  return result;
}
export type Result={details:Details;entries:Entry[]};
export type Frame={kind:Kind;initial?:Entry;copy?:boolean;body?:Data;select?:(entry:Entry)=>void;top?:number};
export function useWarning(active:boolean){
  useEffect(()=>{
    if(!active)return;
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true;}
    function leave(e:MouseEvent){if((e.target as Element)?.closest("a[href]")&&!confirm("Leave this unfinished draft?")){e.preventDefault();e.stopPropagation();}}
    window.addEventListener("beforeunload",warn);document.addEventListener("click",leave,true);
    return ()=>{window.removeEventListener("beforeunload",warn);document.removeEventListener("click",leave,true);};
  },[active]);
}
export function useLibrary(entries:Entry[],official:boolean,onSave?:(r:Result)=>void){
  const [items,set]=useState(entries);
  const [frames,stack]=useState<Frame[]>([]);
  const launch=(frame:Frame)=>{stack(prev=>[...prev,{...frame,top:window.scrollY}]);window.scrollTo(0,0);};
  const create:Create=(kind,select)=>launch({kind,select});
  const pop=(frame:Frame)=>{stack(prev=>prev.slice(0,-1));requestAnimationFrame(()=>window.scrollTo(0,frame.top??0));};
  const editor=frames.map((frame,i)=><div hidden={i!==frames.length-1} key={i}><Editor {...{frame,official,create,items}} cancel={()=>pop(frame)} saved={r=>{
    set(r.entries);pop(frame);
    if(frame.select)frame.select(r.details.entry);else onSave?.(r);
  }}/></div>);
  return {items,set,launch,create,editor,editing:frames.length>0};
}
function Editor({frame,items,create,official,cancel,saved}:{frame:Frame;items:Entry[];create:Create;official:boolean;cancel:()=>void;saved:(r:Result)=>void}){
  const {kind,initial,copy}=frame;
  const groups=sections(kind),existing=copy?undefined:initial;
  const [data,update]=useState<Data>(()=>frame.body??initial?.body??defaults(groups.flatMap(g=>g.fields)));
  const [name,rename]=useState((initial?.name??"")+(copy?" copy":""));
  const [canon,mark]=useState(!!existing?.official);
  const [file,setFile]=useState(""),[error,report]=useState(""),[busy,wait]=useState(false);
  const request=useRef({text:"",id:""});
  const first=useRef<HTMLInputElement>(null);
  useEffect(()=>{first.current?.focus({preventScroll:true});},[]);
  useWarning(true);
  async function save(){
    report("");wait(true);
    try{
      const body={action:"save",id:existing?.id,rev:existing?.rev,kind,name,body:data,official:canon,source:copy&&initial?{id:initial.id,rev:initial.rev}:undefined,upload:file.split(",")[1]};
      const text=JSON.stringify(body);
      if(request.current.text!==text)request.current={text,id:crypto.randomUUID()};
      saved(await post<Result>("library",{...body,request:request.current.id}));
    }catch(e){report(e instanceof Error?e.message:"Save failed. Retry from this draft.");}finally{wait(false);}
  }
  const controls=<div className="row"><button disabled={busy} onClick={()=>{if(confirm("Discard this draft and return?"))cancel();}}>Cancel</button>
    <button className="primary" disabled={busy} onClick={save}>{busy?"Working…":"Save "+names[kind]}</button></div>;
  return <div className="stack author" onKeyDown={e=>{if(e.key==="s"&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(!busy)void save();}}}>
    <div className="panel stack">
      <div className="row apart"><h2>{existing?"Edit":copy?"Duplicate":"Create"} {names[kind]}</h2>{controls}</div>
      <label>Name<input ref={first} required maxLength={200} value={name} onChange={e=>rename(e.target.value)}/></label>
      {official&&!existing&&<label><input type="checkbox" checked={canon} onChange={e=>mark(e.target.checked)}/> Official definition · visible to every active member</label>}
      <p>{canon?"Official":existing?"Revision "+existing.rev:"Personal"} · {tools[kind][2]} Ctrl+S saves. Cancel returns to your previous work.</p>
      {error&&<p role="alert" className="warning">{error}</p>}
    </div>
    {kind==="art"&&<div className="panel stack"><label>{existing?"Replace artwork":"Choose artwork"}<input type="file" accept="image/png,image/webp,image/jpeg" onChange={e=>{
      const image=e.target.files?.[0];if(!image)return;
      if(image.size>8*1024*1024){report("Choose an image up to 8 MB.");return;}
      const reader=new FileReader();wait(true);reader.onload=()=>{setFile(String(reader.result));report("");};reader.onerror=()=>report("File read interrupted. Retry.");reader.onloadend=()=>wait(false);reader.readAsDataURL(image);
    }}/></label><div className="row">
      {existing&&<Sprite value={existing.id+"@"+existing.rev} data={existing.body}/>}
      {file&&<Sprite value="" local={file} data={data}/>}</div><p>Still PNG, WebP or JPEG up to 8 MB and 16 megapixels. Saved versions remain available and count toward storage.</p></div>}
    {groups.map((g,i)=><details className="panel" key={g.title} open={i===0||!!frame.body}><summary>{g.title}</summary><div className="stack">
      <div className="row"><Tip label={g.title}>{g.help}</Tip><small>{g.help}</small></div>
      <Fields fields={g.fields} d={data} change={update} ctx={{entries:items,create,id:existing?.id,name}}/></div></details>)}
    <Preview kind={kind} d={data} entries={items}/>
    <div className="panel stack">{error&&<p className="warning">{error}</p>}{controls}</div>
  </div>;
}
export function FileView({entry,children}:{entry:Entry;children?:ReactNode}){
  const [frame,move]=useState(0),[row,turn]=useState(0);
  return <div className="stack">{entry.kind==="art"&&<>
    <Sprite value={entry.id+"@"+entry.rev} data={entry.body} row={row} frame={frame}/>
    <label>Frame<input type="range" min="0" max={+str(entry.body,"frames")-1} value={frame} onChange={e=>move(+e.target.value)}/></label>
    <label>Direction<input type="range" min="0" max={+str(entry.body,"directions")-1} value={row} onChange={e=>turn(+e.target.value)}/></label></>}{children}</div>;
}
