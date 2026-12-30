export const permissions = {
  "admin.enter": ["Administration","Open Admin","Enter the management directory. Each section also checks its own permission.",false],
  "library.official":["Content","Manage official definitions","Create and revise official libraries. Private member work stays private.",true],
  "community.rooms":["Community","Manage community rooms","Create, edit, order, archive and restore public rooms and set posting rules.",true],
  "community.announce":["Community","Post announcements","Publish in rooms reserved for announcements.",true],
  "community.moderate":["Community","Moderate public messages","Remove public messages with a reason and post in moderator rooms.",true],
  "community.reports":["Community","Review community reports","Review member reports and reported excerpts. Resolve or dismiss cases.",true],
  "community.restrict":["Community","Restrict communication","Mute, restrict or restore communication for eligible accounts.",true],
  "community.history":["Community","Review moderation history","Read the record of community decisions.",true],
  "users.read": ["Accounts","Browse accounts","Search names and usernames. Additional fields need separate access.",false],
  "users.detail": ["Accounts","Inspect accounts","Read account state, sign-in dates and verification. Requires browsing.",true],
  "users.email": ["Accounts","View and search email","Read private addresses with account inspection rights.",true],
  "users.manage": ["Accounts","Manage accounts","Change status, correct display names or revoke sessions on eligible accounts.",true],
  "plans.read": ["Membership","Review memberships","See assignments, sources and expiration dates.",false],
  "plans.assign": ["Membership","Assign memberships","Issue manual terms or return accounts to free access. Ascendant is owner-only.",true],
  "plans.manage": ["Membership","Edit membership benefits","Change plan definitions for all members. Ascendant is owner-only.",true],
  "slots.read": ["Allowances","Inspect allowances","Review effective capacity, grants and reversals.",false],
  "slots.manage": ["Allowances","Adjust allowances","Grant or reverse manual hosting, additional capacity and dedicated World rights. Verified purchases are protected.",true],
  "roles.read": ["Authority","Review roles","See roles, permission summaries and assignments.",true],
  "roles.assign": ["Authority","Delegate custom roles","Assign eligible roles within your own authority. The owner controls role definitions and Administrator.",true],
  "audit.read": ["Administration","View activity logs","Read administrative history and decision reasons. Logs cannot be edited.",true],
  "overview.read": ["Administration","View system overview","Read aggregate counts and service health. Activity details require history access.",false],
} as const;
export type Permission=keyof typeof permissions;
export const codes=Object.keys(permissions) as Permission[];
export const prerequisites:Partial<Record<Permission, Permission[]>>={
  "users.detail":["users.read"], "users.email":["users.detail"], "users.manage":["users.detail"],
  "plans.assign":["users.detail","plans.read"],"plans.manage":["plans.read"],
  "slots.manage":["users.detail","slots.read"],"roles.assign":["roles.read","users.detail"],
};
export type Rights={owner:boolean; permissions:Permission[]};
export function can(r:Rights,p:Permission):boolean {
  return r.owner || (r.permissions.includes("admin.enter") && r.permissions.includes(p) &&
    (prerequisites[p]??[]).every(needed=>can(r,needed)));
}
export const benefits={
  play:"Participate in gameplay", characters:"Manage characters in authorized Campaigns",
  community:"Use community features", extras:"Purchase eligible products and additional slots",
};
export const resources=["campaigns","worlds"] as const;
export const resourceLabels={campaigns:"Active Campaigns", worlds:"Personal Worlds"};
export type Resource=typeof resources[number];
export type Plan={monthly_cents:number|null;annual_cents:number|null;storage_bytes:string|null;id:string;name:string;badge:string;description:string;campaigns:number|null;worlds:number|null;
  benefits:(keyof typeof benefits)[];publishing:boolean;subscribable:boolean;active:boolean};
export type Term={plan:string;source:string;starts_at:string;ends_at:string|null;cancel_at_end:boolean;closed_at:string|null};
export type Grant={id:string;resource:Resource|"storage";quantity:string;source:string;starts_at:string;ends_at:string|null;
  reversed_at:string|null;reason:string;reversal_reason:string|null};
export type Role={id:string;name:string;description:string;permissions:Permission[];retired:boolean;protected:boolean;count:number};
export type Settings={animations:boolean;reduced:boolean;hints:boolean;invitations:boolean;seen:string[]|null};
export type Member=Settings&{name:string;username:string;status:string;email:string;verified:boolean;
  bio:string;avatar:string|null;show_badge:boolean;created:string;last_login:string|null};
