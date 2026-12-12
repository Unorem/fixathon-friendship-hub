import { describe, expect, it, vi } from "vitest";
const gateway = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({
  streamResponse: gateway.stream,
  GatewayError: class extends Error {},
}));
import { researchRating, RatingRefusal, ratingFailure } from "@/lib/hydro/rating-engine.server";

const plant = { id: "A", n: "Testplats", c: "SE", lat: 60, lon: 15, t: "HROR" };
async function* complete() {
  yield {
    type: "response.output_text.delta",
    delta: JSON.stringify({
      score: 45,
      confidence: "hög",
      reasoning: "AI-slutsats. Inget hittat.",
      sources: [],
    }),
  };
  yield {
    type: "response.completed",
    response: { usage: { input_tokens: 100, output_tokens: 200 } },
  };
}
async function* refusal() {
  yield { type: "response.refusal.done", refusal: "No" };
}
async function* incomplete() {
  yield { type: "response.incomplete" };
}
async function* filtered() {
  yield { type: "response.output_text.delta", delta: "I'm sorry, but I cannot assist with that request." };
  yield { type: "response.incomplete", response: { incomplete_details: { reason: "content_filter" } } };
}
describe("independent rating calls", () => {
  it("sends identification only and drains the complete stream", async () => {
    gateway.stream.mockResolvedValueOnce(complete());
    const out = await researchRating(plant, vi.fn());
    expect(out.result.score).toBe(45);
    expect(out.result.confidence).toBe("låg");
    expect(out.credits).toBeCloseTo(0.044);
    const input: unknown = gateway.stream.mock.calls.at(-1)?.[0];
    expect(input).toEqual(
      expect.objectContaining({ input: expect.not.stringContaining("probability") }),
    );
    expect(input).toEqual(
      expect.objectContaining({ max_tool_calls: 3, model: "openai/gpt-6-astra" }),
    );
  });
  it("stops on a refusal in a successful HTTP stream without a retry", async () => {
    const count = gateway.stream.mock.calls.length;
    gateway.stream.mockResolvedValueOnce(refusal());
    await expect(researchRating(plant, vi.fn())).rejects.toBeInstanceOf(RatingRefusal);
    expect(gateway.stream.mock.calls.length).toBe(count + 1);
  });
  it("rejects an incomplete generation rather than saving its score", async () => {
    gateway.stream.mockResolvedValueOnce(incomplete());
    await expect(researchRating(plant, vi.fn())).rejects.toThrow("Ofullständigt svar");
  });
  it("treats a content-filtered incomplete response as a terminal refusal without retry", async () => {
    const count = gateway.stream.mock.calls.length;
    gateway.stream.mockResolvedValueOnce(filtered());
    await expect(researchRating(plant, vi.fn())).rejects.toBeInstanceOf(RatingRefusal);
    expect(gateway.stream.mock.calls.length).toBe(count + 1);
  });
  it("preserves the refusal reason and the queue's stop prefix", () => {
    expect(ratingFailure(new RatingRefusal("AI-tjänstens innehållsfilter blockerade svaret.")))
      .toBe("AI:n avböjde bedömningen. AI-tjänstens innehållsfilter blockerade svaret. Körningen är stoppad; granska orsaken innan en ny körning.");
  });
});
