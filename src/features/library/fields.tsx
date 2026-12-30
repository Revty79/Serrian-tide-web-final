"use client";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {Tip} from "../members/workspace";
import {ancestry,defaults,keyOf,names,pin,rows,str,titleOf,visible,type Data,type Entry,type Field,type Kind} from "./model";
import {MechanicalEffectEditor} from "@/app/heavens/items/mechanical-effect-editor";
import {newEffect} from "./items";
import {DerivedAbilityConstructor} from "@/app/heavens/derived-abilities/derived-ability-constructor";
import {ability,skillOptions,frameworks} from "./definitions";
import {MechanicsEditor} from "../special-abilities/mechanics-editor";
import {SPECIAL_ABILITY_MECHANICS_EXTENSION as family} from "../special-abilities/models";
import {SpellConstructionEditor} from "@/app/heavens/skills/spell-construction-editor";
import {createEmptySpell} from "../spell-construction/utilities/spellFactory";
import type {Tradition} from "../spell-construction/models/spell";
import type {MechanicsReferenceOption} from "../special-abilities/authoring";
import "./library.css";

export type Create=(kind:Kind,select:(item:Entry)=>void)=>void;
export type Controls={entries:Entry[];create?:Create;id?:number;name?:string;render?:(f:Field,d:Data,assign:(value:string)=>void)=>ReactNode};
export const artURL=(value:string)=>"/api/library?id="+pin(value).id+"&rev="+pin(value).rev;
export function Sprite({value,data,local,frame=0,row=0}:{value:string;data:Data;local?:string;frame?:number;row?:number}){
  const [missing,setMissing]=useState(false);
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!local&&!value)return;
    const image=new Image();let active=true;
    image.onload=()=>{
      if(!active||!ref.current)return;
      const canvas=ref.current,ctx=canvas.getContext("2d")!;
      const w=image.width/(+data.frames||1),h=image.height/(+data.directions||1);
      const scale=Math.min(224/w,160/h);
      canvas.width=w*scale;canvas.height=h*scale;
      ctx.imageSmoothingEnabled=false;ctx.drawImage(image,w*frame,h*row,w,h,0,0,canvas.width,canvas.height);setMissing(false);
    };
    image.onerror=()=>{if(active)setMissing(true);};
    image.src=local||artURL(value);
    return ()=>{active=false;};
  },[value,local,frame,row,data.frames,data.directions]);
  return <>{missing&&<small>Artwork unavailable. The saved reference is retained.</small>}<canvas hidden={missing} className="sprite" aria-label="Appearance preview" ref={ref}/></>;
}
function Construction({f,d,set,ctx}:{f:Field;d:Data;set:(v:string)=>void;ctx:Controls}){
  const {entries,id,name}=ctx,value=str(d,f.key);
  const find=useCallback(async(t:Tradition)=>frameworks(entries,t),[entries]);
  if(f.key==="spell")return <div className="wide">{value?<><SpellConstructionEditor document={JSON.parse(value)} findFrameworkSkills={find} onChange={doc=>set(JSON.stringify(doc))}/><button onClick={()=>{if(confirm("Remove spell construction from this draft?"))set("");}}>Remove spell</button></>:<button onClick={()=>set(JSON.stringify({...createEmptySpell(),name}))}>Build a spell</button>}</div>;
  const options:MechanicsReferenceOption[]=[];
  for(const e of entries.filter(x=>x.id!==id&&x.use)){
    if(e.kind==="skills")options.push({kind:"skill",skillId:e.id,classification:str(e.body,"classification"),name:titleOf(e),archived:e.archived});
    if(e.kind==="derived-abilities")options.push({kind:"derived-ability",derivedAbilityId:e.id,name:titleOf(e),archived:e.archived});
  }
  const data=value?JSON.parse(value):null;
  const ext={extensionType:family,schemaVersion:data?.schemaVersion??1,data};
  return <div className="wide"><MechanicsEditor references={{options}} draft={{id,core:{name:name??"",classification:!d.primary&&!d.secondary?"special ability":str(d,"classification")},extensions:data?[ext]:[],extensionMutations:data?[{operation:"upsert",...ext}]:[]}} onChange={draft=>set(JSON.stringify(draft.extensions[0]?.data)??"")}/></div>;
}
export function Fields({fields,d,change,ctx}:{fields:Field[];d:Data;change:(data:Data)=>void;ctx:Controls}){
  return <div className="filters author-fields">{fields.filter(f=>visible(d,f)).map(f=>{
    const v=str(d,f.key),set=(value:string|Data[])=>change({...d,[f.key]:value});
    const custom=ctx.render?.(f,d,set);
    if(custom)return <div key={f.key} className="wide">{custom}</div>;
    if(f.key==="effectDoc")return <div key={f.key} className="wide grid"><MechanicalEffectEditor effect={JSON.parse(v)} skills={skillOptions(ctx.entries.filter(e=>e.use&&!e.archived))}
      allowedKinds={d.state?["condition.apply","modifier.apply"]:undefined} onChange={next=>set(JSON.stringify(next))} onKindChange={k=>set(JSON.stringify(newEffect(k)))}/></div>;
    if(f.key==="ability"&&!f.type){
      const options=ctx.entries.filter(e=>e.id!==ctx.id&&e.use&&!e.archived);
      const doc=ability(d);
      return <div className="wide stack" key={f.key}>
        <DerivedAbilityConstructor draft={{...doc,id:ctx.id,core:{...doc.core,name:ctx.name??""}}} onChange={next=>set(JSON.stringify(next))}
          references={{skills:skillOptions(options),abilities:options.filter(e=>e.kind==="derived-abilities").map(e=>({id:e.id,name:titleOf(e)}))}}/>
        <div className="row">{(["skills","derived-abilities"] as const).map(k=><button key={k} onClick={()=>ctx.create?.(k,item=>{
          set(JSON.stringify({...doc,requirements:[...doc.requirements,{requirementScope:"acquisition",groupNumber:0,requirementType:k==="skills"?"skill":"derived-ability",skillId:k==="skills"?item.id:null,requiredDerivedAbilityId:k==="skills"?null:item.id,operator:k==="skills"?"gte":"possessed",attributeKey:null,requiredValue:k==="skills"?1:null,sortOrder:doc.requirements.length,notes:""}]}));
        })}>Create prerequisite {names[k]}</button>)}</div></div>;
    }
    if(fields.some(x=>x.key==="ability"&&!x.type))return null;
    if(f.key==="mechanics"||f.key==="spell")return <Construction key={f.key} f={f} d={d} set={set} ctx={ctx}/>;
    if(f.type==="many"){
      const children=rows(d,f.key);
      return <div key={f.key} className="stack wide">
        {children.map((child,i)=><fieldset className="tile" key={i}><legend>{f.label} {i+1}</legend>
          <Fields fields={f.fields!} d={child} change={next=>set(children.map((c,j)=>j===i?next:c))} ctx={ctx}/>
          <div className="row"><button onClick={()=>set(children.filter((_,j)=>j!==i))}>Remove {f.label.toLowerCase()}</button>
          {i>0&&<button onClick={()=>{const reordered=[...children];reordered.splice(i,1);reordered.splice(i-1,0,child);set(reordered);}}>Move up</button>}</div>
        </fieldset>)}
        <div><button onClick={()=>set([...children,defaults(f.fields!)])}>Add {f.label.toLowerCase()}</button></div></div>;
    }
    if(f.type==="link"){
      const selected=ctx.entries.find(x=>x.id===pin(v).id);
      const choices=ctx.entries.filter(e=>f.kinds!.includes(e.kind)&&!e.archived&&e.use&&e.id!==ctx.id);
      return <div className="wide stack" key={f.key}><div className="row"><label className="grow">{f.label}
        <select aria-label={f.label} value={v} onChange={e=>set(e.target.value)}><option value="">{choices.length?"Choose a definition":"No available definitions"}</option>
          {v&&!choices.some(e=>keyOf(e)===v)&&<option value={v}>{selected?.name??"Restricted"} · retained {v}</option>}
          {choices.map(e=><option key={e.id} value={keyOf(e)}>{ancestry(e,ctx.entries).slice(0,-1).map(a=>a.name+" › ")}{titleOf(e)}</option>)}
        </select></label>
        {ctx.create&&f.kinds!.map(kind=><button key={kind} onClick={()=>ctx.create!(kind,e=>set(keyOf(e)))}>Create {names[kind]}</button>)}
        <Tip label={f.label}>{f.help??"Select an accessible saved revision. Create opens a linked editor and returns here after Save or Cancel. Archived records cannot be newly assigned."}</Tip></div>
        {selected&&<small>{selected.source} · {selected.name} · v{pin(v).rev} {selected.archived?"· archived":""} {keyOf(selected)===v?str(selected.body,"description")||str(selected.body,"definition"):"· retained revision"}</small>}
        {selected?.kind==="art"&&<Sprite value={v} data={selected.body} frame={+d.frame||0} row={+d.direction||0}/>}</div>;
    }
    return <div key={f.key} className={f.type==="paragraph"?"wide":""}><label>{f.label}
      {f.type==="flag"?<input type="checkbox" checked={v==="yes"} onChange={e=>set(e.target.checked?"yes":"")}/>:
       f.type==="choice"?<select aria-label={f.label} value={v} onChange={e=>set(e.target.value)}><option value="">Unspecified</option>{f.options!.map(o=><option key={o}>{o}</option>)}</select>:
       f.type==="paragraph"?<textarea value={v} onChange={e=>set(e.target.value)}/>:
       <input type={f.type==="number"?"number":"text"} value={v} min={f.min} max={f.max} step={f.step===1?1:"any"} onChange={e=>set(e.target.value)}/>}</label>
      {f.help&&<Tip label={f.label}>{f.help}</Tip>}</div>;
  })}</div>;
}
export function Readout({d,fields,entries}:{d:Data;fields:Field[];entries:Entry[]}){
  return <div className="readout">{fields.map(f=>{
    const v=str(d,f.key);
    if(f.type==="many")return rows(d,f.key).map((child,i)=><div className="tile" key={f.key+i}><strong>{f.label} {i+1}</strong><Readout d={child} fields={f.fields!} entries={entries}/></div>);
    if(!v||f.key==="ability"&&!f.type)return null;
    const ref=entries.find(x=>x.id===pin(v).id);
    return <p key={f.key}><strong>{f.label}</strong> · {f.type==="link"?(ref?.name??"Restricted")+" #"+v+(ref?.archived?" · archived":""):f.key==="mechanics"||f.key==="spell"?"Attached":f.key==="effectDoc"?JSON.parse(v).kind:v}</p>;
  })}</div>;
}
