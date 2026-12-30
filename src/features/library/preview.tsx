"use client";
import {calculateSpell} from "../spell-construction/engine/calculateSpell";
import {type Data,type Entry,type Kind,str} from "./model";

export function Preview({kind,d,entries}:{kind:Kind;d:Data;entries:Entry[]}){
  if(kind==="skills"){
    const calc=d.spell?calculateSpell(JSON.parse(str(d,"spell"))):null;
    return <section className="panel stack"><h3>Skill preview</h3><p>{!d.primary&&!d.secondary?"Special Ability · N/A":str(d,"classification")+" · Tier "+(d.tier||"N/A")} · {entries.filter(e=>e.kind==="skills").length} visible skills</p>
      {calc&&<><p>Mana {calc.totalMana} · Combat casting time {calc.combatCastingTime} · Outside combat {calc.outOfCombatCastingTimeSeconds} seconds</p>
      {calc.breakdown.map((line,i)=><small key={i}>{line.label} · {line.cost}</small>)}</>}</section>;
  }
  return null;
}