export const sources:Record<string,string>={free:"Free",development:"Development grant",complimentary:"Complimentary",
  lifetime:"Complimentary lifetime",subscription:"Verified subscription",purchase:"Verified purchase",correction:"Administrative correction"};
export const states:Record<string,string>={active:"Active",suspended:"Suspended",disabled:"Disabled",pending:"Awaiting verification"};
export const amount=(n:number|null)=>n===null?"Unlimited":String(n);
export function date(value:string|null) {
  return value?new Date(value).toISOString().slice(0,16).replace("T"," ")+" UTC":"—";
}
export function capacity(included:number|null,permanent:number,temporary:number,used:number|null=null,recurring=0) {
  if([included,permanent,temporary,used,recurring].some(n=>n!==null && (!Number.isSafeInteger(n)||n<0)))throw Error("Invalid quantity");
  const total=included===null?null:included+permanent+temporary+recurring;
  if(total!==null&&!Number.isSafeInteger(total))throw Error("Allowance exceeds safe range");
  const pending=used===null;
  const over=used!==null && total!==null && used>total;
  return {included,permanent,temporary,recurring,total,used,unlimited:total===null,over,
    remaining:used===null||total===null?null:Math.max(total-used,0),
    allowed:used!==null && (total===null||used<total),
    reason:pending?"Usage tracking pending integration.":over?"Over limit. Existing resources are preserved. Add capacity or free a slot to create more.":
      total===used?"All slots are in use.":"Capacity available."};
}
export type Limits=Record<Resource,ReturnType<typeof capacity>>;
export type EventRow={id:string;occurred_at:string;actor:string;target:string|null;action:string;resource:string;reason:string;success:boolean;previous:unknown;resulting:unknown};
export type Summary={userId:string;username:string;name:string;status:string;email?:string;plan?:string;roles?:string};
export type Detail=Summary&{communication?:string;verified:boolean;created:string;last_login:string|null;owner:boolean;
  rolesList?:Role[];effective?:Permission[];membership?:Term;history?:Term[];limits?:Limits;grants?:Grant[];hosting?:Hosting;events?:EventRow[];protectedStaff:boolean};
export type Totals={accounts:number;admins:number;status:Record<string,number>;members:Record<string,number>;worlds:number;campaigns:number};
export type Input=Record<string,unknown>;
export type Preview={title:string;impact:string;summary:string[];stamp:string};
export type Reply={message:string;ok:boolean;preview?:Preview;request?:string};
export const sections={
  users:["User Management","Find accounts, inspect details and manage account access.","users.read"],
  roles:["Roles & Permissions","Review staff responsibilities, assignments and delegated permissions.","roles.read"],
  memberships:["Membership Management","Review benefits, included slots and membership terms.","plans.read"],
  allowances:["Account Allowances","Inspect capacity, issue additional slots and review reversals.","slots.read"],
  activity:["Activity Logs","Trace administrative decisions and their outcomes.","audit.read"],
  overview:["System Overview","See account totals, membership distribution and application health.","overview.read"],
} as const;
export type Section=keyof typeof sections;
export const accountPages={profile:"My Profile",settings:"Account Settings",membership:"Membership & Benefits",security:"Security",preferences:"Personal Preferences"};
export type AccountPage=keyof typeof accountPages;
export const GB=1000000000n;
export const units={...resourceLabels,storage:"Pooled storage"};
export type ProductKey=keyof typeof units;
export type Product={resource:ProductKey;monthly_cents:number;units:string;active:boolean};
export type HostingTerm={id:string;resource:ProductKey;quantity:number;source:string;starts_at:string;ends_at:string;
  cancel_at_end:boolean;closed_at:string|null;active:boolean;reason?:string};
export type License={id:string;world_key:string;license_key:string;source:string;granted_at:string;reversed_at:string|null;reason?:string};
export type Storage={included:string|null;permanent:string;temporary:string;recurring:string;total:string|null;used:string;
  over:boolean;remaining:string|null};
export type Hosting={storage:Storage;terms:HostingTerm[];licenses:License[];products:Product[]};
export function usd(cents:number){
  if(!Number.isSafeInteger(cents)||cents<0)throw Error("Invalid rate");
  const value=BigInt(cents);
  return "$"+String(value/100n)+"."+String(value%100n).padStart(2,"0");
}
export function gb(bytes:string|null){
  if(bytes===null)return "Unlimited";
  const n=BigInt(bytes);
  return String(n/GB)+("."+String(n%GB).padStart(9,"0")).replace(/0+$/,"").replace(/\.$/,"")+" GB";
}
