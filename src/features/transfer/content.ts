// Readiness only. These descriptors cannot execute a transfer.
export const register={
  heavens:[
    ["skill","Skills","Reserve the tree before resolving parents, relationships and extensions."],
    ["races","Races","Map families before variants, grants, forms and evolution paths."],
    ["creatures","Creatures","Resolve forms, pools, abilities and skill links. Recalculate CR against pinned guidance."],
    ["derived_ability","Derived Abilities","Reserve IDs, then resolve skill and ability prerequisites, conditions and effects."],
    ["items","Equipment and Inventory","Use catalog scope and one identity. Resolve profiles, modes, coverage, powers, related items and creatures."]
  ],
  art:[
    ["sprite_appearance_target","Appearance targets","Bind the target type and ID to its migrated owner and definition."],
    ["sprite_appearance_version","Saved appearances","Preserve target_id and revision together. Verify each asset version and its rights."],
    ["sprite_appearance_pin","Asset pins","Retain all six source key fields and verify the bytes before association."]
  ]
} as const;
export function mapping(input:{table:string;key:string[];revision:string;creator:string;dependencies:string[]},known:ReadonlyMap<string,string>){
  const entry=Object.values(register).flat().find(([table])=>table===input.table);
  if(!entry||!input.key.length||!input.key.every(Boolean)||!input.revision||!input.creator)throw Error("Incomplete source identity");
  const identity=JSON.stringify(["serrian-tide-website",input.table,...input.key]);
  const missing=[input.creator,...input.dependencies].filter(k=>!known.has(k));
  return {identity,version:input.revision,destination:known.get(identity),owner:known.get(input.creator),missing,review:true,enabled:false};
}
