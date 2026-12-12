import { ClipboardList, Telescope } from "lucide-react";

import { f, iceClass, SOURCE_LABEL } from "@/lib/hydro/format";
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
import { FdcChart, fdcShare } from "./FdcChart";
import type { ViewSettings } from "./settings";

const VERDICT = {
  promising: { label: "Prioriterad kandidat: undersök först", cls: "bg-success" },
  uncertain: { label: "Kandidat: kan inte uteslutas", cls: "bg-warning" },
  unsuitable: { label: "Utesluten av screeningen", cls: "bg-neutral" },
};

export function IceText({ plant }: { plant: Plant }) {
  if (!plant.ip) return <>saknas</>;
  const c = iceClass(plant.ip);
  return plant.isrc === "s" ? (
    <>
      SWORD-isklass {c} (skala 0–2) <Chip kind="model">satellit</Chip>
    </>
  ) : (
    <>
      modellerad isklass {c} (skala 0–2; P klass 2 = {f(plant.ip[2] * 100)} %){" "}
      <Chip kind="assumption">modell ur position, ej kontrollerad</Chip>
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
  const k = settings.k;
  const cls = klass(p, k);
  const prob = pk(p, k);
  const ia = iceFactor(p, settings);
  const share = fdcShare(p, fdc, k);
  return (
    <div>
      <div className="font-display text-[22px] leading-tight font-semibold tracking-tight">
        {p.n}
      </div>
      <div className="mt-0.5 text-[13px] text-muted-foreground">
        {p.id} · {p.c} · {p.t} · {f(p.mw)} MW{p.hd ? ` · fallhöjd ${f(p.hd)} m` : ""}{" "}
        <Chip kind="observation">observation</Chip>
        <Chip kind="unknown">{SOURCE_LABEL[p.src] ?? "JRC"}</Chip>
      </div>

      <div
        className={cn(
          "my-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3.5 py-3 text-on-status shadow-sm",
          VERDICT[cls].cls,
        )}
      >
        <div>
          <b className="font-display text-[15px]">{VERDICT[cls].label}</b>
          <small className="mt-0.5 block text-[12.5px] leading-snug opacity-95">
            {cls === "unsuitable"
              ? `Även om fåran pressade ihop flödet 5× når siffrorna inte kriterierna (P ${f(p.p5 * 100)} %).`
              : `Chans att flöde och geometri passar kriterierna (scenario ×${k}). Inte verifierat.`}
          </small>
        </div>
        {cls === "unsuitable" ? null : (
          <div className="tabular font-display text-3xl leading-none font-bold">
            {f(prob * 100)}
            <span className="text-base font-semibold"> %</span>
          </div>
        )}
      </div>

      <button type="button" onClick={onAgent} className={cn(CTA_BUTTON, "mb-2")}>
        <AgentMark className="size-5" inverted />
        {hasSavedAnalysis ? "Öppna agentens analys" : "Låt agenten analysera platsen"}
      </button>

      <Check color={p.pf >= 0.8 ? "g" : p.pf >= 0.3 ? "a" : "r"} title="Tillräckligt med vatten?">
        Medianflöde {f(p.q50)} m³/s (p10–p90 {f(p.q10)}–{f(p.q90)}), lågflöde {f(p.q95)} m³/s{" "}
        <Chip kind="model">modell</Chip>
      </Check>
      <Check
        color={prob >= 0.5 ? "g" : prob >= 0.15 ? "a" : "r"}
        title="Koncentrerar fåran flödet tillräckligt?"
      >
        Flodbredd {f(p.w)} m{" "}
        {p.ws === "sword" ? (
          <Chip kind="model">satellit</Chip>
        ) : (
          <Chip kind="assumption">modellskattad (extrapolerad)</Chip>
        )}{" "}
        · kräver {f(p.cr10, 1)}–{f(p.cr90, 1)}× flodmedlets specifika flöde (scenario ×{k}){" "}
        <Chip kind="assumption">antagande</Chip>
        <br />
        Kriterierna kan bara uppfyllas om flödet är samlat i en fåra som är ≲{" "}
        <b>{f(Math.max(p.wmax, 0))} m</b> bred (zonen kräver ≥ 10 m){" "}
        <Chip kind="model">modell</Chip>
      </Check>
      <Check color="x" title="Djup ≥ 5 m vid lågvatten">
        Okänt. Kräver djupmätning. <Chip kind="unknown">okänt</Chip>
      </Check>
      <Check color="x" title="Hastighet > 1,3 m/s under 50 % av tiden">
        Okänd. Kräver ADCP.{" "}
        {p.sl == null
          ? "Lutning saknas i SWORD"
          : p.slok
            ? `Flodens lutning ${f(p.sl, 2)} m/km räcker för 1,3 m/s vid 5 m djup i en naturlig fåra`
            : `Flodens lutning ${f(p.sl, 2)} m/km är låg: hög hastighet skulle kräva en insnävning/utloppsstråle`}
        . <Chip kind="model">modell</Chip>
      </Check>
      <Check color={p.rg ? "a" : "g"} title="Drift">
        {p.rg ? (
          <>
            <Chip kind="assumption">reglerrisk</Chip>{" "}
            {p.t === "HDAM" ? "Magasinsverk: toppdrift kan ibland göra utloppet långsamt. " : ""}
            {p.cf != null ? `Kapacitetsfaktor ${f(p.cf * 100)} %.` : ""}
          </>
        ) : (
          "Ingen toppdriftsflagga"
        )}
        {p.qt ? (
          <>
            <br />
            Turbinerna släpper igenom ≈ {f(p.qt)} m³/s vid full last (fallhöjd {f(p.hd)} m) ={" "}
            {f(p.qr, 1)}× flodens median: {p.qc} <Chip kind="model">modell</Chip>
          </>
        ) : null}
      </Check>
      <Check color={iceLight(p)} title="Is och vinter">
        <IceText plant={p} />
        {p.ip ? (
          <>
            <br />
            Rangordningen multipliceras med {f(ia, 2)} (antagande: isfri andel{" "}
            {f(iceFreeShare(settings.iceFreePct) * 100)} % vid kraftig is)
          </>
        ) : null}
        {p.ip && p.isrc === "m" ? (
          <>
            <br />
            Förutsagd ur läge: kontrollera i fält.
          </>
        ) : null}
        <br />
        Gäller flodsträckan; öppet vatten och bottenis under verket fångas inte.
      </Check>

      {p.src === "MASTR" ? (
        <Box warn>
          Tyskt småverk ur Marktstammdatenregistret: fallhöjd och årsproduktion saknas, och punkten
          kan ligga vid en sidokanal. Flödet är flodens flöde på närmaste sträcka, så lita mindre på
          sannolikheten.
        </Box>
      ) : null}
      {p.fm ? (
        <Box warn>
          Datakontroll: uppströmsareorna i SWORD och HydroRIVERS skiljer sig (×{f(p.fr, 1)}), så
          flodsträckan kan vara felmatchad.
        </Box>
      ) : null}

      <SectionTitle className="mt-3">Flödesregim (modellerad)</SectionTitle>
      <FdcChart plant={p} fdc={fdc} k={k} />
      <div className="text-[12.5px] text-muted-foreground">
        Flödet ligger över den nivå som behövs ≈ <b>{f(share)} %</b> av tiden (kravet är ≥ 50 %).
        Kurva = verkets Q50 × medianformen från GloFAS för {fdc.n} verk, skuggat p10–p90{" "}
        <Chip kind="model">modell</Chip>
      </div>

      <SectionTitle className="mt-3">Nästa mätning</SectionTitle>
      <Box>{p.nm}</Box>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={onPlan} className={ACT_BUTTON}>
          <ClipboardList className="size-3.5" />
          Skapa fältplan
        </button>
        <button type="button" onClick={onAnalysis} className={ACT_BUTTON}>
          <Telescope className="size-3.5" />
          Bredare analys (AI)
        </button>
      </div>

      <SectionTitle className="mt-3">Indikativ energi</SectionTitle>
      <div className="text-[12.5px] text-muted-foreground">
        {p.ep
          ? `Om en plats finns: ≈ ${f(p.ep, 2)} GWh/år per 100 m² rotoryta (Cp 0,35, 90 % tillgänglighet, hastighet skalad efter flödesmarginalen). Förväntat värde inklusive sannolikheten: ${f(p.e, 2)} GWh/år.`
          : "–"}{" "}
        <Chip kind="assumption">antagande</Chip>
      </div>
      {p.g50 != null ? (
        <div className="mt-1.5 text-[12.5px] text-muted-foreground">
          Andra modellen (GloFAS), medianflöde: {f(p.g50)} m³/s,{" "}
          {p.ga ? "stämmer överens" : "stämmer inte överens"} <Chip kind="model">modell</Chip>
        </div>
      ) : null}
      <div className="mt-1.5 text-[12.5px] text-muted-foreground">
        Verkets punkt till flodsträcka: {f(p.sd)} m, flödesosäkerhet ×{f(p.sr, 1)}.
      </div>
    </div>
  );
}
