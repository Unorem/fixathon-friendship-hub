import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { RATING_VERSION, ratingSnapshotSchema } from "./rating";
import { getScreening } from "./data.server";

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Lovable Cloud är inte tillgänglig.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
export async function ratingSnapshot() {
  const client = publicClient();
  const { data, error } = await client.rpc("hydro_rating_snapshot", {
    p_version: RATING_VERSION,
  });
  if (error) throw new Error("De gemensamma AI-betygen kunde inte hämtas.");
  const object = typeof data === "object" && data !== null && !Array.isArray(data) ? data : {};
  const failures = await client.from("hydro_rating_items")
    .select("plant_id,explanation")
    .eq("version", RATING_VERSION)
    .eq("state", "failed");
  if (failures.error) throw new Error("Misslyckade bedömningar kunde inte hämtas.");
  return ratingSnapshotSchema.parse({
    ...object,
    failures: (failures.data ?? []).map((item) => ({
      id: item.plant_id,
      name: getScreening().byId.get(item.plant_id)?.n ?? item.plant_id,
      reason: item.explanation ?? "Bedömningen misslyckades.",
    })),
    configured: Boolean(process.env["HYDRO_RATING_PASSWORD"]),
  });
}
export async function ratingDetail(id: string) {
  const { data, error } = await publicClient()
    .from("hydro_rating_items")
    .select("ai_score,explanation,sources,searches,completed_at,state")
    .eq("version", RATING_VERSION)
    .eq("plant_id", id)
    .maybeSingle();
  if (error) throw new Error("AI-underlaget kunde inte hämtas.");
  return data;
}
