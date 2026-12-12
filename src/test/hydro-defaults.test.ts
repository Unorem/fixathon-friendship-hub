import { describe, expect, it } from "vitest";
import { agentToolPolicy } from "@/lib/hydro/agent-tool-policy";
import { DEFAULT_SETTINGS, fixedSettings, rankSettings } from "@/components/hydro/settings";

describe("requested analysis and map defaults", () => {
  it("requires web search, and no local tool instead, on the first plant step", () => {
    expect(agentToolPolicy("plant", 0, 0, 6, 8)).toEqual({
      webOnly: true,
      searchAllowed: true,
      choice: "required",
    });
  });
  it("keeps the search budget and final-answer limit after the first step", () => {
    expect(agentToolPolicy("plant", 5, 8, 6, 8)).toEqual({
      webOnly: false,
      searchAllowed: false,
      choice: "none",
    });
    expect(agentToolPolicy("shortlist", 0, 0, 6, 8)).toEqual({
      webOnly: false,
      searchAllowed: false,
      choice: "auto",
    });
  });
  it("uses ×2 even when restored settings or incoming values request ×5", () => {
    expect(DEFAULT_SETTINGS.k).toBe(2);
    expect(fixedSettings({ ...DEFAULT_SETTINGS, k: 5 }).k).toBe(2);
    expect(rankSettings({ ...DEFAULT_SETTINGS, k: 5 }).k).toBe(2);
    expect(fixedSettings({ ...DEFAULT_SETTINGS, k: 5, country: "SE", ice: false })).toEqual({ ...DEFAULT_SETTINGS, country: "SE", ice: false });
  });
  it("opens with the street map selected", () => {
    expect(DEFAULT_SETTINGS.tiles).toBe(true);
  });
  it("shows grey excluded plants by default", () => {
    expect(DEFAULT_SETTINGS.unsuit).toBe(true);
  });
});
