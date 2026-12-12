import { describe, expect, it } from "vitest";
import { DEFAULT_SURVEY_COST, MIN_SURVEY_COST, knownSiteIds, surveyCost } from "@/lib/hydro/side-panel-inputs";

describe("side-panel inputs", () => {
  it("never computes negative investigation costs or costs below the input minimum", () => {
    expect(surveyCost(-1000)).toBe(MIN_SURVEY_COST);
    expect(surveyCost(500)).toBe(MIN_SURVEY_COST);
    expect(surveyCost(30000)).toBe(30000);
    expect(surveyCost(0)).toBe(DEFAULT_SURVEY_COST);
    expect(surveyCost(Number.NaN)).toBe(DEFAULT_SURVEY_COST);
  });
  it("counts each known location once regardless of repeated separators or IDs", () => {
    expect(knownSiteIds("H470,H470,ZZZ; H470\nZZZ")).toEqual(["H470", "ZZZ"]);
    expect(knownSiteIds(" ,,; \n")).toEqual([]);
    expect(knownSiteIds("H470;H326")).toEqual(["H470", "H326"]);
  });
});