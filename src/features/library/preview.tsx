"use client";
import {calculateSpell} from "../spell-construction/engine/calculateSpell";
import {statistics,effective} from "./beings";
import {guidance} from "../creatures/guidance";
import {Sprite} from "./fields";
import {rows,pin,type Data,type Entry,type Kind,str} from "./model";

export function Preview({kind,d,entries}:{kind:Kind;d:Data;entries:Entry[]}){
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
      {rows(form,"layers").length>0&&<div style={{display:"grid",overflow:"hidden"}}>{rows(form,"layers").map((layer,j)=><div key={j} style={{gridArea:"1/1",transform:"translate("+(+layer.x||0)+"px,"+(+layer.y||0)+"px)"}}>
        <Sprite value={str(layer,"art")} data={entries.find(e=>e.id===pin(str(layer,"art")).id)?.body??{}} frame={+layer.frame||0} row={+layer.direction||0}/></div>)}</div>}</div>
      {kind==="creatures"?<>
        <p>HP {hp.finalTotalHp??"unspecified"} · ×{hp.statistics.sizeMultiplier} attributes · CR {cr.finalRating} · {cr.killXp} Kill XP</p>
        <small>Offense {cr.offenseRating} · Defense {cr.defenseRating} · Mobility +{cr.mobilityBonus} · Special +{cr.specialImpact} · Adjustment {cr.adjustment}</small>
        <p>{hp.statistics.attributes.map(a=>a.attributeKey+" "+a.effectiveValue).join(" · ")} {hp.pools.map(p=>p.canonicalId+" "+p.maximumHp+" HP").join(" · ")}</p>
        {guide&&<small>CR {guide.challengeRating} guidance · attack {guide.attackTargetGuidance} · damage {guide.damageGuidance} · initiative {guide.initiativeGuidance} · soak {guide.soakGuidance}</small>}
      </>:<p>{rows(form,"caps").map(c=>c.attribute+" ≤ "+c.max).join(" · ")} · Base magic {form.baseMagic||"unspecified"}</p>}
      <p>{hp.statistics.movement.map(m=>m.movementMode+" "+m.effectiveValue).join(" · ")} · {rows(form,"skills").length} skill links · {rows(form,"attacks").length} attacks</p>
    </div>;
  })}</section>;
  return null;
}
