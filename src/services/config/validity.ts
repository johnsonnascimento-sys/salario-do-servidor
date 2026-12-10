/**
 * Single source of truth for configuration validity windows.
 * Both limits are inclusive: `validTo` is the last day the version applies
 * (e.g. `"2025-04-30"`), as stored in `global_config.valid_to` and `monthlyRule.ts`.
 * Dates use ISO `YYYY-MM-DD` and are compared lexicographically.
 */
export function isDateWithinValidity(
  date: string,
  validFrom: string,
  validTo?: string | null,
): boolean {
  return validFrom <= date && (!validTo || date <= validTo);
}