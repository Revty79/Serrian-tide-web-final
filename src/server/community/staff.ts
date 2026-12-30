import type {PoolClient} from "pg";
import {audit,permit,requireThat,type Actor} from "../authority.ts";
import {textField} from "../changes.ts";
import {can,type Input} from "../../features/members/model.ts";
import {access,policies,type Office} from "../../features/community/model.ts";
import {activeRestriction,member,numberKey,uuid} from "./read.ts";
import {protectedTarget} from "./messages.ts";
import {notify} from "./social.ts";

export async function office(db:PoolClient,actor:Actor,input:Input):Promise<Office>{
  requireThat(access(actor).length);
  const totals=(await db.query(`SELECT (SELECT count(*) FROM community_room WHERE scope='global' AND NOT archived)::int AS rooms,
    count(*)::int AS posts,count(DISTINCT author)::int AS authors FROM community_message m JOIN community_room r ON r.id=m.room
    WHERE scope='global' AND m.created>now()-interval '1 day'`)).rows[0];
  const rooms=(await db.query(`SELECT id,title,description,posting,position,archived FROM community_room WHERE scope='global' ORDER BY position,title`)).rows;
  const reports=can(actor,"community.reports")?(await db.query(`SELECT c.id,c.created,c.reason,c.evidence,
    a."displayUsername" AS subject,b."displayUsername" AS reporter,r.scope,
    CASE WHEN r.scope='global' AND m.removed IS NULL THEN m.room END AS room,
    CASE WHEN r.scope='global' AND m.removed IS NULL THEN m.id END AS message
    FROM community_report c JOIN "user" a ON a.id=c.subject JOIN "user" b ON b.id=c.reporter
    LEFT JOIN community_message m ON m.id=c.message LEFT JOIN community_room r ON r.id=m.room
    WHERE c.resolved IS NULL ORDER BY c.id LIMIT 50`)).rows:[];
  const restrictions=can(actor,"community.restrict")?(await db.query(`SELECT r.id,r.expires,r.reason,u."displayUsername" AS username
    FROM community_restriction r JOIN "user" u ON u.id=r.member WHERE ${activeRestriction} ORDER BY r.id DESC`)).rows:[];
  const history=can(actor,"community.history")?(await db.query(`SELECT e.id,e.action,CASE WHEN e.action='community.resolve' THEN coalesce(e.resulting->>'outcome',e.reason) ELSE e.reason END AS reason,e.success,e.occurred_at,
    a."displayUsername" AS actor,t."displayUsername" AS subject FROM admin_event e
    LEFT JOIN "user" a ON e.actor=a.id LEFT JOIN "user" t ON e.target=t.id
    WHERE e.action LIKE 'community.%' AND ($1::bigint IS NULL OR e.id<$1) ORDER BY e.id DESC LIMIT 30`,
    [input.before?numberKey(input,"before"):null])).rows:[];
  return {access:access(actor),totals,rooms,reports,restrictions,history};
}

export async function administer(db:PoolClient,actor:Actor,input:Input,targets:Set<string>){
  const action=input.action,id=actor.id,reason=textField(input,"reason",400,3);
  if(action==="room"){
    permit(actor,"community.rooms");
    const room=input.room?uuid(input,"room"):null;
    const current=room?(await db.query("SELECT title,description,position,posting,archived FROM community_room WHERE id=$1 AND scope='global'",[room])).rows[0]:null;
    requireThat(!room||current);
    const title=textField(input,"title",64),description=textField(input,"description",240,0),posting=textField(input,"posting",20);
    const position=Number(textField(input,"position",6)),archived=input.archived;
    requireThat(Number.isSafeInteger(position)&&position>=0&&policies.includes(posting)&&typeof archived==="boolean");
    const params=[title,description,position,posting,archived];
    const result=room?await db.query(`UPDATE community_room SET title=$1,description=$2,position=$3,posting=$4,archived=$5 WHERE id=$6 RETURNING id`,[...params,room]):
      await db.query(`INSERT INTO community_room(title,description,position,posting,archived,scope) VALUES($1,$2,$3,$4,$5,'global') RETURNING id`,params);
    await audit(db,id,"community.room",null,result.rows[0].id,reason,current,{title,description,position,posting,archived});
    targets.clear();
    return {room:result.rows[0].id};
  }
  if(action==="resolve"){
    permit(actor,"community.reports");
    const key=numberKey(input,"id"),outcome=textField(input,"outcome",20);
    requireThat(["Reviewed","Dismissed","Action taken"].includes(outcome));
    const {rows:[row]}=await db.query(`UPDATE community_report SET reviewer=$1,resolution=$2,resolved=clock_timestamp()
      WHERE id=$3 AND resolved IS NULL AND reporter<>$1 AND subject<>$1 RETURNING subject,reporter`,[id,outcome+" · "+reason,key]);
    requireThat(row,"Another reviewer must handle your own case, or it is already closed.");
    // The report, excerpt and private case notes never enter general activity records.
    await audit(db,id,"community.resolve",row.subject,key,"Report reviewed",null,{outcome});
    await notify(db,row.reporter,"moderation",null,null,null,"Your report has been reviewed. "+outcome+".");
    targets.add(row.reporter);
    return {};
  }
  permit(actor,"community.restrict");
  const target=await member(db,textField(input,"username",30));
  await protectedTarget(db,actor,target);
  targets.add(target);
  if(action==="restore"){
    const {rows:[r]}=await db.query(`UPDATE community_restriction SET restored=clock_timestamp(),restorer=$1 WHERE member=$2 AND id=$3 AND ${activeRestriction} RETURNING id,expires`,
      [id,target,numberKey(input,"id")]);
    requireThat(r,"This restriction is no longer active.");
    await audit(db,id,"community.restore",target,r.id,reason,{expires:r.expires},{restricted:false});
    await notify(db,target,"moderation",null,null,null,"Your communication access has been restored.");
  }else{
    requireThat(action==="restrict");
    const duration=textField(input,"duration",12);
    requireThat(["15","60","1440","indefinite"].includes(duration));
    requireThat(!(await db.query("SELECT FROM community_restriction WHERE member=$1 AND "+activeRestriction,[target])).rowCount,"Restore the active restriction first.");
    const {rows:[r]}=await db.query(`INSERT INTO community_restriction(actor,member,reason,expires)
      VALUES($1,$2,$3,clock_timestamp()+$4::int*interval '1 minute') RETURNING id,expires`,[id,target,reason,duration==="indefinite"?null:duration]);
    await audit(db,id,"community.restrict",target,r.id,reason,null,{expires:r.expires});
    await notify(db,target,"moderation",null,null,null,(r.expires?"Your account was muted. ":"Your communication access was restricted. ")+reason);
  }
  return {};
}
