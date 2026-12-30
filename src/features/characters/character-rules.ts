export function isSpecialAbilitySkill(skill:{classification:string}){
  return ["special ability","special abilities"].includes(skill.classification.trim().toLowerCase());
}
