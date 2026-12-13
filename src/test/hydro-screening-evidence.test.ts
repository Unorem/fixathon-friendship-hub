import { describe, expect, it } from "vitest";
import dataRaw from "@/data/plants.json?raw";
import { payloadSchema } from "@/lib/hydro/types";
import { klass, ranked, modelExcluded, needsLocalCheck } from "@/lib/hydro/model";
import { referenceEvidence, rectangularSensitivity, LOCAL_CHECK_REASON } from "@/lib/hydro/screening-evidence";
import { computeStatus } from "@/lib/hydro/status";
import { surveyPackage, surveyPackageCsv } from "@/lib/hydro/survey-package";
import { DEFAULT_SETTINGS } from "@/components/hydro/settings";
import { surveyComparison } from "@/lib/hydro/survey-planner";
import { ANALYSIS_VERSION, runSchema } from "@/lib/hydro/analysis";

const plants = payloadSchema.parse(JSON.parse(dataRaw)).plants;
const reference = plants.find((p) => p.id === "H2031");
if (!reference) throw new Error("Missing Svartafors regression fixture");

describe("Svartafors-led local evidence screening", () => {
  it("returns the documented test without upgrading its unchanged baseline probabilities", () => {
    expect(referenceEvidence(reference)?.sources[0]?.date).toBe("2023-05-12");
    expect(klass(reference, 2)).toBe("check");
    expect(reference.p2).toBe(0);
    expect(reference.p5).toBe(0.005);
    expect(reference.ws).toBe("model");
    expect(computeStatus(klass(reference, 2), undefined)).toEqual({ status: "Kontrollera först", reasons: [{ text: LOCAL_CHECK_REASON }] });
  });
  it("applies the same local-data rule to every low-probability plant, not only the reference", () => {
    const checks = plants.filter((p) => p.t !== "HPHS" && p.p5 < 0.05);
    expect(checks.length).toBeGreaterThan(100);
    expect(checks.every((p) => needsLocalCheck(p) && klass(p, 2) === "check")).toBe(true);
    expect(klass({ ...reference, p5: 0.05 }, 2)).toBe("uncertain");
    expect(klass({ ...reference, t: "HPHS" }, 2)).toBe("unsuitable");
  });
  it("never attaches reference evidence to another identity or different location", () => {
    expect(referenceEvidence({ ...reference, id: "H326" })).toBeUndefined();
    expect(referenceEvidence({ ...reference, c: "NO" })).toBeUndefined();
    expect(referenceEvidence({ ...reference, lon: 17 })).toBeUndefined();
  });
  it("preserves the old numeric pool and order, excluding checks from planner sums", () => {
    const expected = plants.filter((p) => !modelExcluded(p) && p.p2 * p.ep * p.dq > 0);
    const current = ranked(plants, { ...DEFAULT_SETTINGS, ice: false });
    expect(new Set(current.map((p) => p.id))).toEqual(new Set(expected.map((p) => p.id)));
    expect(current.some((p) => p.id === reference.id)).toBe(false);
    const withTest = plants.map((p) => ({ ...p, documentedTest: true }));
    expect(ranked(withTest, DEFAULT_SETTINGS).map((p) => p.id)).toEqual(ranked(plants, DEFAULT_SETTINGS).map((p) => p.id));
    const pool = ranked(plants, DEFAULT_SETTINGS);
    expect(surveyComparison(pool)[25]?.model).toBeCloseTo(pool.slice(0, 25).reduce((s, p) => s + p.p2, 0));
  });
  it("exports the check status and reference URLs, not a fabricated pass", () => {
    const csv = surveyPackageCsv(surveyPackage([reference], DEFAULT_SETTINGS, "en", {}), "en", "2026-12-13");
    expect(csv).toContain('"Complete local evidence"');
    expect(csv).toContain('"Check first"');
    expect(csv).toContain(referenceEvidence(reference)?.sources[0]?.url);
    expect(csv).toContain('"0"');
  });
  it("keeps hypothetical Q/A separate and refuses missing or invalid dimensions", () => {
    expect(rectangularSensitivity(12.69, 36, 5)?.hypotheticalMeanVelocityMs).toBeCloseTo(0.0705);
    expect(rectangularSensitivity(12.69, 36, 0)).toBeNull();
    expect(rectangularSensitivity(12.69, Number.NaN, 5)).toBeNull();
    expect(referenceEvidence(reference)?.imagery.year).toBe(2023);
  });
  it("does not reuse the previous interpretation schema as a current review", () => {
    expect(ANALYSIS_VERSION).not.toBe("source-flags-v2");
    expect(runSchema.safeParse({ schemaVersion: "source-flags-v2" }).success).toBe(false);
  });
});