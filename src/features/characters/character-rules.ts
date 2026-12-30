export function isSpecialAbilitySkill(skill:{classification:string}){
  return ["special ability","special abilities"].includes(skill.classification.trim().toLowerCase());
}
const HP_MULTIPLIER_STEP=0.25,BASE_MOVEMENT_STEP=0.25,BASE_MAGIC_STEP=0.25;
export function getAttributeModifier(score: number): number {
  if (score <= 1) return -5;
  if (score <= 5) return -4;
  if (score <= 10) return -3;
  if (score <= 15) return -2;
  if (score <= 20) return -1;
  if (score <= 29) return 0;
  return 1 + Math.floor((score - 30) / 5);
}

export function getAttributeRollTarget(score: number): number {
  return 100 - score;
}

export const CHARACTER_BASE_HP_MULTIPLIER = 2;

export function getCharacterHpMultiplier(
  hpMultiplierSteps: number | null | undefined = 0,
): number {
  const steps = hpMultiplierSteps ?? 0;
  if (!Number.isInteger(steps) || steps < 0) {
    throw new Error("HP multiplier steps must be a whole number zero or greater.");
  }
  return CHARACTER_BASE_HP_MULTIPLIER + steps * HP_MULTIPLIER_STEP;
}

export function getCharacterHp(
  constitution: number,
  hpMultiplierSteps: number | null | undefined = 0,
): number {
  return Math.ceil(
    constitution * getCharacterHpMultiplier(hpMultiplierSteps) +
      getAttributeModifier(constitution),
  );
}
export const CHARACTER_HUMANOID_HIT_LOCATIONS = [
  { result: 0, name: "Head", poolKey: "head" },
  { result: 1, name: "Right Arm", poolKey: "rightArm" },
  { result: 2, name: "Left Arm", poolKey: "leftArm" },
  { result: 3, name: "Right Lower Leg", poolKey: "rightLeg" },
  { result: 4, name: "Right Upper Leg", poolKey: "rightLeg" },
  { result: 5, name: "Left Lower Leg", poolKey: "leftLeg" },
  { result: 6, name: "Left Upper Leg", poolKey: "leftLeg" },
  { result: 7, name: "Groin", poolKey: "torso" },
  { result: 8, name: "Stomach", poolKey: "torso" },
  { result: 9, name: "Chest", poolKey: "torso" },
] as const;
function validatePermanentSteps(
  steps: number | null | undefined,
  label: string,
): number {
  const normalized = steps ?? 0;
  if (!Number.isInteger(normalized) || normalized < 0) {
    throw new Error(`${label} steps must be a whole number zero or greater.`);
  }
  return normalized;
}

export function getCharacterBaseMovementBonus(
  baseMovementSteps: number | null | undefined = 0,
): number {
  return validatePermanentSteps(baseMovementSteps, "Base Movement") * BASE_MOVEMENT_STEP;
}

export function getCharacterMovementBaseValue(
  racialBaseValue: number,
  baseMovementSteps: number | null | undefined = 0,
): number {
  return racialBaseValue + getCharacterBaseMovementBonus(baseMovementSteps);
}

export function getCharacterBaseMagic(
  racialBaseMagic: number | null | undefined,
  baseMagicSteps: number | null | undefined = 0,
): number {
  return Math.max(0, racialBaseMagic ?? 0) + getCharacterBaseMagicBonus(baseMagicSteps);
}

export function getCharacterBaseMagicBonus(
  baseMagicSteps: number | null | undefined = 0,
): number {
  return validatePermanentSteps(baseMagicSteps, "Base Magic") * BASE_MAGIC_STEP;
}
