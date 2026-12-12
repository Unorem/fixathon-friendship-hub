import { z } from "zod";
import { ANALYSIS_MODELS, ANALYSIS_VERSION, runCredits, runSchema, type AnalysisRun, type AnalysisTier } from "./analysis";
import type { Language } from "./i18n";
import type { RankSettings } from "./types";

export function analysisCacheKey(id: string, s: RankSettings, tier: AnalysisTier, language: Language): string {
  return [ANALYSIS_VERSION, id, `k${s.k}`, `ice${Number(s.ice)}`, s.iceFreePct, `m${Number(s.mastr)}`, tier, ...(language === "en" ? ["en"] : [])].join("|");
}
export const reviewPlanSchema = z.object({
  batchId: z.string(),
  items: z.array(z.object({ id: z.string(), name: z.string(), cacheKey: z.string(), dossierHash: z.string(), run: runSchema.optional() })).max(25),
});
export type ReviewPlan = z.infer<typeof reviewPlanSchema>;
export function currentReview(runs: AnalysisRun[], item: ReviewPlan["items"][number], language: Language): AnalysisRun | undefined {
  return runs.find((r) => r.schemaVersion === ANALYSIS_VERSION && r.language === language && r.tier === "standard" && r.model === ANALYSIS_MODELS.standard.id && r.cacheKey === item.cacheKey && r.dossierHash === item.dossierHash);
}
/** Transparent planning assumption, not a price guarantee; excludes search fees. */
export function reviewEstimate(count: number): number { return runCredits("standard", 12000, 2500) * count; }
export class ReviewError extends Error {
  constructor(message: string, readonly code = 0) { super(message); }
}
/** Foreground, bounded waves. Stop never cancels already-billed calls. No automatic retries. */
export async function runReviewQueue<T>(items: T[], run: (item: T) => Promise<void>, stopped: () => boolean): Promise<void> {
  for (let i = 0; i < items.length && !stopped(); i += 3) {
    const results = await Promise.allSettled(items.slice(i, i + 3).map(run));
    const failed = results.find((r) => r.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  }
}
