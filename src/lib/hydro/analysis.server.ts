import { BASELINE_NOTICE, SCREENING_VERSION } from "./screening-evidence";
import { PLANT_RESEARCH, plantRules } from "./agent-prompt.server";
import { describePlant, runTool } from "./agent-tools.server";
import { CONFIDENCES, SEVERITIES, KINDS, MAX_SEARCHES } from "./analysis";
import { getScreening } from "./data.server";
import { f } from "./format";
import { iceFactor, neededFlow } from "./model";
import type { Plant, RankSettings } from "./types";

/** The field plan's measurement steps as text, with the same numbers the printed plan shows. */
function fieldPlanText(p: Plant, s: RankSettings): string[] {
  const steps = [
    `Skrivbordskontroll: lokalisera det verkliga utloppet i flygbilder; verkets punkt ligger ${f(p.sd)} m från den modellerade flodsträckan.`,
    `Djupmätning över första kilometern nedströms: leta efter en sammanhängande zon ≥ 10 × 20 m med djup ≥ 5 m vid Q95 (modellerat lågflöde ${f(p.q95)} m³/s).`,
    `ADCP-hastighetstransekter vid två driftlägen: > 1,3 m/s under ≥ 50 % av tiden; ungefär ${f(neededFlow(p, s.k))} m³/s behövs för zonen (scenario ×${s.k}), modellens medianflöde är ${f(p.q50)} m³/s.`,
    `Be driftansvarig om timvis vattenföring/produktion${p.qt ? ` (dimensionerande turbinflöde ≈ ${f(p.qt)} m³/s)` : ""}${p.rg ? "; reglerrisk flaggad" : ""}.`,
    `Vinter och is: kontrollera vinterbilder och fråga driftansvarig om is och bottenis; rangordningens isfaktor är ${f(iceFactor(p, s), 2)}.`,
    "Screeningen bedömer inte: skräp/sediment, Natura 2000 och fiskpassage, ägande/tillstånd, uppdämningseffekt, elprisets säsongsprofil.",
    `Nästa mätning enligt screeningen: ${p.nm}`,
  ];
  return steps;
}

/** Everything sent to the engine for one plant: only data the app already holds. */
export function buildDossier(p: Plant, s: RankSettings) {
  return {
    plant: describePlant(p, s),
    ui_state: {
      scenario_concentration_factor: s.k,
      ice_risk_counted: s.ice,
      ice_free_share_pct_at_heavy_ice: s.iceFreePct,
      german_small_plants_included: s.mastr,
      price_mode: "none (the screening has no electricity price data)",
    },
    field_plan: fieldPlanText(p, s),
    nearest_screened_plants: runTool("nearby_plants", { id: p.id, radius_km: 30 }, s),
    screening_interpretation: { version: SCREENING_VERSION, notice: BASELINE_NOTICE },
    screening_method: getScreening().payload.meta.method,
  };
}

export async function hashDossier(dossier: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(dossier));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function analysisInstructions(today: string): string {
  return [
    plantRules("Output only the requested JSON."),
    PLANT_RESEARCH.replace("Use at most 8 searches.", `Use at most ${MAX_SEARCHES} searches.`),
    `How to fill the JSON, all text in Swedish:
- Never decide a survey status or priority. Code alone computes the status; you only provide findings and sources.
- röda_flaggor: allvar is "stoppande" ONLY for a fact explicitly stated on a page retrieved in THIS run: the plant is decommissioned or closed; a permit is refused or revoked; activity is legally prohibited at a protected site; or the plant does not exist at the given coordinates. Cite that page as typ "webbkälla" with källa_id. Everything else that is a concern is "försiktighet"; neutral context is "info".
- Never flag or judge depth, velocity, river width or any other physical criterion. Those belong exclusively to the model and field survey.
- "Inget hittat" is not a flag, not an opportunity and not good news. Put missing evidence in saknas_i_datan.
- motivering: one sentence. sammanfattning: at most 5 sentences.
- röda_flaggor and möjligheter: each has typ "dossier" (from the dossier), "webbkälla" (from a source in källor; set källa_id to its id) or "AI-slutsats" (your own inference, with the reasoning in the text). källa_id is null unless the point rests on a source.
- If a researched dimension gave nothing, add "Inget hittat: <dimension>" to saknas_i_datan. Never invent.
- kontrollista_före_fältbesök: concrete, who to call and which permit or register to read.
- källor: only pages you actually retrieved in this run. id is "1", "2", ...; publiceringsdatum is YYYY-MM-DD or null when the page gives none; hämtad is ${today}; stöd is a short quote or paraphrase. If you ran no search, källor is empty.`,
  ].join("\n\n");
}

const strings = { type: "array", items: { type: "string" } };
const finding = {
  type: "object",
  properties: {
    text: { type: "string" },
    typ: { type: "string", enum: [...KINDS] },
    källa_id: { type: ["string", "null"] },
  },
  required: ["text", "typ", "källa_id"],
  additionalProperties: false,
};

/** The answer's shape, enforced by the model API. */
export const ANALYSIS_JSON_SCHEMA = {
  type: "object",
  properties: {
    säkerhet: { type: "string", enum: [...CONFIDENCES] },
    motivering: { type: "string" },
    sammanfattning: { type: "string" },
    röda_flaggor: { type: "array", items: { ...finding, properties: { ...finding.properties, allvar: { type: "string", enum: [...SEVERITIES] } }, required: [...finding.required, "allvar"] } },
    möjligheter: { type: "array", items: finding },
    saknas_i_datan: strings,
    kontrollista_före_fältbesök: strings,
    vad_skulle_ändra_bedömningen: strings,
    källor: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          titel: { type: "string" },
          utgivare: { type: "string" },
          url: { type: "string" },
          publiceringsdatum: { type: ["string", "null"] },
          hämtad: { type: "string" },
          stöd: { type: "string" },
        },
        required: ["id", "titel", "utgivare", "url", "publiceringsdatum", "hämtad", "stöd"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "säkerhet",
    "motivering",
    "sammanfattning",
    "röda_flaggor",
    "möjligheter",
    "saknas_i_datan",
    "kontrollista_före_fältbesök",
    "vad_skulle_ändra_bedömningen",
    "källor",
  ],
  additionalProperties: false,
};
