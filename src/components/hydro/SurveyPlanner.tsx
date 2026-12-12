import { useMemo, useState } from "react";
import { surveyComparison, surveyCosts, type SurveyPoint } from "@/lib/hydro/survey-planner";
import type { Plant } from "@/lib/hydro/types";
import { useLanguage } from "./LanguageProvider";
import { Chip, SectionTitle } from "./bits";

const W = 340;
const H = 160;
const L = 30;
const R = 8;
const T = 12;
const B = 32;
const x = (n: number) => L + (n / 100) * (W - L - R);

function SurveyReadout({ point }: { point: SurveyPoint }) {
  const { t, f } = useLanguage();
  const cost = surveyCosts(point);
  return <div className="space-y-1 text-[12px] leading-relaxed">
    <p>{t("{{0}} undersökningar: ≈ {{1}} förväntade träffar (modell), ≈ {{2}} (största floderna först), ≈ {{3}} (slump).", [point.n, f(point.model, 1), f(point.rivers, 1), f(point.random, 1)])}</p>
    <p className="text-muted-foreground">{t("Kostnad ≈ {{0}} € vid antagna 25 000 € per undersökning.", [f(cost.total)])} <Chip kind="assumption">{t("antagande")}</Chip></p>
    <p className="text-muted-foreground">{t("Kostnad per förväntad träff: {{0}} (modell), {{1}} (största floderna först).", [cost.model === null ? t("kan inte beräknas") : `${f(cost.model)} €`, cost.rivers === null ? t("kan inte beräknas") : `${f(cost.rivers)} €`])}</p>
  </div>;
}

/** Comparison under the model's own probabilities, not a validation of the ranking. */
export function SurveyPlanner({ list }: { list: ReadonlyArray<Plant> }) {
  const { t, f } = useLanguage();
  const points = useMemo(() => surveyComparison(list), [list]);
  const [inspected, setInspected] = useState<number | null>(null);
  const fixed = points[Math.min(25, list.length)] ?? points[0];
  const current = inspected === null ? undefined : points[Math.min(inspected, points.length - 1)];
  const max = Math.max(1, ...points.flatMap((p) => [p.model, p.rivers, p.random]));
  const y = (hits: number) => T + (H - T - B) * (1 - hits / max);
  const line = (key: "model" | "rivers" | "random") => points.map((p) => `${x(p.n)},${y(p[key])}`).join(" ");
  const limit = points.length - 1;
  return <section data-intro-target="planner" aria-label={t("Vad köper N undersökningar?")} className="border-b border-border px-5 py-4">
    <SectionTitle>{t("Vad köper N undersökningar?")} <Chip kind="model">{t("modell")}</Chip></SectionTitle>
    <p className="text-[11px] text-muted-foreground">{t("Förväntade träffar vid ×2 · {{0}} kandidater i aktuellt urval", [f(list.length)])}</p>
    {limit ? <>
      <button type="button" className="my-2 block w-full cursor-crosshair rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={t("Läs diagrammet: använd vänster och höger pil, Home eller End. Tryck eller peka för att läsa ett värde.")}
        onFocus={() => setInspected(Math.min(25, limit))}
        onBlur={() => setInspected(null)}
        onPointerLeave={() => setInspected(null)}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const n = Math.round(((event.clientX - rect.left) / rect.width * W - L) / (W - L - R) * 100);
          setInspected(Math.min(limit, Math.max(1, n)));
        }}
        onClick={(event) => {
          if (event.detail === 0) setInspected(Math.min(25, limit));
          else {
            const rect = event.currentTarget.getBoundingClientRect();
            const n = Math.round(((event.clientX - rect.left) / rect.width * W - L) / (W - L - R) * 100);
            setInspected(Math.min(limit, Math.max(1, n)));
          }
        }}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          setInspected((previous) => event.key === "Home" ? 1 : event.key === "End" ? limit : Math.min(limit, Math.max(1, (previous ?? Math.min(25, limit)) + (event.key === "ArrowRight" ? 1 : -1))));
        }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Förväntade träffar per antal undersökningar")} className="block h-auto w-full">
          {[0, 0.5, 1].map((fraction) => <g key={fraction}>
            <line x1={L} x2={W - R} y1={y(max * fraction)} y2={y(max * fraction)} className="stroke-border" />
            <text x={L - 4} y={y(max * fraction) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">{f(max * fraction, 1)}</text>
          </g>)}
          <polyline points={line("model")} fill="none" className="stroke-primary" strokeWidth={2} />
          <polyline points={line("rivers")} fill="none" className="stroke-neutral" strokeWidth={2} strokeDasharray="6 3" />
          <polyline points={line("random")} fill="none" className="stroke-info" strokeWidth={2} strokeDasharray="2 3" />
          <line x1={x(current?.n ?? fixed?.n ?? 0)} x2={x(current?.n ?? fixed?.n ?? 0)} y1={T} y2={H - B} className="stroke-muted-foreground" strokeDasharray="3 3" />
          {[0, 25, 50, 75, 100].map((n) => <text key={n} x={x(n)} y={H - 16} textAnchor={n === 100 ? "end" : "middle"} className="fill-muted-foreground text-[10px]">{n}</text>)}
          <text x={(L + W - R) / 2} y={H - 1} textAnchor="middle" className="fill-muted-foreground text-[10px]">{t("Antal undersökningar")}</text>
        </svg>
      </button>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
        <span className="text-primary">{t("Modellens ordning")} ━</span>
        <span className="text-unknown">{t("Största floderna först")} ┅</span>
        <span className="text-info">{t("Slump")} ···</span>
      </div>
      {fixed ? <SurveyReadout point={fixed} /> : null}
      {current && current.n !== fixed?.n ? <div className="mt-2 rounded-lg bg-muted p-2" aria-live="polite"><SurveyReadout point={current} /></div> : null}
      {list.length < 25 ? <p className="mt-2 text-[11px] text-muted-foreground">{t("Urvalet har färre än 25 kandidater; beräkningen använder alla {{0}}.", [list.length])}</p> : null}
    </> : <p className="my-2 text-[12px] text-muted-foreground">{t("Inga kandidater i aktuellt urval. Ingen undersökningskostnad beräknas.")}</p>}
    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{t("Modellens egna sannolikheter, inte validerade mot verkliga platser. Jämförelsen är delvis cirkulär.")}</p>
  </section>;
}