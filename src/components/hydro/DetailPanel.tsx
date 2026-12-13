import { useLanguage } from "./LanguageProvider";
import { ClipboardList, Telescope } from "lucide-react";

import { iceClass, SOURCE_LABEL } from "@/lib/hydro/format";
import { iceFactor, iceFreeShare, klass, pk } from "@/lib/hydro/model";
import type { Fdc, Plant } from "@/lib/hydro/types";
import { cn } from "@/lib/utils";

import {
  ACT_BUTTON,
  AgentMark,
  Box,
  Check,
  Chip,
  CTA_BUTTON,
  SectionTitle,
  type LightColor,
} from "./bits";
import { ConcentrationChart } from "./ConcentrationChart";
import { FdcChart, fdcShare } from "./FdcChart";
import type { ViewSettings } from "./settings";
import { BASELINE_NOTICE, LOCAL_CHECK_REASON, LOCAL_NEXT_MEASUREMENT } from "@/lib/hydro/screening-evidence";
import { ScreeningEvidence } from "./ScreeningEvidence";

const VERDICT = {
  promising: { label: "Prioriterad kandidat: undersök först", cls: "bg-success" },
  uncertain: { label: "Kandidat: kan inte uteslutas", cls: "bg-warning" },
  unsuitable: { label: "Utesluten av screeningen", cls: "bg-neutral" },
  check: { label: "Komplettera underlag", cls: "bg-warning" },
};

export function IceText({ plant }: { plant: Plant }) {
  const { t, f } = useLanguage();
  if (!plant.ip) return <>{t("saknas")}</>;
  const c = iceClass(plant.ip);
  return plant.isrc === "s" ? (
    <>
      {t("SWORD-isklass ")}
      {c} {t(" (skala 0–2) ")}
      <Chip kind="model">{t("satellit")}</Chip>
    </>
  ) : (
    <>
      {t("modellerad isklass ")}
      {c} {t(" (skala 0–2; P klass 2 = ")}
      {f(plant.ip[2] * 100)} %){" "}
      <Chip kind="assumption">{t("modell ur position, ej kontrollerad")}</Chip>
    </>
  );
}

function iceLight(p: Plant): LightColor {
  if (!p.ip) return "x";
  if (p.ip[2] >= 0.5) return "r";
  return p.ip[1] + p.ip[2] >= 0.5 ? "a" : "g";
}

