import { needsLocalCheck } from "@/lib/hydro/model";
import { BASELINE_NOTICE, LOCAL_CHECK_REASON, referenceEvidence } from "@/lib/hydro/screening-evidence";
import type { Plant } from "@/lib/hydro/types";
import { Chip } from "./bits";
import { useLanguage } from "./LanguageProvider";

/** The same source and uncertainty disclosure in screen, field plan and print package. */
export function ScreeningEvidence({ plant }: { plant: Plant }) {
  const { t } = useLanguage();
  const reference = referenceEvidence(plant);
  return <div className="my-3 space-y-2 rounded-lg border border-caution-border bg-caution p-3 text-xs leading-relaxed text-foreground">
    <p><Chip kind="model">{t("modell")}</Chip> {t(BASELINE_NOTICE)}</p>
    {needsLocalCheck(plant) ? <p><Chip kind="unknown">{t("okänt")}</Chip> {t(LOCAL_CHECK_REASON)}</p> : null}
    {reference ? <div className="space-y-2">
      <p className="font-semibold">{reference.name} · {t(reference.label)}</p>
      <p>{t(reference.notice)}</p>
      <p>{t(reference.imagery.notice)} <a href={reference.imagery.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{t("Flygbildens metadata")}</a></p>
      <p>{t("Saknas för omkalibrering")}: {reference.missing.map((text) => t(text)).join(" · ")}</p>
      <ul className="space-y-1">{reference.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{t(source.title)}</a> · {source.publisher} · {source.date}</li>)}</ul>
    </div> : null}
  </div>;
}