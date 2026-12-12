/** Keep the economics estimate within the cost field's allowed range. */
export const MIN_SURVEY_COST = 1000;
export const DEFAULT_SURVEY_COST = 25000;

export function surveyCost(value: number): number {
  if (!Number.isFinite(value) || value === 0) return DEFAULT_SURVEY_COST;
  return Math.max(MIN_SURVEY_COST, value);
}

/** A known location counts once, even when pasted more than once. */
export function knownSiteIds(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
}