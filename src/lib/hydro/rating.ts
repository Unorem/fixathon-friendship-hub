import { z } from "zod";

/** Bump when the source export, rubric or engine changes. Weight changes never invalidate research. */
export const RATING_VERSION = "survey-v1-d2321b6393fa-astra";
export const RATING_BATCH = 3;
export const RATING_SEARCHES = 3;
export const RATING_TOP_DEFAULT = 25;
export const RATING_TOP_PRESETS = [10, 25, 50, 100] as const;
/** How many of the model's top candidates one run may assess: at least 1, never more than exist. */
export function clampRatingLimit(value: number, candidates: number): number {
  if (!Number.isFinite(value)) return Math.min(RATING_TOP_DEFAULT, Math.max(1, candidates));
  return Math.min(Math.max(1, candidates), Math.max(1, Math.floor(value)));
}
export const RATING_NOTICE =
  "AI-betyg är en ej verifierad bedömning, inte en sannolikhet. Modellens P ändras inte.";

export const ratingSourceSchema = z.object({
  url: z.url().refine((s) => /^https?:\/\//.test(s)),
  title: z.string(),
  date: z.string().nullable(),
});
export const ratingResultSchema = z.object({
  score: z.number().min(0).max(100),
  confidence: z.enum(["låg", "medel", "hög"]),
  reasoning: z.string().min(1).max(1200),
  sources: z.array(ratingSourceSchema).max(6),
});
export type RatingResult = z.infer<typeof ratingResultSchema>;
export const ratingSnapshotSchema = z.object({
  status: z.enum(["idle", "ready", "running", "paused", "complete"]),
  reason: z.string().nullable(),
  total: z.number(),
  done: z.number(),
  failed: z.number(),
  credits: z.number(),
  scores: z.record(z.string(), z.number().min(0).max(100)),
  configured: z.boolean(),
  failures: z.array(z.object({ id: z.string(), name: z.string(), reason: z.string() })).default([]),
});
export type RatingSnapshot = z.infer<typeof ratingSnapshotSchema>;
export const ratingEventSchema = z.union([
  z.object({ type: z.literal("progress"), text: z.string() }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("error"), text: z.string() }),
]);
export type RatingEvent = z.infer<typeof ratingEventSchema>;

/** Only sources actually returned/opened by the hosted search may support local claims. */
export function verifiedRating(result: RatingResult, urls: ReadonlySet<string>): RatingResult {
  const sources = result.sources.filter((s) => urls.has(s.url));
  return { ...result, sources, confidence: sources.length ? result.confidence : "låg" };
}

export function clampAiWeight(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

/** Mix two relative priority scores on the SAME 0–100 scale; never a probability. */
export function blendRating(model: number, ai: number | undefined, weight: number): number | null {
  const w = clampAiWeight(weight) / 100;
  if (w === 0) return model;
  if (ai === undefined || !Number.isFinite(ai) || ai < 0 || ai > 100) return null;
  return model * (1 - w) + ai * w;
}
