import { useLanguage } from "./LanguageProvider";
import { Info, Maximize2 } from "lucide-react";

import { SCENARIO_HINT, SCENARIO_LABEL } from "@/lib/hydro/format";
import { SCENARIOS } from "@/lib/hydro/types";
import { cn } from "@/lib/utils";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import type { ViewSettings } from "./settings";

const LABEL = "mt-1.5 mb-0.5 block text-[12.5px] text-muted-foreground";
const NUMBER =
  "ml-1 w-16 rounded-md border border-border bg-card px-1.5 py-0.5 text-[12.5px] text-foreground";

/** Existing controls grouped for the selection card. */
export function Controls({
  settings,
  countries,
  onChange,
  section,
}: {
  section: "scenario" | "selection" | "ice";
  settings: ViewSettings;
  countries: string[];
  onChange: (patch: Partial<ViewSettings>) => void;
}) {
  const { t, f } = useLanguage();
  return (
    <div>
      {section === "scenario" ? <>
      <div className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
        {t("Hur mycket kan fåran koncentrera flödet?")}
        <TooltipProvider><Tooltip><TooltipTrigger asChild>
          <button type="button" aria-label={t("Om scenariot")} className="rounded p-0.5 focus-visible:ring-2 focus-visible:ring-ring"><Info className="size-3.5" /></button>
        </TooltipTrigger><TooltipContent className="max-w-72">{t(SCENARIO_HINT[settings.k])}</TooltipContent></Tooltip></TooltipProvider>
      </div>
      <div className="mb-1.5 flex gap-0.5 rounded-lg bg-muted p-0.5">
        {SCENARIOS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={settings.k === k}
            onClick={() => onChange({ k })}
            className={cn(
              "flex-1 cursor-pointer rounded-md px-1 py-1.5 text-[12px] font-medium transition-colors",
              settings.k === k
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-card hover:text-foreground",
            )}
          >
            {t(SCENARIO_LABEL[k])}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3"><label className="text-xs text-muted-foreground" htmlFor="cty">
        {t("Land")}
      </label>
      <select
        id="cty"
        value={settings.country}
        onChange={(e) => onChange({ country: e.target.value })}
        className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 text-[13px]"
      >
        <option value="">{t("Hela Europa")}</option>
        {countries.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select></div>
      </> : null}

      {section === "selection" ? <>
      <label className={LABEL} htmlFor="pmin">
        {t("Dölj verk under ")}
        <b>{f(settings.pmin * 100)} %</b> {t(" sannolikhet")}
      </label>
      <input
        id="pmin"
        type="range"
        min={0}
        max={0.9}
        step={0.05}
        value={settings.pmin}
        onChange={(e) => onChange({ pmin: Number(e.target.value) })}
        className="w-full accent-primary"
      />

        <label className={LABEL}>
          <input
            type="checkbox"
            checked={settings.unsuit}
            onChange={(e) => onChange({ unsuit: e.target.checked })}
          />{" "}
          {t("visa uteslutna verk (grå)")}
        </label>
        <label className={LABEL}>
          <input
            type="checkbox"
            checked={settings.hphs}
            onChange={(e) => onChange({ hphs: e.target.checked })}
          />{" "}
          {t("inkludera pumpkraftverk")}
        </label>
        <label className={LABEL}>
          <input
            type="checkbox"
            checked={settings.mastr}
            onChange={(e) => onChange({ mastr: e.target.checked })}
          />{" "}
          {t("inkludera små tyska verk (MaStR; osäker position, saknar fallhöjd)")}
        </label>
      </> : null}
      {section === "ice" ? <>
        <label className={LABEL}>
          <input
            type="checkbox"
            checked={settings.ice}
            onChange={(e) => onChange({ ice: e.target.checked })}
          />{" "}
          {t("räkna med isrisk i rangordningen (modell + antagande)")}
        </label>
        <label className={LABEL}>
          {t("Isfri andel vid kraftig is (antagande, %)")}
          <input
            type="number"
            min={20}
            max={100}
            step={5}
            value={settings.iceFreePct}
            onChange={(e) => onChange({ iceFreePct: Number(e.target.value) })}
            className={NUMBER}
          />
        </label>
      </> : null}
    </div>
  );
}

const LEGEND = [
  { color: "bg-map-promising", label: "Prioriterad kandidat", title: "P ≥ 50 % i valt scenario" },
  { color: "bg-map-uncertain", label: "Kandidat", title: "Ej utesluten, lägre P" },
  {
    color: "bg-map-excluded",
    label: "Utesluten",
    title: "Klarar inte kriterierna ens om flödet pressas ihop ×5",
  },
];

export function Legend() {
  const { t } = useLanguage();
  return (
    <div className="panel-float absolute bottom-6 left-3 z-10 px-3 py-2 text-xs">
      {LEGEND.map((l) => (
        <div key={l.label} title={t(l.title)} className="my-0.5 flex items-center gap-1.5">
          <span
            className={cn(
              "inline-block size-3 rounded-full border border-card ring-1 ring-foreground/15",
              l.color,
            )}
          />
          {t(l.label)}
        </div>
      ))}
      <div className="text-muted-foreground">{t("Större prick = mer förväntad energi")}</div>
    </div>
  );
}

const BASEMAPS = [
  { tiles: false, label: "Enkel" },
  { tiles: true, label: "Gatukarta" },
];

/** Map background switch and a way back to the whole of Europe. */
export function MapTools({
  tiles,
  onTiles,
  onReset,
}: {
  tiles: boolean;
  onTiles: (tiles: boolean) => void;
  onReset: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="panel-float absolute right-3 bottom-12 z-10 flex items-center gap-1 p-1 text-xs">
      <div role="group" aria-label={t("Kartbakgrund")} className="flex gap-0.5">
        {BASEMAPS.map((b) => (
          <button
            key={t(b.label)}
            type="button"
            aria-pressed={tiles === b.tiles}
            onClick={() => onTiles(b.tiles)}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1.5 font-medium transition-colors",
              tiles === b.tiles
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {t(b.label)}
          </button>
        ))}
      </div>
      <button
        type="button"
        title={t("Visa hela Europa")}
        aria-label={t("Visa hela Europa")}
        onClick={onReset}
        className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Maximize2 className="size-4" />
      </button>
    </div>
  );
}
