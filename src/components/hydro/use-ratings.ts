import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { RATING_BATCH, ratingEventSchema, ratingSnapshotSchema } from "@/lib/hydro/rating";

const KEY = ["hydro-ai-ratings"];
async function fetchSnapshot() {
  const response = await fetch("/api/ratings");
  if (!response.ok) throw new Error("AI-betygen kunde inte hämtas.");
  return ratingSnapshotSchema.parse(await response.json());
}

/** Reading weights/scores is free. Only an explicit Start enters the bounded sequential queue. */
export function useRatings(candidateCount: number) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    queryFn: fetchSnapshot,
    staleTime: 30_000,
    retry: false,
  });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const stopRequested = useRef(false);
  const flight = useRef(false);

  async function start(password: string, resume = false, limit = candidateCount) {
    if (flight.current || !query.data?.configured) return;
    flight.current = true;
    stopRequested.current = false;
    setRunning(true);
    setError(null);
    let action = resume ? "resume" : "start";
    // The chosen top X, a hard iteration budget, no per-item fan-out or page-view inference.
    const maxBatches = Math.ceil(Math.min(limit, candidateCount) / RATING_BATCH) + 1;
    try {
      for (let step = 0; step < maxBatches && !stopRequested.current; step++) {
        const before = queryClient.getQueryData(KEY);
        const previous = ratingSnapshotSchema.safeParse(before);
        const response = await fetch("/api/ratings", {
          method: "POST",
          headers: { "content-type": "application/json", "x-hydro-team-password": password },
          body: JSON.stringify(action === "start" ? { action, limit } : { action }),
        });
        if (!response.ok || !response.body)
          throw new Error(
            response.status === 401
              ? "Fel teamlösenord."
              : "Körningen kunde inte startas. Kontrollera startskyddet.",
          );
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let done = false;
        let terminal = false;
        let failed = false;
        while (!done) {
          const chunk = await reader.read();
          done = chunk.done;
          buffer += decoder.decode(chunk.value, { stream: !done });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = ratingEventSchema.parse(JSON.parse(line));
            if (event.type === "progress") setProgress(event.text);
            else if (event.type === "error") {
              setError(event.text);
              failed = true;
            } else terminal = true;
          }
        }
        if (!terminal)
          throw new Error(
            "Körningen avbröts med okänt utfall. Granska status innan du fortsätter.",
          );
        const snapshot = await queryClient.fetchQuery({
          queryKey: KEY,
          queryFn: fetchSnapshot,
          staleTime: 0,
        });
        if (
          failed ||
          snapshot.status === "complete" ||
          snapshot.status === "paused" ||
          snapshot.status === "running"
        )
          break;
        if (
          previous.success &&
          snapshot.done === previous.data.done &&
          snapshot.failed === previous.data.failed
        )
          break;
        action = "continue";
        // Cooldown between bounded batches; this never aborts an AI call.
        await new Promise<void>((resolve) => setTimeout(resolve, 1500));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Körningen kunde inte slutföras.");
      await queryClient.invalidateQueries({ queryKey: KEY });
    } finally {
      flight.current = false;
      setRunning(false);
      setProgress(
        stopRequested.current ? "Pausad efter pågående delkörning. Sparade betyg finns kvar." : "",
      );
    }
  }
  return {
    snapshot: query.data,
    loading: query.isPending,
    loadError: query.isError,
    running,
    progress,
    error,
    start,
    stop: () => {
      stopRequested.current = true;
      setProgress("Pausar efter pågående delkörning…");
    },
    refresh: () => query.refetch(),
  };
}
export type RatingsState = ReturnType<typeof useRatings>;
