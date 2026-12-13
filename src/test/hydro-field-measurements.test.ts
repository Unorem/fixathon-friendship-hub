import { describe, expect, it } from "vitest";
import { fieldComparison, fieldOutcome, measurementDateAllowed, measurementSchema, type FieldMeasurement } from "@/lib/hydro/field-measurements";

const measurement: FieldMeasurement = { plant_id: "a", measured_on: "2026-12-12", reference: "Field report", depth_m: 5, velocity_ms: 1.31, velocity_share_pct: 50, zone_width_m: 10, zone_length_m: 20, low_water_confirmed: true, duration_confirmed: true };
describe("separate field comparison", () => {
  it("accepts past and current survey dates, but rejects future or invalid dates", () => {
    expect(measurementDateAllowed("2026-12-11", "2026-12-12")).toBe(true);
    expect(measurementDateAllowed("2026-12-12", "2026-12-12")).toBe(true);
    expect(measurementDateAllowed("2026-12-13", "2026-12-12")).toBe(false);
    expect(measurementDateAllowed("2026-02-30", "2026-12-12")).toBe(false);
  });
  it("requires depth at least 5 m, velocity strictly above 1.3 and at least 50% duration", () => {
    expect(fieldOutcome(measurement)).toBe("pass");
    expect(fieldOutcome({ ...measurement, depth_m: 4.99 })).toBe("fail");
    expect(fieldOutcome({ ...measurement, velocity_ms: 1.3 })).toBe("fail");
    expect(fieldOutcome({ ...measurement, velocity_share_pct: 49.99 })).toBe("fail");
  });
  it("requires a connected 10 by 20 m zone in either orientation", () => {
    expect(fieldOutcome({ ...measurement, zone_width_m: 20, zone_length_m: 10 })).toBe("pass");
    expect(fieldOutcome({ ...measurement, zone_width_m: 9.99 })).toBe("fail");
    expect(fieldOutcome({ ...measurement, zone_length_m: 19.99 })).toBe("fail");
  });
  it("never treats a spot measurement without low-water/duration confirmation as a verified outcome", () => {
    expect(fieldOutcome({ ...measurement, low_water_confirmed: false })).toBe("unknown");
    expect(fieldOutcome({ ...measurement, duration_confirmed: false })).toBe("unknown");
  });
  it("compares the exact assessed subset and leaves the model pool unchanged", () => {
    const pool = [{ id: "b", n: "B", p2: 0.7 }, { id: "a", n: "A", p2: 0.2 }, { id: "c", n: "C", p2: 0.9 }];
    const original = structuredClone(pool);
    const result = fieldComparison(pool, [measurement, { ...measurement, plant_id: "b", depth_m: 4 }, { ...measurement, plant_id: "c", duration_confirmed: false }, { ...measurement, plant_id: "outside" }]);
    expect(result.rows.map((row) => row.plant.id)).toEqual(["b", "a", "c"]);
    expect(result.assessed).toBe(2); expect(result.observed).toBe(1); expect(result.expected).toBeCloseTo(0.9); expect(result.unknown).toBe(1);
    expect(pool).toEqual(original);
    expect(fieldComparison([], [measurement])).toEqual({ rows: [], assessed: 0, unknown: 0, observed: 0, expected: 0 });
  });
  it("rejects invalid, missing, nonfinite measurements and strips supplied ownership", () => {
    expect(measurementSchema.safeParse({ ...measurement, depth_m: -1 }).success).toBe(false);
    expect(measurementSchema.safeParse({ ...measurement, velocity_ms: NaN }).success).toBe(false);
    expect(measurementSchema.safeParse({ ...measurement, velocity_share_pct: 101 }).success).toBe(false);
    expect(measurementSchema.safeParse({ ...measurement, reference: " " }).success).toBe(false);
    expect(measurementSchema.safeParse({ ...measurement, measured_on: "2026-02-30" }).success).toBe(false);
    expect(measurementSchema.parse({ ...measurement, user_id: "other" })).toEqual(measurement);
  });
});
