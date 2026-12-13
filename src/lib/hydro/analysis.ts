import { z } from "zod";
import { englishAnalysisText } from "./analysis-text";

/** The two engines of the wider analysis; prices are Gateway credits per token. */
export const ANALYSIS_MODELS = {
  standard: {
    id: "openai/gpt-6.2-sol",
    label: "GPT-6.2 Sol",
    inputCredits: 0.000008,
    outputCredits: 0.00004,
  },
  deep: {
    id: "openai/gpt-6-astra",
    label: "GPT-6 Astra",
    inputCredits: 0.00004,
    outputCredits: 0.0002,
  },
} as const;

export type AnalysisTier = keyof typeof ANALYSIS_MODELS;

/** At most this many web searches per run, to keep each run cheap. */
export const MAX_SEARCHES = 8;

export const NOTICE =
  "AI-genererad bild. Granska källorna. Ersätter inte fältmätning eller expertbedömning.";
export const NO_SEARCH = "Ingen webbsökning utfördes";

export const ANALYSIS_VERSION = "source-flags-tailrace-v3";
export const SEVERITIES = ["stoppande", "försiktighet", "info"] as const;
export const OLD_ANALYSIS_NOTICE = "En äldre analys har dolts eftersom formatet har ändrats. Kör en ny granskning för aktuella flaggor och källor.";
export const CONFIDENCES = ["låg", "medel", "hög"] as const;
export const KINDS = ["webbkälla", "dossier", "AI-slutsats"] as const;

const findingSchema = z.object({
  text: z.string(),
  typ: z.enum(KINDS),
  källa_id: z.string().nullable(),
});

const sourceSchema = z.object({
  id: z.string(),
  titel: z.string(),
  utgivare: z.string(),
  url: z.string(),
  publiceringsdatum: z.string().nullable(),
  hämtad: z.string(),
  stöd: z.string(),
});

export const analysisSchema = z.object({
  säkerhet: z.enum(CONFIDENCES),
  motivering: z.string(),
  sammanfattning: z.string(),
  röda_flaggor: z.array(findingSchema.extend({ allvar: z.enum(SEVERITIES) })),
  möjligheter: z.array(findingSchema),
  saknas_i_datan: z.array(z.string()),
  kontrollista_före_fältbesök: z.array(z.string()),
  vad_skulle_ändra_bedömningen: z.array(z.string()),
  källor: z.array(sourceSchema),
});

export type Analysis = z.infer<typeof analysisSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type RedFlag = Analysis["röda_flaggor"][number];
export type AnalysisSource = Analysis["källor"][number];

export const runSchema = z.object({
  schemaVersion: z.literal(ANALYSIS_VERSION),
  language: z.enum(["sv", "en"]).default("sv"),
  runId: z.string(),
  plantId: z.string(),
  plantName: z.string(),
  createdAt: z.string(),
  tier: z.enum(["standard", "deep"]),
  model: z.string(),
  cacheKey: z.string(),
  dossierHash: z.string(),
  searches: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  credits: z.number(),
  dossier: z.unknown(),
  result: analysisSchema,
});

export type AnalysisRun = z.infer<typeof runSchema>;

export const analyzeEventSchema = z.union([
  z.object({ type: z.literal("progress"), text: z.string() }),
  z.object({ type: z.literal("error"), message: z.string(), code: z.number().optional() }),
  z.object({ type: z.literal("result"), run: runSchema, reused: z.boolean().optional() }),
]);

export type AnalyzeEvent = z.infer<typeof analyzeEventSchema>;

export function isWebUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Enforces the source rule on the model's answer: a source needs a real web address and a search
 * must have run, and a finding may only be called a web source when it points at such a source.
 */
export function enforceSources(result: Analysis, searches: number, retrievedUrls: ReadonlySet<string>): Analysis {
  const källor = searches > 0 ? result.källor.filter((k) => isWebUrl(k.url) && retrievedUrls.has(k.url)) : [];
  const ids = new Set(källor.map((k) => k.id));
  const fix = <T extends Finding>(list: T[]): T[] =>
    list.map((x) => {
      const cited = x.källa_id != null && ids.has(x.källa_id);
      if (x.typ === "webbkälla" && !cited) return { ...x, typ: "AI-slutsats", källa_id: null };
      return cited ? x : { ...x, källa_id: null };
    });
  return {
    ...result,
    källor,
    röda_flaggor: fix(result.röda_flaggor),
    möjligheter: fix(result.möjligheter),
  };
}

export function runCredits(tier: AnalysisTier, inputTokens: number, outputTokens: number): number {
  const m = ANALYSIS_MODELS[tier];
  return inputTokens * m.inputCredits + outputTokens * m.outputCredits;
}

export const KIND_LABEL: Record<Finding["typ"], string> = {
  dossier: "datadrivet",
  webbkälla: "webbkälla",
  "AI-slutsats": "AI-slutsats (ej verifierad)",
};

const finding = (x: Finding) =>
  `- [${KIND_LABEL[x.typ]}${x.källa_id ? `, källa ${x.källa_id}` : ""}] ${x.text}`;
const list = (items: string[]) => (items.length ? items.map((t) => `- ${t}`) : ["- Inget hittat"]);

/** The run as plain text, for pasting into a mail or a report. */
export function runToText(run: AnalysisRun): string {
  if (run.language === "en") return englishAnalysisText(run);
  const r = run.result;
  return [
    `Bredare analys (AI): ${run.plantName} (${run.plantId})`,
    `${run.createdAt.slice(0, 16).replace("T", " ")} UTC · ${run.model} · ${run.searches} webbsökningar`,
    ...(run.searches === 0 ? [NO_SEARCH] : []),
    NOTICE,
    "",
    `Säkerhet: ${r.säkerhet}`,
    r.motivering,
    "",
    "SAMMANFATTNING",
    r.sammanfattning,
    "",
    "RÖDA FLAGGOR",
    ...(r.röda_flaggor.length ? r.röda_flaggor.map((x) => `${finding(x)} [${x.allvar}]`) : ["- Inget hittat"]),
    "",
    "MÖJLIGHETER",
    ...(r.möjligheter.length ? r.möjligheter.map(finding) : ["- Inget hittat"]),
    "",
    "SAKNAS I DATAN",
    ...list(r.saknas_i_datan),
    "",
    "KONTROLLISTA FÖRE FÄLTBESÖK",
    ...list(r.kontrollista_före_fältbesök),
    "",
    "VAD SKULLE ÄNDRA BEDÖMNINGEN",
    ...list(r.vad_skulle_ändra_bedömningen),
    "",
    "KÄLLOR",
    ...(r.källor.length
      ? r.källor.map(
          (k) =>
            `[${k.id}] ${k.titel} – ${k.utgivare}, ${k.publiceringsdatum ?? "datum saknas"}. ${k.url} (hämtad ${k.hämtad}). ${k.stöd}`,
        )
      : ["- Inga källor"]),
  ].join("\n");
}
