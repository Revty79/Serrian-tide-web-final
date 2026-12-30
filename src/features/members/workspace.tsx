"use client";
import Link from "next/link";
import {useRef,useState,useEffect,useSyncExternalStore,type ReactNode,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {FloatingDelayGroup} from "@floating-ui/react";
import {HintPreference,useHint} from "@/help/use-hint";
import {GuidedTour,visibleSteps,type GuideStep} from "@/help/guided-tour";
import {Wordmark} from "@/components/wordmark";
import {Logout} from "@/app/dashboard/logout";
import {accountPages,amount,benefits,gb,usd,resourceLabels,resources,type Plan,type Limits,type Input,type Preview,type Settings} from "./model";
import {submit} from "./client";
import "./workspace.css";

const subscribe=()=>()=>{};
export function useReady(){
  return useSyncExternalStore(subscribe,()=>true,()=>false);
}

export function Tip({label,children}:{label:string;children:string}){
  const [open,set]=useState(false);
  const {triggerProps,description}=useHint(children,{portal:true});
  return <>
    <button type="button" {...triggerProps} aria-label={"Help with "+label} className="tip" onClick={()=>set(true)}>?</button>
    {description}
    {open&&<GuidedTour steps={[{title:label,content:children}]} onExit={()=>set(false)}/>}
  </>;
}

export function Shell({title,settings,username,admin,section,account,steps,children}:{
  section?:string;title:string;settings:Settings;username:string;admin:boolean;account?:string;steps:GuideStep[];children:ReactNode;
}){
  const [guide,show]=useState<GuideStep[]>([]);
  const start=()=>show(visibleSteps(steps));
  return <HintPreference value={settings.hints}><FloatingDelayGroup delay={{open:350}}>
    <main className="workspace" data-still={settings.reduced||!settings.animations}>
      <header><div className="wrap row">
        <a className="mark" href="/dashboard" aria-label="Serrian Tide dashboard"><Wordmark/></a>
        <nav className="row" aria-label="Website">
          <a href="/dashboard">Dashboard</a>
          {admin&&<Link prefetch={false} href="/admin">Admin</Link>}
          {!account&&<Link prefetch={false} href="/account/profile">My Account</Link>}
          <Logout/>
        </nav>
      </div></header>
      <div className="wrap body">
        <div className="row apart">
          <div><span className="eyebrow">{section??(account?"My Account":"Administration")} · @{username}</span>
            <h1 id="area-title">{title}</h1></div>
          <div className="row">
            <button type="button" id="section-tour" onClick={start}>Take a Tour</button>
            <button type="button" id="section-help" onClick={()=>show([{title:title+" help",content:<>
              {visibleSteps(steps.slice(0,-1)).map(step=><p key={step.title}><strong>{step.title}</strong> · {step.content}</p>)}
              <p>Use Take a Tour to replay these steps. Escape closes the guide.</p></>}])}>Help</button>
          </div>
        </div>
        {account&&<nav className="tabs row" aria-label="Account sections">
          {Object.entries(accountPages).map(([key,label])=><a key={key} href={"/account/"+key} aria-current={key===account?"page":undefined}>{label}</a>)}
        </nav>}
        {children}
      </div>
    </main>
    {guide.length>0&&<GuidedTour steps={guide} onExit={()=>show([])} returnTarget={guide.length>1?"section-tour":undefined}/>}
  </FloatingDelayGroup></HintPreference>;
}

export function stepsFor(title:string,intro:string,items:[string,string,string][]):GuideStep[]{
  return [{title,target:"area-title",content:intro},...items.map(([target,title,content])=>({target,title,content})),
    {target:"section-tour",title:"Replay the tour",content:"Return to this button to review the steps at any time."}];
}

function Confirmation({preview,reason,onAccept,cancel}:{preview:Preview;reason:string;onAccept:()=>void;cancel:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} aria-labelledby="confirmation-title" onCancel={cancel}>
    <span className="eyebrow">Review change</span>
    <h2 id="confirmation-title">{preview.title}</h2>
    <strong>{preview.impact}</strong>
    <ul>{preview.summary.map((text,i)=><li key={i}>{text}</li>)}</ul>
    <p>Reason · {reason}</p>
    <div className="row">
      <button type="button" onClick={cancel}>Cancel</button>
      <button type="button" className="primary" onClick={onAccept}>Confirm change</button>
    </div>
  </dialog>;
}

export function Action({action,extra,personal=false,label,children,onSuccess,cancel,disabled=false}:{
  action:string;extra?:Input;personal?:boolean;label:string;children?:ReactNode;onSuccess?:()=>void;cancel?:()=>void;disabled?:boolean
}){
  const router=useRouter();
  const ready=useReady();
  const [busy,pending]=useState(false);
  const [feedback,report]=useState<{ok:boolean;message:string;request?:string}>();
  const [review,show]=useState<{preview:Preview;body:Input}>();
  const form=useRef<HTMLFormElement>(null);
  const reference=useRef<string|null>(null);
  async function send(body:Input){
    pending(true);report(undefined);show(undefined);
    const reply=await submit(body);
    pending(false);
    if(reply.preview){show({preview:reply.preview,body});return;}
    report(reply);
    if(reply.ok){
      reference.current=null;
      if(!personal||["password","security","owner.request"].includes(action))form.current?.reset();
      const reset=form.current?.elements.namedItem("reset");
      if(reset instanceof HTMLInputElement)reset.checked=false;
      if(!reply.request)router.refresh();
      onSuccess?.();
    }
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    const data=new FormData(e.currentTarget);
    const body:Input={...Object.fromEntries(data),...extra,action};
    for(const el of e.currentTarget.elements){
      if(el instanceof HTMLInputElement && el.type==="checkbox"&&el.name)body[el.name]=el.checked;
    }
    if(body.until)body.until=new Date(String(body.until)).toISOString();
    if(action==="plan.save")body.benefits=Object.keys(benefits).filter(k=>body["benefit-"+k]);
    if(["grant.add","hosting.add","license.add"].includes(action))body.reference=reference.current??=crypto.randomUUID();
    void send(body);
  }
  return <>
    <form ref={form} method="post" className="stack" onSubmit={save}>
      {children}
      {!personal&&<label>Reason for change<input name="reason" required minLength={3} maxLength={300} placeholder="Explain why this change is needed" /></label>}
      <div className="row">
        <button className="primary" type="submit" disabled={!ready||busy||disabled}>{busy?"Working…":label}</button>
        {cancel&&<button type="button" onClick={cancel}>Cancel</button>}
      </div>
      {feedback&&<div className={feedback.ok?"notice":"warning"} role={feedback.ok?"status":"alert"}>{feedback.message}
        {feedback.request&&<p><code>{feedback.request}</code></p>}</div>}
    </form>
    {review&&<Confirmation preview={review.preview} reason={String(review.body.reason)}
      cancel={()=>show(undefined)} onAccept={()=>send({...review.body,confirm:review.preview.stamp})}/>}
  </>;
}

export function Check({name,label,checked,disabled=false}:{name:string;label:string;checked:boolean;disabled?:boolean}){
  return <label className="check"><input type="checkbox" name={name} defaultChecked={checked} disabled={disabled}/>{label}</label>;
}
export function Allowances({limits}:{limits:Limits}){
  return <>
    <div className="row"><h2>Resource allowances</h2><Tip label="Resource allowances">Included slots follow your membership. Recurring add-ons have independent end dates. Permanent grants remain until reversed. Unlimited removes the numeric cap. Dedicated marketplace Worlds never use these slots.</Tip></div>
    <div className="grid">
      {resources.map(key=>{
        const v=limits[key];
        return <div className="tile" key={key}><span className="eyebrow">{resourceLabels[key]}</span>
          <p className="amount">{amount(v.total)}</p>
          <dl><dt>Included</dt><dd>{amount(v.included)}</dd>
          <dt>Recurring hosting</dt><dd>{v.recurring}</dd>
          <dt>Permanent grants</dt><dd>{v.permanent}</dd><dt>Temporary grants</dt><dd>{v.temporary}</dd>
          {v.used!==null&&<><dt>In use</dt><dd>{v.used}</dd><dt>Remaining</dt><dd>{amount(v.remaining)}</dd></>}</dl>
          <small>{v.reason}</small>
        </div>;
      })}
    </div>
  </>;
}
export function PlanCard({plan,selected,children}:{plan:Plan;selected?:boolean;children?:ReactNode}){
  return <div className={"tile stack"+(selected?" selected":"")}>
    <div><span className="eyebrow">{selected?"Current membership":!plan.active?"Retired":plan.badge}</span><h3>{plan.name}</h3></div>
    <p>{plan.description}</p>
    {plan.monthly_cents!==null&&plan.annual_cents!==null?
      <strong>{usd(plan.monthly_cents)} monthly<br/>{usd(plan.annual_cents)} annually</strong>:
      <strong>{plan.id==="player"?"Free":"Complimentary lifetime"}</strong>}
    <dl><dt>Active Campaigns</dt><dd>{amount(plan.campaigns)}</dd><dt>Personal Worlds</dt><dd>{amount(plan.worlds)}</dd>
      <dt>Pooled storage</dt><dd>{gb(plan.storage_bytes)}</dd></dl>
    <small>Join unlimited Campaigns</small>
    {plan.benefits.map(k=><small key={k}>{benefits[k]}</small>)}
    <small>{plan.publishing?"Eligible to publish authorized creations":"No publishing eligibility"}</small>
    {children}
  </div>;
}
