import { BASELINE_NOTICE, LOCAL_NEXT_MEASUREMENT, referenceEvidence } from "./screening-evidence";
import { needsLocalCheck } from "./model";
import { ANALYSIS_MODELS, ANALYSIS_VERSION, isWebUrl, type AnalysisRun } from "./analysis";
import { iceClass, KLASS_LABEL, SOURCE_LABEL } from "./format";
import { translate, type Language } from "./i18n";
import { klass, neededFlow } from "./model";
import { analysisCacheKey } from "./review";
import { computeStatus } from "./status";
import type { Plant, RankSettings } from "./types";

/** The same browser-current check as the list: both tiers, current schema/model/settings/language. */
export function packageAnalysis(id: string, settings: RankSettings, language: Language, runs: AnalysisRun[]) {
  return runs.find((run) => run.plantId === id && run.schemaVersion === ANALYSIS_VERSION && run.language === language && run.model === ANALYSIS_MODELS[run.tier].id && run.cacheKey === analysisCacheKey(id, settings, run.tier, language));
}

/** Consume, never sort, the active model-ranked pool. */
export function surveyPackage(list: Plant[], settings: RankSettings, language: Language, saved: Record<string, AnalysisRun[]>) {
  return list.slice(0, 25).map((plant, index) => {
    const analysis = packageAnalysis(plant.id, settings, language, saved[plant.id] ?? []);
    const modelClass = klass(plant, settings.k);
    const concentration = plant.q50 > 0 ? neededFlow(plant, 1) / plant.q50 : null;
    return { rank: index + 1, plant, analysis, modelClass, concentration, status: computeStatus(modelClass, analysis?.result) };
  });
}

export type SurveyPackageRow = ReturnType<typeof surveyPackage>[number];

function csvCell(value: string | number | null): string {
  const text = String(value ?? "");
  // Quoting alone does not stop spreadsheet formula execution.
  const safe = /^[\s]*[=+@-]/.test(text) && typeof value === "string" ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function surveyPackageCsv(rows: SurveyPackageRow[], language: Language, date: string): string {
  const t = (text: string | undefined) => translate(text, language);
  const headers = ["Rang", "Id", "Namn", "Land", "Modellklass", "Granskningsstatus", "p2 (modell)", "Koncentrationsbehov (modell)", "Isklass", "Iskälla", "Nästa mätning", "Analys", "Analysflaggor", "Källadresser", "Statusorsaker", "Latitud (observation)", "Longitud (observation)", "Datum", "Datakälla", "Koncentration ×2 (antagande)", "Modellversion och begränsning", "Dokumenterat turbintest", "Referenskällor"];
  const records = rows.map((row) => {
    const { plant: p, analysis, status } = row;
    const sources = analysis?.result.källor.filter((source) => isWebUrl(source.url)) ?? [];
    const flags = analysis?.result.röda_flaggor.map((flag) => {
      const source = flag.typ === "webbkälla" ? sources.find((s) => s.id === flag.källa_id) : undefined;
      return `${t(flag.allvar)}: ${t(flag.text)} (${t(flag.typ)})${source ? ` — ${source.url}` : ""}`;
    }).join("\n") ?? t("Ingen aktuell granskning för detta underlag");
    return [row.rank, p.id, t(p.n), p.c, t(KLASS_LABEL[row.modelClass]), t(status.status), p.p2, row.concentration, p.ip ? iceClass(p.ip) : t("saknas"), p.ip ? (p.isrc === "s" ? "SWORD" : t("modell ur position, ej kontrollerad")) : t("saknas"), t(needsLocalCheck(p) ? LOCAL_NEXT_MEASUREMENT : p.nm), analysis ? t("Aktuell sparad analys") : t("Ingen aktuell granskning för detta underlag"), flags, sources.map((source) => source.url).join("\n"), status.reasons.map((reason) => `${t(reason.text)}${reason.source ? ` — ${reason.source.url}` : ""}`).join("\n"), p.lat, p.lon, date, t(SOURCE_LABEL[p.src] ?? p.src), 2, t(BASELINE_NOTICE), referenceEvidence(p) ? t("Dokumenterat turbintest") : "", referenceEvidence(p)?.sources.map((source) => source.url).join("\n") ?? ""];
  });
  return "\uFEFF" + [headers.map((h) => csvCell(t(h))).join(","), ...records.map((record) => record.map(csvCell).join(","))].join("\r\n");
}