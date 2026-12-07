// Limits for numbers the user types: weights, reps and sets. Pure functions, easy to test.

/** Heaviest weight a set may have. Above the deadlift world record, so no real lift is blocked. */
export const MAX_WEIGHT = 500;
/** Most reps one set may have. More is a typo, not a set. */
export const MAX_REPS = 100;
/** Most sets of one exercise in a plan. */
export const MAX_PLAN_SETS = 20;

/**
 * Keeps only what a weight may contain while it is typed: digits and one decimal
 * separator (',' from a Polish keyboard or '.'), at most 3 digits before it and 2 after.
 * A minus sign and other characters are dropped, so a negative weight cannot be typed.
 */
export function cleanWeightInput(text: string): string {
  const match = text.replace(/[^\d.,]/g, '').match(/^(\d*)([.,]?)(\d*)/);
  if (!match) return '';
  const [, whole, separator, fraction] = match;
  return whole.slice(0, 3) + separator + fraction.slice(0, 2);
}

/** Keeps only digits, at most `maxDigits` of them: for reps and sets. */
export function cleanIntInput(text: string, maxDigits = 3): string {
  return text.replace(/\D/g, '').slice(0, maxDigits);
}

/** Weight text -> number ('82,5' -> 82.5). Empty text is 0 kg (a bodyweight exercise). */
export function parseWeight(text: string): number {
  return Number(text.replace(',', '.')) || 0;
}

/** Is this a weight a set may be saved with? 0 kg is fine (bodyweight). */
export function isValidWeight(weight: number): boolean {
  return Number.isFinite(weight) && weight >= 0 && weight <= MAX_WEIGHT;
}

/** Are these reps a set may be saved with? */
export function isValidReps(reps: number): boolean {
  return Number.isInteger(reps) && reps >= 1 && reps <= MAX_REPS;
}
