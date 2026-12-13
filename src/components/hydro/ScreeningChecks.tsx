import { useMemo, useState } from "react";
import { klass, needsLocalCheck } from "@/lib/hydro/model";
import { BASELINE_NOTICE, referenceEvidence } from "@/lib/hydro/screening-evidence";
import type { Plant, RankSettings } from "@/lib/hydro/types";
import { ACT_BUTTON } from "./bits";
import { useLanguage } from "./LanguageProvider";

/** Unranked checks remain separate from the comparable numeric top-25 pool. */
export function ScreeningChecks({ plants, settings, onInspect }: { plants: Plant[]; settings: RankSettings; onInspect: (id: string) => void }) {
  const { t, f } = useLanguage();
  const [id, setId] = useState("");
  const pool = useMemo(() => plants.filter((p) => !settings.country || p.c === settings.country), [plants, settings.country]);
  const checks = useMemo(() => pool.filter(needsLocalCheck).toSorted((a, b) => a.n.localeCompare(b.n)), [pool]);
  const reference = pool.find((p) => referenceEvidence(p));
  const selected = checks.find((p) => p.id === id) ?? reference ?? checks[0];
  const green = pool.filter((p) => klass(p, settings.k) === "promising").length;
  const yellow = pool.filter((p) => klass(p, settings.k) === "uncertain").length;
  return <section aria-label={t("Referensfall och kompletteringar")} className="border-b border-border px-5 py-4 text-xs">
    <h2 className="font-display text-sm font-semibold">{t("Referensfall och kompletteringar")}</h2>
    <p className="mt-2 text-muted-foreground">{t("{{0}} gröna · {{1}} gula · {{2}} behöver lokala underlag", [f(green), f(yellow), f(checks.length)])}</p>
    <p className="mt-1 text-muted-foreground">{t("{{0}} pumpkraftverk kvar utanför screeningen. Topp 25 och dess modellvärden är oförändrade.", [f(pool.filter((p) => p.t === "HPHS").length)])}</p>
    <p className="mt-2">{t("Tidigare modellavslag återkommer som kompletteringsfall, inte som verifierade kandidater. De ligger utanför den numeriska listan och dess summeringar.")}</p>
    {reference ? <button type="button" className={`${ACT_BUTTON} mt-3 w-full justify-center`} onClick={() => onInspect(reference.id)}>{t("Svartåfors · dokumenterat turbintest")}</button> : null}
    <details className="mt-3">
      <summary className="cursor-pointer font-semibold text-primary">{t("Visa verk som behöver komplettering")}</summary>
      <p className="my-2 text-muted-foreground">{t(BASELINE_NOTICE)}</p>
      <label htmlFor="local-check-plant" className="block">{t("Verk att kontrollera")}</label>
      <select id="local-check-plant" value={selected?.id ?? ""} onChange={(event) => setId(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-card p-2">
        {checks.map((p) => <option key={p.id} value={p.id}>{referenceEvidence(p)?.name ?? t(p.n)} · {p.c} · {p.id}</option>)}
      </select>
      <button type="button" className={`${ACT_BUTTON} mt-2`} disabled={!selected} onClick={() => { if (selected) onInspect(selected.id); }}>{t("Öppna kompletteringsfall")}</button>
    </details>
  </section>;
}