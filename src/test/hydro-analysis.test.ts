import { describe, expect, it } from "vitest";

import { analysisSchema, enforceSources, type Analysis } from "@/lib/hydro/analysis";

const base: Analysis = {
  säkerhet: "låg",
  motivering: "m",
  sammanfattning: "s",
  röda_flaggor: [
    { allvar: "stoppande", text: "med källa", typ: "webbkälla", källa_id: "1" },
    { allvar: "stoppande", text: "utan källa", typ: "webbkälla", källa_id: "9" },
    { allvar: "försiktighet", text: "ur dossier", typ: "dossier", källa_id: null },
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
    const out = enforceSources(base, 3, new Set(["https://example.org/a"]));
    expect(out.källor.map((k) => k.id)).toEqual(["1"]);
    expect(out.röda_flaggor.map((x) => x.typ)).toEqual(["webbkälla", "AI-slutsats", "dossier"]);
    expect(out.möjligheter[0]?.typ).toBe("AI-slutsats");
  });

  it("shows no sources and no web-source findings when no search ran", () => {
    const out = enforceSources(base, 0, new Set(["https://example.org/a"]));
    expect(out.källor).toEqual([]);
    expect([...out.röda_flaggor, ...out.möjligheter].some((x) => x.typ === "webbkälla")).toBe(
      false,
    );
  });

  it("requires flag severity and rejects the old flag format", () => {
    expect(analysisSchema.safeParse(base).success).toBe(true);
    expect(analysisSchema.safeParse({ ...base, röda_flaggor: [{ text: "x", typ: "webbkälla", källa_id: "1" }] }).success).toBe(false);
  });
  it("removes plausible URLs that were not retrieved in this run", () => {
    const out = enforceSources(base, 3, new Set());
    expect(out.källor).toEqual([]);
    expect(out.röda_flaggor[0]?.typ).toBe("AI-slutsats");
    expect(out.röda_flaggor[0]?.allvar).toBe("stoppande");
  });
});
