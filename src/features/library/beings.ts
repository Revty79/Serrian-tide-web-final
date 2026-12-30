import {choice,field,group,link,many,note,num,rows,str,pin,type Data,type Field,type Kind} from "./model.ts";
import {sizes,CREATURE_ATTRIBUTE_NAMES,resolveCreatureHpModel} from "../creatures/creature-size-rules.ts";
import {guidance} from "../creatures/guidance.ts";
import {calculateCreatureChallengeRating,CREATURE_CR_IMPACT_POINTS,type CreatureCrImpact} from "../creatures/challenge-rating.ts";
import {NATURAL_PROTECTION_LOCATIONS,normalizeRaceNaturalProtection} from "../races/race-natural-protection.ts";

export const required=(f:Field):Field=>({...f,required:true});
export const decimal=(k:string,label:string,min?:number)=>num(k,label,min,undefined,0);
export const named=required(field("name","Name"));
const notes=note("notes","Notes");
const size=choice("size","Size",sizes);
const linkSkill=link("skill","Skill",["skills"],true);
export const gift=many("skills","Skill link",linkSkill,choice("linkType","Link type",["Skill","Granted"],"Skill"),decimal("value","Value"),field("rank","Rank"),notes);
const modes=many("movement","Movement mode",required(field("mode","Movement mode")),required(decimal("base","Base movement")),decimal("initiative","Initiative"),field("requirements","Requirements"),notes);
const impact=choice("impact","CR impact",Object.keys(CREATURE_CR_IMPACT_POINTS),"None");
export const effects=many("effects","Effect",field("type","Effect type"),field("target","Target"),field("amount","Amount"),field("duration","Duration"),field("damageType","Damage type"),link("ability","Derived ability",["derived-abilities"]),notes);
const attacks=many("attacks","Attack",named,choice("mode","Mode",["melee","ranged","hybrid","aoe"]),link("skill","Attack skill",["skills"]),decimal("percentage","Attack percentage"),field("damage","Damage"),field("damageType","Damage type"),decimal("initiative","Initiative cost"),field("range","Range / reach"),field("anatomy","Required anatomy"),field("requirements","Requirements"),field("recharge","Uses / recharge"),note("special","Special effect"),effects,notes);
export const locations:string[]=NATURAL_PROTECTION_LOCATIONS.map(x=>x.name);
export const coverage=many("locations","Location",required(choice("location","Location",locations)));
const protection=many("protection","Natural protection",named,required(decimal("soak","Natural soak",0)),choice("coverage","Coverage",["All","Locations"],"All"),coverage);
const cap=many("caps","Attribute cap",required(field("attribute","Attribute")),required(decimal("max","Maximum")));
const attributes=many("attributes","Attribute",required(choice("attribute","Attribute",CREATURE_ATTRIBUTE_NAMES)),decimal("value","Base value"),notes);
const anatomy=many("anatomy","Hit location",num("number","Location number",0),named,field("parts","Body parts included"),field("pool","HP pool"),decimal("armor","Natural armor"),decimal("soak","Soak"),field("effect","Location effect"),notes);
const pools=many("pools","HP pool",named,num("percentage","HP percentage",0,100,0),notes);
export const artwork=[link("illustration","Illustration",["art"]),many("layers","Sprite layer",link("art","Sprite sheet",["art"],true),num("direction","Direction row (from 0)",0),num("frame","Frame (from 0)",0),num("x","Horizontal offset"),num("y","Vertical offset"))];
export const appearance=group("Artwork & Sprite Appearance","Choose the default illustration and add sprite layers from back to front. A form can carry its own override.",...artwork);
const conditions=many("conditions","Requirement",field("type","Condition"),link("skill","Skill",["skills"]),link("ability","Derived ability",["derived-abilities"]),field("comparison","Comparison"),field("value","Required value"),notes);
export const activation=[choice("activation","Activation",["passive","activated","reaction","triggered"]),decimal("initiative","Initiative cost"),field("target","Targeting"),field("uses","Uses"),field("recharge","Recharge"),many("costs","Cost",choice("type","Cost type",["initiative","mana","health","ammunition","resource","custom"]),decimal("amount","Amount"),notes),conditions,effects];
const defenses=many("defenses","Defense",field("type","Defense type"),field("against","Against"),field("value","Value"),impact,notes);
const abilities=many("abilities","Ability",named,choice("origin","Origin",["Natural","Supernatural","Elemental","Construct"]),choice("resolution","Resolution",["automatic","fixed-roll","manual"]),decimal("roll","Fixed roll target"),impact,...activation,notes);
export function beings(kind:Kind){
  const race=kind==="races";
  const base=race?[cap,decimal("baseMagic","Base magic"),protection]:[attributes,num("hpSteps","HP multiplier steps",0),num("moveSteps","Movement steps",0),num("magicSteps","Magic steps",0),pools,defenses,abilities];
  return [
    group(race?"Race family":"Creature family","A variant retains a parent revision. Open the parent and choose Create variant to start with its values.",link("parent","Parent", [kind]),
      ...(race?[field("physical","Physical characteristics"),note("description","Physical description"),field("age","Age range"),num("min","Minimum age",0),num("max","Maximum age",0),size]:
        [field("family","Family"),field("type","Creature type"),{...size,initial:"Medium",required:true},note("description","Description"),note("behavior","Typical behavior"),note("habitat","Habitat / ecology"),notes])),
    group(race?"Attributes & movement":"Statistics & health","Enter base values. Creature size and permanent steps affect calculated statistics.",...base,modes,anatomy),
    race?group("Racial quirk & culture","Keep these descriptive details separate from playability.",field("quirk","Racial quirk"),note("success","Success effect"),note("failure","Failure effect"),field("languages","Common languages known"),field("archetypes","Common archetypes"),field("genre","Genre examples"),note("culture","Cultural mindset"),note("magic","Outlook on magic")):
    group("Challenge & uses","Review the calculated CR below. Adjust only with a reason. Kill XP follows the final rating.",num("adjust","CR adjustment",-49,49),field("reason","Adjustment reason"),many("uses","Use",named,notes)),
    group("Skills & attacks","Choose Skill for a predisposition or Granted for a racial Special Ability. Save a new skill inline if needed.",gift,attacks,many("interactions","Interaction",choice("type","Interaction type",["requirement","immunity","resistance","vulnerability","absorption"]),field("against","Against"),decimal("value","Value"),notes)),
    group("Forms & evolution","Omitted form fields inherit from the normal body. Define destinations without executing a transformation.",
      many("forms","Form",named,note("description","Description"),size,field("activation","Transformation"),field("duration","Duration"),field("return","Return conditions"),choice("manipulation","Manipulation",["full","limited","none"]),choice("speech","Speech",["normal","limited","none"]),choice("equipment","Equipment",["retained","unusable","dropped","merged","custom"]),...base,modes,anatomy,gift,attacks,...artwork),
      many("evolution","Evolution path",link("destination","Destination",[kind],true),conditions,field("transition","Transition"),notes)),appearance
  ];
}
export function effective(d:Data,form?:Data):Data{
  return {...d,...Object.fromEntries(Object.entries(form??{}).filter(([,v])=>v.length>0))};
}
export function statistics(d:Data){
  const n=(x:Data,k:string)=>str(x,k)?+x[k]:null;
  const hp=resolveCreatureHpModel({core:{size:str(d,"size")||"Medium",hpMultiplierSteps:+d.hpSteps||0,baseMovementSteps:+d.moveSteps||0,baseMagicSteps:+d.magicSteps||0},
    attributes:rows(d,"attributes").map(x=>({attributeKey:str(x,"attribute"),value:n(x,"value")})),movement:rows(d,"movement").map(x=>({movementMode:str(x,"mode"),movementValue:n(x,"base")}))},
    rows(d,"pools").map(x=>({canonicalId:str(x,"name"),hpPercentage:n(x,"percentage")})));
  const impact=(x:Data)=>({crImpact:(x.impact||"None") as CreatureCrImpact});
  const cr=calculateCreatureChallengeRating({core:{challengeRatingAdjustment:+d.adjust||0},
    attacks:rows(d,"attacks").map(x=>({attackPercentage:n(x,"percentage"),damage:str(x,"damage")})),
    hitLocations:rows(d,"anatomy").map(x=>({naturalArmor:n(x,"armor"),soak:n(x,"soak")})),
    movement:rows(d,"movement").map(x=>({initiative:n(x,"initiative")})),abilities:rows(d,"abilities").map(impact),defenses:rows(d,"defenses").map(impact)},guidance);
  return {hp,cr};
}
export function validateBody(d:Data){
  if(d.min&&d.max&&+d.min>+d.max)throw Error("Minimum age cannot exceed maximum age.");
  if(+d.adjust&&!str(d,"reason").trim())throw Error("Include your adjustment reason.");
  for(const b of [d,...rows(d,"forms")]){
    for(const key of ["caps","attributes","skills","pools"]){
      const list=rows(b,key).map(x=>key==="skills"?pin(str(x,"skill")).id+str(x,"linkType"):str(x,key==="pools"?"name":"attribute").toLowerCase());
      if(list.length!==new Set(list).size)throw Error("Check duplicate "+key+".");
    }
    normalizeRaceNaturalProtection(rows(b,"protection").map((x,i)=>({key:String(i),sortOrder:i,name:str(x,"name"),naturalSoak:+x.soak,coverage:x.coverage==="All"?{kind:"all"}:{kind:"locations",locationKeys:rows(x,"locations").map(l=>String(locations.indexOf(str(l,"location"))))}})));
  }
}
