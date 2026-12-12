import type { Plant } from "./types";

export const PLANNER_SURVEY_COST = 25_000;
export type SurveyPoint = { n: number; model: number; rivers: number; random: number };

/** The caller supplies the active model-ranked pool; all baselines use that exact pool. */
export function surveyComparison(pool: ReadonlyArray<Pick<Plant, "p2" | "q50">>): SurveyPoint[] {
  const rivers = pool.toSorted((a, b) => b.q50 - a.q50);
  const mean = pool.length ? pool.reduce((sum, p) => sum + p.p2, 0) / pool.length : 0;
  const points: SurveyPoint[] = [{ n: 0, model: 0, rivers: 0, random: 0 }];
  let model = 0;
  let river = 0;
  for (let i = 0; i < Math.min(pool.length, 100); i++) {
    model += pool[i]?.p2 ?? 0;
    river += rivers[i]?.p2 ?? 0;
    points.push({ n: i + 1, model, rivers: river, random: (i + 1) * mean });
  }
  return points;
}

export function surveyCosts(point: SurveyPoint) {
  const total = point.n * PLANNER_SURVEY_COST;
  return {
    total,
    model: point.model > 0 ? total / point.model : null,
    rivers: point.rivers > 0 ? total / point.rivers : null,
  };
}