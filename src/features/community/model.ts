import {can,type Rights} from "../members/model.ts";

export const privileges=["community.rooms","community.announce","community.moderate","community.reports","community.restrict","community.history"] as const;
export const access=(a:Rights)=>privileges.filter(k=>can(a,k));
export const presence=["Online","Away","Do Not Disturb","Invisible","Offline"];
export const audiences=["Everyone","Friends","Nobody"];
export const policies=["Members","Announcers","Moderators","Closed"];
export type Preferences={availability:string;audience:string;direct:string;requests:boolean;alerts:boolean;publish:boolean;portrait:boolean;badge:boolean};
export const defaults:Preferences={availability:"Online",audience:"Friends",direct:"Friends",requests:true,alerts:true,publish:false,portrait:false,badge:false};
export const eligible=(policy:string,friends:boolean)=>policy==="Everyone"||policy==="Friends"&&friends;
export type Context={kind:"commons"}|{kind:"campaign"|"session";parent:string;participant:boolean;mayPost:boolean};
export type Scope={scope:string;first_id:string|null;second_id:string|null;parent_ref:string|null};
// Parent services must derive participation and write rights in the current transaction.
export function scoped(room:Scope,actor:string,home:Context,write=false){
  if(home.kind==="commons")return room.scope==="global"||room.scope==="direct"&&[room.first_id,room.second_id].includes(actor);
  return (home.kind==="campaign"||home.kind==="session")&&room.scope===home.kind&&!!home.parent&&
    home.parent===room.parent_ref&&home.participant&&(!write||home.mayPost);
}
export function posting(rule:string,actor:Rights){
  return rule==="Members"||rule==="Announcers"&&can(actor,"community.announce")||rule==="Moderators"&&can(actor,"community.moderate");
}
export type Room={id:string;scope:"global"|"direct";title:string;description:string;posting:string;position:number;archived:boolean;
  muted:boolean;unread:number;latest:string|null;writable:boolean};
export type Message={id:string;username:string;name:string;body:string|null;edited:string|null;removed:string|null;created:string;
  quote:string|null;reply:string|null;original:string|null};
export type Person={username:string;name:string;presence:string;relation:"friend"|"incoming"|"outgoing"|"none";contact:boolean;requests:boolean};
export type Appearance={kind:"profile";portrait:string|null}|{kind:"character"|"cosmetic";approvedArtwork:string};
export type Profile=Person&{appearance:Appearance;bio:string;badge:string|null};
export type Notice={id:string;kind:string;sender:string|null;room:string|null;message:string|null;detail:string|null;created:string;seen:boolean};
export type Snapshot={username:string;rooms:Room[];room?:Room;messages:Message[];older:boolean;prefs:Preferences;restriction:string|null;
  people:Person[];friends:Person[];blocked:string[];notices:Notice[];unseen:number;access:ReturnType<typeof access>};
export type Office={rooms:Room[];reports:{id:string;reporter:string;subject:string;reason:string;created:string;message:string|null;evidence:string|null;scope:string|null;room:string|null}[];
  restrictions:{id:string;username:string;reason:string;expires:string|null}[];
  history:{id:string;actor:string;subject:string|null;action:string;reason:string;occurred_at:string;success:boolean}[];
  totals:{rooms:number;posts:number;authors:number};access:ReturnType<typeof access>};
export type Filter={room?:string;before?:string;around?:string;search?:string;find?:string;noticeBefore?:string};
export type Result={room?:string;id?:string};
