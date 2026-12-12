import { describe, expect, it } from "vitest";
import data from "@/data/plants.json?raw";
import { payloadSchema } from "@/lib/hydro/types";
import { neededFlow } from "@/lib/hydro/model";
import { concentrationGeometry } from "@/components/hydro/ConcentrationChart";

const source = payloadSchema.parse(JSON.parse(data)).plants[0];
if (!source) throw new Error("Missing test plant");
const plant = { ...source, w: 80, wmax: 22, qreq: 9.9, q50: 220, cr10: 2.8, cr90: 4.9 };
describe("display-only concentration chart", () => {
  it("uses the model unit-flow requirement for an 80 m river and 22 m channel", () => {
    const chart = concentrationGeometry(plant);
    expect(chart?.median).toBeCloseTo(3.6);
    expect(chart?.median).toBe(neededFlow(plant, 1) / plant.q50);
    expect(chart?.x).toBeCloseTo(176.32);
    expect(chart?.low).toBeCloseTo(125.76);
    expect(chart?.high).toBeCloseTo(258.48);
    expect(chart?.aboveFive).toBe(false);
    expect(chart?.outsideAxis).toBe(false);
  });
  it("marks more than ×5 without changing model data", () => {
    const high = { ...plant, q50: 120 };
    expect(concentrationGeometry(high)?.median).toBeCloseTo(6.6);
    expect(concentrationGeometry(high)?.aboveFive).toBe(true);
    expect(concentrationGeometry(high)?.x).toBe(328);
    expect(concentrationGeometry(plant)?.median).toBeCloseTo(3.6);
  });
  it("does not turn missing flow into an infinite or zero concentration marker", () => {
    expect(concentrationGeometry({ ...plant, q50: 0 })).toBeNull();
  });
  it("keeps off-axis whiskers on the linear ×1–×6 axis", () => {
    expect(concentrationGeometry({ ...plant, cr10: 0.2, cr90: 20 })).toMatchObject({ low: 12, high: 328 });
  });
});
