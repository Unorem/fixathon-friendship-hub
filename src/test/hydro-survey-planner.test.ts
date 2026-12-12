import { describe, expect, it } from "vitest";
import raw from "@/data/plants.json?raw";
import { activePlants, ranked } from "@/lib/hydro/model";
import { payloadSchema } from "@/lib/hydro/types";
import { DEFAULT_SETTINGS } from "@/components/hydro/settings";
import { surveyComparison, surveyCosts } from "@/lib/hydro/survey-planner";

const data = payloadSchema.parse(JSON.parse(raw));

describe("survey planner", () => {
  it("sums the existing model order rather than reordering by p2", () => {
    const pool = [{ p2: 0.2, q50: 10 }, { p2: 0.8, q50: 30 }, { p2: 0.5, q50: 20 }];
    const points = surveyComparison(pool);
    expect(points[0]).toEqual({ n: 0, model: 0, rivers: 0, random: 0 });
    expect(points[1]).toEqual({ n: 1, model: 0.2, rivers: 0.8, random: 0.5 });
    expect(points[2]).toEqual({ n: 2, model: 1, rivers: 1.3, random: 1 });
    expect(points[3]).toEqual({ n: 3, model: 1.5, rivers: 1.5, random: 1.5 });
    expect(pool.map((p) => p.q50)).toEqual([10, 30, 20]);
  });
  it("matches independent top-25 sums on the real active pool", () => {
    const pool = ranked(activePlants(data.plants, DEFAULT_SETTINGS.mastr), DEFAULT_SETTINGS);
    const point = surveyComparison(pool)[25];
    const modelSum = pool.slice(0, 25).reduce((sum, p) => sum + p.p2, 0);
    const riverSum = pool.toSorted((a, b) => b.q50 - a.q50).slice(0, 25).reduce((sum, p) => sum + p.p2, 0);
    expect(point?.model).toBeCloseTo(modelSum, 10);
    expect(point?.rivers).toBeCloseTo(riverSum, 10);
    expect(point?.random).toBeCloseTo(25 * pool.reduce((sum, p) => sum + p.p2, 0) / pool.length, 10);
    expect(point ? surveyCosts(point).total : null).toBe(625_000);
  });
  it("uses the filtered candidate pool for every baseline", () => {
    const pool = ranked(activePlants(data.plants, false), { ...DEFAULT_SETTINGS, country: "SE" });
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((p) => p.c === "SE" && p.src !== "MASTR")).toBe(true);
    const point = surveyComparison(pool)[1];
    expect(point?.random).toBeCloseTo(pool.reduce((sum, p) => sum + p.p2, 0) / pool.length, 10);
    expect(point?.rivers).toBe(pool.toSorted((a, b) => b.q50 - a.q50)[0]?.p2);
  });
  it("stops at the actual number available, or 100", () => {
    expect(surveyComparison([{ p2: 0.5, q50: 1 }])).toHaveLength(2);
    expect(surveyComparison(Array.from({ length: 120 }, () => ({ p2: 0.5, q50: 1 })))).toHaveLength(101);
    expect(surveyComparison([])).toEqual([{ n: 0, model: 0, rivers: 0, random: 0 }]);
  });
  it("uses fixed costs and never divides by zero", () => {
    expect(surveyCosts({ n: 25, model: 10, rivers: 5, random: 1 })).toEqual({ total: 625_000, model: 62_500, rivers: 125_000 });
    expect(surveyCosts({ n: 2, model: 0, rivers: 0, random: 0 })).toEqual({ total: 50_000, model: null, rivers: null });
    expect(surveyCosts({ n: 0, model: 0, rivers: 0, random: 0 })).toEqual({ total: 0, model: null, rivers: null });
  });
});
