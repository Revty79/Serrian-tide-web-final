import type {CanonicalSkillPathValidation} from "@/features/skills/recursive-skill-library";
export type ItemAuthoringReferences={skills:{id:number;name:string;classification:string;tier:number|null;primaryAttribute:string|null;secondaryAttribute:string|null;canonicalPath:CanonicalSkillPathValidation}[]};
