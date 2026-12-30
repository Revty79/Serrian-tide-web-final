import {access} from "@/features/community/model";
import {notFound} from "next/navigation";
import {protectedRead} from "@/server/queries";
import {can,sections,type Section} from "@/features/members/model";
import type {Card} from "@/features/directory/destinations";
import {Dashboard} from "../dashboard/dashboard";

export const metadata={title:"Administration",robots:{index:false}};
const subtitles={users:"Accounts & status",roles:"Delegated authority",memberships:"Plans & benefits",
  allowances:"Worlds & Campaigns",activity:"Administrative history",overview:"Accounts & health"};

export default function AdminPage(){
  return protectedRead(async(db,actor)=>{
    if(!can(actor,"admin.enter"))notFound();
    const cards:Card[]=(Object.keys(sections) as Section[]).filter(id=>can(actor,sections[id][2])).map((id,i)=>{
      const [title,description]=sections[id];
      return {id,order:i+1,title,subtitle:subtitles[id],description,scene:"office-"+id,
        status:"available",help:description+" Your assigned permissions determine which controls you can use.",href:"/admin/"+id};
    });
    if(actor.owner)cards.push({id:"migration",order:7,title:"MIGRATION CENTER",subtitle:"Data Transfer & Recovery",
      description:"Inspect, transfer and verify information from previous Serrian Tide installations.",scene:"office-migration",
      status:"available",help:"Inspect a protected account package, review conflicts and verify a transfer in an isolated rehearsal. Only the Website Owner can run these steps.",href:"/admin/migration"});
    if(access(actor).length)cards.push({id:"community",order:8,title:"Community Management",subtitle:"Rooms & moderation",
      description:"Manage public conversations, announcements and community safety.",scene:"office-community",
      status:"available",help:"Your role determines which room settings, reports, restrictions and moderation decisions you can manage.",href:"/admin/community"});
    const username=(await db.query('SELECT "displayUsername" FROM "user" WHERE id=$1',[actor.id])).rows[0].displayUsername;
    return <Dashboard username={username} cards={cards} settings={actor.settings} admin />;
  });
}
