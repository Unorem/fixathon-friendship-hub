import { analyzeEventSchema, type AnalysisRun, type AnalysisTier } from "@/lib/hydro/analysis";
import { ReviewError, reviewPlanSchema } from "@/lib/hydro/review";
import type { Language } from "@/lib/hydro/i18n";
import type { RankSettings } from "@/lib/hydro/types";

export async function prepareReviews(settings: RankSettings, language: Language) {
  const res = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "prepare", settings, language }) });
  if (!res.ok) throw new ReviewError("Granskningen kunde inte förberedas.", res.status);
  return reviewPlanSchema.parse(await res.json());
}
export async function requestAnalysis(input: { id: string; settings: RankSettings; tier: AnalysisTier; cacheKey: string; language: Language; batchId?: string }, signal?: AbortSignal, progress?: (text: string) => void): Promise<AnalysisRun & { reused: boolean }> {
  const res = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input), ...(signal ? { signal } : {}) });
  if (!res.ok || !res.body) throw new ReviewError("Granskningen kunde inte slutföras.", res.status);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: AnalysisRun | undefined;
  let reused = false;
  let failure: ReviewError | undefined;
  const consume = (line: string) => {
    if (!line.trim()) return;
    const event = analyzeEventSchema.parse(JSON.parse(line));
    if (event.type === "progress") progress?.(event.text);
    else if (event.type === "error") failure = new ReviewError(event.message, event.code ?? 0);
    else { result = event.run; reused = event.reused ?? false; }
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) consume(line);
      if (chunk.done) { consume(buffer); break; }
    }
  } finally { reader.releaseLock(); }
  if (failure) throw failure;
  if (!result || result.plantId !== input.id || result.language !== input.language || result.cacheKey !== input.cacheKey) throw new ReviewError("Ofullständig granskning. Inget resultat sparades.");
  return { ...result, reused };
}
