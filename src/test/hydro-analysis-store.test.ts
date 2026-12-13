import { beforeEach, describe, expect, it } from "vitest";
import { ANALYSIS_VERSION, runSchema, runToText, type AnalysisRun } from "@/lib/hydro/analysis";
import { ANALYSIS_STORAGE_KEY, hasOldAnalysis, loadRuns, saveRun } from "@/components/hydro/analysis-store";

const run: AnalysisRun = { schemaVersion: ANALYSIS_VERSION, language: "sv", runId: "new", plantId: "A", plantName: "Test", createdAt: "2026-12-12T21:00:00Z", tier: "standard", model: "test", cacheKey: "test", dossierHash: "hash", searches: 1, inputTokens: 1, outputTokens: 1, credits: 0, dossier: {}, result: { säkerhet: "låg", motivering: "m", sammanfattning: "s", röda_flaggor: [{ text: "Kontrollera tillstånd", allvar: "försiktighet", typ: "AI-slutsats", källa_id: null }], möjligheter: [], saknas_i_datan: [], kontrollista_före_fältbesök: [], vad_skulle_ändra_bedömningen: [], källor: [] } };
const legacy = { ...run, schemaVersion: "old", result: { ...run.result, beslut: "Avstå", röda_flaggor: [] } };

describe("versioned analysis cache", () => {
  beforeEach(() => localStorage.clear());
  it("ignores legacy analyses while preserving their data and showing a language-scoped notice", () => {
    const stored = JSON.stringify({ A: [legacy] });
    localStorage.setItem("hydro-screen-analysis-v1", stored);
    expect(loadRuns("A")).toEqual([]);
    expect(hasOldAnalysis("A", "sv")).toBe(true);
    expect(hasOldAnalysis("A", "en")).toBe(false);
    saveRun(run);
    expect(loadRuns("A")).toEqual([run]);
    expect(localStorage.getItem("hydro-screen-analysis-v1")).toBe(stored);
  });
  it("keeps valid current runs when one cached sibling is obsolete", () => {
    localStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify({ A: [legacy, run] }));
    expect(loadRuns("A")).toEqual([run]);
    expect(hasOldAnalysis("A", "sv")).toBe(true);
  });
  it("preserves previous-interpretation data even after saving a new review", () => {
    const stored = JSON.stringify({ A: [{ ...run, schemaVersion: "source-flags-v2" }] });
    localStorage.setItem("hydro-screen-analysis-v2", stored);
    expect(loadRuns("A")).toEqual([]);
    expect(hasOldAnalysis("A", "sv")).toBe(true);
    saveRun(run);
    expect(localStorage.getItem("hydro-screen-analysis-v2")).toBe(stored);
    expect(loadRuns("A")).toEqual([run]);
  });
  it("rejects runs without the current explicit version", () => {
    expect(runSchema.safeParse({ ...run, schemaVersion: undefined }).success).toBe(false);
    expect(runSchema.safeParse(legacy).success).toBe(false);
    expect(runSchema.safeParse(run).success).toBe(true);
  });
  it("exports severity and confidence without an AI decision in both languages", () => {
    expect(runToText(run)).toContain("försiktighet");
    expect(runToText(run)).not.toContain("BESLUT:");
    expect(runToText({ ...run, language: "en" })).toContain("caution");
    expect(runToText({ ...run, language: "en" })).not.toContain("DECISION:");
  });
});
