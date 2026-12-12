import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Controls } from "./Controls";
import { RatingControls, WeightControl } from "./RatingControls";
import { DEFAULT_SETTINGS, type ViewSettings } from "./settings";
import type { RatingsState } from "./use-ratings";
import { useLanguage } from "./LanguageProvider";
import { ACT_BUTTON } from "./bits";

const ADVANCED_KEYS = ["pmin", "unsuit", "hphs", "mastr", "aiWeight", "ice", "iceFreePct"] satisfies (keyof ViewSettings)[];

export function SelectionCard({ settings, countries, onChange, candidates, ratings }: {
  settings: ViewSettings;
  countries: string[];
  onChange: (patch: Partial<ViewSettings>) => void;
  candidates: number;
  ratings: RatingsState;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(true);
  const [more, setMore] = useState(false);
  const [assess, setAssess] = useState(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("hydro-selection-open");
      setOpen(saved === null ? window.matchMedia("(min-width: 900px)").matches : saved === "true");
    } catch {
      setOpen(window.matchMedia("(min-width: 900px)").matches);
    }
  }, []);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try { sessionStorage.setItem("hydro-selection-open", String(next)); } catch { /* Session preference is optional. */ }
  };
  const changed = ADVANCED_KEYS.filter((key) => settings[key] !== DEFAULT_SETTINGS[key]).length;
  const count = Object.keys(ratings.snapshot?.scores ?? {}).length;
  const onWeight = (aiWeight: number) => onChange({ aiWeight });
  return <section aria-label={t("Urval och rangordning")} className="shrink-0 border-b border-border px-4 py-3">
    <button type="button" onClick={toggle} aria-expanded={open} aria-controls="selection-content" className="flex w-full cursor-pointer items-center justify-between rounded text-left font-display text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-ring">
      {t("Urval och rangordning")}<ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    <div id="selection-content" hidden={!open} className="mt-2">
      <Controls section="scenario" settings={settings} countries={countries} onChange={onChange} />
      <div className="mt-2">
        {count ? <><WeightControl weight={settings.aiWeight} onWeight={onWeight} id="ai-weight-compact" /><p className="text-xs text-muted-foreground">{count} / {candidates} {t(" kandidater har AI-betyg")}</p></> : null}
        {!count ? <div className="flex items-center justify-between gap-2">
          <span className="text-xs">{t("Rangordning: modell")}</span>
          <button type="button" onClick={() => setAssess(true)} className={`${ACT_BUTTON} py-1`}>{t("AI-bedöm kandidater")}</button>
        </div> : null}
      </div>
      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} aria-controls="selection-advanced" className="mt-2 flex w-full cursor-pointer items-center gap-1.5 rounded text-xs font-semibold text-primary focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronDown className={`size-3.5 ${more ? "rotate-180" : ""}`} />{t("Fler val")}
        {changed ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">· {changed} {t("ändrade")}</span> : null}
      </button>
      <div id="selection-advanced" hidden={!more} className="mt-3 space-y-3 border-t border-border pt-2">
        <fieldset><legend className="text-xs font-semibold">{t("Urval")}</legend><Controls section="selection" settings={settings} countries={countries} onChange={onChange} /></fieldset>
        <fieldset><legend className="mb-2 text-xs font-semibold">{t("Rangordning")}</legend>
          <RatingControls weight={settings.aiWeight} onWeight={onWeight} candidates={candidates} ratings={ratings} />
          {count ? <button type="button" onClick={() => setAssess(true)} className={`${ACT_BUTTON} mt-2`}>{t("AI-bedöm kandidater")}</button> : null}
          <Controls section="ice" settings={settings} countries={countries} onChange={onChange} />
        </fieldset>
      </div>
    </div>
    <Dialog open={assess} onOpenChange={setAssess}><DialogContent className="max-h-[85vh] overflow-auto">
      <DialogHeader><DialogTitle>{t("AI-bedöm kandidater")}</DialogTitle><DialogDescription>{t("AI-bedöm toppkandidater")}</DialogDescription></DialogHeader>
      <RatingControls mode="assessment" weight={settings.aiWeight} onWeight={onWeight} candidates={candidates} ratings={ratings} />
    </DialogContent></Dialog>
  </section>;
}