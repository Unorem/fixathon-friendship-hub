import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import {
  ANALYSIS_MODELS,
  ANALYSIS_VERSION,
  MAX_SEARCHES,
  analysisSchema,
  enforceSources,
  runCredits,
  type AnalyzeEvent,
  type AnalysisRun,
} from "@/lib/hydro/analysis";
import {
  ANALYSIS_JSON_SCHEMA,
  analysisInstructions,
  buildDossier,
  hashDossier,
} from "@/lib/hydro/analysis.server";
import { getScreening } from "@/lib/hydro/data.server";
import { rankSettingsSchema } from "@/lib/hydro/types";
import { responseLanguage } from "@/lib/hydro/i18n";
import { AIRefusal, assertResponseAllowed } from "@/lib/hydro/ai-response";

import { activePlants, ranked } from "@/lib/hydro/model";
import { analysisCacheKey } from "@/lib/hydro/review";
import { claimReview, completedReviews, createReviewBatch, finishReview } from "@/lib/hydro/review-queue.server";

const prepareSchema = z.object({ action: z.literal("prepare"), settings: rankSettingsSchema, language: z.enum(["sv", "en"]).default("sv") });
const bodySchema = z.object({
  batchId: z.uuid().optional(),
  language: z.enum(["sv", "en"]).default("sv"),
  id: z.string().max(40),
  settings: rankSettingsSchema,
  tier: z.enum(["standard", "deep"]),
  cacheKey: z.string().max(200),
});

