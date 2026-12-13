import { z } from "zod";

import { runSchema, type AnalysisRun } from "@/lib/hydro/analysis";

export const ANALYSIS_STORAGE_KEY = "hydro-screen-analysis-v3";
const PREVIOUS_KEY = "hydro-screen-analysis-v2";
const OLD_KEY = "hydro-screen-analysis-v1";
const KEEP_PER_PLANT = 5;
const rawStoreSchema = z.record(z.string(), z.array(z.unknown()));

function readStore(key: string): Record<string, unknown[]> {
  if (typeof window === "undefined") return {};
  try {
    const parsed = rawStoreSchema.safeParse(JSON.parse(window.localStorage.getItem(key) ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

function readAll(): Record<string, AnalysisRun[]> {
  return Object.fromEntries(Object.entries(readStore(ANALYSIS_STORAGE_KEY)).map(([id, rows]) => [
    id, rows.flatMap((row) => {
      const parsed = runSchema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    }),
  ]));
}

/** Legacy data is retained, never silently reused or deleted. */
export function hasOldAnalysis(plantId: string, language: "sv" | "en"): boolean {
  return [...(readStore(OLD_KEY)[plantId] ?? []), ...(readStore(PREVIOUS_KEY)[plantId] ?? []), ...(readStore(ANALYSIS_STORAGE_KEY)[plantId] ?? [])]
    .some((row) => {
      if (runSchema.safeParse(row).success) return false;
      if (typeof row !== "object" || row === null) return false;
      const lang = "language" in row ? row.language : "sv";
      return lang === language;
    });
}

/** Earlier runs of the wider analysis for one plant, newest first, kept in this browser. */
export function loadRuns(plantId: string): AnalysisRun[] {
  return readAll()[plantId] ?? [];
}

/** A package reads the browser cache once, not once per plant. */
export function loadPackageRuns(plantIds: string[]): Record<string, AnalysisRun[]> {
  const all = readAll();
  return Object.fromEntries(plantIds.map((id) => [id, all[id] ?? []]));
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
    window.localStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the run still shows, it just is not kept.
  }
  window.dispatchEvent(new Event("hydro-analysis-saved"));
  return runs;
}
