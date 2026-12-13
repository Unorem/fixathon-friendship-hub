import { z } from "zod";
import type { Plant } from "./types";

export const measurementSchema = z.object({
  plant_id: z.string().min(1).max(120),
  measured_on: z.iso.date(),
  reference: z.string().trim().min(1).max(1000),
  depth_m: z.number().min(0).max(1000),
  velocity_ms: z.number().min(0).max(100),
  velocity_share_pct: z.number().min(0).max(100),
  zone_width_m: z.number().positive().max(100000),
  zone_length_m: z.number().positive().max(100000),
  low_water_confirmed: z.boolean(),
  duration_confirmed: z.boolean(),
});
export type FieldMeasurement = z.infer<typeof measurementSchema>;
export function measurementDateAllowed(measuredOn: string, today: string): boolean {
  return z.iso.date().safeParse(measuredOn).success && measuredOn <= today;
}
export const fieldOutcomeLabels = {
  pass: "Fältkriterier uppfyllda",
  fail: "Fältkriterier inte uppfyllda",
  unknown: "Otillräckligt underlag",
};

/** Same physical rule as FieldPlanContent; never a suitability or review decision. */
export function fieldOutcome(m: FieldMeasurement): keyof typeof fieldOutcomeLabels {
  if (!m.low_water_confirmed || !m.duration_confirmed) return "unknown";
  const short = Math.min(m.zone_width_m, m.zone_length_m);
  const long = Math.max(m.zone_width_m, m.zone_length_m);
  return short >= 10 && long >= 20 && m.depth_m >= 5 && m.velocity_ms > 1.3 && m.velocity_share_pct >= 50 ? "pass" : "fail";
}

/** Matched observed sites only, in the existing model order; no extrapolation or reranking. */
export function fieldComparison(pool: ReadonlyArray<Pick<Plant, "id" | "n" | "p2">>, measurements: ReadonlyArray<FieldMeasurement>) {
  const byId = new Map(measurements.map((m) => [m.plant_id, m]));
  const rows = pool.flatMap((plant) => {
    const measurement = byId.get(plant.id);
    return measurement ? [{ plant, measurement, outcome: fieldOutcome(measurement) }] : [];
  });
  const assessed = rows.filter((row) => row.outcome !== "unknown");
  return {
    rows,
    assessed: assessed.length,
    unknown: rows.length - assessed.length,
    observed: assessed.filter((row) => row.outcome === "pass").length,
    expected: assessed.reduce((sum, row) => sum + row.plant.p2, 0),
  };
}