/** What the screening says about one plant, as a traffic-light checklist. */
export function DetailPanel({
  plant: p,
  fdc,
  settings,
  hasSavedAnalysis,
  onPlan,
  onAgent,
  onAnalysis,
}: {
  plant: Plant;
  fdc: Fdc;
  settings: ViewSettings;
  hasSavedAnalysis: boolean;
  onPlan: () => void;
  onAgent: () => void;
  onAnalysis: () => void;
}) {
  const { t, f } = useLanguage();
  const k = settings.k;
  const cls = klass(p, k);
  const prob = pk(p, k);
  const ia = iceFactor(p, settings);
  const share = fdcShare(p, fdc, k);
  return (
    <div>
      <div className="font-display text-[22px] leading-tight font-semibold tracking-tight">
        {t(p.n)}
      </div>
      <div className="mt-0.5 text-[13px] text-muted-foreground">
        {p.id} · {p.c} · {p.t} · {f(p.mw, 3)} {t(" MW")}
        {p.hd ? t(" · fallhöjd {{0}} m", [f(p.hd)]) : ""}{" "}
        <Chip kind="observation">{t("observation")}</Chip>
        <Chip kind="unknown">{t(SOURCE_LABEL[p.src] ?? "JRC")}</Chip>
      </div>

      <div
        className={cn(
          "my-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3.5 py-3 text-on-status shadow-sm",
          VERDICT[cls].cls,
        )}
      >
        <div>
          <b className="font-display text-[15px]">{t(VERDICT[cls].label)}</b>
          <small className="mt-0.5 block text-[12.5px] leading-snug opacity-95">
            {cls === "check" ? t(LOCAL_CHECK_REASON) : cls === "unsuitable"
              ? t(
                  "Pumpkraftverk ligger utanför denna screening.",
                )
              : t(
                  "Chans att flöde och geometri passar kriterierna (scenario ×{{0}}). Inte verifierat.",
                  [k],
                )}
          </small>
        </div>
        {cls === "unsuitable" || cls === "check" ? null : (
          <div className="tabular font-display text-3xl leading-none font-bold">
            {f(prob * 100)}
            <span className="text-base font-semibold"> %</span>
          </div>
        )}
      </div>
      <ScreeningEvidence plant={p} />

      <button type="button" onClick={onAgent} className={cn(CTA_BUTTON, "mb-2")}>
        <AgentMark className="size-5" inverted />
        {hasSavedAnalysis ? t("Öppna agentens analys") : t("Låt agenten analysera platsen")}
      </button>

      <Check
        color={cls === "check" ? "x" : p.pf >= 0.8 ? "g" : p.pf >= 0.3 ? "a" : "r"}
        title={t("Tillräckligt med vatten?")}
      >
        {t("Medianflöde ")}
        {f(p.q50)} {t(" m³/s (p10–p90 ")}
        {f(p.q10)}–{f(p.q90)}
        {t("), lågflöde ")}
        {f(p.q95)} {t(" m³/s")} <Chip kind="model">{t("modell")}</Chip>
      </Check>
      <Check
        color={cls === "check" ? "x" : prob >= 0.5 ? "g" : prob >= 0.15 ? "a" : "r"}
        title={t("Koncentrerar fåran flödet tillräckligt?")}
      >
        {t("Flodbredd ")}
        {f(p.w)} {t(" m")}{" "}
        {p.ws === "sword" ? (
          <Chip kind="model">{t("satellit")}</Chip>
        ) : (
          <Chip kind="assumption">{t("modellskattad (extrapolerad)")}</Chip>
        )}{" "}
        <ConcentrationChart plant={p} />
        {t("Kriterierna kan bara uppfyllas om flödet är samlat i en fåra som är ≲")}{" "}
        <b>
          {f(Math.max(p.wmax, 0))} {t(" m")}
        </b>{" "}
        {t(" bred (zonen kräver ≥ 10 m)")} <Chip kind="model">{t("modell")}</Chip>
      </Check>
      <Check color="x" title={t("Djup ≥ 5 m vid lågvatten")}>
        {t("Okänt. Kräver djupmätning. ")}
        <Chip kind="unknown">{t("okänt")}</Chip>
      </Check>
      <Check color="x" title={t("Hastighet > 1,3 m/s under 50 % av tiden")}>
        {t("Okänd. Kräver ADCP.")}{" "}
        {p.sl == null
          ? t("Lutning saknas i SWORD")
          : p.slok
            ? t("Flodens lutning {{0}} m/km räcker för 1,3 m/s vid 5 m djup i en naturlig fåra", [
                f(p.sl, 2),
              ])
            : t(
                "Flodens lutning {{0}} m/km är låg: hög hastighet skulle kräva en insnävning/utloppsstråle",
                [f(p.sl, 2)],
              )}
        . <Chip kind="model">{t("modell")}</Chip>
      </Check>
      <Check color={p.rg ? "a" : "g"} title={t("Drift")}>
        {p.rg ? (
          <>
            <Chip kind="assumption">{t("reglerrisk")}</Chip>{" "}
            {p.t === "HDAM" ? t("Magasinsverk: toppdrift kan ibland göra utloppet långsamt. ") : ""}
            {p.cf != null ? t("Kapacitetsfaktor {{0}} %.", [f(p.cf * 100)]) : ""}
          </>
        ) : (
          t("Ingen toppdriftsflagga")
        )}
        {p.qt ? (
          <>
            <br />
            {t("Turbinerna släpper igenom ≈ ")}
            {f(p.qt)} {t(" m³/s vid full last (fallhöjd ")}
            {f(p.hd)} {t(" m) =")} {f(p.qr, 1)}
            {t("× flodens median: ")}
            {t(p.qc)} <Chip kind="model">{t("modell")}</Chip>
          </>
        ) : null}
      </Check>
      <Check color={iceLight(p)} title={t("Is och vinter")}>
        <IceText plant={p} />
        {p.ip ? (
          <>
            <br />
            {t("Rangordningen multipliceras med ")}
            {f(ia, 2)} {t(" (antagande: isfri andel")} {f(iceFreeShare(settings.iceFreePct) * 100)}{" "}
            {t(" % vid kraftig is)")}
          </>
        ) : null}
        {p.ip && p.isrc === "m" ? (
          <>
            <br />
            {t("Förutsagd ur läge: kontrollera i fält.")}
          </>
        ) : null}
        <br />
        {t("Gäller flodsträckan; öppet vatten och bottenis under verket fångas inte.")}
      </Check>

      {p.src === "MASTR" ? (
        <Box warn>
          {t(
            "Tyskt småverk ur Marktstammdatenregistret: fallhöjd och årsproduktion saknas, och punkten kan ligga vid en sidokanal. Flödet är flodens flöde på närmaste sträcka, så lita mindre på sannolikheten.",
          )}
        </Box>
      ) : null}
      {p.fm ? (
        <Box warn>
          {t("Datakontroll: uppströmsareorna i SWORD och HydroRIVERS skiljer sig (×")}
          {f(p.fr, 1)}
          {t("), så flodsträckan kan vara felmatchad.")}
        </Box>
      ) : null}

      <SectionTitle className="mt-3">{t("Flödesregim (modellerad)")}</SectionTitle>
      <FdcChart plant={p} fdc={fdc} k={k} />
      <div className="text-[12.5px] text-muted-foreground">
        {t("Flödet ligger över den nivå som behövs ≈ ")}
        <b>{f(share)} %</b>{" "}
        {t(" av tiden (kravet är ≥ 50 %). Kurva = verkets Q50 × medianformen från GloFAS för ")}
        {fdc.n} {t(" verk, skuggat p10–p90")} <Chip kind="model">{t("modell")}</Chip>
      </div>

      <SectionTitle className="mt-3">{t("Nästa mätning")}</SectionTitle>
      <Box>{t(cls === "check" ? LOCAL_NEXT_MEASUREMENT : p.nm)}</Box>
      <p className="my-2 text-xs text-muted-foreground">{t(BASELINE_NOTICE)} · p2 {f(p.p2 * 100, 1)} % · p5 {f(p.p5 * 100, 1)} %</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={onPlan} className={ACT_BUTTON}>
          <ClipboardList className="size-3.5" />
          {t("Skapa fältplan")}
        </button>
        <button type="button" onClick={onAnalysis} className={ACT_BUTTON}>
          <Telescope className="size-3.5" />
          {t("Bredare analys (AI)")}
        </button>
      </div>

      <SectionTitle className="mt-3">{t("Indikativ energi")}</SectionTitle>
      <div className="text-[12.5px] text-muted-foreground">
        {p.ep
          ? t(
              "Om en plats finns: ≈ {{0}} GWh/år per 100 m² rotoryta (Cp 0,35, 90 % tillgänglighet, hastighet skalad efter flödesmarginalen). Förväntat värde inklusive sannolikheten: {{1}} GWh/år.",
              [f(p.ep, 2), f(p.e, 2)],
            )
          : "–"}{" "}
        <Chip kind="assumption">{t("antagande")}</Chip>
      </div>
      {p.g50 != null ? (
        <div className="mt-1.5 text-[12.5px] text-muted-foreground">
          {t("Andra modellen (GloFAS), medianflöde: ")}
          {f(p.g50)} {t(" m³/s,")} {p.ga ? t("stämmer överens") : t("stämmer inte överens")}{" "}
          <Chip kind="model">{t("modell")}</Chip>
        </div>
      ) : null}
      <div className="mt-1.5 text-[12.5px] text-muted-foreground">
        {t("Verkets punkt till flodsträcka: ")}
        {f(p.sd)} {t(" m, flödesosäkerhet ×")}
        {f(p.sr, 1)}.
      </div>
    </div>
  );
}
