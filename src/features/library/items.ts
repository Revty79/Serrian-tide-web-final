import {choice,field,flag,group,link,many,note,num,rows,str,type Data,type Field,type Kind} from "./model.ts";
import {appearance,coverage,decimal,named,required} from "./beings.ts";
import {validateStructuredWeaponRange,WEAPON_RANGE_MODES,type WeaponRangeMode} from "../items/weapon-range.ts";
import {FIREARM_DELIVERY_CADENCES,normalizeFirearmFiringModes,resolveFirearmFiringMode,type FirearmDeliveryCadence} from "../items/firearm-timing.ts";
import {DEFAULT_ITEM_RUNTIME_PROFILE,validateItemRuntimeDefinition} from "../items/item-runtime.ts";
import {decodeMechanicalEffect,encodeMechanicalEffect,type MechanicalEffect} from "../mechanical-effects/index.ts";

export function newEffect(kind:MechanicalEffect["kind"]):MechanicalEffect{
  if(kind==="health.heal")return {kind,amount:1,scope:"full-body"};
  if(kind==="health.damage")return {kind,amount:1,application:"area"};
  if(kind==="condition.apply")return {kind,name:"",description:"",duration:{kind:"until-removed",value:null}};
  if(kind==="modifier.apply")return {kind,label:"",channel:"initiative",targetKey:"self",amount:1,duration:{kind:"until-removed",value:null}};
  return {kind,title:"",description:""};
}
const effect=field("effectDoc","Mechanical effect",{initial:JSON.stringify(newEffect("health.heal")),required:true});
const weapon=[field("weaponType","Weapon type"),field("handedness","Handedness"),field("damageSource","Damage source"),field("damage","Damage"),field("damageType","Damage type"),decimal("initiative","Initiative cost",0),
  many("paths","Skill path",link("skill","Skill",["skills"],true)),choice("rangeMode","Range mode",WEAPON_RANGE_MODES),field("unit","Distance unit"),decimal("reach","Reach"),decimal("short","Short range"),decimal("medium","Medium range"),decimal("long","Long range"),
  link("ammo","Ammunition",["inventory","equipment"]),field("compatibility","Compatibility"),num("rounds","Capacity in rounds",1),choice("reload","Reload type",["Single","Magazine"]),many("magazines","Compatible magazine",link("model","Magazine",["equipment","inventory"],true)),
  choice("ready","Readiness",["draw-is-ready","separate-ready-action"]),...["Draw","Ready","Reload","Unload","Change mode"].map(k=>decimal(k+"Cost",k+" initiative cost",0)),decimal("cycleModifier","Cycling modifier"),decimal("recoilModifier","Recoil reset modifier"),
  many("modes","Firing mode",named,required(decimal("cycling","Cycling initiative cost",0)),required(decimal("recoil","Recoil reset initiative cost",0)),required(choice("cadence","Delivery cadence",FIREARM_DELIVERY_CADENCES,"per-trigger")),required(num("rounds","Rounds per cadence",1)))];
const armor=[field("armorType","Armor type"),field("coverage","Coverage description"),decimal("soak","Base soak",0),coverage,
  many("modifiers","Damage modifier",field("damageType","Damage type"),field("modifier","Modifier"),field("source","Source text"),note("notes","Notes"))];
