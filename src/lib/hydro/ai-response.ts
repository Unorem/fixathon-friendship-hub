/** A provider refusal is terminal, including refusals sent as an incomplete response. */
export class AIRefusal extends Error {}

export function assertResponseAllowed(event: {
  type: string;
  response?: { incomplete_details?: { reason?: string } | null };
}): void {
  if (event.type === "response.refusal.done" || event.type === "response.refusal.delta")
    throw new AIRefusal("AI-tjänsten avböjde svaret.");
  if (event.type === "response.incomplete") {
    if (event.response?.incomplete_details?.reason === "content_filter")
      throw new AIRefusal("AI-tjänstens innehållsfilter blockerade svaret.");
    throw new Error("Ofullständigt svar.");
  }
}