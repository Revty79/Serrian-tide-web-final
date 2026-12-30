import type {PoolClient} from "pg";
import {requireThat,type Actor} from "../authority.ts";
import {textField} from "../changes.ts";
import {access,defaults,eligible,posting,scoped,type Room,type Preferences,type Snapshot,type Message,type Person,type Scope,type Profile} from "../../features/community/model.ts";
import type {Input} from "../../features/members/model.ts";

export const separated=`EXISTS(SELECT FROM community_separated b WHERE b.member=$1 AND b.other=`;
export const activeRestriction="restored IS NULL AND (expires IS NULL OR expires>statement_timestamp())";
export async function restriction(db:PoolClient,id:string){
  const {rows:[r]}=await db.query("SELECT expires FROM community_restriction WHERE member=$1 AND "+activeRestriction,[id]);
  return !r?null:r.expires?"Muted until "+r.expires.toISOString().slice(0,16).replace("T"," ")+" UTC":"Communication restricted";
}
export async function prefs(db:PoolClient,id:string):Promise<Preferences>{
  return (await db.query("SELECT availability,audience,direct,requests,alerts,publish,portrait,badge FROM community_preferences WHERE member=$1",[id])).rows[0]??defaults;
}
export function numberKey(input:Input,key:string){
  const n=textField(input,key,19);
  requireThat(/^[1-9]\d*$/.test(n)&&BigInt(n)<=9223372036854775807n);
  return n;
}
export function uuid(input:Input,key:string){
  const value=textField(input,key,36);
  requireThat(/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value));
  return value.toLowerCase();
}
const peer="CASE WHEN r.first_id=$1 THEN r.second_id ELSE r.first_id END";
const allowedRoom=`(r.scope='global' OR (r.scope='direct' AND $1 IN (r.first_id,r.second_id)
  AND EXISTS(SELECT FROM member_profile WHERE user_id=${peer} AND status='active')
  AND NOT ${separated}${peer})))`;
export async function authorized(db:PoolClient,id:string,input:Input){
  const {rows:[row]}=await db.query<Scope&Room&{other:string}>(`SELECT r.*,${peer} AS other FROM community_room r
    WHERE r.id=$2 AND ${allowedRoom}`,[id,uuid(input,"room")]);
  requireThat(row&&scoped(row,id,{kind:"commons"}),"Conversation unavailable.");
  return row;
}
export async function member(db:PoolClient,username:string){
  const {rows:[u]}=await db.query(`SELECT u.id FROM "user" u JOIN member_profile p ON p.user_id=u.id
    WHERE u.username=lower($1) AND p.status='active'`,[username]);
  requireThat(u,"Member unavailable.");
  return u.id as string;
}
export async function friends(db:PoolClient,id:string,other:string){
  return (await db.query(`SELECT * FROM community_friend WHERE first_id=least($1::text,$2::text) AND second_id=greatest($1,$2)`,[id,other])).rows[0];
}
export async function canContact(db:PoolClient,other:string,id:string){
  return eligible((await prefs(db,other)).direct,!!(await friends(db,id,other))?.accepted);
}
const roomList=`SELECT r.id,r.scope,CASE WHEN r.scope='direct' THEN u."displayUsername" ELSE r.title END AS title,
  r.description,r.position,r.posting,r.archived,coalesce(d.muted,false) AS muted,
  (SELECT count(*)::int FROM community_message m WHERE m.room=r.id AND m.id>coalesce(d.last_read,0)
    AND m.author<>$1 AND m.removed IS NULL AND NOT ${separated}m.author)) AS unread,
  (SELECT id FROM community_message m WHERE m.room=r.id AND NOT ${separated}m.author) ORDER BY id DESC LIMIT 1) AS latest
  FROM community_room r LEFT JOIN community_reader d ON d.room=r.id AND d.member=$1
  LEFT JOIN "user" u ON u.id=${peer} WHERE ${allowedRoom} AND NOT coalesce(d.hidden,false)
  ORDER BY (r.scope='direct'),r.archived,r.position,latest DESC NULLS LAST,r.title`;
