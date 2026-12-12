import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { RatingEvent } from "@/lib/hydro/rating";

const bodySchema = z.object({
  action: z.enum(["start", "continue", "resume"]),
  limit: z.number().int().min(1).max(100_000).optional(),
});

async function checkPassword(request: Request): Promise<Response | null> {
  const expected = process.env["HYDRO_RATING_PASSWORD"];
  if (!expected)
    return Response.json(
      { message: "Startskyddet för AI-körningar är inte konfigurerat. Ingen körning startades." },
      { status: 503 },
    );
  const supplied = request.headers.get("x-hydro-team-password") ?? "";
  const encode = new TextEncoder();
  const [a, b] = await Promise.all(
    [expected, supplied].map(
      async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", encode.encode(s))),
    ),
  );
  if (!a || !b) return new Response("Åtkomst nekad", { status: 401 });
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0
    ? null
    : Response.json({ message: "Fel teamlösenord. Ingen körning startades." }, { status: 401 });
}

export const Route = createFileRoute("/api/ratings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { ratingSnapshot, ratingDetail } = await import("@/lib/hydro/rating-public.server");
          const id = new URL(request.url).searchParams.get("id");
          if (id && !z.string().min(1).max(40).safeParse(id).success)
            return new Response("Ogiltigt id", { status: 400 });
          return Response.json(id ? await ratingDetail(id) : await ratingSnapshot(), {
            headers: { "cache-control": "no-store" },
          });
        } catch {
          return Response.json(
            { message: "Gemensamma AI-betyg kunde inte hämtas. Försök igen." },
            { status: 503 },
          );
        }
      },
      POST: async ({ request }) => {
        const failure = await checkPassword(request);
        if (failure) return failure;
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Ogiltigt anrop", { status: 400 });
        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (event: RatingEvent) =>
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            try {
              const { processRatingBatch } = await import("@/lib/hydro/rating-jobs.server");
              await processRatingBatch(parsed.data.action, send, parsed.data.limit);
              send({ type: "done" });
            } catch (error) {
              console.error(
                "rating queue error",
                error instanceof Error ? error.message : "unknown",
              );
              send({
                type: "error",
                text: "Körningen kunde inte slutföras. Kontrollera status innan du fortsätter.",
              });
            }
            controller.close();
          },
        });
        return new Response(body, {
          headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" },
        });
      },
    },
  },
});
