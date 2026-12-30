import "server-only";
import {restriction} from "./community/read";
import type {PoolClient} from "pg";
import {accounts,currentAccount} from "./auth";
import {redirect,notFound} from "next/navigation";
import {can,codes,sections,type Detail,type EventRow,type Grant,type Member,type Role,type Summary,type Term,type Totals,
  type Section,type AccountPage,type Input,type Rights} from "@/features/members/model";
import {limits,permit,plans,principal,requireThat,rights,type Actor} from "./authority";
import {roleList} from "./changes";
import {hosting,products} from "./hosting";

export async function protectedRead<T>(read:(db:PoolClient,actor:Actor,sid:string)=>Promise<T>,api=false){
  const {user,sessionId}=await currentAccount();
  if(!user||!sessionId){if(api)requireThat(false);redirect("/login");}
  const {pool,requireVerification}=accounts();
  const db=await pool.connect();
  try{
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const actor=await principal(db,user.id,sessionId,requireVerification);
    if(!actor){if(api)requireThat(false);redirect("/login");}
    const data=await read(db,actor,sessionId);
    await db.query("COMMIT");
    return data;
  }catch(e){await db.query("ROLLBACK");throw e;}finally{db.release();}
}
async function membership(db:PoolClient,id:string){
  const {rows:[term]}=await db.query<Term>("SELECT plan,source,starts_at,ends_at,closed_at,cancel_at_end FROM effective_membership WHERE user_id=$1",[id]);
  return term;
}
export function accountRead(area:AccountPage){
  return protectedRead(async(db,actor,sid)=>{
    const {rows:[member]}=await db.query<Member>(`SELECT u.name,u."displayUsername" AS username,u.email,u."emailVerified" AS verified,
      u."createdAt" AS created,p.bio,p.show_badge,p.status,p.last_login,p.animations,p.hints,p.invitations,p.reduced,p.seen,
      CASE WHEN p.avatar IS NOT NULL THEN 'data:image/webp;base64,'||replace(encode(p.avatar,'base64'),chr(10),'') END AS avatar
      FROM "user" u JOIN member_profile p ON p.user_id=u.id WHERE u.id=$1`,[actor.id]);
    const sessions=area==="security"?(await db.query<{current:boolean;started:string;expires:string}>(`SELECT id=$2 AS current,
      "createdAt" AS started,"expiresAt" AS expires FROM session WHERE "userId"=$1 AND "expiresAt">now() ORDER BY "createdAt" DESC`,[actor.id,sid])).rows:[];
    return {member,term:await membership(db,actor.id),plans:await plans(db),limits:await limits(db,actor.id),sessions,
      hosting:area==="membership"?await hosting(db,actor.id):null,
      isOwner:actor.owner,showRequest:area==="settings"&&!(await db.query("SELECT FROM website_owner")).rowCount,
      admin:can(actor,"admin.enter")};
  });
}
export type AccountData=Awaited<ReturnType<typeof accountRead>>;

const events=`SELECT e.id,e.occurred_at,a."displayUsername" AS actor,t."displayUsername" AS target,
 e.action,e.resource,e.reason,e.previous,e.resulting,e.success FROM admin_event e
 LEFT JOIN "user" a ON a.id=e.actor LEFT JOIN "user" t ON t.id=e.target`;
