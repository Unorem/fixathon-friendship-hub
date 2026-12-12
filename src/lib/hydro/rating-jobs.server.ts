import type { RatingEvent } from "./rating";
import { RATING_VERSION } from "./rating";
import { getScreening } from "./data.server";
import { ratingPool } from "./model";
import { ratingFailure, researchRating } from "./rating-engine.server";

/** Caller authentication happens in the route, before this privileged helper is imported. */
export async function processRatingBatch(
  action: "start" | "continue" | "resume",
  send: (event: RatingEvent) => void,
  limit?: number,
) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  if (action === "start") {
    const job = await db
      .from("hydro_rating_jobs")
      .upsert({ version: RATING_VERSION, is_public: true }, { onConflict: "version", ignoreDuplicates: true });
    if (job.error) throw new Error("Kön kunde inte skapas.");
    const pool = ratingPool(getScreening().payload.plants, limit);
    // The queue is exactly the model's top X: unstarted items beyond it are dropped, finished ones kept.
    const trimmed = await db
      .from("hydro_rating_items")
      .delete()
      .eq("version", RATING_VERSION)
      .eq("state", "pending")
      .gte("position", pool.length);
    if (trimmed.error) throw new Error("Kön kunde inte begränsas till toppkandidaterna.");
    for (let offset = 0; offset < pool.length; offset += 200) {
      const rows = pool
        .slice(offset, offset + 200)
        .map((p, index) => ({ version: RATING_VERSION, plant_id: p.id, position: offset + index }));
      const queued = await db
        .from("hydro_rating_items")
        .upsert(rows, { onConflict: "version,plant_id", ignoreDuplicates: true });
      if (queued.error) throw new Error("Alla kandidater kunde inte läggas i kön.");
    }
    // A finished run reopens when a larger top X added candidates; an empty claim closes it again.
    const reopened = await db
      .from("hydro_rating_jobs")
      .update({ status: "ready" })
      .eq("version", RATING_VERSION)
      .eq("status", "complete");
    if (reopened.error) throw new Error("Kön kunde inte öppnas igen.");
  }
  const token = crypto.randomUUID();
  const { data: claimed, error: claimError } = await db.rpc("claim_hydro_ratings", {
    p_version: RATING_VERSION,
    p_token: token,
    p_resume: action === "resume",
  });
  if (claimError) throw new Error("Körningen kunde inte låsas.");
  if (!claimed?.length) {
    send({
      type: "progress",
      text: "Kön är klar, pausad eller används av en annan körning. Uppdaterar status…",
    });
    // An empty queue can have acquired a lease; only its holder may release it.
    const finished = await db
      .rpc("release_hydro_rating_batch", { p_version: RATING_VERSION, p_token: token });
    if (finished.error) throw new Error("Köns status kunde inte sparas.");
    return;
  }
  let current: string | null = null;
  try {
    for (const item of claimed.toSorted((a, b) => a.position - b.position)) {
      const guard = await db
        .from("hydro_rating_jobs")
        .select("status,lease_token")
        .eq("version", RATING_VERSION)
        .single();
      if (guard.error || guard.data.status !== "running" || guard.data.lease_token !== token)
        throw new Error("Körningen är inte aktiv.");
      current = item.plant_id;
      const p = getScreening().byId.get(current);
      if (!p) throw new Error("Platsen finns inte i screeningdatan.");
      send({ type: "progress", text: `Bedömer ${p.n} (${p.c})…` });
      const { result, searches, credits } = await researchRating(
        { id: p.id, n: p.n, c: p.c, lat: p.lat, lon: p.lon, t: p.t },
        (text) => send({ type: "progress", text }),
      );
      const saved = await db.rpc("finish_hydro_rating", {
        p_version: RATING_VERSION,
        p_token: token,
        p_id: p.id,
        p_score: result.score,
        p_explanation: `AI-slutsats (ej verifierad) · säkerhet ${result.confidence}. ${result.reasoning}${searches === 0 ? " Ingen webbsökning utfördes." : ""}`,
        p_sources: result.sources,
        p_searches: searches,
        p_credits: credits,
      });
      if (saved.error || !saved.data)
        throw new Error("Betyget kunde inte sparas. Anropet körs inte om automatiskt.");
      current = null;
      send({ type: "progress", text: `${p.n}: ${result.score}/100, sparat.` });
    }
    const update = await db.rpc("release_hydro_rating_batch", { p_version: RATING_VERSION, p_token: token });
    if (update.error) throw new Error("Köns status kunde inte sparas.");
  } catch (error) {
    const reason = ratingFailure(error);
    const pause = await db.rpc("release_hydro_rating_batch", { p_version: RATING_VERSION, p_token: token, p_error: reason, ...(current ? { p_id: current } : {}) });
    if (pause.error || !pause.data)
      throw new Error("Pausen kunde inte sparas.", { cause: error });
    send({ type: "error", text: reason });
  }
}
