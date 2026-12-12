import { describe, expect, it } from "vitest";

import { DECISIONS, enforceSources, type Analysis } from "@/lib/hydro/analysis";

const base: Analysis = {
  beslut: "Avvakta",
  säkerhet: "låg",
  motivering: "m",
  sammanfattning: "s",
  röda_flaggor: [
    { text: "med källa", typ: "webbkälla", källa_id: "1" },
    { text: "utan källa", typ: "webbkälla", källa_id: "9" },
    { text: "ur dossier", typ: "dossier", källa_id: null },
  ],
  möjligheter: [{ text: "trasig länk", typ: "webbkälla", källa_id: "2" }],
  saknas_i_datan: [],
  kontrollista_före_fältbesök: [],
  vad_skulle_ändra_bedömningen: [],
  källor: [
    {
      id: "1",
      titel: "t",
      utgivare: "u",
      url: "https://example.org/a",
      publiceringsdatum: "2026-01-01",
      hämtad: "2026-12-12",
      stöd: "x",
    },
    {
      id: "2",
      titel: "t",
      utgivare: "u",
      url: "not a url",
      publiceringsdatum: null,
      hämtad: "2026-12-12",
      stöd: "x",
    },
  ],
};

describe("source rule of the wider analysis", () => {
  it("keeps a web-source finding only when it cites a source with a web address", () => {
    const out = enforceSources(base, 3);
    expect(out.källor.map((k) => k.id)).toEqual(["1"]);
    expect(out.röda_flaggor.map((x) => x.typ)).toEqual(["webbkälla", "AI-slutsats", "dossier"]);
    expect(out.möjligheter[0]?.typ).toBe("AI-slutsats");
  });

  it("shows no sources and no web-source findings when no search ran", () => {
    const out = enforceSources(base, 0);
    expect(out.källor).toEqual([]);
    expect([...out.röda_flaggor, ...out.möjligheter].some((x) => x.typ === "webbkälla")).toBe(
      false,
    );
  });

  it("never offers 'lämplig' as a decision", () => {
    expect(DECISIONS.some((d) => d.toLowerCase().includes("lämplig"))).toBe(false);
  });
});
