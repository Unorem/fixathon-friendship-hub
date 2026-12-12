import { describe, expect, it } from "vitest";
import raw from "@/data/plants.json?raw";
import { DEFAULT_SETTINGS } from "@/components/hydro/settings";
import { ANALYSIS_MODELS, ANALYSIS_VERSION, type AnalysisRun } from "@/lib/hydro/analysis";
import { activePlants, neededFlow, ranked } from "@/lib/hydro/model";
import { analysisCacheKey } from "@/lib/hydro/review";
import { packageAnalysis, surveyPackage, surveyPackageCsv } from "@/lib/hydro/survey-package";
import { payloadSchema } from "@/lib/hydro/types";

const data = payloadSchema.parse(JSON.parse(raw));
const pool = ranked(activePlants(data.plants, DEFAULT_SETTINGS.mastr), DEFAULT_SETTINGS);
const plant = pool[0];
if (!plant) throw new Error("Missing candidate fixture");
const source = { id: "1", titel: "Permit", utgivare: "Authority", url: "https://example.org/permit", publiceringsdatum: null, hämtad: "2026-12-12", stöd: "Revoked" };
const run: AnalysisRun = { schemaVersion: ANALYSIS_VERSION, language: "en", runId: "current", plantId: plant.id, plantName: plant.n, createdAt: "2026-12-12T22:00:00Z", tier: "standard", model: ANALYSIS_MODELS.standard.id, cacheKey: analysisCacheKey(plant.id, DEFAULT_SETTINGS, "standard", "en"), dossierHash: "hash", searches: 1, inputTokens: 1, outputTokens: 1, credits: 0, dossier: {}, result: { säkerhet: "låg", motivering: "No AI status", sammanfattning: "Review", röda_flaggor: [{ text: 'Permit revoked, "confirmed"\nCheck access', allvar: "stoppande", typ: "webbkälla", källa_id: "1" }], möjligheter: [], saknas_i_datan: [], kontrollista_före_fältbesök: [], vad_skulle_ändra_bedömningen: [], källor: [source] } };

describe("survey package", () => {
  it("exports only the existing first 25, without changing model order or input", () => {
    const ids = pool.map((p) => p.id);
    const rows = surveyPackage(pool, DEFAULT_SETTINGS, "en", {});
    expect(rows).toHaveLength(25);
    expect(rows.map((r) => r.plant.id)).toEqual(ids.slice(0, 25));
    expect(rows.map((r) => r.rank)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(pool.map((p) => p.id)).toEqual(ids);
    expect(rows[0]?.concentration).toBeCloseTo(neededFlow(plant, 1) / plant.q50, 12);
    expect(rows[0]?.plant.p2).toBe(plant.p2);
  });
  it("uses the actual filtered pool and handles small and empty selections", () => {
    const small = pool.slice(0, 2);
    expect(surveyPackage(small, DEFAULT_SETTINGS, "sv", {})).toHaveLength(2);
    const filtered = ranked(activePlants(data.plants, false), { ...DEFAULT_SETTINGS, country: "SE" });
    expect(surveyPackage(filtered, DEFAULT_SETTINGS, "sv", {}).map((r) => r.plant.id)).toEqual(filtered.slice(0, 25).map((p) => p.id));
    expect(surveyPackage([], DEFAULT_SETTINGS, "sv", {})).toEqual([]);
    expect(surveyPackage([{ ...plant, q50: 0 }], DEFAULT_SETTINGS, "sv", {})[0]?.concentration).toBeNull();
  });
  it("accepts both current tiers, but not other plants, languages, models or settings", () => {
    expect(packageAnalysis(plant.id, DEFAULT_SETTINGS, "en", [run])).toEqual(run);
    const deep = { ...run, tier: "deep" as const, model: ANALYSIS_MODELS.deep.id, cacheKey: analysisCacheKey(plant.id, DEFAULT_SETTINGS, "deep", "en") };
    expect(packageAnalysis(plant.id, DEFAULT_SETTINGS, "en", [deep])).toEqual(deep);
    for (const changed of [{ ...run, plantId: "other" }, { ...run, language: "sv" as const }, { ...run, model: "old" }, { ...run, cacheKey: "old" }]) {
      expect(packageAnalysis(plant.id, DEFAULT_SETTINGS, "en", [changed])).toBeUndefined();
    }
    expect(packageAnalysis(plant.id, { ...DEFAULT_SETTINGS, iceFreePct: 20 }, "en", [run])).toBeUndefined();
  });
  it("uses deterministic status and retains the source-backed blocking flag", () => {
    const rows = surveyPackage([plant], DEFAULT_SETTINGS, "en", { [plant.id]: [run] });
    expect(rows[0]?.status).toEqual({ status: "Avstå", reasons: [{ text: run.result.röda_flaggor[0]?.text, source }] });
    expect(rows[0]?.analysis?.result.källor).toEqual([source]);
    expect(surveyPackage([plant], DEFAULT_SETTINGS, "sv", { [plant.id]: [run] })[0]?.status.status).toBe("Ej granskad");
  });
  it("escapes commas, quotes and newlines, retains URLs, and protects spreadsheet text", () => {
    const changed = { ...plant, n: 'Name, "quoted"\nsecond line', nm: '=HYPERLINK("unsafe")' };
    const rows = surveyPackage([changed], DEFAULT_SETTINGS, "en", { [plant.id]: [run] });
    const csv = surveyPackageCsv(rows, "en", "2026-12-12");
    expect(csv).toContain('"Name, ""quoted""\nsecond line"');
    expect(csv).toContain('"\'=HYPERLINK(""unsafe"")"');
    expect(csv).toContain(source.url);
    expect(csv).toContain('"Do not proceed"');
    expect(csv).toContain('blocking: Permit revoked, ""confirmed""\nCheck access');
    expect(csv).toContain(`"${plant.p2}"`);
    expect(csv).toContain('"2026-12-12"');
  });
  it("marks missing reviews explicitly and translates descriptive names without changing proper names", () => {
    const descriptive = { ...plant, n: "Tyskt småverk, 5 kW" };
    const rows = surveyPackage([descriptive], DEFAULT_SETTINGS, "en", {});
    const english = surveyPackageCsv(rows, "en", "2026-12-12");
    expect(english).toContain('"German small hydropower plant, 5 kW"');
    expect(english).toContain('"Not reviewed"');
    expect(english).toContain('"No current review for this dossier"');
    expect(surveyPackageCsv(rows, "sv", "2026-12-12")).toContain('"Tyskt småverk, 5 kW"');
  });
});