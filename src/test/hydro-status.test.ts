import { describe, expect, it } from "vitest";
import { computeStatus } from "@/lib/hydro/status";
import { type Analysis, type RedFlag } from "@/lib/hydro/analysis";

const source = { id: "1", titel: "Beslut", utgivare: "Myndigheten", url: "https://example.org/permit", publiceringsdatum: "2026-01-01", hämtad: "2026-12-12", stöd: "Tillstånd återkallat" };
const base: Analysis = { säkerhet: "låg", motivering: "Ingen status från AI", sammanfattning: "Sammanfattning", röda_flaggor: [], möjligheter: [], saknas_i_datan: [], kontrollista_före_fältbesök: [], vad_skulle_ändra_bedömningen: [], källor: [source] };
const flag: RedFlag = { text: "Tillstånd återkallat", allvar: "stoppande", typ: "webbkälla", källa_id: "1" };

describe("deterministic survey status", () => {
  it("1: excluded model class always gives Avstå, even without review flags", () => {
    expect(computeStatus("unsuitable", base)).toEqual({ status: "Avstå", reasons: [{ text: "Modellen sorterar bort verket" }] });
    expect(computeStatus("unsuitable", undefined).status).toBe("Avstå");
  });
  it("2: a missing analysis never gives a positive review status", () => {
    expect(computeStatus("promising", undefined)).toEqual({ status: "Ej granskad", reasons: [] });
    expect(computeStatus("uncertain", undefined).status).toBe("Ej granskad");
  });
  it("3: a blocking web flag with a matching source gives Avstå and retains the source", () => {
    expect(computeStatus("promising", { ...base, röda_flaggor: [flag] })).toEqual({ status: "Avstå", reasons: [{ text: flag.text, source }] });
  });
  it("4: blocking without a valid web source is only caution", () => {
    for (const changed of [{ ...flag, källa_id: null }, { ...flag, källa_id: "missing" }, { ...flag, typ: "AI-slutsats" as const }, { ...flag, typ: "dossier" as const }]) {
      expect(computeStatus("promising", { ...base, röda_flaggor: [changed] }).status).toBe("Kontrollera först");
    }
    expect(computeStatus("promising", { ...base, röda_flaggor: [flag], källor: [{ ...source, url: "javascript:alert(1)" }] }).status).toBe("Kontrollera först");
  });
  it("5: a caution flag gives Kontrollera först", () => {
    expect(computeStatus("promising", { ...base, röda_flaggor: [{ ...flag, allvar: "försiktighet" }] }).status).toBe("Kontrollera först");
  });
  it("6: a reviewed priority candidate with no concerns gives Undersök först", () => {
    expect(computeStatus("promising", base).status).toBe("Undersök först");
  });
  it("7: a reviewed plain candidate with no concerns gives Undersök därefter", () => {
    expect(computeStatus("uncertain", base).status).toBe("Undersök därefter");
  });
  it("informational flags and AI prose do not override status", () => {
    expect(computeStatus("uncertain", { ...base, motivering: "Avstå", röda_flaggor: [{ ...flag, allvar: "info" }] }).status).toBe("Undersök därefter");
  });
  it("keeps incomplete local evidence unresolved but honours a sourced blocking obstacle", () => {
    expect(computeStatus("check", base).status).toBe("Kontrollera först");
    expect(computeStatus("check", { ...base, röda_flaggor: [flag] })).toEqual({ status: "Avstå", reasons: [{ text: flag.text, source }] });
    expect(computeStatus("check", { ...base, röda_flaggor: [{ ...flag, källa_id: null }] }).status).toBe("Kontrollera först");
  });
});
