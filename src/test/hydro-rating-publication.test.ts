import { describe, expect, it, vi, beforeEach } from "vitest";

const db = vi.hoisted(() => ({ upsert: vi.fn(), rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
vi.mock("@/lib/hydro/data.server", () => ({
  getScreening: () => ({ payload: { plants: [] }, byId: new Map() }),
}));
import { processRatingBatch } from "@/lib/hydro/rating-jobs.server";
import { RATING_VERSION } from "@/lib/hydro/rating";

describe("explicit publication of shared rating progress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.from.mockReturnValue({ upsert: db.upsert });
    db.upsert.mockResolvedValue({ error: null });
    db.rpc.mockResolvedValue({ data: [], error: null });
  });

  it("publishes only the current shared job when starting it", async () => {
    await processRatingBatch("start", vi.fn());
    expect(db.from).toHaveBeenCalledWith("hydro_rating_jobs");
    expect(db.upsert).toHaveBeenCalledExactlyOnceWith(
      { version: RATING_VERSION, is_public: true },
      { onConflict: "version", ignoreDuplicates: true },
    );
  });

  it("does not publish private jobs when continuing or resuming", async () => {
    await processRatingBatch("continue", vi.fn());
    await processRatingBatch("resume", vi.fn());
    expect(db.upsert).not.toHaveBeenCalled();
  });
});