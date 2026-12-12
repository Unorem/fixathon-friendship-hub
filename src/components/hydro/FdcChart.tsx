import { useLanguage } from "./LanguageProvider";

import { neededFlow, shareAbove } from "@/lib/hydro/model";
import type { Fdc, Plant, Scenario } from "@/lib/hydro/types";

const W = 340;
const H = 160;
const L = 34;
const R = 8;
const T = 8;
const B = 32;

/** Modelled flow-duration curve with the flow the zone needs drawn across it. */
export function FdcChart({
  plant,
  fdc,
  k,
  className,
}: {
  plant: Plant;
  fdc: Fdc;
  k: Scenario;
  className?: string;
}) {
  const { t, f } = useLanguage();
  const e = fdc.exceedance_pct;
  const top = plant.q50 * (fdc.p90[0] ?? 1);
  const x = (pct: number) => L + ((W - L - R) * pct) / 100;
  const y = (v: number) => T + (H - T - B) * (1 - Math.min(v, top * 1.02) / top / 1.02);
  const line = (shape: number[]) =>
    e.map((pct, i) => `${x(pct)},${y(plant.q50 * (shape[i] ?? 0))}`);
  const need = neededFlow(plant, k);
  const ny = y(need);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className ?? "my-1.5 block h-auto w-full"} role="img">
      <title>{t("Varaktighetskurva")}</title>
      <polygon
        points={`${line(fdc.p90).join(" ")} ${line(fdc.p10).toReversed().join(" ")}`}
        className="fill-primary/15"
      />
      <polyline
        points={line(fdc.median).join(" ")}
        fill="none"
        className="stroke-primary"
        strokeWidth={2}
      />
      <line
        x1={L}
        x2={W - R}
        y1={ny}
        y2={ny}
        className="stroke-destructive"
        strokeDasharray="4 3"
      />
      <line
        x1={x(50)}
        x2={x(50)}
        y1={T}
        y2={H - B}
        className="stroke-neutral"
        strokeDasharray="2 3"
      />
      <text
        x={L + 6}
        y={ny > H - B - 14 ? ny - 5 : ny + 12}
        className="fill-destructive stroke-card text-[10px] font-semibold"
        strokeWidth={3}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {t("behövs ")}
        {f(need)} {t(" m³/s")}
      </text>
      <g className="fill-muted-foreground text-[10px]">
        <text x={L} y={H - 16}>
          0 %
        </text>
        <text x={x(50)} y={H - 16} textAnchor="middle">
          50 %
        </text>
        <text x={W - R} y={H - 16} textAnchor="end">
          100 %
        </text>
        <text x={(L + W - R) / 2} y={H - 1} textAnchor="middle">
          {t("andel av tiden flödet överskrids")}
        </text>
        <text x={L - 4} y={T + 8} textAnchor="end">
          {f(top)}
        </text>
        <text x={L - 4} y={H - B} textAnchor="end">
          0
        </text>
      </g>
    </svg>
  );
}

export function fdcShare(plant: Plant, fdc: Fdc, k: Scenario): number {
  return shareAbove(plant, fdc, neededFlow(plant, k));
}
