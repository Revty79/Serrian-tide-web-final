import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {endpoint,referenceSource} from "./link.mjs";
import {assertSource} from "./extract.mjs";
import {receive} from "./package.mjs";
import {transaction} from "./framework.mjs";
import {associate,compare,launch,journal,event,selection,finish} from "./jobs.mjs";
import {digest} from "./plan.mjs";
import {sameSource} from "./registry.mjs";

const requireOk=value=>{if(!value)throw Error("Unavailable");};
export async function center(lab,receipt,initial){
  await journal(lab);
  const link=await referenceSource(initial);
  const pool=lab.target;
  let method="",data,inspected,compared,validated,preview,busy=false,task;
  const changes=new Map();
  async function readPackage(){
    const approved=await receive(lab.root,receipt);
    requireOk(approved.synthetic===true);
    for(const user of approved.users)if(changes.has(user.id))Object.assign(user,changes.get(user.id));
    return approved;
  }
  async function history(){
    return (await pool.query(`SELECT j.id,j.started,j.state,j.stage,j.total,j.deferred,j.conflicts,j.finished,p.done
      FROM transfer.job j JOIN transfer.progress p ON p.id=j.id ORDER BY j.started DESC`)).rows;
  }
  async function status(message="",extra={}){
    const jobs=await history();
    return {online:true,method,inspected,compared,preview:preview?.refs.length,validated:!!validated,
      message,jobs,records:data?.users.length,release:data?.tag,source:data?.source,batch:data?.batch,format:data?.format,
      captured:data?.captured,dependencies:data?.links.length,verified:jobs.find(j=>j.state==="verified")?.finished,...extra};
  }
  async function operation({actor,action,refs,note,choice,correction,ack,id,files}){
    requireOk(actor&&typeof actor==="string");
    if(action==="status")return status();
    if(action==="stop"){
      const updated=await pool.query("UPDATE transfer.job SET stop=true WHERE id=$1 AND actor=$2 AND state='running'",[id,actor]);
      requireOk(updated.rowCount);return status("Stop requested. Uncommitted work will be discarded.");
    }
    if(busy||task)return status("A migration is already in progress. Wait for the current operation.");
    busy=true;
    try{
      if(["package","connect","upload"].includes(action)){
        let next;
        if(action==="connect"){
          const remote=await link.call({operation:"inspect"});
          requireOk(sameSource(remote)&&remote.users.every(u=>!u.password&&!u.email));
          next={...remote,batch:initial.batch,links:[]};
        }else{
          if(action==="upload"){
            requireOk(Array.isArray(files)&&files.length===2);
            for(const [i,name] of ["accounts","references"].entries()){
              requireOk(files[i]===await readFile(join(lab.root,"export",name+".jwe"),"utf8"));
            }
          }
          next=await readPackage();
        }
        method=action==="connect"?"connection":"package";
        data=next;preview=validated=inspected=compared=undefined;
        await event(pool,actor,"configure",data,{method});
        return status(method==="package"?"Protected package selected.":"Read-only connection tested. Credentials stay outside this connection.");
      }
      requireOk(data);
      if(action==="inspect"){
        if(method==="package")assertSource(data);
        else requireOk(sameSource(data));
        inspected=new Date().toISOString();
        await event(pool,actor,action,data,{method,count:data.users.length,inspected});
        return status("Compatible release. Review account matches next.");
      }
      requireOk(inspected);
      if(method==="connection"){
        requireOk(action==="compare");
        compared=new Date().toISOString();
        const results=await transaction(lab,false,async tx=>{
          const target=(await tx.query('SELECT id,username,name FROM "user"')).rows;
          return data.users.map((u,i)=>{
            const match=target.find(t=>t.id===u.id);
            return {ref:"C"+(i+1),username:u.username,id:u.id,target:match?.id,other:match?.username,roles:u.roles,
              state:match?"possible match":"inspection only",operation:"Use a protected package",eligible:false,
              reasons:["Credentials excluded by the source"],name:u.name};
          });
        });
        await event(pool,actor,"compare",data,{method,compared,count:results.length});
        return status("Inspection only. Choose a protected package to transfer credentials.",{rows:results});
      }
      const view=await transaction(lab,false,tx=>compare(tx,data));
      if(action==="compare"){
        compared=new Date().toISOString();preview=validated=undefined;
        await event(pool,actor,action,data,{method,compared,conflicts:view.conflict,count:view.rows.length});
        return status("Compared against the isolated destination.",{rows:view.rows});
      }
      if(action==="verify"||action==="reviewRollback"||action==="rollback"){
        if(action==="rollback")requireOk(ack==="ROLL BACK"&&validated?.reverse===id&&validated.actor===actor);
        const ok=await transaction(lab,true,tx=>finish(tx,actor,data,id,action));
        if(!ok){
          await event(pool,actor,"blocked",data,{id,action},false);
          return status("Manual review required. The records changed or acquired dependencies. No reversal or verification was applied.",{unsafe:true});
        }
        preview=undefined;validated=action==="reviewRollback"?{reverse:id,actor}:undefined;
        return status(action==="reviewRollback"?"Safe to reverse these recorded changes now. Confirm to continue.":
          action==="verify"?"Verified the imported records and their account relationships.":"Rolled back the selected job.",{reverse:validated?.reverse});
      }
      requireOk(compared);
      if(action==="decide"){
        const r=view.plan.records.find(r=>r.ref===id);
        requireOk(r&&["skip","defer","preserve","reopen","correct","associate"].includes(choice)&&typeof note==="string"&&note.trim().length>=3&&note.length<=200);
        if(choice==="correct")requireOk(!r.user.display_username&&/^[a-zA-Z0-9_.]{3,30}$/.test(correction)&&correction.toLowerCase()===r.user.username);
        await transaction(lab,true,async tx=>{
          if(choice==="associate")await associate(tx,data,actor,id,correction);
          if(choice==="reopen")await tx.query("DELETE FROM transfer.decision WHERE batch=$1 AND source_key=$2",[data.batch,r.id]);
          else await tx.query(`INSERT INTO transfer.decision VALUES($1,$2,$3,$4,$5) ON CONFLICT(batch,source_key) DO UPDATE
           SET action=excluded.action,note=excluded.note,correction=excluded.correction`,[data.batch,r.id,choice,note,choice==="correct"?correction:null]);
          await event(tx,actor,"decision",data,{record:id,choice});
        });
        preview=validated=undefined;
        return status("Review recorded. Compare again for the current decision.",{rows:(await transaction(lab,false,tx=>compare(tx,data))).rows});
      }
      const selected=selection(view,refs);
      const proof={actor,stamp:view.stamp,refs};
      if(action==="preview"){
        preview=proof;validated=undefined;
        return status("Review each selected record. Existing credentials, other profiles, historical roles and ownership stay protected.",
          {selected,held:view.rows.length-selected.length});
      }
      requireOk(digest(preview)===digest(proof));
      if(action==="test"){
        validated=proof;
        await event(pool,actor,"test",data,{eligible:selected.length,conflicts:view.conflict});
        return status("Dry run passed. No account records changed.",{selected,held:view.rows.length-selected.length});
      }
      requireOk(action==="start"&&digest(validated)===digest(proof)&&ack==="MIGRATE"&&typeof note==="string"&&note.trim().length>=3&&note.length<=200);
      const run=await launch(lab,data,actor,{...proof,reason:note});
      preview=validated=undefined;
      task=run.work().finally(()=>{task=null;});
      return status("Migration started. You can refresh this page.",{running:run.id});
    }catch{
      if(data)await event(pool,actor,"declined",data,{operation:"request"},false);
      preview=validated=undefined;
      return status("Request declined. Check the approved source, selection and confirmation, then compare again.",{denied:true});
    }finally{busy=false;}
  }
  const control=await endpoint(operation);
  return {control,link,changes,async close(){await task;link.close();control.close();}};
}
