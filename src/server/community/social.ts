import type {PoolClient} from "pg";
import {requireThat} from "../authority.ts";
import {textField} from "../changes.ts";
import type {Input} from "../../features/members/model.ts";
import {audiences,presence,type Notice} from "../../features/community/model.ts";
import {canContact,friends,member,prefs,restriction,separated,numberKey} from "./read.ts";

export async function notify(db:PoolClient,id:string,kind:Notice["kind"],sender:string|null,room:string|null=null,
  message:string|null=null,detail:string|null=null){
  if(id===sender)return;
  if(kind!=="moderation"){
    const policy=await prefs(db,id);
    if(!policy.alerts||policy.availability==="Do Not Disturb")return;
    if((await db.query(`SELECT 1 WHERE ${separated}$2) OR EXISTS(SELECT FROM community_reader WHERE member=$1 AND room=$3 AND muted)`,[id,sender,room])).rowCount)return;
  }
  await db.query("INSERT INTO community_notice(member,kind,sender,room,message,detail) VALUES($1,$2,$3,$4,$5,$6)",[id,kind,sender,room,message,detail]);
}
export async function preferences(db:PoolClient,id:string,input:Input){
  const {availability,audience,direct,requests,alerts,publish,portrait,badge}=input;
  requireThat([requests,alerts,publish,portrait,badge].every(v=>typeof v==="boolean")&&
    presence.includes(textField(input,"availability",24))&&audiences.includes(textField(input,"audience",12))&&audiences.includes(textField(input,"direct",12)));
  await db.query(`INSERT INTO community_preferences(member,availability,audience,direct,requests,alerts,publish,portrait,badge)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(member) DO UPDATE SET availability=$2,audience=$3,direct=$4,
    requests=$5,alerts=$6,publish=$7,portrait=$8,badge=$9`,[id,availability,audience,direct,requests,alerts,publish,portrait,badge]);
}
export async function markNotice(db:PoolClient,id:string,input:Input){
  await db.query("UPDATE community_notice SET seen=true WHERE member=$1 AND NOT seen AND ($2::bigint IS NULL OR id=$2)",[id,input.all===true?null:numberKey(input,"id")]);
}
export async function connect(db:PoolClient,id:string,input:Input,targets:Set<string>){
  const action=input.action;
  const username=textField(input,"username",30);
  if(action==="unblock"){
    await db.query(`DELETE FROM community_block WHERE member=$1 AND other=(SELECT id FROM "user" WHERE username=lower($2)) RETURNING other`,[id,username])
      .then(result=>{if(result.rows[0])targets.add(result.rows[0].other);});
    return {};
  }
  const other=await member(db,username);
  requireThat(id!==other);
  targets.add(other);
  const pair=[id,other];
  const existing=await friends(db,id,other);
  if(action==="block"||action==="removeFriend"||action==="cancel"||action==="decline"){
    if(action==="block"){
      await db.query("INSERT INTO community_block(member,other) VALUES($1,$2) ON CONFLICT DO NOTHING",pair);
      await db.query("UPDATE community_reader SET hidden=true WHERE member=$1 AND room IN (SELECT id FROM community_room WHERE first_id=least($1::text,$2::text) AND second_id=greatest($1,$2))",pair);
    }else requireThat(existing&&(action==="removeFriend"?existing.accepted:!existing.accepted&&(action==="cancel"?existing.sender===id:existing.sender===other)));
    await db.query("DELETE FROM community_friend WHERE first_id=least($1::text,$2::text) AND second_id=greatest($1,$2)",pair);
    await db.query(`UPDATE community_notice SET seen=true WHERE ((member=$1 AND sender=$2) OR (member=$2 AND sender=$1)) AND (kind='request' OR $3)`,[...pair,action==="block"]);
    return {};
  }
  requireThat(!(await db.query(`SELECT FROM community_separated WHERE member=$1 AND other=$2`,pair)).rowCount,"Member unavailable.");
  if(action==="direct"){
    const current=(await db.query("SELECT id FROM community_room WHERE first_id=least($1::text,$2::text) AND second_id=greatest($1,$2)",pair)).rows[0];
    if(!current)requireThat(!await restriction(db,id)&&await canContact(db,other,id),"This member is not accepting messages from you.");
    const room=current?.id??(await db.query(`INSERT INTO community_room(scope,title,first_id,second_id)
      VALUES('direct','Direct',least($1::text,$2::text),greatest($1,$2)) RETURNING id`,pair)).rows[0].id;
    await db.query("UPDATE community_reader SET hidden=false WHERE member=$1 AND room=$2",[id,room]);
    if(!current)await db.query("INSERT INTO community_reader(member,room,hidden) VALUES($1,$2,true)",[other,room]);
    return {room};
  }
  requireThat(!await restriction(db,id),"Your communication access is limited.");
  if(action==="request"&&!existing){
    requireThat((await prefs(db,other)).requests,"Friend requests are closed.");
    await db.query(`INSERT INTO community_friend(first_id,second_id,sender) VALUES(least($1::text,$2::text),greatest($1,$2),$1)`,pair);
    await notify(db,other,"request",id);
  }else{
    requireThat((action==="accept"||action==="request")&&existing&&!existing.accepted&&existing.sender===other,"Check the current friendship status.");
    await db.query("UPDATE community_friend SET accepted=true,changed=now() WHERE first_id=$1 AND second_id=$2",[existing.first_id,existing.second_id]);
    await db.query("UPDATE community_notice SET seen=true WHERE member=$1 AND sender=$2 AND kind='request'",pair);
    await notify(db,other,"accepted",id);
  }
  return {};
}
