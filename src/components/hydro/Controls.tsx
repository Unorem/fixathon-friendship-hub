import { f, SCENARIO_HINT, SCENARIO_LABEL } from "@/lib/hydro/format";
import { SCENARIOS } from "@/lib/hydro/types";
import { cn } from "@/lib/utils";

import type { ViewSettings } from "./settings";

const LABEL = "mt-1.5 mb-0.5 block text-[12.5px] text-muted-foreground";
const NUMBER = "ml-1 w-16 rounded-md border border-border bg-card px-1.5 py-0.5 text-[12.5px] text-foreground";

/** Scenario switch and filters, floating over the map. */
export function Controls({
  settings,
  countries,
  onChange,
}: {
  settings: ViewSettings;
  countries: string[];
  onChange: (patch: Partial<ViewSettings>) => void;
}) {
  return (
    <div className="absolute top-2.5 left-2.5 z-10 max-h-[calc(100%-130px)] w-[300px] max-w-[calc(100%-20px)] overflow-auto rounded-[10px] bg-card/95 px-3 py-2.5 shadow-md">
      <h3 className="mb-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        Hur mycket kan fåran koncentrera flödet?
      </h3>
      <div className="mb-1 flex overflow-hidden rounded-lg border border-border">
        {SCENARIOS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={settings.k === k}
            onClick={() => onChange({ k })}
            className={cn(
              "flex-1 cursor-pointer border-l border-border px-1 py-1.5 text-[12.5px] first:border-l-0",
              settings.k === k ? "bg-primary text-primary-foreground" : "bg-card text-foreground",
            )}
          >
            {SCENARIO_LABEL[k]}
          </button>
        ))}
      </div>
      <p className="mt-0.5 mb-2 text-xs text-muted-foreground">{SCENARIO_HINT[settings.k]}</p>

      <label className={LABEL} htmlFor="pmin">
        Dölj verk under <b>{f(settings.pmin * 100)} %</b> sannolikhet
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

      <label className={LABEL} htmlFor="cty">
        Land
      </label>
      <select
        id="cty"
        value={settings.country}
        onChange={(e) => onChange({ country: e.target.value })}
        className="w-full rounded-md border border-border bg-card px-1.5 py-1 text-[13px]"
      >
        <option value="">Hela Europa</option>
        {countries.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <details className="mt-1.5">
        <summary className="cursor-pointer text-[12.5px] font-semibold text-primary">Fler val</summary>
        <label className={LABEL}>
          <input
            type="checkbox"
            checked={settings.unsuit}
            onChange={(e) => onChange({ unsuit: e.target.checked })}
          />{" "}
          visa uteslutna verk (grå)
        </label>
        <label className={LABEL}>
          <input type="checkbox" checked={settings.hphs} onChange={(e) => onChange({ hphs: e.target.checked })} />{" "}
          inkludera pumpkraftverk
        </label>
        <label className={LABEL}>
          <input type="checkbox" checked={settings.mastr} onChange={(e) => onChange({ mastr: e.target.checked })} />{" "}
          inkludera små tyska verk (MaStR; osäker position, saknar fallhöjd)
        </label>
        <label className={LABEL}>
          <input type="checkbox" checked={settings.ice} onChange={(e) => onChange({ ice: e.target.checked })} /> räkna
          med isrisk i rangordningen (modell + antagande)
        </label>
        <label className={LABEL}>
          Isfri andel vid kraftig is (antagande, %)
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
        <label className={LABEL}>
          <input type="checkbox" checked={settings.tiles} onChange={(e) => onChange({ tiles: e.target.checked })} />{" "}
          gatukarta som bakgrund (kräver internet)
        </label>
      </details>
    </div>
  );
}

const LEGEND = [
  { color: "bg-[#1f9d62]", label: "Prioriterad kandidat", title: "P ≥ 50 % i valt scenario" },
  { color: "bg-[#e6b422]", label: "Kandidat", title: "Ej utesluten, lägre P" },
  { color: "bg-[#c6d0d2]", label: "Utesluten", title: "Klarar inte kriterierna ens om flödet pressas ihop ×5" },
];

export function Legend() {
  return (
    <div className="absolute bottom-5 left-2.5 z-10 rounded-[10px] bg-card/95 px-2.5 py-1.5 text-xs shadow-md">
      {LEGEND.map((l) => (
        <div key={l.label} title={l.title} className="my-0.5 flex items-center gap-1.5">
          <span className={cn("inline-block size-3 rounded-full border border-card ring-1 ring-black/15", l.color)} />
          {l.label}
        </div>
      ))}
      <div className="text-muted-foreground">Större prick = mer förväntad energi</div>
    </div>
  );
}
