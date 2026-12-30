"use client";
import Link from "next/link";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {FloatingDelayGroup} from "@floating-ui/react";
import {Wordmark} from "@/components/wordmark";
import {Logout} from "@/app/dashboard/logout";
import {HintPreference} from "@/help/use-hint";
import {GuidedTour,visibleSteps,type GuideStep} from "@/help/guided-tour";
import {Tip} from "../members/workspace";
import {submit} from "../members/client";
import type {Settings} from "../members/model";
import {createPlayback} from "../directory/playback";
import {call,useLive} from "./live";
import {People,Summary,type Tab} from "./people";
import {Confirm,Thread,type Decision,type Drafts} from "./thread";
import type {Notice,Profile,Room,Snapshot} from "./model";
import "./commons.css";

const guide:GuideStep[]=[
  {target:"commons-title",title:"Welcome to The Commons",content:"Your selected conversation opens in Chat. Rooms and People sit beside it on wider screens. On a phone use the three buttons to switch views."},
  {target:"rooms-toggle",title:"Find a conversation",content:"Choose a public room or a private conversation. Numbers show unread messages. Mute pauses private notices. Hide puts a conversation away until the next message."},
  {target:"chat-toggle",title:"Send a message",content:"In Chat, type below the conversation and choose Send or press Enter. Shift + Enter makes a new line. Mention someone with @username. Switch rooms without losing your draft."},
  {target:"people-toggle",title:"Start a private conversation",content:"Open People, search Members by name and select a profile. Choose Message. Some members only accept private messages from friends."},
  {target:"people-toggle",title:"Find friends",content:"Choose Add friend on a profile. Open Friends for incoming and sent requests. Select a name to accept, decline or cancel."},
  {target:"people-toggle",title:"Manage privacy",content:"Choose Privacy to adjust presence, messages, friend requests and notifications. Only share profile details you want other members to see."},
  {target:"chat-toggle",title:"Report inappropriate behavior",content:"Open the three dots beside a message and choose Report. Only that message and your reason go to reviewers. Open a member’s name to report or block them."},
  {target:"commons-tour",title:"Come back any time",content:"Help and Take a Tour stay here. Your account preferences control optional hints and invitations."}
];
function Tavern({settings,paused,pause}:{settings:Settings;paused:boolean;pause:(value:boolean)=>void}){
  const art=useRef<HTMLElement>(null);
  const [reduced,reduce]=useState(settings.reduced);
  const playback=useRef<ReturnType<typeof createPlayback>|null>(null);
  useLayoutEffect(()=>{
    const player=createPlayback(art.current!),motion=matchMedia("(prefers-reduced-motion: reduce)");
    playback.current=player;
    const update=()=>reduce(motion.matches||settings.reduced);
    update();motion.addEventListener("change",update);
    return ()=>{motion.removeEventListener("change",update);player.dispose();};
  },[settings.reduced]);
  useLayoutEffect(()=>{playback.current?.update(paused,reduced);},[paused,reduced]);
  return <article className="tavern" ref={art}><canvas data-scene="commons" width={176} height={96} aria-hidden="true"/>
    {!reduced&&<button onClick={()=>pause(!paused)} aria-label={paused?"Resume animation":"Pause animation"}>{paused?"▶":"Ⅱ"}</button>}
  </article>;
}

