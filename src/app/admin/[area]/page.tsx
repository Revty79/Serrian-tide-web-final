import {notFound} from "next/navigation";
import {sections,type Section} from "@/features/members/model";
import {adminRead} from "@/server/queries";
import {Office} from "@/features/members/office";

export const metadata={title:"Administration",robots:{index:false}};
export default async function AdminSection({params,searchParams}:{params:Promise<{area:string}>;searchParams:Promise<Record<string,string>>}){
  const {area}=await params;
  if(!Object.hasOwn(sections,area))notFound();
  const key=area as Section,filters=await searchParams;
  const data=await adminRead(key,filters);
  return <Office area={key} data={data} role={filters.role} plan={filters.plan}/>;
}
