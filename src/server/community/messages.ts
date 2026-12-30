import type {PoolClient} from "pg";
import {audit,permit,requireThat,rights,type Actor} from "../authority.ts";
import {textField} from "../changes.ts";
import type {Input} from "../../features/members/model.ts";
import {posting} from "../../features/community/model.ts";
import {authorized,canContact,member,numberKey,restriction,separated,uuid} from "./read.ts";
import {notify} from "./social.ts";

export async function protectedTarget(db:PoolClient,actor:Actor,target:string){
  const r=await rights(db,target);
  requireThat(actor.id!==target&&!r.owner&&(actor.owner||(!r.permissions.includes("roles.assign")&&r.permissions.every(k=>actor.permissions.includes(k)))),
    "This is a protected account.");
}
async function visible(db:PoolClient,id:string,room:string,key:string){
  const {rows:[message]}=await db.query(`SELECT * FROM community_message m WHERE m.id=$3 AND m.room=$2
    AND m.removed IS NULL AND NOT ${separated}m.author)`,[id,room,key]);
  requireThat(message,"Message unavailable.");
  return message;
}
export async function report(db:PoolClient,id:string,input:Input){
  const reason=textField(input,"reason",500,3);
  const message=input.id?await visible(db,id,(await authorized(db,id,input)).id,numberKey(input,"id")):null;
  const target=message?.author??await member(db,textField(input,"username",30));
  requireThat(target!==id);
  const {rows:[count]}=await db.query("SELECT count(*)::int AS n FROM community_report WHERE reporter=$1 AND created>now()-interval '10 minutes'",[id]);
  requireThat(count.n<10,"Please wait before filing more reports.");
  await db.query("INSERT INTO community_report(reporter,subject,message,evidence,reason) VALUES($1,$2,$3,$4,$5)",
    [id,target,message?.id,message?.body,reason]);
}
export async function conversation(db:PoolClient,actor:Actor,input:Input,targets:Set<string>){
  const id=actor.id,action=input.action,room=await authorized(db,id,input);
  const args=[id,room.id];
  if(action==="read"){
    const seen=numberKey(input,"id");
    requireThat((await db.query(`SELECT FROM community_message m WHERE room=$2 AND id=$3 AND NOT ${separated}m.author)`,[...args,seen])).rowCount);
    await db.query(`INSERT INTO community_reader(member,room,last_read) VALUES($1,$2,$3) ON CONFLICT(member,room)
      DO UPDATE SET last_read=greatest(community_reader.last_read,$3)`,[...args,seen]);
    return {};
  }
  if(action==="mute"||action==="hide"){
    requireThat(room.scope==="direct"&&typeof input.value==="boolean");
    const field=action==="hide"?"hidden":"muted";
    await db.query(`INSERT INTO community_reader(member,room,${field}) VALUES($1,$2,$3) ON CONFLICT(member,room)
      DO UPDATE SET ${field}=$3`,[...args,input.value]);
    return {};
  }
  if(room.scope==="direct")targets.add(room.other);
  else targets.clear(); // Public room changes invalidate every directory.
  if(action!=="moderate"&&action!=="remove"){
    requireThat(!room.archived&&posting(room.posting,actor)&&!await restriction(db,id),"Posting is unavailable here.");
    if(room.scope==="direct")requireThat(await canContact(db,room.other,id),"This member is not accepting messages from you.");
  }
  if(action==="send"){
    const body=textField(input,"body",1000),request=uuid(input,"request"),reply=input.reply?numberKey(input,"reply"):null;
    const {rows:[sent]}=await db.query("SELECT id,room,reply,body,edited,removed FROM community_message WHERE author=$1 AND request=$2",[id,request]);
    if(sent){
      requireThat(sent.room===room.id&&sent.reply===reply&&sent.body===body&&!sent.edited&&!sent.removed,"This send was already used.");
      return {id:sent.id};
    }
    const parent=reply?await visible(db,id,room.id,reply):null;
    const {rows:[limit]}=await db.query(`SELECT count(*)::int AS total,count(*) FILTER(WHERE created>clock_timestamp()-interval '3 seconds')::int AS recent
      FROM community_message WHERE author=$1 AND created>clock_timestamp()-interval '1 minute'`,[id]);
    requireThat(limit.total<30&&limit.recent<5,"Please wait before sending again. Your draft is still here.");
    const key=(await db.query(`INSERT INTO community_message(author,room,request,body,reply) VALUES($1,$2,$3,$4,$5) RETURNING id`,[...args,request,body,reply])).rows[0].id;
    if(room.scope==="direct"){
      await db.query("UPDATE community_reader SET hidden=false WHERE member=$1 AND room=$2",[room.other,room.id]);
      await notify(db,room.other,"direct",id,room.id,key);
    }else{
      const mentions=[...new Set(Array.from(body.matchAll(/(?:^|\s)@([a-z0-9_.]{3,30})(?=\s|$|[,!?])/gi),m=>m[1].toLowerCase()))];
      requireThat(mentions.length<=10,"Mention up to ten members at once.");
      if(parent)await notify(db,parent.author,"reply",id,room.id,key);
      if(mentions.length)for(const u of (await db.query('SELECT id FROM "user" WHERE username=ANY($1::text[])',[mentions])).rows){
        if(parent?.author!==u.id)await notify(db,u.id,"mention",id,room.id,key);
      }
      if(room.posting==="Announcers"){
        permit(actor,"community.announce");
        await audit(db,id,"community.announce",null,key,"Posted an announcement",null,{room:room.id});
      }
    }
    return {id:key};
  }
  requireThat(["moderate","edit","remove"].includes(String(action)));
  const m=await visible(db,id,room.id,numberKey(input,"id"));
  if(action==="moderate"){
    permit(actor,"community.moderate");
    requireThat(room.scope==="global");
    await protectedTarget(db,actor,m.author);
    const reason=textField(input,"reason",400,3);
    await audit(db,id,"community.moderate",m.author,m.id,reason,{visible:true},{visible:false});
    await notify(db,m.author,"moderation",null,null,null,"A public message was removed. "+reason);
  }else requireThat(m.author===id,"Only the author can change this message.");
  await db.query("INSERT INTO community_revision(message,actor,previous,operation) VALUES($1,$2,$3,$4)",[m.id,id,m.body,action]);
  if(action==="edit"){
    const body=textField(input,"body",1000);
    requireThat(body!==m.body,"Make a change before saving.");
    await db.query("UPDATE community_message SET body=$1,edited=clock_timestamp() WHERE id=$2",[body,m.id]);
  }else await db.query("UPDATE community_message SET removed=clock_timestamp(),removed_by=$1 WHERE id=$2",[id,m.id]);
  if(room.posting==="Announcers"&&action!=="moderate")
    await audit(db,id,"community.announcement."+action,null,m.id,"Author changed an announcement",null,{room:room.id});
  return {};
}
