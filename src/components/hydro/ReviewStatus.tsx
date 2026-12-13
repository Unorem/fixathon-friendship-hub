import { useEffect, useState } from "react";
import { type AnalysisRun } from "@/lib/hydro/analysis";
import { analysisCacheKey } from "@/lib/hydro/review";
import { klass } from "@/lib/hydro/model";
import { computeStatus } from "@/lib/hydro/status";
import { packageAnalysis } from "@/lib/hydro/survey-package";
import type { Plant, RankSettings } from "@/lib/hydro/types";
import { loadRuns } from "./analysis-store";
import { useLanguage } from "./LanguageProvider";

export function ReviewStatus({ plant, settings }: { plant: Plant; settings: RankSettings }) {
  const { t, language } = useLanguage();
  const [run, setRun] = useState<AnalysisRun>();
  const standard = analysisCacheKey(plant.id, settings, "standard", language);
  const deep = analysisCacheKey(plant.id, settings, "deep", language);
  useEffect(() => {
    const refresh = () => setRun(packageAnalysis(plant.id, settings, language, loadRuns(plant.id)));
    refresh();
    window.addEventListener("hydro-analysis-saved", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("hydro-analysis-saved", refresh); window.removeEventListener("storage", refresh); };
  }, [plant.id, language, settings, standard, deep]);
  const matched = run?.plantId === plant.id && run.language === language && (run.cacheKey === standard || run.cacheKey === deep) ? run : undefined;
  const status = computeStatus(klass(plant, settings.k), matched?.result);
  const color = status.status === "Avstå" ? "bg-neutral text-on-status" : status.status === "Kontrollera först" ? "bg-warning text-on-status" : status.status === "Ej granskad" ? "bg-muted text-muted-foreground" : "bg-success text-on-status";
  return <div className="mt-1 text-[11px] font-normal">
    <span className={`inline-block rounded-full px-2 py-0.5 font-semibold ${color}`}>{t(status.status)}</span>
    {status.reasons.length ? <details className="mt-1 max-w-full whitespace-normal">
      <summary className="cursor-pointer text-primary">{t("Orsaker och källor")}</summary>
      <ul className="mt-1 space-y-1 break-words">{status.reasons.map((reason, i) => <li key={`${i}-${reason.text}`}>
        {t(reason.text)}{reason.source ? <> · <a className="underline" href={reason.source.url} target="_blank" rel="noopener noreferrer">{reason.source.titel}</a></> : <> · {t(reason.text === "Modellen sorterar bort verket" || status.status === "Kontrollera först" && !matched ? "Modell" : "Ingen verifierad webbkälla")}</>}
      </li>)}</ul>
    </details> : null}
    {!matched ? <p className="mt-1 text-muted-foreground">{t("Ingen aktuell granskning för detta underlag")}</p> : null}
  </div>;
}
