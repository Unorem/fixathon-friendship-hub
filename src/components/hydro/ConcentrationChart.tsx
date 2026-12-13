import { neededFlow } from "@/lib/hydro/model";
import type { Plant } from "@/lib/hydro/types";
import { Chip } from "./bits";
import { useLanguage } from "./LanguageProvider";

const WIDTH = 340;
const LEFT = 12;
const RIGHT = 328;
const axisX = (value: number) => LEFT + ((Math.min(6, Math.max(1, value)) - 1) / 5) * (RIGHT - LEFT);
/** Same unit-discharge requirement as neededFlow; display only, never a ranking input. */
export function concentrationGeometry(plant: Plant) {
  const median = plant.q50 > 0 ? neededFlow(plant, 1) / plant.q50 : NaN;
  if (!Number.isFinite(median) || median < 0) return null;
  return { median, x: axisX(median), low: axisX(plant.cr10), high: axisX(plant.cr90), aboveFive: median > 5, outsideAxis: median < 1 || median > 6 };
}

export function ConcentrationChart({ plant }: { plant: Plant }) {
  const { t, f } = useLanguage();
  const chart = concentrationGeometry(plant);
  const description = chart ? t("Behöver ca ×{{0}} (×{{1}}–×{{2}}). Älven är {{3}} m bred, så kanalen måste vara ≲ {{4}} m.", [f(chart.median, 1), f(plant.cr10, 1), f(plant.cr90, 1), f(plant.w), f(Math.max(plant.wmax, 0))]) : t("Koncentrationskravet kan inte beräknas: medianflöde saknas.");
  return <div className="my-2 min-w-0">
    {chart ? <svg viewBox={`0 0 ${WIDTH} 40`} className="block h-10 w-full" preserveAspectRatio="none" role="img" aria-label={description}>
      <title>{description}</title>
      <rect x={LEFT} y={13} width={(RIGHT - LEFT) * 4 / 5} height={14} rx={3} className="fill-muted" />
      <text x={LEFT + 4} y={9} className="fill-muted-foreground text-[9px]">{t("rimligt spann (antagande)")}</text>
      <line x1={LEFT} x2={RIGHT} y1={28} y2={28} className="stroke-border" />
      <g className="stroke-muted-foreground" strokeWidth={1.5}>
        <line x1={chart.low} x2={chart.high} y1={20} y2={20} />
        <line x1={chart.low} x2={chart.low} y1={16} y2={24} />
        <line x1={chart.high} x2={chart.high} y1={16} y2={24} />
      </g>
      {chart.outsideAxis ? <path d={chart.median > 6 ? `M ${RIGHT - 6} 16 L ${RIGHT} 20 L ${RIGHT - 6} 24` : `M ${LEFT + 6} 16 L ${LEFT} 20 L ${LEFT + 6} 24`} fill="none" className="stroke-muted-foreground" strokeWidth={2} /> : <circle cx={chart.x} cy={20} r={3.5} className="fill-muted-foreground stroke-card" />}
      {[1, 2, 3, 5].map((value) => {
        const x = LEFT + ((value - 1) / 5) * (RIGHT - LEFT);
        return <g key={value}><line x1={x} x2={x} y1={28} y2={31} className="stroke-border" /><text x={x} y={39} textAnchor="middle" className="fill-muted-foreground text-[9px]">×{value}</text></g>;
      })}
    </svg> : null}
    <p className="mt-1">{chart?.aboveFive ? t("Äldre modellen behöver mer än ×5. Lokal turbinposition måste kontrolleras.") : description}</p>
    {chart?.outsideAxis ? <p className="text-[11px]">{t("Markeringen ligger utanför axeln ×1–×6: ×{{0}}.", [f(chart.median, 1)])}</p> : null}
    <p className="mt-1 text-[11px] text-muted-foreground">{t("Hur mycket flödet verkligen koncentreras är okänt. Mät kanalbredden vid utloppet.")} <Chip kind="assumption">{t("antagande")}</Chip></p>
  </div>;
}
