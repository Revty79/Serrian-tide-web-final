"use client";
import {useState} from "react";
import {ability} from "./definitions";
import {evaluateDerivedAbilityRequirementScope as evaluate} from "../derived-abilities/qualification";
import {calculateSpell} from "../spell-construction/engine/calculateSpell";
import {timings} from "./items";
import {statistics,effective} from "./beings";
import {guidance} from "../creatures/guidance";
import {Sprite} from "./fields";
import {rows,pin,type Data,type Entry,type Kind,str} from "./model";

export function Preview({kind,d,entries}:{kind:Kind;d:Data;entries:Entry[]}){
  if(kind==="derived-abilities")return <Qualification d={d} entries={entries}/>;
  if(kind==="skills"){
    const calc=d.spell?calculateSpell(JSON.parse(str(d,"spell"))):null;
    return <section className="panel stack"><h3>Skill preview</h3><p>{!d.primary&&!d.secondary?"Special Ability · N/A":str(d,"classification")+" · Tier "+(d.tier||"N/A")} · {entries.filter(e=>e.kind==="skills").length} visible skills</p>
      {calc&&<><p>Mana {calc.totalMana} · Combat casting time {calc.combatCastingTime} · Outside combat {calc.outOfCombatCastingTimeSeconds} seconds</p>
      {calc.breakdown.map((line,i)=><small key={i}>{line.label} · {line.cost}</small>)}</>}</section>;
  }
  if(kind==="creatures"||kind==="races")return <section className="panel stack"><h3>Effective forms</h3>{[d,...rows(d,"forms").map(f=>effective(d,f))].map((form,i)=>{
    const {hp,cr}=statistics(form);
    const guide=guidance[cr.finalRating-1];
    return <div className="stack tile" key={i}><h4>{str(form,"name")||"Normal form"} · {str(form,"size")}</h4>
      <div className="row">{form.illustration&&<Sprite value={str(form,"illustration")} data={{}}/>}
      {rows(form,"layers").length>0&&<div style={{display:"grid",overflow:"hidden"}}>{rows(form,"layers").filter(layer=>layer.art).map((layer,j)=><div key={j} style={{gridArea:"1/1",transform:"translate("+(+layer.x||0)+"px,"+(+layer.y||0)+"px)"}}>
        <Sprite value={str(layer,"art")} data={entries.find(e=>e.id===pin(str(layer,"art")).id)?.body??{}} frame={+layer.frame||0} row={+layer.direction||0}/></div>)}</div>}</div>
      {kind==="creatures"?<>
        <p>HP {hp.finalTotalHp??"unspecified"} · ×{hp.statistics.sizeMultiplier} attributes · CR {cr.finalRating} · {cr.killXp} Kill XP</p>
        <small>Offense {cr.offenseRating} · Defense {cr.defenseRating} · Mobility +{cr.mobilityBonus} · Special +{cr.specialImpact} · Adjustment {cr.adjustment}</small>
        <p>{hp.statistics.attributes.map(a=>a.attributeKey+" "+a.effectiveValue).join(" · ")} {hp.pools.map(p=>p.canonicalId+" "+p.maximumHp+" HP").join(" · ")}</p>
        {guide&&<small>CR {guide.challengeRating} guidance · attack {guide.attackTargetGuidance} · damage {guide.damageGuidance} · initiative {guide.initiativeGuidance} · soak {guide.soakGuidance}</small>}
      </>:<p>{rows(form,"caps").map(c=>c.attribute+" ≤ "+c.max).join(" · ")} · Base magic {str(form,"baseMagic")||"unspecified"}</p>}
      <p>{hp.statistics.movement.map(m=>m.movementMode+" "+m.effectiveValue).join(" · ")} · {rows(form,"skills").length} skill links · {rows(form,"attacks").length} attacks</p>
    </div>;
  })}</section>;
  if(kind==="equipment"&&d.group==="weapon"){
    let summary:string[];
    try{summary=timings(d).map(m=>m.name+" · "+m.timing?.followUpPreparationInitiativeCost+" preparation · "+m.timing?.totalThroughNextTriggerPullInitiativeCost+" through next trigger pull");}
    catch(e){summary=[(e as Error).message];}
    return <div className="tile stack"><h3>Weapon preview</h3><p>{str(d,"damage")} {str(d,"damageType")} · {str(d,"rangeMode")||"Range unconfigured"}</p>{summary.map(line=><p key={line}>{line}</p>)}</div>;
  }
  return null;
}

function Qualification({d,entries}:{d:Data;entries:Entry[]}){
  const [facts,change]=useState<Record<string,string>>({});
  const doc=ability(d);
  const context={attributes:factsToNumbers(),skillPoints:new Map<number,number>(),possessedDerivedAbilityIds:new Set<number>()};
  function factsToNumbers(){return Object.fromEntries(Object.entries(facts).filter(([k,v])=>v&&!k.includes("#")).map(([k,v])=>[k,Number(v)]));}
  const inputs=new Map<string,string>();
  for(const r of doc.requirements){
    if(r.attributeKey)inputs.set(r.attributeKey,r.attributeKey);
    const id=r.skillId||r.requiredDerivedAbilityId;
    if(id){
      const key="#"+id;
      inputs.set(key,(entries.find(e=>e.id===id)?.name??"Restricted")+" "+key+(r.skillId?" points":" possessed"));
      if(r.skillId&&facts[key])context.skillPoints.set(id,+facts[key]);
      if(r.requiredDerivedAbilityId&&facts[key])context.possessedDerivedAbilityIds.add(id);
    }
  }
  return <div className="panel stack"><h3>Qualification preview</h3><p>{doc.core.description} {doc.core.mechanicalEffect}</p>
    <small>Test example scores here. These values are never saved or granted. Manual conditions still require a ruling.</small>
    <div className="filters">{Array.from(inputs).map(([k,label])=><label key={k}>{label}{label.endsWith(" possessed")?
      <input type="checkbox" checked={!!facts[k]} onChange={e=>change({...facts,[k]:e.target.checked?"1":""})}/>:
      <input type="number" value={facts[k]??""} onChange={e=>change({...facts,[k]:e.target.value})}/>}</label>)}</div>
    <strong>Acquisition · {evaluate(doc.requirements,"acquisition",context)} / Live · {evaluate(doc.requirements,"live",context)}</strong>
    <p>{doc.requirements.length} requirements · {doc.costs.length} costs · {doc.useLimits.length} limits · {doc.effects.length} effects</p>
    {doc.costs.map((cost,i)=><small key={i}>{cost.amount} {cost.costType}</small>)}
  </div>;
}
