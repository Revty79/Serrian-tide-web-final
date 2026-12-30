export const modules=[
  {id:"account",name:"Accounts & Identity",description:"Profiles, compatible credentials, preferences, restrictions and historical roles.",depends:[],ready:true},
  {id:"community",name:"Community & Communication",description:"Rooms, conversations, memberships and message history. Requires Phase 2 approval.",depends:["account"]},
  {id:"heavens",name:"The Heavens",description:"Races, skills, abilities, creatures and equipment definitions.",depends:["account","art"]},
  {id:"worlds",name:"Worlds",description:"Worlds, timelines, Atlas, settlements, buildings, NPCs and shops.",depends:["account","art","heavens"]},
  {id:"art",name:"Artwork & Assets",description:"Original artwork, sprites, animation sheets, tilesets, maps and usage rights.",depends:["account"]},
  {id:"campaigns",name:"Campaigns",description:"Configurations, invitations, members and restrictions.",depends:["account","heavens","worlds"]},
  {id:"realms",name:"The Realms",description:"Characters, advancement, inventories, spellbooks and companions.",depends:["account","campaigns","heavens"]},
  {id:"convergence",name:"Convergence",description:"Sessions, scenes, encounters, history and related transactions.",depends:["account","campaigns","realms"]},
] as const;
export const operations={
  status:"history",package:"configure",connect:"configure",upload:"configure",inspect:"inspect",compare:"inspect",
  decide:"conflicts",preview:"preview",test:"preview",start:"execute",stop:"execute",verify:"history",
  reviewRollback:"rollback",rollback:"rollback"
} as const;
export type Operation=keyof typeof operations;
export type Scope="view"|typeof operations[Operation];
// These scopes cannot be added to any staff role. Future delegation needs an explicit policy change.
export function permitted(owner:boolean,scope:Scope){
  return owner===true&&["view","inspect","preview","conflicts","execute","history","rollback","configure"].includes(scope);
}
