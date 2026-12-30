import {notFound} from "next/navigation";
import {accountPages,type AccountPage} from "@/features/members/model";
import {accountRead} from "@/server/queries";
import {Account} from "@/features/members/account";

export const metadata={title:"My Account",robots:{index:false}};
export default async function AccountPageView({params}:{params:Promise<{area:string}>}){
  const {area}=await params;
  if(!Object.hasOwn(accountPages,area))notFound();
  const page=area as AccountPage;
  return <Account area={page} data={await accountRead(page)}/>;
}
