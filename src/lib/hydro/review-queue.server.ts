import { z } from "zod";
import { runSchema, type AnalysisRun } from "./analysis";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function createReviewBatch(operations: string[]): Promise<string> {
  const { data, error } = await supabaseAdmin.from("hydro_review_batches").insert({ operations }).select("id").single();
  if (error || !data) throw new Error("Review queue unavailable");
  return data.id;
}
const claimSchema = z.object({ state: z.enum(["claimed", "completed", "paused", "denied"]), run: runSchema.optional(), reason: z.string().optional() });
export async function claimReview(batch: string, operation: string) {
  const { data, error } = await supabaseAdmin.rpc("claim_hydro_review", { batch, operation });
  if (error) throw new Error("Review queue unavailable");
  return claimSchema.parse(data);
}
export async function finishReview(batch: string, operation: string, result: AnalysisRun | null, failure?: string) {
  const { error } = await supabaseAdmin.rpc("finish_hydro_review", { batch, operation, result: z.json().parse(result), ...(failure ? { failure } : {}) });
  if (error) throw new Error("Review completion could not be saved");
}

export async function completedReviews(keys: string[]): Promise<Map<string, AnalysisRun>> {
  if (!keys.length) return new Map();
  const { data, error } = await supabaseAdmin.from("hydro_review_operations").select("key, run").in("key", keys).eq("state", "completed");
  if (error) throw new Error("Review cache unavailable");
  const runs = new Map<string, AnalysisRun>();
  for (const row of data ?? []) {
    const parsed = runSchema.safeParse(row.run);
    if (parsed.success) runs.set(row.key, parsed.data);
  }
  return runs;
}
