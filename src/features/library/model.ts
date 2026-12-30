export const names={races:"Race",skills:"Skill","derived-abilities":"Derived Ability",equipment:"Equipment",inventory:"Item",creatures:"Creature",art:"Artwork"};
export type Kind=keyof typeof names;
export const tools:Record<Kind,[string,string,string]>={
  races:["Races","Peoples","Shape families, variants, movement, natural gifts and forms."],
  skills:["Skills","Abilities","Build paths, special abilities and magic for your game."],
  "derived-abilities":["Derived Abilities","Milestones","Set requirements and see when a character would qualify."],
  equipment:["Equipment","Arsenal","Design weapons, armor and other gear. Link the skills they use."],
  inventory:["Inventory","Items","Define goods, containers, effects and powers for your adventures."],
  creatures:["Creatures","Bestiary","Describe creatures, attacks, defenses and challenge ratings."],
  art:["Artwork","Appearances","Upload and inspect illustrations or sprite sheets. Reuse a saved revision."]
};
export const kinds=Object.keys(names) as Kind[];
export type Data={ [key:string]:string | Data[] };
export const str=(d:Data,key:string)=>typeof d[key]==="string"?d[key]:"";
export const rows=(d:Data,key:string)=>Array.isArray(d[key])?d[key]:[];
export type Field={key:string;label:string;type?:'text'|'number'|'paragraph'|'choice'|'link'|'many'|'flag';kinds?:Kind[];fields?:Field[];options?:readonly string[];required?:boolean;min?:number;max?:number;step?:number;initial?:string;help?:string;when?:[string,string[]]};
export type Group={title:string;help:string;fields:Field[]};
export const field=(key:string,label:string,extra:Partial<Field>={}):Field=>({key,label,...extra});
export const num=(key:string,label:string,min?:number,max?:number,step=1)=>field(key,label,{type:"number",min,max,step});
export const note=(key:string,label:string)=>field(key,label,{type:"paragraph"});
export const flag=(key:string,label:string)=>field(key,label,{type:"flag"});
export const choice=(key:string,label:string,options:readonly string[],initial?:string)=>field(key,label,{type:"choice",options,initial});
export const link=(key:string,label:string,kinds:Kind[],required=false)=>field(key,label,{type:"link",kinds,required});
export const many=(key:string,label:string,...fields:Field[])=>field(key,label,{type:"many",fields});
export const group=(title:string,help:string,...fields:Field[]):Group=>({title,help,fields});
export const defaults=(fields:Field[]):Data=>Object.fromEntries(fields.filter(f=>f.initial).map(f=>[f.key,f.initial!]));
export const visible=(d:Data,f:Field)=>!f.when||f.when[1].includes(str(d,f.when[0]));
export type Pin={id:number;rev:number};
export type Entry=Pin&{kind:Kind;name:string;body:Data;official:boolean;owner:string;mine:boolean;archived:boolean;edit:boolean;use:boolean;manage:boolean;redistribute:boolean;copy:boolean;head:number;source:string};
export type Details={entry:Entry;history:{rev:number;name:string;saved:string}[];usage:string[];access:{username:string;mode:string}[]};
export function pin(key:string){const [id,rev]=key.split("@").map(Number);return {id,rev};}
export const keyOf=(item:Pin)=>item.id+"@"+item.rev;
export const titleOf=(item:Entry)=>item.name+" · #"+item.id+" · v"+item.rev;
export function ancestry(item:Entry,list:Entry[]){
  const trail:Entry[]=[],seen=new Set<number>();
  let current:Entry|undefined=item;
  while(current&&!seen.has(current.id)){
    trail.unshift(current);seen.add(current.id);
    const id:number=pin(str(current.body,"parent")).id;
    current=list.find(x=>x.id===id);
  }
  return trail;
}
export function validateFields(fields:Field[],data:Data,visit:(field:Field,value:string,path:string)=>void,prefix=""){
  if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).some(k=>!fields.some(f=>f.key===k)))throw Error("Unknown fields. Check the editor version.");
  for(const f of fields){
    const v=data[f.key],path=prefix+f.key;
    if(!visible(data,f)){
      if(v&&v.length)throw Error("Clear "+f.label+" before changing its category.");
      continue;
    }
    if(f.type==="many"){
      if(v!==undefined&&!Array.isArray(v))throw Error("Check "+f.label);
      rows(data,f.key).forEach((row,i)=>validateFields(f.fields!,row,visit,path+"."+i+"."));
      continue;
    }
    if(v!==undefined&&typeof v!=="string")throw Error("Check "+f.label);
    const text=str(data,f.key);
    if(!text.trim()){if(f.required)throw Error(f.label+" is required.");continue;}
    if(f.type==="choice"&&!f.options!.includes(text)||f.type==="flag"&&text!=="yes")throw Error("Unknown "+f.label);
    if(f.type==="number"&&(!Number.isFinite(+text)||! /^-?(?:\d+\.?\d*|\.\d+)$/.test(text)||f.step===1&&!Number.isSafeInteger(+text)||+text<(f.min??-Infinity)||+text>(f.max??Infinity)))throw Error("Check the value for "+f.label+".");
    if(f.type==="link"&&!/^[1-9]\d*@[1-9]\d*$/.test(text))throw Error("Choose a saved "+f.label+".");
    visit(f,text,path);
  }
}
