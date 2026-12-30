import {notFound} from "next/navigation";
import {protectedRead} from "@/server/queries";
import {office} from "@/server/community/staff";
import {access} from "@/features/community/model";
import {CommunityOffice} from "@/features/community/management";

export const metadata={title:"Community Management",robots:{index:false}};
export default async function CommunityPage({searchParams}:{searchParams:Promise<{member?:string}>}){
  const {member}=await searchParams;
  return protectedRead(async(db,actor)=>{
    if(!access(actor).length)notFound();
    const {rows:[u]}=await db.query('SELECT "displayUsername" AS username FROM "user" WHERE id=$1',[actor.id]);
    return <CommunityOffice username={u.username} settings={actor.settings} first={await office(db,actor,{})}
      member={typeof member==="string"?member.slice(0,30):""}/>;
  });
}
