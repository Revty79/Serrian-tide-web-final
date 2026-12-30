import type {CanonicalSkillPathValidation} from "@/features/skills/recursive-skill-library";
export type ItemAuthoringReferences={skills:{id:number;name:string;classification:string;tier:number|null;primaryAttribute:string|null;secondaryAttribute:string|null;canonicalPath:CanonicalSkillPathValidation}[]};
export async function findRelatedItems(name:string){
  const res=await fetch("/api/library",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"list",name})});
  if(!res.ok)throw Error("Search unavailable");
  const result=await res.json() as {entries:import("@/features/library/model").Entry[]};
  return result.entries.filter(x=>["equipment","inventory"].includes(x.kind)&&x.use&&!x.archived).map(x=>({canonicalId:String(x.id),name:x.name+" #"+x.id}));
}