const conditional=(group:string,fields:Field[])=>fields.map(f=>({...f,when:["group",[group]] as [string,string[]]}));
export function items(kind:Kind){
  const gear=kind==="equipment";
  return [
    group("Identity & value","Define one item. Stock belongs to a shop or owner.",link("parent","Parent item",[kind]),...(gear?[required(choice("group","Equipment group",["weapon","armor","general"],"general"))]:[]),
      field("recordType","Record type",{initial:gear?"Equipment":"Item"}),field("family","Family"),field("category","Category"),field("subtype","Subtype"),note("description","Description"),decimal("credits","Credits",0),field("basis","Price basis",{initial:"per item"}),many("tags","Tag",required(field("tag","Tag")))),
    group("Physical properties","Supply the weight and its unit together. Volume is measured in litres.",decimal("weight","Weight",0),field("unitWeight","Weight unit"),field("size","Size"),decimal("volume","Volume (L)",0),choice("physical","Physical form",["solid","liquid"]),decimal("length","Longest dimension (cm)",0),decimal("durability","Durability",0),
      flag("container","Container"),decimal("capacity","Capacity (L)",0),decimal("opening","Opening (cm)",0),field("containerRule","Container rules")),
    group("Relationships & rules","Each property can reference an item or creature. A creature grant does not create a resident.",link("creature","Creature grant",["creatures"]),flag("vessel","Creature vessel"),
      many("properties","Property",required(field("property","Property name")),field("value","Value"),field("unit","Unit"),decimal("quantity","Quantity"),link("related","Related item",["inventory","equipment"]),link("creature","Related creature",["creatures"]),note("notes","Notes")),note("rules","Rules text")),
    ...(gear?[group("Weapon & armor profiles","Select weapon or armor in Equipment group above to show the matching fields. Use explicit units for distances.",...conditional("weapon",weapon),...conditional("armor",armor))]:[]),
    group("Effects & powers","Use a shared power charge pool for rechargeable abilities. Each power can reference its own source.",flag("magical","Magical item"),choice("use","Use mode",["none","consume-item","unlimited"],"none"),field("label","Activation label",{initial:"Use"}),num("consume","Quantity consumed per use",1),note("useNotes","Use notes"),
      many("effects","Effect",effect),...(gear?[many("passive","Passive effect",choice("state","Required equipment state",["worn","wielded","equipped"],"equipped"),{...effect,initial:JSON.stringify(newEffect("modifier.apply"))})]:[]),
      num("charges","Maximum shared charges",1),note("recharge","Recharge notes"),many("powers","Power",named,link("skill","Source skill",["skills"]),link("source","Source ability",["derived-abilities"]),decimal("initiative","Initiative cost",0),num("charges","Charges per use",0),many("effects","Power effect",effect),note("notes","Notes"))),appearance
  ];
}
const number=(d:Data,k:string)=>str(d,k)?+d[k]:null;
export function timings(d:Data){
  return normalizeFirearmFiringModes(rows(d,"modes").map((m,i)=>({id:null,name:str(m,"name"),sortOrder:i,baseCyclingInitiativeCost:number(m,"cycling"),baseRecoilResetInitiativeCost:number(m,"recoil"),deliveryCadence:str(m,"cadence") as FirearmDeliveryCadence,roundsPerCadence:number(m,"rounds"),mechanicsReviewRequired:false}))).map(m=>resolveFirearmFiringMode(m,+d.cycleModifier||0,+d.recoilModifier||0));
}
export function effectOf(d:Data):MechanicalEffect{return decodeMechanicalEffect(encodeMechanicalEffect(JSON.parse(str(d,"effectDoc"))));}
export function effectLinks(d:Data){
  return [...rows(d,"effects"),...rows(d,"passive"),...rows(d,"powers").flatMap(x=>rows(x,"effects"))].flatMap(x=>{
    const effect=effectOf(x);
    return effect.kind==="modifier.apply"&&effect.channel==="skill"?[{id:Number(effect.targetKey.slice(6)),kind:"skills" as const}]:[];
  });
}
export function validateItem(d:Data){
  if(!!d.weight!==!!str(d,"unitWeight").trim())throw Error("Supply weight and weight unit together.");
  if(rows(d,"properties").some(x=>x.related&&x.creature))throw Error("Each property can link one item or creature.");
  if(d.group==="weapon"){
    validateStructuredWeaponRange({mode:str(d,"rangeMode") as WeaponRangeMode||null,unit:str(d,"unit"),reach:number(d,"reach"),short:number(d,"short"),medium:number(d,"medium"),long:number(d,"long")});
    timings(d);
  }
  const coverage=rows(d,"locations").map(x=>x.location);
  if(coverage.length!==new Set(coverage).size)throw Error("Choose each location once.");
  const result=validateItemRuntimeDefinition({isMagical:!!d.magical,runtimeProfile:{...DEFAULT_ITEM_RUNTIME_PROFILE,useMode:d.use||"none",quantityPerUse:number(d,"consume"),activationLabel:str(d,"label")||"Use",useNotes:str(d,"useNotes")},effects:rows(d,"effects").map(effectOf)});
  if(!result.valid)throw Error(result.issues.map(i=>i.message).join(" "));
  for(const x of rows(d,"passive"))if(!["condition.apply","modifier.apply"].includes(effectOf(x).kind))throw Error("Select a condition or modifier for passive effects.");
  for(const power of rows(d,"powers"))if(+power.charges>(+d.charges||0))throw Error("Check the shared charge pool.");
  effectLinks(d);
}
