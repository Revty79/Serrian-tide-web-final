import {useState,useEffect,useRef,useCallback} from "react";
import type {Input} from "../members/model";
import type {Filter,Result} from "./model";

export async function call<T=Result>(data:Input):Promise<T>{
  const response=await fetch("/api/community",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(data),signal:AbortSignal.timeout(15000)}).catch(()=>null);
  if(response?.status===401)location.replace("/login?expired=1");
  const payload=await response?.json().catch(()=>null);
  if(!response?.ok||!payload)throw new Error(payload?.error||"Connection interrupted. Retry when connected.");
  return payload;
}
export type Run=(input:Input,success?:string)=>Promise<Result|undefined>;
export function useLive<T>(first:T,action:"snapshot"|"office",initial:Filter){
  const [data,set]=useState(first),[status,connection]=useState("Connecting"),[feedback,say]=useState("");
  const [filter,select]=useState(initial);
  const current=useRef(initial),serial=useRef(0),active=useRef(true);
  const refresh=useCallback(async(next?:Filter)=>{
    if(next){current.current=next;}
    const n=++serial.current,q=current.current;
    try{
      const value=await call<T>({action,...q});
      if(n!==serial.current||!active.current)return;
      set(value);select(q);
    }catch(error){
      if(n!==serial.current||!active.current)return;
      if(action==="office"&&(error as Error).message==="This action is unavailable.")location.replace("/dashboard");
      else say((error as Error).message);
    }
  },[action]);
  useEffect(()=>{
    active.current=true;
    let source:EventSource|undefined,retry=600,stopped=false,dirty=false,loading=false;
    let ticker:number|undefined,again:number|undefined,watchdog:number|undefined;
    function invalidate(){
      dirty=true;
      if(loading||ticker||stopped)return;
      ticker=window.setTimeout(async()=>{
        ticker=undefined;dirty=false;loading=true;
        await refresh();
        loading=false;
        if(dirty)invalidate();
      },125);
    }
    function reconnect(){
      source?.close();window.clearTimeout(watchdog);window.clearTimeout(again);
      if(stopped)return;
      connection("Reconnecting");
      if(navigator.onLine){
        again=window.setTimeout(open,retry+Math.random()*250);
        retry=Math.min(20000,retry*2);
      }
    }
    function open(){
      if(stopped)return;
      window.clearTimeout(again);window.clearTimeout(watchdog);source?.close();
      source=new EventSource("/api/community/live");
      watchdog=window.setTimeout(reconnect,45000);
      source.onmessage=event=>{
        window.clearTimeout(watchdog);watchdog=window.setTimeout(reconnect,45000);
        if(event.data==="expired")location.replace("/login?expired=1");
        else if(event.data==="retry")reconnect();
        else if(event.data==="ready"){connection("Live");retry=600;invalidate();}
        else if(event.data==="change")invalidate();
      };
      source.onerror=()=>{reconnect();invalidate();};
    }
    function focus(){if(!document.hidden)invalidate();}
    open();
    window.addEventListener("online",open);window.addEventListener("offline",reconnect);
    document.addEventListener("visibilitychange",focus);
    return ()=>{
      active.current=false;stopped=true;source?.close();
      window.clearTimeout(ticker);window.clearTimeout(again);window.clearTimeout(watchdog);
      window.removeEventListener("online",open);window.removeEventListener("offline",reconnect);
      document.removeEventListener("visibilitychange",focus);
    };
  },[refresh]);
  const run:Run=async(input,success="")=>{
    try{
      const result=await call(input);
      say(success);await refresh();return result;
    }catch(e){say((e as Error).message);}
  };
  return {data,filter,refresh,status,feedback,say,run};
}