export async function history(db:PoolClient,id:string,room:string,input:Input){
  const before=input.before?numberKey(input,"before"):null, around=input.around?numberKey(input,"around"):null;
  const search=input.search?textField(input,"search",100,0):"";
  const {rows}=await db.query<Message>(`SELECT m.id,u."displayUsername" AS username,u.name,m.edited,m.removed,m.created,
    CASE WHEN m.removed IS NULL THEN m.body END AS body,
    CASE WHEN m.removed IS NULL THEN m.reply END AS reply,
    CASE WHEN parent.removed IS NULL THEN left(parent.body,120) END AS quote, a."displayUsername" AS original
    FROM community_message m JOIN "user" u ON u.id=m.author
    LEFT JOIN community_message parent ON parent.id=m.reply AND parent.room=m.room AND m.removed IS NULL AND NOT ${separated}parent.author)
    LEFT JOIN "user" a ON a.id=parent.author
    WHERE m.room=$2 AND NOT ${separated}m.author) AND ($3::bigint IS NULL OR m.id<$3)
      AND ($4='' OR (m.removed IS NULL AND strpos(lower(m.body),lower($4))>0))
      AND ($5::bigint IS NULL OR m.id<=$5)
    ORDER BY m.id DESC LIMIT 31`,[id,room,before,search,around]);
  return {messages:rows.slice(0,30).reverse(),older:rows.length>30};
}
async function people(db:PoolClient,id:string,mode:"list"|"friends"|"profile",query:string){
  const {rows}=await db.query(`SELECT u."displayUsername" AS username,u.name,
    CASE WHEN coalesce(c.availability,'Online') NOT IN ('Offline','Invisible')
      AND (c.audience='Everyone' OR coalesce(c.audience,'Friends')='Friends' AND f.accepted OR u.id=$1)
      AND EXISTS(SELECT FROM community_presence l JOIN session s ON s.id=l.session_id
        WHERE l.member=u.id AND l.expires>now() AND s."expiresAt">now()) THEN coalesce(c.availability,'Online') ELSE 'Offline' END AS presence,
    CASE WHEN f.accepted THEN 'friend' WHEN f.sender=$1 THEN 'outgoing' WHEN f.sender IS NOT NULL THEN 'incoming' ELSE 'none' END AS relation,
    coalesce(c.requests,true) AS requests,
    coalesce(c.direct='Everyone' OR coalesce(c.direct,'Friends')='Friends' AND f.accepted,false) AS contact
    ${mode==="profile"?`,CASE WHEN c.publish THEN p.bio ELSE '' END AS bio,
    CASE WHEN c.portrait AND p.avatar IS NOT NULL THEN 'data:image/webp;base64,'||replace(encode(p.avatar,'base64'),chr(10),'') END AS portrait,
    CASE WHEN c.badge AND p.show_badge THEN (SELECT b.badge FROM effective_membership em JOIN membership_plan b ON b.id=em.plan WHERE em.user_id=u.id) END AS badge`:""}
    FROM "user" u JOIN member_profile p ON p.user_id=u.id LEFT JOIN community_preferences c ON c.member=u.id
    LEFT JOIN community_friend f ON f.first_id=least(u.id,$1) AND f.second_id=greatest(u.id,$1)
    WHERE p.status='active' AND NOT ${separated}u.id)
    AND ${mode==="profile"?"u.username=lower($2)":mode==="friends"?"f.sender IS NOT NULL":
    "u.id<>$1 AND ($2='' OR strpos(u.username,lower($2))>0 OR strpos(lower(u.name),lower($2))>0)"}
    ORDER BY ${mode==="list"?"(u.username=lower($2)) DESC,":""}(f.sender<>$1 AND NOT f.accepted) DESC NULLS LAST, (f.accepted) DESC NULLS LAST,u.username
    ${mode==="list"?"LIMIT 40":""}`,mode==="friends"?[id]:[id,query]);
  return rows;
}
export async function profile(db:PoolClient,id:string,input:Input):Promise<Profile>{
  const [row]=await people(db,id,"profile",textField(input,"username",30));
  requireThat(row,"Member unavailable.");
  const {portrait,...person}=row;
  return {...person,appearance:{kind:"profile",portrait}};
}
export async function snapshot(db:PoolClient,actor:Actor,input:Input):Promise<Snapshot>{
  const id=actor.id;
  const username=(await db.query('SELECT "displayUsername" FROM "user" WHERE id=$1',[id])).rows[0].displayUsername;
  const hold=await restriction(db,id);
  const rooms=(await db.query<Room>(roomList,[id])).rows;
  for(const r of rooms)r.writable=!hold&&!r.archived&&posting(r.posting,actor);
  const room=input.room?rooms.find(r=>r.id===input.room):rooms.find(r=>!r.archived)??rooms[0];
  if(room?.scope==="direct"){
    const d=await authorized(db,id,{room:room.id});
    room.writable=room.writable&&await canContact(db,d.other,id);
  }
  const chat=room?await history(db,id,room.id,input):{messages:[],older:false};
  const links=await people(db,id,"friends","") as Person[];
  const members=await people(db,id,"list",input.find?textField(input,"find",80,0):"") as Person[];
  const notices=(await db.query(`SELECT n.id,n.kind,u."displayUsername" AS sender,n.room,n.message,n.detail,n.seen,n.created
    FROM community_notice n LEFT JOIN "user" u ON u.id=n.sender WHERE n.member=$1 AND NOT ${separated}n.sender)
    AND ($2::bigint IS NULL OR n.id<$2) ORDER BY n.id DESC LIMIT 20`,[id,input.noticeBefore?numberKey(input,"noticeBefore"):null])).rows;
  const unseen=(await db.query(`SELECT count(*)::int AS total FROM community_notice n WHERE n.member=$1 AND NOT seen AND NOT ${separated}n.sender)`,[id])).rows[0].total;
  const blocked=(await db.query('SELECT u."displayUsername" FROM community_block b JOIN "user" u ON b.other=u.id WHERE b.member=$1 ORDER BY u.username',[id])).rows.map(r=>r.displayUsername);
  return {username,room,rooms,...chat,access:access(actor),restriction:hold,prefs:await prefs(db,id),people:members,friends:links,blocked,notices,unseen};
}
