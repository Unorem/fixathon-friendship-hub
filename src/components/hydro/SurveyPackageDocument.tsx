import { isWebUrl } from "@/lib/hydro/analysis";
import { useEffect, useRef, type ReactNode } from "react";
import { KLASS_LABEL, SOURCE_LABEL } from "@/lib/hydro/format";
import type { SurveyPackageRow } from "@/lib/hydro/survey-package";
import type { Fdc } from "@/lib/hydro/types";
import { PLANNER_SURVEY_COST } from "@/lib/hydro/survey-planner";
import { ACT_BUTTON, Chip } from "./bits";
import { IceText } from "./DetailPanel";
import { FieldPlanContent } from "./FieldPlanContent";
import { useLanguage } from "./LanguageProvider";
import type { ViewSettings } from "./settings";

/** Native listeners also work when the document belongs to a newly opened window. */
function PackageAction({ action, children }: { action: () => void; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    button.addEventListener("click", action);
    return () => button.removeEventListener("click", action);
  }, [action]);
  return <button ref={ref} type="button" className={ACT_BUTTON}>{children}</button>;
}

export function SurveyPackageDocument({ rows, date, settings, fdc, onPrint, onClose, onDownload }: {
  rows: SurveyPackageRow[]; date: string; settings: ViewSettings; fdc: Fdc;
  onPrint: () => void; onClose: () => void; onDownload: () => void;
}) {
  const { t, f } = useLanguage();
  return <main className="print-sheet survey-package mx-auto max-w-[850px] bg-card p-5 text-sm text-foreground sm:p-8">
    <div className="no-print mb-5 flex flex-wrap gap-2">
      <PackageAction action={onPrint}>{t("Skriv ut / spara som PDF")}</PackageAction>
      <PackageAction action={onDownload}>{t("Ladda ner paketets CSV igen")}</PackageAction>
      <PackageAction action={onClose}>{t("Stäng paketet")}</PackageAction>
      <p className="w-full text-muted-foreground">{t("Välj Spara som PDF i webbläsarens utskriftsfönster.")}</p>
    </div>
    <header className="mb-6 border-b border-border pb-4">
      <h1 className="font-display text-2xl font-semibold">{t("Undersökningspaket (topp 25)")}</h1>
      <p className="mt-2">{t("{{0}} verk i aktuell modellordning · {{1}}", [rows.length, date])}</p>
      {rows.length < 25 ? <p className="mt-1">{t("Färre än 25 kandidater: paketet innehåller alla {{0}} tillgängliga verk.", [rows.length])}</p> : null}
      <p className="mt-2">{t("Kostnad ≈ {{0}} € vid antagna 25 000 € per undersökning.", [f(rows.length * PLANNER_SURVEY_COST)])} <Chip kind="assumption">{t("antagande")}</Chip></p>
      <p className="mt-2 text-muted-foreground">{t("Paketet använder laddad screening och aktuella sparade analyser. Ingen ny AI-granskning startas.")}</p>
    </header>
    {rows.map((row) => <SurveyPackagePlant key={row.plant.id} row={row} date={date} settings={settings} fdc={fdc} />)}
  </main>;
}

function SurveyPackagePlant({ row, date, settings, fdc }: { row: SurveyPackageRow; date: string; settings: ViewSettings; fdc: Fdc }) {
  const { t, f } = useLanguage();
  const { plant: p, analysis, status } = row;
  const sources = analysis?.result.källor.filter((source) => isWebUrl(source.url)) ?? [];
  const map = `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}`;
  return <section className="survey-package-item mb-8 border-t border-border pt-5" aria-label={`${row.rank}. ${t(p.n)}`}>
    <h2 className="font-display text-xl font-semibold">{row.rank}. {t(p.n)} ({p.c})</h2>
    <p className="mt-1 text-xs text-muted-foreground">{p.id} · {date} · {t("Modellens egna siffror, ej validerade")}</p>
    <p className="mt-1 text-xs">{t("Datakällor")}: {t(SOURCE_LABEL[p.src] ?? p.src)} · HydroRIVERS · {p.ws === "sword" ? "SWORD v17c" : t("modellskattad bredd (extrapolering)")} · GloFAS / Open-Meteo</p>
    <div className="my-4 space-y-2 rounded-lg border border-border p-3">
      <p><Chip kind="observation">{t("observation")}</Chip> {t("Koordinater")}: {f(p.lat, 6)}, {f(p.lon, 6)} · {p.t} · {f(p.mw, 3)} MW</p>
      <p><a className="break-all text-primary underline" href={map} target="_blank" rel="noopener noreferrer">{t("Kartposition")}: {map}</a></p>
      <p><Chip kind="model">{t("modell")}</Chip> {t(KLASS_LABEL[row.modelClass])} · p2: {f(p.p2 * 100, 1)} % · {t("Koncentrationsbehov (modell)")}: {row.concentration === null ? t("saknas") : `×${f(row.concentration, 2)}`}</p>
      <p><Chip kind="assumption">{t("antagande")}</Chip> {t("Koncentration ×2 (antagande)")}</p>
      <p>{t("Is och vinter")}: <IceText plant={p} /></p>
      <p><Chip kind="unknown">{t("okänt")}</Chip> {t("Djup och hastighet kräver fältmätning.")}</p>
      <p>{t("Nästa mätning")}: {t(p.nm)}</p>
    </div>
    <h3 className="font-semibold">{t("Granskningsstatus")}: {t(status.status)}</h3>
    {!analysis ? <p className="mt-1 text-muted-foreground">{t("Ingen aktuell granskning för detta underlag")}</p> : <p className="mt-1 text-xs">{t("Aktuell sparad analys")}: {analysis.createdAt.slice(0, 10)} · {analysis.model}</p>}
    {status.reasons.length ? <ul className="mt-2 list-disc pl-5">{status.reasons.map((reason, i) => <li key={i}>{t(reason.text)}{reason.source ? <> · <a className="break-all underline" href={reason.source.url}>{reason.source.url}</a></> : null}</li>)}</ul> : null}
    {analysis ? <div className="mt-3">
      <h3 className="font-semibold">{t("Analysflaggor")}</h3>
      {analysis.result.röda_flaggor.length ? <ul className="mt-1 list-disc space-y-1 pl-5">{analysis.result.röda_flaggor.map((flag, i) => {
        const source = flag.typ === "webbkälla" ? sources.find((s) => s.id === flag.källa_id) : undefined;
        return <li key={i}><b>{t(flag.allvar)}</b> · {t(flag.typ)}: {t(flag.text)}{source ? <> · <a className="break-all underline" href={source.url}>{source.url}</a></> : null}</li>;
      })}</ul> : <p>{t("Inga analysflaggor i den aktuella analysen.")}</p>}
      <h3 className="mt-3 font-semibold">{t("Källor")}</h3>
      {sources.length ? <ul className="mt-1 list-disc space-y-2 pl-5">{sources.map((source) => <li key={source.id}>
        <a className="break-all underline" href={source.url}>{source.titel} · {source.url}</a><p>{source.utgivare} · {t("Hämtad")}: {source.hämtad}</p><p>{source.stöd}</p>
      </li>)}</ul> : <p>{t("Ingen verifierad webbkälla")}</p>}
    </div> : null}
    <h3 className="mt-5 border-t border-border pt-4 font-display text-lg font-semibold">{t("Fältplan · modell och antagande")}</h3>
    <FieldPlanContent plant={p} fdc={fdc} settings={settings} />
  </section>;
}