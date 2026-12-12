import { describe, expect, it, vi, afterEach } from "vitest";
import { ANALYSIS_MODELS, ANALYSIS_VERSION, type AnalysisRun } from "@/lib/hydro/analysis";
import { analysisCacheKey, currentReview, reviewEstimate, ReviewError, runReviewQueue } from "@/lib/hydro/review";
import { requestAnalysis } from "@/components/hydro/analysis-request";
import { DEFAULT_SETTINGS } from "@/components/hydro/settings";

const item = { id: "A", name: "Test", cacheKey: analysisCacheKey("A", DEFAULT_SETTINGS, "standard", "sv"), dossierHash: "hash" };
const run: AnalysisRun = { schemaVersion: ANALYSIS_VERSION, language: "sv", runId: "new", plantId: "A", plantName: "Test", createdAt: "2026-12-12T21:00:00Z", tier: "standard", model: ANALYSIS_MODELS.standard.id, cacheKey: item.cacheKey, dossierHash: "hash", searches: 1, inputTokens: 1, outputTokens: 1, credits: 0, dossier: {}, result: { säkerhet: "låg", motivering: "m", sammanfattning: "s", röda_flaggor: [], möjligheter: [], saknas_i_datan: [], kontrollista_före_fältbesök: [], vad_skulle_ändra_bedömningen: [], källor: [] } };
afterEach(() => vi.unstubAllGlobals());

describe("confirmed top review", () => {
  it("skips only matching current standard dossier/model/language runs", () => {
    expect(currentReview([run], item, "sv")).toEqual(run);
    expect(currentReview([{ ...run, dossierHash: "old" }], item, "sv")).toBeUndefined();
    expect(currentReview([{ ...run, model: "old" }], item, "sv")).toBeUndefined();
    expect(currentReview([{ ...run, tier: "deep" }], item, "sv")).toBeUndefined();
    expect(currentReview([run], item, "en")).toBeUndefined();
    expect(currentReview([{ ...run, cacheKey: "old" }], item, "sv")).toBeUndefined();
  });
  it("settings and language change reuse keys", () => {
    expect(analysisCacheKey("A", { ...DEFAULT_SETTINGS, k: 5 }, "standard", "sv")).not.toBe(item.cacheKey);
    expect(analysisCacheKey("A", DEFAULT_SETTINGS, "standard", "en")).not.toBe(item.cacheKey);
  });
  it("estimates only new reviews using disclosed token assumptions", () => {
    expect(reviewEstimate(0)).toBe(0);
    expect(reviewEstimate(25)).toBeCloseTo(4.9);
  });
  it("never exceeds three concurrent reviews and processes each once", async () => {
    let active = 0; let peak = 0; const done: number[] = [];
    await runReviewQueue(Array.from({ length: 25 }, (_, i) => i), async (i) => {
      active++; peak = Math.max(peak, active); await Promise.resolve(); done.push(i); active--;
    }, () => false);
    expect(peak).toBe(3); expect(done).toHaveLength(25); expect(new Set(done).size).toBe(25);
  });
  it.each([402, 429, 403])("stops new work after %i and lets the active wave finish", async (code) => {
    const started: number[] = []; const completed: number[] = [];
    await expect(runReviewQueue([0, 1, 2, 3, 4], async (i) => {
      started.push(i); await Promise.resolve(); if (i === 0) throw new ReviewError("paused", code); completed.push(i);
    }, () => false)).rejects.toMatchObject({ code });
    expect(started).toEqual([0, 1, 2]); expect(completed).toEqual([1, 2]);
  });
  it("explicit stop prevents a new wave without discarding current work", async () => {
    let stopped = false; const done: number[] = [];
    await runReviewQueue([0, 1, 2, 3], async (i) => { stopped = true; await Promise.resolve(); done.push(i); }, () => stopped);
    expect(done).toEqual([0, 1, 2]);
  });
  it("honours structured terminal errors after HTTP streaming has started", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ type: "error", code: 402, message: "credits" }))));
    await expect(requestAnalysis({ id: "A", settings: DEFAULT_SETTINGS, tier: "standard", cacheKey: item.cacheKey, language: "sv" })).rejects.toMatchObject({ code: 402 });
  });
  it("accepts a final line without newline and rejects truncated results", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ type: "result", run }))).mockResolvedValueOnce(new Response(JSON.stringify({ type: "progress", text: "working" })));
    vi.stubGlobal("fetch", fetchMock);
    const input = { id: "A", settings: DEFAULT_SETTINGS, tier: run.tier, cacheKey: item.cacheKey, language: run.language };
    expect(await requestAnalysis(input)).toEqual({ ...run, reused: false });
    await expect(requestAnalysis(input)).rejects.toThrow("Ofullständig granskning");
  });
});