function errorText(error: unknown): string {
  if (error instanceof AIRefusal) return error.message;
  if (error instanceof PaymentRequiredError) {
    return "AI-krediterna för arbetsytan är slut. Fyll på krediter och försök igen.";
  }
  if (error instanceof RateLimitError) {
    return "Analysmotorn får för många frågor just nu. Vänta en stund och försök igen.";
  }
  if (error instanceof GatewayError) {
    console.error("analyze gateway error", error.code, error.httpStatus, error.ids);
  } else {
    console.error("analyze error", error);
  }
  return "Analysen kunde inte genomföras. Inget resultat sparades. Försök igen.";
}

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const input: unknown = await request.json().catch(() => null);
        const prepare = prepareSchema.safeParse(input);
        if (prepare.success) {
          const { settings, language } = prepare.data;
          const top = ranked(activePlants(getScreening().payload.plants, settings.mastr), settings).slice(0, 25);
          const items = await Promise.all(top.map(async (p) => ({ id: p.id, name: p.n, cacheKey: analysisCacheKey(p.id, settings, "standard", language), dossierHash: await hashDossier(buildDossier(p, settings)) })));
          const keys = items.map((i) => `${i.cacheKey}|${ANALYSIS_MODELS.standard.id}|${i.dossierHash}`);
          const cached = await completedReviews(keys);
          const batchId = await createReviewBatch(keys);
          const hydrated = items.map((item) => { const run = cached.get(`${item.cacheKey}|${ANALYSIS_MODELS.standard.id}|${item.dossierHash}`); return { ...item, ...(run ? { run } : {}) }; });
          return Response.json({ batchId, items: hydrated }, { headers: { "cache-control": "no-store" } });
        }
        const parsed = bodySchema.safeParse(input);
        if (!parsed.success) return new Response("Invalid request", { status: 400 });
        const { id, settings, tier, cacheKey, language, batchId } = parsed.data;
        const plant = getScreening().byId.get(id);
        if (!plant) return new Response("Unknown plant", { status: 404 });

        const dossier = buildDossier(plant, settings);
        const model = ANALYSIS_MODELS[tier];
        const dossierHash = await hashDossier(dossier);
        const operation = `${analysisCacheKey(id, settings, tier, language)}|${model.id}|${dossierHash}`;
        const encoder = new TextEncoder();
        if (batchId) {
          if (tier !== "standard" || cacheKey !== analysisCacheKey(id, settings, tier, language)) return new Response("Invalid batch", { status: 400 });
          const claim = await claimReview(batchId, operation);
          if (claim.state === "completed" && claim.run) return new Response(`${JSON.stringify({ type: "result", run: claim.run, reused: true })}\n`, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
          if (claim.state !== "claimed") return new Response(`${JSON.stringify({ type: "error", message: claim.reason ?? "Granskningen är pausad.", code: 409 })}\n`, { headers: { "content-type": "application/x-ndjson" } });
        }

        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (event: AnalyzeEvent) =>
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            try {
              send({ type: "progress", text: "Bygger dossier ur screeningdatan…" });
              const now = new Date().toISOString();
              const events = await streamResponse(
                {
                  model: model.id,
                  instructions: `${analysisInstructions(now.slice(0, 10))}\n\n${responseLanguage(language, true)}`,
                  input: `Dossier (JSON):\n${JSON.stringify(dossier)}`,
                  tools: [{ type: "web_search" }],
                  tool_choice: "required",
                  include: ["web_search_call.action.sources"],
                  max_tool_calls: MAX_SEARCHES,
                  reasoning: { effort: "low" },
                  text: {
                    format: {
                      type: "json_schema",
                      name: "bredare_analys",
                      schema: ANALYSIS_JSON_SCHEMA,
                      strict: true,
                    },
                  },
                },
                { signal: request.signal },
              );
              let text = "";
              let searches = 0;
              let complete = false;
              const retrievedUrls = new Set<string>();
              let writing = false;
              let inputTokens = 0;
              let outputTokens = 0;
              for await (const event of events) {
                assertResponseAllowed(event);
                if (event.type === "response.output_text.delta") {
                  text += event.delta;
                  if (!writing) {
                    writing = true;
                    send({ type: "progress", text: "Granskar källor och skriver bedömningen…" });
                  }
                } else if (event.type === "response.output_item.done") {
                  if (event.item.type === "web_search_call") {
                    const action = event.item.action;
                    if (action?.type === "search") {
                      searches += 1;
                      for (const source of action.sources ?? []) retrievedUrls.add(source.url);
                      send({ type: "progress", text: `Söker: ${action.query ?? "webben"}` });
                    } else if (action?.type === "open_page" && action.url) {
                      retrievedUrls.add(action.url);
                      send({ type: "progress", text: `Läser: ${action.url}` });
                    }
                  }
                } else if (event.type === "response.completed") {
                  complete = true;
                  inputTokens = event.response.usage?.input_tokens ?? 0;
                  outputTokens = event.response.usage?.output_tokens ?? 0;
                }
              }
              if (!complete) throw new Error("Ofullständigt svar.");
              // A half-written or off-shape answer is never shown.
              let json: unknown = null;
              try {
                json = JSON.parse(text);
              } catch {
                json = null;
              }
              const result = analysisSchema.safeParse(json);
              if (!result.success) {
                console.error("analyze: answer did not match the schema", result.error.issues[0]);
                if (batchId) await finishReview(batchId, operation, null, "Analysmotorn gav ett ofullständigt svar.");
                send({
                  type: "error",
                  message: "Analysmotorn gav ett ofullständigt svar. Inget visas. Försök igen.",
                });
              } else {
                const run: AnalysisRun = {
                    schemaVersion: ANALYSIS_VERSION,
                    language,
                    runId: crypto.randomUUID(),
                    plantId: plant.id,
                    plantName: plant.n,
                    createdAt: now,
                    tier,
                    model: model.id,
                    cacheKey,
                    dossierHash,
                    searches,
                    inputTokens,
                    outputTokens,
                    credits: runCredits(tier, inputTokens, outputTokens),
                    dossier,
                    result: enforceSources(result.data, searches, retrievedUrls),
                  };
                if (batchId) await finishReview(batchId, operation, run);
                send({ type: "result", run });
              }
            } catch (error) {
              const message = errorText(error);
              if (batchId) await finishReview(batchId, operation, null, message);
              if (!request.signal.aborted) send({ type: "error", message, code: error instanceof GatewayError ? error.httpStatus : 0 });
            }
            controller.close();
          },
        });
        return new Response(body, {
          headers: {
            "content-type": "application/x-ndjson; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
