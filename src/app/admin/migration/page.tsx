import {notFound} from "next/navigation";
import {protectedRead} from "@/server/queries";
import {permitted} from "@/features/transfer/catalog";
import {MigrationCenter} from "@/features/transfer/center";

export const metadata={title:"Migration Center",robots:{index:false}};
export default function Migration(){
  return protectedRead(async(db,actor)=>{
    if(!permitted(actor.owner,"view"))notFound();
    const {rows:[u]}=await db.query('SELECT "displayUsername" AS username FROM "user" WHERE id=$1',[actor.id]);
    return <MigrationCenter username={u.username} settings={actor.settings}/>;
  });
}
