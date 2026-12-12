import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { Plant } from "./types";
import { RATING_SEARCHES, ratingResultSchema, verifiedRating } from "./rating";

const SCHEMA = {
  type: "object",
  properties: {
    score: { type: "number", minimum: 0, maximum: 100 },
    confidence: { type: "string", enum: ["låg", "medel", "hög"] },
    reasoning: { type: "string" },
    sources: {
      type: "array",
      items: {
        type: "object",
        properties: {
          url: { type: "string" },
          title: { type: "string" },
          date: { type: ["string", "null"] },
        },
        required: ["url", "title", "date"],
        additionalProperties: false,
      },
    },
  },
  required: ["score", "confidence", "reasoning", "sources"],
  additionalProperties: false,
};

export class RatingRefusal extends Error {}
export function ratingFailure(error: unknown): string {
  if (error instanceof RatingRefusal)
    return "AI:n avböjde bedömningen. Körningen är stoppad; granska orsaken innan en ny körning.";
  if (error instanceof GatewayError) {
    console.error("rating gateway", error.code, error.httpStatus, error.ids);
    if (error.httpStatus === 402) return "AI-krediterna är slut. Fyll på innan du fortsätter.";
    if (error.httpStatus === 403)
      return "Åtkomst nekad av AI-tjänsten. Återställ åtkomsten innan en ny körning.";
    if (error.httpStatus === 429)
      return "För många AI-anrop. Körningen är pausad; vänta innan du fortsätter.";
  }
  return "Okänt eller ofullständigt AI-utfall. Resultat som redan sparats finns kvar; det misslyckade anropet körs inte om automatiskt.";
}

/** Only identification goes in. Model probabilities, energy and rank must not leak into the independent AI score. */
export async function researchRating(
  plant: Pick<Plant, "id" | "n" | "c" | "lat" | "lon" | "t">,
  progress: (text: string) => void,
) {
  const today = new Date().toISOString().slice(0, 10);
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: `Du ger ett separat AI-prioriteringsbetyg för platsundersökning av EN befintlig vattenkraftsplats i Europa. Svara med JSON på svenska.
Betyget är en subjektiv, ej verifierad AI-slutsats, ALDRIG en sannolikhet eller ett faktiskt mätvärde. Kalla aldrig platsen lämplig. Djup >=5 m vid Q95 och hastighet >1,3 m/s under halva tiden i en zon 10x20 m inom 1 km nedströms kräver fältmätning.
Använd samma skala för varje kandidat: 0–20 starka skäl att avstå nu; 21–40 stora hinder eller mycket svagt underlag; 41–60 oklart, kräver skrivbordskontroll; 61–80 tydliga skäl att undersöka med förbehåll; 81–100 starka aktuella skäl att undersöka först. Saknade uppgifter är inte bevis för goda förhållanden.
Gör högst ${RATING_SEARCHES} webbsökningar om rätt verk: ägare/tillstånd, planerade ändringar, skyddad natur/fiskpassage, åtkomst och drift. Kontrollera identitet med namn, land och koordinater. Varje lokalt faktapåstående måste stödjas av en URL du faktiskt hämtade, och datum eller null. Hitta inte på lokala fakta eller källor från minnet. Du får använda intränad allmän domänkunskap för resonemang, men märk det 'AI-slutsats (ej verifierad)' och skilj det från webbkällor. Vid tvetydig identitet: låg säkerhet och tydlig varning.
reasoning: högst 100 ord, märk egna slutsatser och saknade uppgifter. Om inga sökresultat stödjer platsen: skriv 'Inget hittat' och sänk säkerheten; betyget är då bara ett osäkert AI-resonemang. Ange inte osökta lokala påståenden. sources högst 6 faktiskt hämtade sidor. Dagens datum: ${today}.`,
    input: `Platsidentitet (inte screeningmodellens betyg): ${JSON.stringify(plant)}`,
    tools: [{ type: "web_search" }],
    tool_choice: "required",
    include: ["web_search_call.action.sources"],
    max_tool_calls: RATING_SEARCHES,
    reasoning: { effort: "low" },
    text: {
      format: { type: "json_schema", name: "survey_priority", strict: true, schema: SCHEMA },
    },
  });
  let text = "";
  let complete = false;
  let searches = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  const urls = new Set<string>();
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.refusal.done" || event.type === "response.refusal.delta")
      throw new RatingRefusal("AI:n avböjde.");
    // The SDK throws GatewayError for response.failed frames.
    else if (event.type === "response.incomplete") throw new Error("Ofullständigt svar.");
    else if (event.type === "response.output_item.done" && event.item.type === "web_search_call") {
      const action = event.item.action;
      if (action?.type === "search") {
        searches += 1;
        for (const source of action.sources ?? []) urls.add(source.url);
        progress(`Söker: ${action.query ?? plant.n}`);
      } else if (action?.type === "open_page" && action.url) urls.add(action.url);
    } else if (event.type === "response.completed") {
      complete = true;
      inputTokens = event.response.usage?.input_tokens ?? 0;
      outputTokens = event.response.usage?.output_tokens ?? 0;
    }
  }
  if (!complete) throw new Error("Inget slutresultat.");
  const parsed = ratingResultSchema.parse(JSON.parse(text));
  // An invalid claimed source is an invalid answer, not a local claim we silently relabel as fact.
  if (parsed.sources.some((s) => !urls.has(s.url)))
    throw new Error("En källa saknades i sökresultaten.");
  return {
    result: verifiedRating(parsed, urls),
    searches,
    credits: inputTokens * 0.00004 + outputTokens * 0.0002,
  };
}
