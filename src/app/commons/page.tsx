import {protectedRead} from "@/server/queries";
import {snapshot} from "@/server/community/read";
import {Commons} from "@/features/community/commons";

export const metadata={title:"The Commons",robots:{index:false}};
export default async function CommonsPage({searchParams}:{searchParams:Promise<{room?:string}>}){
  const {room}=await searchParams;
  return protectedRead(async(db,actor)=>{
    const first=await snapshot(db,actor,{room:typeof room==="string"?room:undefined});
    return <Commons first={first} settings={actor.settings}/>;
  });
}
