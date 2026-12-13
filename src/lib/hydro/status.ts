import { isWebUrl, type Analysis, type AnalysisSource } from "./analysis";
import type { Klass } from "./types";
import { LOCAL_CHECK_REASON } from "./screening-evidence";

export type SurveyStatus = "Avstå" | "Ej granskad" | "Kontrollera först" | "Undersök först" | "Undersök därefter";
export type StatusReason = { text: string; source?: AnalysisSource };
export type StatusResult = { status: SurveyStatus; reasons: StatusReason[] };

/** Reviews never reorder plants: only model class and source-checked flags decide this label. */
export function computeStatus(modelClass: Klass, analysis: Analysis | undefined): StatusResult {
  if (modelClass === "unsuitable")
    return { status: "Avstå", reasons: [{ text: "Modellen sorterar bort verket" }] };
  if (!analysis) return modelClass === "check" ? { status: "Kontrollera först", reasons: [{ text: LOCAL_CHECK_REASON }] } : { status: "Ej granskad", reasons: [] };
  const stopping: StatusReason[] = [];
  const caution: StatusReason[] = [];
  for (const flag of analysis.röda_flaggor) {
    const source = flag.typ === "webbkälla" && flag.källa_id !== null
      ? analysis.källor.find((s) => s.id === flag.källa_id && isWebUrl(s.url))
      : undefined;
    const reason = { text: flag.text, ...(source ? { source } : {}) };
    if (flag.allvar === "stoppande" && source) stopping.push(reason);
    else if (flag.allvar === "stoppande" || flag.allvar === "försiktighet") caution.push(reason);
  }
  if (stopping.length) return { status: "Avstå", reasons: stopping };
  if (modelClass === "check") return { status: "Kontrollera först", reasons: [{ text: LOCAL_CHECK_REASON }, ...caution] };
  if (caution.length) return { status: "Kontrollera först", reasons: caution };
  return { status: modelClass === "promising" ? "Undersök först" : "Undersök därefter", reasons: [] };
}
