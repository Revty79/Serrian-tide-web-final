import {evaluateNumericComparison,allRequirements,anyRequirementGroup} from "../requirements/requirement-primitives.ts";
import {groupDerivedAbilityRequirements,normalizeDerivedAbilityRequirement} from "./derived-ability-domain.ts";
import type {DerivedAbilityAttributeKey,DerivedAbilityDefinition,DerivedAbilityRequirementDefinition,DerivedAbilityRequirementResult,DerivedAbilityRequirementScope} from "./models.ts";
export type DerivedAbilityEvaluationContext = {
  attributes: Partial<Record<DerivedAbilityAttributeKey, number>>;
  skillPoints?: ReadonlyMap<number, number>;
  possessedDerivedAbilityIds?: ReadonlySet<number>;
};

export function evaluateDerivedAbilityRequirement(
  requirement: DerivedAbilityRequirementDefinition,
  context: DerivedAbilityEvaluationContext,
): DerivedAbilityRequirementResult {
  let normalized: DerivedAbilityRequirementDefinition;
  try {
    normalized = normalizeDerivedAbilityRequirement(requirement);
  } catch {
    return "unsatisfied";
  }

  if (normalized.requirementType === "manual") return "manual";
  if (normalized.requirementType === "attribute") {
    return evaluateNumericComparison(
      context.attributes[normalized.attributeKey as DerivedAbilityAttributeKey],
      normalized.operator!,
      normalized.requiredValue!,
    );
  }
  if (normalized.requirementType === "skill") {
    return evaluateNumericComparison(
      context.skillPoints?.get(normalized.skillId!) ?? undefined,
      normalized.operator!,
      normalized.requiredValue!,
    );
  }

  const possessed = context.possessedDerivedAbilityIds?.has(
    normalized.requiredDerivedAbilityId!,
  ) ?? false;
  return (normalized.operator === "possessed") === possessed
    ? "satisfied"
    : "unsatisfied";
}

export function evaluateDerivedAbilityRequirementGroup(
  requirements: readonly DerivedAbilityRequirementDefinition[],
  context: DerivedAbilityEvaluationContext,
): DerivedAbilityRequirementResult {
  const results = requirements.map((requirement) =>
    evaluateDerivedAbilityRequirement(requirement, context),
  );
  return allRequirements(results);
}

export function evaluateDerivedAbilityRequirementScope(
  requirements: readonly DerivedAbilityRequirementDefinition[],
  scope: DerivedAbilityRequirementScope,
  context: DerivedAbilityEvaluationContext,
): DerivedAbilityRequirementResult {
  let groups;
  try {
    groups = groupDerivedAbilityRequirements(requirements, scope).groups;
  } catch {
    return "unsatisfied";
  }
  if (groups.length === 0) return "satisfied";
  const results = groups.map((group) =>
    evaluateDerivedAbilityRequirementGroup(group.requirements, context),
  );
  return anyRequirementGroup(results);
}

export function evaluateDerivedAbilityAcquisitionRequirements(
  ability: Pick<DerivedAbilityDefinition, "requirements">,
  context: DerivedAbilityEvaluationContext,
): DerivedAbilityRequirementResult {
  return evaluateDerivedAbilityRequirementScope(
    ability.requirements,
    "acquisition",
    context,
  );
}

export function evaluateDerivedAbilityLiveRequirements(
  ability: Pick<DerivedAbilityDefinition, "requirements">,
  context: DerivedAbilityEvaluationContext,
): DerivedAbilityRequirementResult {
  return evaluateDerivedAbilityRequirementScope(ability.requirements, "live", context);
}