export function Commons({first,settings}:{first:Snapshot;settings:Settings}){
  const {data,status,filter,run,refresh,feedback,say}=useLive(first,"snapshot",{room:first.room?.id});
  const [paused,pause]=useState(!settings.animations);
  const [tab,choose]=useState<Tab>("Members"),[panel,display]=useState("chat");
  const [left,collapseLeft]=useState(false),[right,collapseRight]=useState(false);
  const [person,view]=useState<Profile>(),[decision,decide]=useState<Decision>();
  const [drafts,store]=useState<Drafts>({});
  const [steps,tour]=useState<GuideStep[]>([]),[dismissed,dismiss]=useState(false);
  const invite=settings.invitations&&!settings.seen?.includes("commons")&&!dismissed;
  function remember(){
    if(!invite)return;
    dismiss(true);void submit({action:"tour",tour:"commons"});
  }
  function start(){remember();tour(visibleSteps(guide));}
  const room=data.room;
  const unread=data.rooms.filter(r=>!r.muted).reduce((n,r)=>n+r.unread,0);
  const waiting=data.friends.filter(p=>p.relation==="incoming").length;
  const name=person?.username;
  useEffect(()=>{
    if(!name)return;
    let done=false;
    void call<Profile>({action:"profile",username:name}).then(p=>{if(!done)view(p);}).catch(()=>{if(!done)view(undefined);});
    return ()=>{done=true;};
  },[data,name]);
  useEffect(()=>{
    if(!data.restriction?.startsWith("Muted until"))return;
    const until=Date.parse(data.restriction.slice(12).replace(" UTC","Z").replace(" ","T"));
    const timer=window.setTimeout(()=>void refresh(),Math.max(1000,until-Date.now()+60000));
    return ()=>window.clearTimeout(timer);
  },[data.restriction,refresh]);
  function side(next:Tab){
    choose(next);view(undefined);display("people");collapseRight(false);
  }
  async function show(username:string){
    try{
      const p=await call<Profile>({action:"profile",username});
      view(p);display("people");collapseRight(false);
    }catch{say("Member unavailable.");}
  }
  function open(id:string,around?:string){
    display("chat");
    void refresh({room:id,find:filter.find,around});
  }
  useEffect(()=>{
    if(room?.id){
      const url=new URL(location.href);
      url.searchParams.set("room",room.id);
      window.history.replaceState(null,"",url);
    }
  },[room?.id]);
  async function visit(n:Notice){
    if(!n.seen)await run({action:"notice",id:n.id});
    if(n.room){
      if(n.sender&&n.kind==="direct"&&!data.rooms.some(r=>r.id===n.room)){
        const reopened=await run({action:"direct",username:n.sender});if(!reopened)return;
      }
      open(n.room,n.message??undefined);
    }else if(n.sender)side("Friends");
  }
  function item(r:Room){
    return <button className="room" key={r.id} aria-current={room?.id===r.id?"page":undefined} onClick={()=>open(r.id)}>
      <span>{r.scope==="direct"?"@":"# "}{r.title}{r.muted?" · muted":""}{r.archived?" · archived":""}</span>
      {!!r.unread&&<b aria-label={r.unread+" unread"}>{r.unread}</b>}</button>;
  }
  const direct=data.rooms.filter(r=>r.scope==="direct");
  const changePanel=(next:string)=>{
    if(matchMedia("(min-width: 68rem)").matches){
      if(next==="rooms")collapseLeft(!left);
      if(next==="people")collapseRight(!right);
      if(next==="chat"){collapseLeft(true);collapseRight(true);}
    }else{collapseLeft(false);collapseRight(false);}
    display(next);
  };
  return <HintPreference value={settings.hints}><FloatingDelayGroup delay={{open:350}}>
    <main className="workspace commons" data-still={settings.reduced||paused}>
      <header><div className="commons-bar">
        <a href="/dashboard" aria-label="Serrian Tide dashboard" className="mark"><Wordmark/></a>
        <div className="identity"><h1 id="commons-title">The Commons</h1><small>@{data.username} · <span data-live={status}>{status}</span></small></div>
        <nav aria-label="Website"><a href="/dashboard">Dashboard</a>
          {!!data.access.length&&<Link prefetch={false} href="/admin/community">Manage</Link>}
          <button id="commons-tour" onClick={start}>Take a Tour</button>
          <button onClick={()=>tour([{title:"The Commons help",content:guide.slice(1,-1).map(g=><p key={g.title}><strong>{g.title}</strong> · {g.content}</p>)}])}>Help</button>
          <Logout/>
        </nav>
      </div></header>
      {invite&&<div className="inform"><span>First visit? Learn how to chat, find friends and manage privacy.</span>
        <button onClick={start}>Start tour</button><button aria-label="Dismiss tour invitation" onClick={remember}>×</button></div>}
      {feedback&&<div className="inform" role="status"><span>{feedback}</span><button aria-label="Dismiss feedback" onClick={()=>say("")}>×</button></div>}
      <div className="panel-switch" role="group" aria-label="Conversation panels">
        <button id="rooms-toggle" onClick={()=>changePanel("rooms")}>Rooms{unread>0&&" · "+unread}</button>
        <button id="chat-toggle" onClick={()=>changePanel("chat")}>Chat</button>
        <button id="people-toggle" onClick={()=>changePanel("people")}>People{data.unseen>0&&" · "+data.unseen}</button>
      </div>
      <div className="commons-grid" data-panel={panel} data-left={!left} data-right={!right}>
        <aside className="panel directory" aria-label="Conversations">
          <Tavern {...{settings,paused,pause}}/>
          <div className="row"><h2>Rooms</h2><Tip label="Community rooms">Everyone can read public rooms. Archived rooms keep history. A number is your unread count. Opening the latest messages marks them read.</Tip></div>
          {data.rooms.filter(r=>r.scope==="global").map(item)}
          <div className="row"><h2>Direct messages</h2><Tip label="Unread messages">Numbers track messages since your last read. Muted conversations keep unread counts here. Find hidden conversations by reopening a member’s profile.</Tip></div>
          {direct.map(item)}
          <button className="new" onClick={()=>side("Members")}>+ Find a member</button>
        </aside>
        <section aria-label="Chat" className="panel conversation">
          {room?<Thread key={room.id} {...{room,data,filter,refresh,run,show,decide,drafts}} visible={panel}
            save={(id,value)=>store(d=>({...d,[id]:value}))}/>:<div className="empty"><h2>Choose a conversation</h2><button onClick={()=>changePanel("rooms")}>View rooms</button></div>}
        </section>
        <aside className="panel people" aria-label="People and privacy">
          <div className="people-tabs">{(["Members","Friends","Notices","Privacy"] as const).map(k=><button key={k}
            aria-pressed={!person&&tab===k} onClick={()=>side(k)}>{k}{k==="Friends"&&!!waiting&&" · "+waiting}{k==="Notices"&&!!data.unseen&&" · "+data.unseen}</button>)}</div>
          {person?<Summary {...{person,run,open}} close={()=>view(undefined)} self={person.username===data.username}
            report={()=>decide({action:"report",username:person.username})}/>:<People {...{tab,run,refresh,data,filter,show,visit}}/>}
        </aside>
      </div>
      {decision&&<Confirm request={decision} run={run} close={()=>decide(undefined)}/>}
    </main>
    {!!steps.length&&<GuidedTour steps={steps} onExit={()=>tour([])} returnTarget={steps.length>1?"commons-tour":undefined}/>}
  </FloatingDelayGroup></HintPreference>;
}
