import { describe, expect, it } from "vitest";
import { AIRefusal, assertResponseAllowed } from "@/lib/hydro/ai-response";

describe("shared AI termination rules", () => {
  it("rejects a content filter as a refusal, not an unknown failure", () => {
    expect(() => assertResponseAllowed({ type: "response.incomplete", response: { incomplete_details: { reason: "content_filter" } } })).toThrow(AIRefusal);
  });
  it("rejects other incomplete responses without treating them as a refusal", () => {
    expect(() => assertResponseAllowed({ type: "response.incomplete", response: { incomplete_details: { reason: "max_output_tokens" } } })).toThrow("Ofullständigt svar.");
  });
  it("rejects explicit refusals without allowing a result", () => {
    expect(() => assertResponseAllowed({ type: "response.refusal.done" })).toThrow(AIRefusal);
  });
  it("rejects an incomplete generation with no reason", () => {
    expect(() => assertResponseAllowed({ type: "response.incomplete" })).toThrow("Ofullständigt svar.");
  });
  it("allows completed responses", () => {
    expect(() => assertResponseAllowed({ type: "response.completed" })).not.toThrow();
  });
});