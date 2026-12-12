import { describe, expect, it } from "vitest";

import { iceFactor, klass, neededFlow, pk, ranked, score } from "@/lib/hydro/model";
import { DEFAULT_SETTINGS, fixedSettings } from "@/components/hydro/settings";
import type { Plant } from "@/lib/hydro/types";

function plant(over: Partial<Plant>): Plant {
  return {
    id: "T1",
    n: "Test",
    c: "SE",
    lat: 60,
    lon: 15,
    t: "HROR",
    mw: 10,
    q50: 200,
    q10: 100,
    q90: 300,
    q95: 80,
    pf: 1,
    w: 30,
    ws: "sword",
    cr: 1,
    cr10: 0.5,
    cr90: 2,
    p1: 0.2,
    p2: 0.6,
    p3: 0.8,
    p5: 0.9,
    wmax: 20,
    e: 0.5,
    ep: 0.8,
    dq: 0.5,
    nm: "",
    rg: 0,
    cf: null,
    sl: null,
    slok: null,
    fm: 0,
    fr: null,
    sd: 100,
    sr: 1,
    qreq: 10,
    ip: [0, 0, 1],
    isrc: "s",
    hd: null,
    qt: null,
    qr: null,
    qc: "okänd",
    src: "JRC",
    ...over,
  };
}

const base = { k: 2 as const, ice: true, iceFreePct: 60, country: "" };

describe("screening rules", () => {
  it("keeps the previous ×2 order after normalizing a saved ×5 setting", () => {
    const plants = [plant({ id: "A", ep: 0.1 }), plant({ id: "B", ep: 0.9 }), plant({ id: "C", p5: 0 })];
    const previous = ranked(plants, { ...DEFAULT_SETTINGS, k: 2 }).map((p) => p.id);
    expect(previous).toEqual(["B", "A"]);
    expect(ranked(plants, fixedSettings({ ...DEFAULT_SETTINGS, k: 5 })).map((p) => p.id)).toEqual(previous);
  });
  it("reads the probability of the chosen scenario", () => {
    const p = plant({});
    expect([pk(p, 1), pk(p, 2), pk(p, 3), pk(p, 5)]).toEqual([0.2, 0.6, 0.8, 0.9]);
  });

  it("calls a plant a priority candidate from 50 % and a candidate below", () => {
    expect(klass(plant({ p2: 0.5 }), 2)).toBe("promising");
    expect(klass(plant({ p2: 0.49 }), 2)).toBe("uncertain");
  });

  it("rules a plant out only if it fails even at 5x concentration, or is pumped storage", () => {
    expect(klass(plant({ p5: 0.04 }), 2)).toBe("unsuitable");
    expect(klass(plant({ p5: 0.05, p2: 0.01 }), 2)).toBe("uncertain");
    expect(klass(plant({ t: "HPHS" }), 2)).toBe("unsuitable");
  });

  it("scales the ranking by ice class and the ice-free share", () => {
    expect(iceFactor(plant({ ip: [0, 0, 1] }), base)).toBeCloseTo(0.6);
    expect(iceFactor(plant({ ip: [0, 1, 0] }), base)).toBeCloseTo(0.8);
    expect(iceFactor(plant({ ip: [1, 0, 0] }), base)).toBe(1);
    expect(iceFactor(plant({}), { ...base, ice: false })).toBe(1);
  });

  it("scores probability x energy x data quality x ice factor", () => {
    expect(score(plant({}), base)).toBeCloseTo(0.6 * 0.8 * 0.5 * 0.6);
    expect(score(plant({ p5: 0.01 }), base)).toBe(0);
  });

  it("ranks best first and leaves out excluded plants and other countries", () => {
    const list = [
      plant({ id: "A", ep: 0.1 }),
      plant({ id: "B", ep: 0.9 }),
      plant({ id: "C", p5: 0 }),
      plant({ id: "D", c: "NO", ep: 2 }),
    ];
    expect(ranked(list, base).map((p) => p.id)).toEqual(["D", "B", "A"]);
    expect(ranked(list, { ...base, country: "SE" }).map((p) => p.id)).toEqual(["B", "A"]);
  });

  it("keeps model order and exclusion unchanged when plants carry AI analyses", () => {
    const plants = [
      plant({ id: "A", ep: 0.1 }),
      plant({ id: "B", ep: 0.9 }),
      plant({ id: "X", p5: 0.01, ep: 100 }),
    ];
    const reviewed = plants.map((p) => ({
      ...p,
      analysis: { röda_flaggor: p.id === "B" ? [{ text: "Hinder" }] : [] },
    }));
    expect(ranked(plants, base).map((p) => p.id)).toEqual(["B", "A"]);
    expect(ranked(reviewed, base).map((p) => p.id)).toEqual(["B", "A"]);
    expect(reviewed.map((p) => p.id)).toEqual(["A", "B", "X"]);
  });

  it("needs less river flow the more the channel concentrates it", () => {
    expect(neededFlow(plant({}), 1)).toBe(300);
    expect(neededFlow(plant({}), 5)).toBe(60);
  });
});
