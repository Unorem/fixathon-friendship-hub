import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
  type ResponsesInputItem,
} from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";

import { buildInstructions } from "@/lib/hydro/agent-prompt.server";
import { AGENT_TOOLS, runTool } from "@/lib/hydro/agent-tools.server";
import { rankSettingsSchema } from "@/lib/hydro/types";

const MAX_STEPS = 6;

const bodySchema = z.object({
  scope: z.union([
    z.object({ type: z.literal("plant"), id: z.string().max(40) }),
    z.object({ type: z.literal("shortlist") }),
  ]),
  settings: rankSettingsSchema,
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        parts: z.array(z.looseObject({ type: z.string(), text: z.string().optional() })),
      }),
    )
    .max(60),
});

type Body = z.infer<typeof bodySchema>;

/** Earlier turns as plain text. Tool traffic is not replayed: the answers carry the findings. */
function toInput(messages: Body["messages"]): ResponsesInputItem[] {
  const input: ResponsesInputItem[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    const text = m.parts
      .filter((p) => p.type === "text")
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!text) continue;
    input.push({ role: m.role, content: text.slice(0, m.role === "user" ? 4000 : 20000) });
  }
  return input;
}

function parseArgs(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function userMessage(error: unknown): string {
  if (error instanceof PaymentRequiredError) {
    return "AI-krediterna för arbetsytan är slut. Fyll på krediter och försök igen.";
  }
  if (error instanceof RateLimitError) {
    return "Agenten får för många frågor just nu. Vänta en stund och försök igen.";
  }
  if (error instanceof GatewayError) {
    console.error("agent gateway error", error.code, error.httpStatus, error.ids);
  } else {
    console.error("agent error", error);
  }
  return "Agenten kunde inte svara just nu. Försök igen.";
}

export const Route = createFileRoute("/api/agent")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid request", { status: 400 });
        const { scope, settings, messages } = parsed.data;
        const instructions = buildInstructions(scope, settings);
        if (!instructions) return new Response("Unknown plant", { status: 404 });
        const input = toInput(messages);
        if (input.length === 0) return new Response("No message", { status: 400 });

        const stream = createUIMessageStream({
          onError: userMessage,
          execute: async ({ writer }) => {
            writer.write({ type: "start" });
            for (let step = 0; step < MAX_STEPS; step++) {
              writer.write({ type: "start-step" });
              const events = await streamResponse(
                {
                  model: "openai/gpt-6-astra",
                  instructions,
                  input,
                  tools: AGENT_TOOLS,
                  // The last round must answer instead of asking for more data.
                  tool_choice: step === MAX_STEPS - 1 ? "none" : "auto",
                  reasoning: { effort: "low" },
                },
                { signal: request.signal },
              );
              const openText = new Set<string>();
              const calls: { call_id: string; name: string; arguments: string }[] = [];
              for await (const event of events) {
                if (event.type === "response.output_text.delta") {
                  if (!openText.has(event.item_id)) {
                    openText.add(event.item_id);
                    writer.write({ type: "text-start", id: event.item_id });
                  }
                  writer.write({ type: "text-delta", id: event.item_id, delta: event.delta });
                } else if (event.type === "response.output_item.done") {
                  if (event.item.type === "function_call") {
                    calls.push({
                      call_id: event.item.call_id,
                      name: event.item.name,
                      arguments: event.item.arguments,
                    });
                  }
                }
              }
              for (const id of openText) writer.write({ type: "text-end", id });

              for (const call of calls) {
                const args = parseArgs(call.arguments);
                writer.write({
                  type: "tool-input-available",
                  toolCallId: call.call_id,
                  toolName: call.name,
                  input: args,
                  dynamic: true,
                });
                const output = runTool(call.name, args, settings);
                writer.write({
                  type: "tool-output-available",
                  toolCallId: call.call_id,
                  output,
                  dynamic: true,
                });
                input.push(
                  {
                    type: "function_call",
                    call_id: call.call_id,
                    name: call.name,
                    arguments: call.arguments,
                  },
                  {
                    type: "function_call_output",
                    call_id: call.call_id,
                    output: JSON.stringify(output),
                  },
                );
              }
              writer.write({ type: "finish-step" });
              if (calls.length === 0) break;
            }
            writer.write({ type: "finish" });
          },
        });
        return createUIMessageStreamResponse({ stream });
      },
    },
  },
});
