import {items,validateItem,effectLinks} from "./items.ts";
import {normalizeDerivedAbilityAuthoringDraft,createDefaultDerivedAbilityDraft,type DerivedAbilityAuthoringDraft} from "../derived-abilities/derived-ability-authoring.ts";
export const ability=(d:Data):DerivedAbilityAuthoringDraft=>d.ability?JSON.parse(str(d,"ability")):createDefaultDerivedAbilityDraft();
import {beings,validateBody} from "./beings.ts";
import {choice,field,group,link,many,note,num,pin,rows,str,type Data,type Entry,type Group,type Kind} from "./model.ts";
import {validateCanonicalSkillPath} from "../skills/recursive-skill-library.ts";
import {parseSpecialAbilityMechanics} from "../special-abilities/codec.ts";
import {collectMechanicsReferences} from "../special-abilities/references.ts";
import {parseSpellDocument} from "../spell-construction/spellDocumentCodec.ts";
import {validateSpell} from "../spell-construction/engine/validateSpell.ts";
import {SPELL_IDENTITY_BY_TRADITION} from "../spell-construction/data/spellIdentity.ts";
import type {Tradition} from "../spell-construction/models/spell.ts";

export const attrs=["STR","DEX","CON","INT","WIS","CHA"];
const skills=[
  group("Skill","No attribute makes this a Special Ability with no tier. Pick an attribute to start a standard path.",
    field("classification","Classification",{initial:"standard"}),num("tier","Tier",1),choice("primary","Primary attribute",attrs),choice("secondary","Secondary attribute",attrs),note("definition","Definition")),
  group("Skill path","Choose a parent for specialization. A rename keeps the same identity. Add other relationships separately.",
    link("parent","Parent skill",["skills"]),many("relationships","Relationship",field("type","Relationship type",{required:true}),link("related","Related skill",["skills"],true))),
  group("Extensions","Keep source details and custom extension fields with this revision.",
    many("extensions","Extension",field("type","Extension type",{required:true}),num("version","Schema version",1),note("value","Details")),field("system","Source system"),field("external","Source external ID")),
  group("Construction","Use the original spell builder for magic, or attach structured rules to a Special Ability.",field("spell","Spell construction"),field("mechanics","Special Ability Mechanics"))
];
export function skillOptions(entries:Entry[]){
  const list=entries.filter(x=>x.kind==="skills");
  const core=list.map(({id,name,body})=>({id,name,classification:str(body,"classification"),tier:+body.tier||null,primaryAttribute:str(body,"primary")||null,secondaryAttribute:str(body,"secondary")||null}));
  const edges=list.filter(x=>x.body.parent).map(x=>({id:x.id,skillId:x.id,relatedSkillId:pin(str(x.body,"parent")).id,relationshipType:"parent",sortOrder:0}));
  return core.map(s=>({...s,canonicalPath:validateCanonicalSkillPath(s.id,core,edges)}));
}
export function frameworks(entries:Entry[],tradition:Tradition){
  const identity=SPELL_IDENTITY_BY_TRADITION[tradition];
  return skillOptions(entries).filter(s=>entries.some(e=>e.id===s.id&&e.use&&!e.archived)&&(!identity.tier||s.tier===identity.tier)&&s.canonicalPath.endpointToRoot.slice(1).some(p=>identity.parentSkillNames.some(n=>p.name.toLowerCase()===n.toLowerCase())));
}
export function sections(kind:Kind):Group[]{
  if(kind==="races"||kind==="creatures")return beings(kind);
  if(kind==="derived-abilities")return [group("Ability constructor","Set acquisition and live requirements separately. Preview disposable scores below.",field("ability","Constructor"),field("activation","Activation"),field("acquisition","Acquisition"))];
  if(kind==="inventory"||kind==="equipment")return items(kind);
  if(kind==="skills")return skills;
  if(kind==="art")return [group("Sprite Appearance","Use one frame and direction for a still image. Sheet columns contain frames. Each direction uses one row.",{...num("frames","Frames across",1),initial:"1"},{...num("directions","Direction rows",1),initial:"1"},field("credit","Creator and rights"),note("description","Description"))];
  return [];
}
export function embedded(data:Data){
  const links:{id:number;kind:Kind;tradition?:Tradition}[]=[];
  if(data.ability){
    const doc=ability(data);
    for(const r of doc.requirements){
      if(r.skillId)links.push({id:r.skillId,kind:"skills"});
      if(r.requiredDerivedAbilityId)links.push({id:r.requiredDerivedAbilityId,kind:"derived-abilities"});
    }
    for(const c of doc.useConditions){
      const match=c.conditionKey?.match(/^equipment\.item:(\d+):/);
      if(match)links.push({id:Number(match[1]),kind:"equipment"});
    }
    for(const effect of doc.effects)if(effect.kind==="modifier.apply"&&effect.channel==="skill")links.push({id:Number(effect.targetKey.slice(6)),kind:"skills"});
  }
  if(data.mechanics){
    const doc=parseSpecialAbilityMechanics(JSON.parse(str(data,"mechanics")));
    for(const ref of collectMechanicsReferences(doc))links.push(ref.kind==="skill"?{id:ref.skillId,kind:"skills"}:{id:ref.derivedAbilityId,kind:"derived-abilities"});
  }
  if(data.spell){
    const doc=parseSpellDocument(JSON.parse(str(data,"spell")));
    if(doc.frameworkSkillId)links.push({id:doc.frameworkSkillId,kind:"skills",tradition:doc.tradition});
  }
  if(data.powers||data.passive||data.effects)links.push(...effectLinks(data));
  return links;
}
export function normalize(kind:Kind,data:Data,name="",id?:number){
  if(kind==="derived-abilities"){
    const doc=ability(data);
    const clean=normalizeDerivedAbilityAuthoringDraft({...doc,core:{...doc.core,name},id});
    data.ability=JSON.stringify(clean);data.acquisition=clean.acquisitionType;data.activation=clean.activationType;
  }
  if(kind==="races"||kind==="creatures")validateBody(data);
  if(kind==="inventory"||kind==="equipment")validateItem(data);
  if(kind==="skills"){
    if(!data.primary&&!data.secondary){data.classification="special ability";data.tier="";}
    else if(!str(data,"classification").trim())data.classification="standard";
    const seen=new Set<string>();
    for(const r of rows(data,"relationships")){
      const type=str(r,"type").trim().toLowerCase(),key=type+pin(str(r,"related")).id;
      if(type==="parent"||seen.has(key))throw Error("Use Parent skill for the path. Each relationship must be distinct.");
      seen.add(key);
    }
    if(data.mechanics){
      if(!/^special abilit(y|ies)$/i.test(str(data,"classification")))throw Error("Detach Special Ability Mechanics or restore that classification.");
      data.mechanics=JSON.stringify(parseSpecialAbilityMechanics(JSON.parse(str(data,"mechanics"))));
    }
    if(data.spell){
      const doc=parseSpellDocument(JSON.parse(str(data,"spell")));
      const problem=validateSpell(doc).issues.find(i=>i.severity==="ERROR");
      if(problem)throw Error(problem.message);
      data.spell=JSON.stringify(doc);
    }
  }
}
