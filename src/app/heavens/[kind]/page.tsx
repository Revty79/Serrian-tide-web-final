import {notFound} from "next/navigation";
import {protectedRead} from "@/server/queries";
import {catalog} from "@/server/library";
import {can} from "@/features/members/model";
import {kinds} from "@/features/library/model";
import {Catalog} from "@/features/library/catalog";

export const metadata={title:"Game libraries",robots:{index:false}};
export default async function Library({params}:{params:Promise<{kind:string}>}){
  const key=(await params).kind,kind=kinds.find(k=>k===key);
  if(!kind)notFound();
  const props=await protectedRead(async(db,a)=>({
    entries:await catalog(db,a),official:can(a,"library.official"),settings:a.settings,
    username:(await db.query('SELECT "displayUsername" AS name FROM "user" WHERE id=$1',[a.id])).rows[0].name as string
  }));
  return <Catalog kind={kind} {...props}/>;
}
