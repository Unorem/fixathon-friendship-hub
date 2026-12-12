import { z } from "zod";

import { runSchema, type AnalysisRun } from "@/lib/hydro/analysis";

const KEY = "hydro-screen-analysis-v1";
const KEEP_PER_PLANT = 5;
const storeSchema = z.record(z.string(), z.array(runSchema));

function readAll(): Record<string, AnalysisRun[]> {
  if (typeof window === "undefined") return {};
  try {
    const parsed = storeSchema.safeParse(JSON.parse(window.localStorage.getItem(KEY) ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** Earlier runs of the wider analysis for one plant, newest first, kept in this browser. */
export function loadRuns(plantId: string): AnalysisRun[] {
  return readAll()[plantId] ?? [];
}

export function saveRun(run: AnalysisRun): AnalysisRun[] {
  const all = readAll();
  const previous = all[run.plantId] ?? [];
  const runs = [run, ...previous.filter((r) => r.language === run.language)].slice(
    0,
    KEEP_PER_PLANT,
  );
  const otherLanguages = previous.filter((r) => r.language !== run.language);
  all[run.plantId] = [...runs, ...otherLanguages];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the run still shows, it just is not kept.
  }
  return runs;
}
