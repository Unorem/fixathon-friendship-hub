import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Controls } from "./Controls";
import { DEFAULT_SETTINGS, type ViewSettings } from "./settings";
import { useLanguage } from "./LanguageProvider";

const ADVANCED_KEYS = ["pmin", "unsuit", "hphs", "mastr", "ice", "iceFreePct"] satisfies (keyof ViewSettings)[];

export function SelectionCard({ settings, countries, onChange }: {
  settings: ViewSettings;
  countries: string[];
  onChange: (patch: Partial<ViewSettings>) => void;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(true);
  const [more, setMore] = useState(false);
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
  return <section aria-label={t("Urval och rangordning")} className="shrink-0 border-b border-border px-4 py-3">
    <button type="button" onClick={toggle} aria-expanded={open} aria-controls="selection-content" className="flex w-full cursor-pointer items-center justify-between rounded text-left font-display text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-ring">
      {t("Urval och rangordning")}<ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    <div id="selection-content" hidden={!open} className="mt-2">
      <Controls section="scenario" settings={settings} countries={countries} onChange={onChange} />
      <p className="mt-2 text-xs">{t("Rangordning: modell")}</p>
      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} aria-controls="selection-advanced" className="mt-2 flex w-full cursor-pointer items-center gap-1.5 rounded text-xs font-semibold text-primary focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronDown className={`size-3.5 ${more ? "rotate-180" : ""}`} />{t("Fler val")}
        {changed ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">· {changed} {t("ändrade")}</span> : null}
      </button>
      <div id="selection-advanced" hidden={!more} className="mt-3 space-y-3 border-t border-border pt-2">
        <fieldset><legend className="text-xs font-semibold">{t("Urval")}</legend><Controls section="selection" settings={settings} countries={countries} onChange={onChange} /></fieldset>
        <fieldset><legend className="mb-2 text-xs font-semibold">{t("Rangordning")}</legend>
          <Controls section="ice" settings={settings} countries={countries} onChange={onChange} />
        </fieldset>
      </div>
    </div>
  </section>;
}