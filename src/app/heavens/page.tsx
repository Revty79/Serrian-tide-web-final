import {redirect} from "next/navigation";
import {currentAccount} from "@/server/auth";
import {Dashboard} from "../dashboard/dashboard";
import {kinds,tools} from "@/features/library/model";
import type {Card} from "@/features/directory/destinations";

export const metadata={title:"The Heavens",robots:{index:false}};
export default async function Heavens(){
  const {user,actor}=await currentAccount();
  if(!user||!actor)redirect("/login");
  const cards:Card[]=kinds.filter(k=>k!=="art").map((id,order)=>{
    const [title,subtitle,description]=tools[id];
    return {id,order,title:title.toUpperCase(),subtitle,description,help:description+" Browse your own, shared or official definitions. Start with Create to make a private draft.",scene:"office-"+id,status:"available",href:"/heavens/"+id};
  });
  cards.push({id:"campaigns",order:6,title:"CAMPAIGNS",subtitle:"Host a game",description:"Prepare your libraries now. Campaigns will bring them together later.",help:"Campaigns open in Phase 5. Individual NPCs, merchants and towns belong in Worlds.",scene:"office-campaigns",status:"coming-soon"});
  return <Dashboard directoryInfo={{key:"heavens",title:"The Heavens",help:"All Players can build private libraries. Start with Skills, then link them to other definitions. Open Artwork from any library. Find individual residents, towns and merchants in Worlds."}} username={user.displayUsername??user.name} settings={actor.settings} cards={cards}/>;
}
