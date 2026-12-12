import type { AnalysisRun, Finding } from "./analysis";
import { KIND_LABEL, NOTICE, NO_SEARCH } from "./analysis";
import { translate } from "./i18n";

const t = (text: string) => translate(text, "en");
const bullets = (items: string[]) =>
  items.length ? items.map((s) => `- ${t(s)}`) : ["- Nothing found"];
function findings(items: (Finding & { allvar?: string })[]) {
  return items.length
    ? items.map(
        (x) => `- [${t(KIND_LABEL[x.typ])}${x.källa_id ? `, source ${x.källa_id}` : ""}${x.allvar ? `, ${t(x.allvar)}` : ""}] ${t(x.text)}`,
      )
    : ["- Nothing found"];
}
export function englishAnalysisText(run: AnalysisRun): string {
  const r = run.result;
  return [
    `Broader analysis (AI): ${t(run.plantName)} (${run.plantId})`,
    `${run.createdAt.slice(0, 16).replace("T", " ")} UTC · ${run.model} · ${run.searches} web searches`,
    ...(run.searches === 0 ? [t(NO_SEARCH)] : []),
    t(NOTICE),
    "",
    `Confidence: ${t(r.säkerhet)}`,
    r.motivering,
    "",
    "SUMMARY",
    r.sammanfattning,
    "",
    "RED FLAGS",
    ...findings(r.röda_flaggor),
    "",
    "OPPORTUNITIES",
    ...findings(r.möjligheter),
    "",
    "MISSING FROM THE DATA",
    ...bullets(r.saknas_i_datan),
    "",
    "PRE-VISIT CHECKLIST",
    ...bullets(r.kontrollista_före_fältbesök),
    "",
    "WHAT WOULD CHANGE THE ASSESSMENT",
    ...bullets(r.vad_skulle_ändra_bedömningen),
    "",
    "SOURCES",
    ...(r.källor.length
      ? r.källor.map(
          (k) =>
            `[${k.id}] ${k.titel} – ${k.utgivare}, ${k.publiceringsdatum ?? "publication date missing"}. ${k.url} (retrieved ${k.hämtad}). ${k.stöd}`,
        )
      : ["- No sources"]),
  ].join("\n");
}
