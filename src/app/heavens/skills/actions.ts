import type {SkillExtensionDraft,SkillExtensionMutation} from "@/features/skills/skill-extension-draft";
export type SpellFrameworkSkill={id:number;name:string;classification:string;tier:number|null};
export type SkillDraft={id?:number;core:{name:string;classification:string};extensions:SkillExtensionDraft[];extensionMutations?:SkillExtensionMutation[]};