const base=` FROM "user" u JOIN member_profile p ON p.user_id=u.id JOIN effective_membership m ON m.user_id=u.id`;
function projections(actor:Rights){
  return `u.id AS "userId",u."displayUsername" AS username,u.name,p.status,
    ${can(actor,"users.email")?"u.email":"NULL"} AS email,
    ${can(actor,"plans.read")?"m.plan":"NULL"} AS plan,
    ${can(actor,"roles.read")?`(SELECT string_agg(r.name,', ' ORDER BY r.name) FROM staff_assignment a JOIN staff_role r ON a.role_id=r.id
      WHERE a.user_id=u.id AND NOT r.retired)`:"NULL"} AS roles`;
}
function filter(input:Input,key:string) {
  const value=input[key];
  return typeof value==="string"?value.trim().slice(0,254):"";
}
const pageSize=12;
export async function browse(db:PoolClient,actor:Actor,input:Input){
  const page=Math.max(1,Math.min(1000000,Number.parseInt(String(input.page))||1));
  const offset=(page-1)*pageSize;
  const q=filter(input,"q");
  let accounts:Summary[]=[],activity:EventRow[]=[],total:number;
  if(input.area==="activity"){
    permit(actor,"audit.read");
    const where=` WHERE ($1='' OR strpos(lower(concat_ws(' ',a.username,t.username,e.action,e.reason,e.resource)),lower($1))>0)
      AND ($2='' OR e.action=$2) AND ($3='' OR e.success::text=$3)`;
    const args=[q,filter(input,"event"),filter(input,"success")];
    activity=(await db.query<EventRow>(events+where+" ORDER BY e.id DESC LIMIT 12 OFFSET $4",[...args,offset])).rows;
    total=(await db.query("SELECT count(*)::int AS n "+events.slice(events.indexOf("FROM admin_event"))+where,args)).rows[0].n;
  }else{
    permit(actor,"users.read");
    const search=` WHERE ($1='' OR strpos(lower(concat_ws(' ',u.username,u.name${can(actor,"users.email")?",u.email":""})),lower($1))>0)
      AND ($2='' OR p.status=$2) AND ($3='' OR m.plan=$3)
      AND ($4='' OR EXISTS(SELECT FROM staff_assignment a WHERE a.user_id=u.id AND a.role_id::text=$4))`;
    const args=[q,filter(input,"status"),can(actor,"plans.read")?filter(input,"plan"):"",can(actor,"roles.read")?filter(input,"role"):""];
    accounts=(await db.query<Summary>("SELECT "+projections(actor)+base+search+" ORDER BY u.username LIMIT 12 OFFSET $5",[...args,offset])).rows;
    total=(await db.query("SELECT count(*)::int AS n"+base+search,args)).rows[0].n;
  }
  return {accounts,activity,total,page,pages:Math.max(1,Math.ceil(total/pageSize))};
}
async function inspect(db:PoolClient,actor:Actor,id:string){
  permit(actor,"users.detail");
  const {rows:[person]}=await db.query<Detail>("SELECT "+projections(actor)+`,u."emailVerified" AS verified,
    u."createdAt" AS created,p.last_login`+base+" WHERE u.id=$1",[id]);
  if(!person)notFound();
  const access=await rights(db,id);
  person.owner=access.owner;
  person.protectedStaff=id===actor.id||access.owner||(!actor.owner&&
    (access.permissions.includes("roles.assign")||access.permissions.some(p=>!actor.permissions.includes(p))));
  if(can(actor,"community.restrict"))person.communication=await restriction(db,id)??"No active restrictions";
  if(can(actor,"roles.read")){
    person.rolesList=(await db.query<Role>("SELECT r.* FROM staff_assignment a JOIN staff_role r ON r.id=a.role_id WHERE a.user_id=$1 ORDER BY r.name",[id])).rows;
    person.effective=codes.filter(p=>can(access,p));
  }
  if(can(actor,"plans.read")){
    person.membership=await membership(db,id);
    person.history=(await db.query<Term>("SELECT plan,source,starts_at,ends_at,closed_at,cancel_at_end FROM membership_term WHERE user_id=$1 ORDER BY starts_at DESC",[id])).rows;
  }
  if(can(actor,"slots.read")){
    person.limits=await limits(db,id);
    person.hosting=await hosting(db,id,true);
    person.grants=(await db.query<Grant>(`SELECT id,resource,source,quantity,reason,starts_at,ends_at,reversed_at,reversal_reason
      FROM allowance_grant WHERE user_id=$1 ORDER BY starts_at DESC`,[id])).rows;
  }
  if(can(actor,"audit.read"))person.events=(await db.query<EventRow>(events+" WHERE e.target=$1 OR e.actor=$1 ORDER BY e.id DESC LIMIT 10",[id])).rows;
  return person;
}
async function overview(db:PoolClient):Promise<Totals>{
  const groups=async (field:"p.status"|"m.plan")=>Object.fromEntries((await db.query(`SELECT ${field} AS key,count(*)::int AS n`+base+" GROUP BY 1")).rows.map(r=>[r.key,r.n]));
  const {rows:[totals]}=await db.query(`SELECT (SELECT count(*)::int FROM "user") AS accounts,
    (SELECT count(*)::int FROM member_profile p WHERE p.status='active' AND
      (EXISTS(SELECT FROM website_owner o WHERE o.user_id=p.user_id) OR EXISTS(
       SELECT FROM staff_assignment a JOIN staff_role r ON r.id=a.role_id WHERE a.user_id=p.user_id
       AND NOT r.retired AND 'admin.enter'=ANY(r.permissions)))) AS admins,
    coalesce(sum(quantity) FILTER(WHERE resource='worlds'),0)::float8 AS worlds,
    coalesce(sum(quantity) FILTER(WHERE resource='campaigns'),0)::float8 AS campaigns FROM (
      SELECT resource,quantity FROM allowance_grant WHERE reversed_at IS NULL AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now())
      UNION ALL SELECT resource,effective FROM active_hosting
    ) extras`);
  return {...totals,status:await groups("p.status"),members:await groups("m.plan")};
}
export function adminRead(area:Section,params:Input){
  return protectedRead(async(db,actor)=>{
    if(!can(actor,sections[area][2]))notFound();
    const target=filter(params,"user");
    const detail=target&&can(actor,"users.detail")&&["users","allowances"].includes(area)?await inspect(db,actor,target):null;
    const list=!detail&&(area==="activity"||can(actor,"users.read")&&["users","allowances","roles","memberships"].includes(area))?
      await browse(db,actor,{...params,area}):null;
    const totals=area==="overview"?await overview(db):null;
    const activity=totals&&can(actor,"audit.read")?(await db.query<EventRow>(events+" ORDER BY e.id DESC LIMIT 5")).rows:[];
    const counts=can(actor,"plans.read")||totals?(await db.query<{plan:string;count:number}>("SELECT plan,count(*)::int FROM effective_membership GROUP BY plan")).rows:[];
    const definitions=can(actor,"plans.read")||totals?await plans(db):[];
    const roles=can(actor,"roles.read")?await roleList(db):[];
    const eventNames=area==="activity"?(await db.query("SELECT DISTINCT action FROM admin_event ORDER BY action")).rows.map(r=>String(r.action)):[];
    return {access:{owner:actor.owner,permissions:actor.permissions},settings:actor.settings,detail,list,totals,activity,counts,
      products:can(actor,"plans.read")?await products(db):[],
      definitions,roles,eventNames,username:(await db.query('SELECT "displayUsername" FROM "user" WHERE id=$1',[actor.id])).rows[0].displayUsername as string};
  });
}
export type AdminData=Awaited<ReturnType<typeof adminRead>>;
