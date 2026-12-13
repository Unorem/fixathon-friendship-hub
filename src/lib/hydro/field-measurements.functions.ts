import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { measurementDateAllowed, measurementSchema } from "./field-measurements";

export const readFieldMeasurements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ plantIds: z.array(z.string().min(1).max(120)).max(100) }).parse(input))
  .handler(async ({ data, context }) => {
    if (!data.plantIds.length) return [];
    const { data: rows, error } = await context.supabase.from("hydro_field_measurements")
      .select("plant_id, measured_on, reference, depth_m, velocity_ms, velocity_share_pct, zone_width_m, zone_length_m, low_water_confirmed, duration_confirmed")
      .eq("user_id", context.userId).in("plant_id", data.plantIds);
    if (error) throw new Error("Field results could not be loaded");
    return z.array(measurementSchema).parse(rows);
  });

export const saveFieldMeasurement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => measurementSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { getScreening } = await import("./data.server");
    if (!getScreening().byId.has(data.plant_id)) throw new Error("Unknown plant");
    if (!measurementDateAllowed(data.measured_on, new Date().toISOString().slice(0, 10))) throw new Error("Measurement date is in the future");
    const { error } = await context.supabase.from("hydro_field_measurements")
      .upsert({ ...data, user_id: context.userId, updated_at: new Date().toISOString() }, { onConflict: "user_id,plant_id" });
    if (error) throw new Error("Field result could not be saved");
    return data;
  });
