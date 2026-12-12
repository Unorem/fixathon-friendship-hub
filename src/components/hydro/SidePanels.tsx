import { useLanguage } from "./LanguageProvider";
import { useMemo, useState } from "react";

import { KLASS_LABEL } from "@/lib/hydro/format";
import { expectedSites, iceFactor, isExcluded, klass, pk, ranked, score } from "@/lib/hydro/model";
import { SCENARIOS, type Meta, type Plant } from "@/lib/hydro/types";
import { DEFAULT_SURVEY_COST, MIN_SURVEY_COST, knownSiteIds, surveyCost } from "@/lib/hydro/side-panel-inputs";
import { cn } from "@/lib/utils";

import { ACT_BUTTON, AgentMark, Box, Chip, SectionTitle, Stat } from "./bits";
import type { ViewSettings } from "./settings";

const SUMMARY =
  "cursor-pointer font-display text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase hover:text-foreground";
const NOTE = "text-[12.5px] text-muted-foreground";
const FIELD = "w-full rounded-md border border-border bg-card px-1.5 py-1 text-[12.5px]";
const SEC = "border-b border-border px-5 py-4";

function csvCell(v: string): string {
  return `"${v.replaceAll('"', '""')}"`;
}

function downloadCsv(
  list: Plant[],
  s: ViewSettings & { aiScores?: Readonly<Record<string, number>> },
  ratingValues: ReadonlyMap<string, number | null>,
  modelValues: ReadonlyMap<string, number>,
  t: (text: string | undefined) => string,
) {
  const head =
    "rang,id,namn,land,typ,MW,scenario,P,klass,Q50_m3s,Q95_m3s,bredd_m,breddkalla,kravd_flodesfaktor,forv_GWh_per_100m2,isfaktor,isklass_kalla,nasta_matning,ai_andel_pct,modellbetyg_0_100,ai_betyg_0_100,viktat_betyg_0_100";
  const rows = list
    .slice(0, 50)
    .map((p, i) =>
      [
        i + 1,
        p.id,
        csvCell(t(p.n)),
        p.c,
        p.t,
        p.mw ?? "",
        `x${s.k}`,
        pk(p, s.k),
        t(KLASS_LABEL[klass(p, s.k)]),
        p.q50,
        p.q95,
        p.w,
        t(p.ws === "sword" ? "satellit" : "modell"),
        p.cr,
        p.e,
        iceFactor(p, s).toFixed(2),
        p.isrc === "s" ? "SWORD" : t("modell"),
        csvCell(t(p.nm)),
        s.aiWeight,
        modelValues.get(p.id) ?? "",
        s.aiScores?.[p.id] ?? "",
        ratingValues.get(p.id) ?? "",
      ].join(","),
    );
  const url = URL.createObjectURL(new Blob([[head, ...rows].join("\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "hydro-screen-urval.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** The survey shortlist: top 15 under the current settings. */
export function Shortlist({
  list,
  settings,
  selectedId,
  onSelect,
  onAgent,
  hasSavedAnalysis,
  ratingValues,
  modelValues,
}: {
  list: Plant[];
  settings: ViewSettings & { aiScores?: Readonly<Record<string, number>> };
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAgent: () => void;
  hasSavedAnalysis: boolean;
  ratingValues: ReadonlyMap<string, number | null>;
  modelValues: ReadonlyMap<string, number>;
}) {
  const { t, f } = useLanguage();
  return (
    <div className={SEC}>
      <SectionTitle>{t("Undersökningslista (topp 15)")}</SectionTitle>
      {settings.aiWeight > 0 ? (
        <p className="mb-2 text-xs text-muted-foreground">
          {100 - settings.aiWeight} {t(" % modell · ")}
          {settings.aiWeight}{" "}
          {t(" % AI. Saknade AI-betyg visas sist. P är fortfarande modellens sannolikhet.")}
        </p>
      ) : null}
      <table className="tabular w-full border-collapse text-[13px]">
        <thead>
          <tr className="text-left text-[11px] text-muted-foreground">
            <th className="border-b border-border px-0.5 py-1 font-semibold">#</th>
            <th className="border-b border-border px-0.5 py-1 font-semibold">{t("Verk")}</th>
            <th className="border-b border-border px-0.5 py-1 font-semibold">{t("P")}</th>
            {settings.aiWeight > 0 ? (
              <th className="border-b border-border px-0.5 py-1 font-semibold">{t("Betyg")}</th>
            ) : null}
            <th className="border-b border-border px-0.5 py-1 text-right font-semibold">
              {t("Q50 m³/s")}
            </th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr>
              <td colSpan={settings.aiWeight > 0 ? 5 : 4} className="py-1 text-muted-foreground">
                {t("Inga verk klarar det här urvalet.")}
              </td>
            </tr>
          ) : null}
          {list.slice(0, 15).map((p, i) => (
            <tr
              key={p.id}
              onClick={() => onSelect(p.id)}
              className={cn(
                "cursor-pointer transition-colors hover:bg-secondary",
                selectedId === p.id && "bg-accent",
              )}
            >
              <td className="border-b border-border px-0.5 py-1.5 align-middle text-muted-foreground">
                {i + 1}
              </td>
              <td className="border-b border-border px-0.5 py-1.5 align-middle">
                <button type="button" className="cursor-pointer text-left font-medium">
                  {t(p.n)} <span className="font-normal text-muted-foreground">{p.c}</span>
                </button>
              </td>
              <td className="border-b border-border px-0.5 py-1.5 align-middle">
                <span
                  className={cn(
                    "inline-block min-w-11 rounded-full px-2 py-px text-center text-[11.5px] font-semibold text-on-status",
                    pk(p, settings.k) >= 0.5 ? "bg-success" : "bg-warning",
                  )}
                >
                  {f(pk(p, settings.k) * 100)}%
                </span>
              </td>
              {settings.aiWeight > 0 ? (
                <td
                  className="border-b border-border px-0.5 py-1.5 align-middle text-xs font-semibold"
                  title={t("Viktat prioriteringsbetyg, ej sannolikhet")}
                >
                  {ratingValues.get(p.id) != null ? (
                    f(ratingValues.get(p.id) ?? 0, 1)
                  ) : (
                    <span className="text-[10px] font-normal text-muted-foreground">
                      {t("Saknar AI")}
                    </span>
                  )}
                </td>
              ) : null}
              <td className="border-b border-border px-0.5 py-1.5 text-right align-middle">
                {f(p.q50)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button type="button" className={ACT_BUTTON} onClick={onAgent}>
          <AgentMark className="size-4" />
          {hasSavedAnalysis
            ? t("Öppna agentens analys av listan")
            : t("Låt agenten analysera listan")}
        </button>
        <button
          type="button"
          className={ACT_BUTTON}
          onClick={() => downloadCsv(list, settings, ratingValues, modelValues, t)}
        >
          {t("Ladda ner urval (CSV)")}
        </button>
      </div>
    </div>
  );
}

function Economics({
  plants,
  settings,
  meta,
}: {
  plants: Plant[];
  settings: ViewSettings;
  meta: Meta;
}) {
  const { t, f } = useLanguage();
  const [cost, setCost] = useState(DEFAULT_SURVEY_COST);
  const k = settings.k;
  const stats = useMemo(() => {
    const pool = plants.filter((p) => p.t !== "HPHS");
    const mean = (list: Plant[]) =>
      list.reduce((a, p) => a + pk(p, k), 0) / Math.max(list.length, 1);
    return {
      rate: mean(pool),
      top: mean(pool.toSorted((a, b) => score(b, settings) - score(a, settings)).slice(0, 20)),
      big: mean(pool.toSorted((a, b) => b.q50 - a.q50).slice(0, 20)),
      excluded: pool.filter(isExcluded).length / Math.max(pool.length, 1),
      scenarios: SCENARIOS.map((s) => ({
        k: s,
        priority: pool.filter((p) => pk(p, s) >= 0.5 && p.p5 >= 0.05).length,
        expected: expectedSites(plants, s),
      })),
    };
  }, [plants, settings, k]);
  const c = surveyCost(cost);
  const stability = meta.tool ? Object.entries(meta.tool.stability) : [];
  return (
    <details className={SEC}>
      <summary className={SUMMARY}>{t("Lönar sig listan?")}</summary>
      <div className="mt-2">
        <Stat label={t("Slumpmässigt urval: träffandel")} value={`${f(stats.rate * 100, 1)} %`} />
        <Stat
          label={t("…undersökningskostnad per förväntad träff")}
          value={`€${f(c / stats.rate)}`}
        />
        <Stat
          label={t("Naivt: de 20 största älvarna först")}
          value={`${f(stats.big * 100)} % · €${f(c / stats.big)}${t("/träff")}`}
        />
        <Stat
          label={t("Den här screeningen: topp 20")}
          value={`${f(stats.top * 100)} % · €${f(c / stats.top)}${t("/träff")}`}
        />
        <Stat
          label={t("Verk som utesluts utan undersökning")}
          value={`${f(stats.excluded * 100)} %`}
        />
        <SectionTitle className="mt-3 mb-1">
          {t("Hur många platser? Beror på scenariot")}
        </SectionTitle>
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="border-b border-border py-1 font-semibold">{t("Koncentration")}</th>
              <th className="border-b border-border py-1 font-semibold">
                {t("Prioriterade kandidater")}
              </th>
              <th className="border-b border-border py-1 font-semibold">
                {t("Förväntat lämpliga*")}
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.scenarios.map((s) => (
              <tr key={s.k} className={cn(s.k === k && "bg-accent")}>
                <td className="border-b border-border py-1">×{s.k}</td>
                <td className="border-b border-border py-1">{s.priority}</td>
                <td className="border-b border-border py-1">{f(s.expected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={cn(NOTE, "mt-1")}>
          {t(
            "* Summan av modellerade sannolikheter att ett verk uppfyller kriterierna. Scenariot (hur mycket fåran koncentrerar flödet) går inte att härleda ur öppna data, så vi visar spannet i stället för ett enda tal. Inte kalibrerat mot verkliga platser.",
          )}
        </div>
      </div>
      <label className={cn(NOTE, "mt-2 block")} htmlFor="cost">
        {t("Kostnad för en platsundersökning (antagande, €)")}
      </label>
      <input
        id="cost"
        type="number"
        min={MIN_SURVEY_COST}
        step={1000}
        value={cost}
        onChange={(e) => setCost(Number(e.target.value))}
        onBlur={() => setCost(surveyCost(cost))}
        className={FIELD}
      />
      <div className={cn(NOTE, "my-1.5")}>
        {t(
          "Förväntade värden under modellens egna sannolikheter. Inte validerade mot verkliga platser.",
        )}
      </div>
      {meta.tool ? (
        <details>
          <summary className="cursor-pointer text-[12.5px] font-semibold text-primary">
            {t("Rangordningens robusthet")}
          </summary>
          {stability.map(([name, v]) => (
            <Stat
              key={name}
              label={name
                .replace(t(" vs "), t(" mot "))
                .replace("sigma_model", t("modellfel σ"))
                .replace("sigma_c", t("koncentrationsspridning σ"))}
              value={`ρ ${f(v.spearman, 2)} · ${t("topp-20-överlapp")} ${f(v.top20_overlap * 100)} %`}
            />
          ))}
          <p className={cn(NOTE, "mt-1")}>
            {t(
              "ρ = Spearmans rangkorrelation mot huvudfallet (scenario ×2, modellfel 0,35, koncentrationsspridning 0,30). Uteslutna verk: förväntat antal som ändå skulle klara kriterierna ≈ ",
            )}
            {f(meta.tool.excluded.expected_passers_k5, 1)} {t(" (scenario ×5, modellens syn).")}
          </p>
        </details>
      ) : null}
    </details>
  );
}

function KnownSites({ plants, settings }: { plants: Plant[]; settings: ViewSettings }) {
  const { t, f } = useLanguage();
  const [text, setText] = useState("H326,H361,H385,H716");
  const ids = knownSiteIds(text);
  const rank = useMemo(
    () => new Map(ranked(plants, { ...settings, country: "" }).map((p, i) => [p.id, i + 1])),
    [plants, settings],
  );
  const found = (n: number) => ids.filter((id) => (rank.get(id) ?? Infinity) <= n).length;
  return (
    <details className={SEC}>
      <summary className={SUMMARY}>{t("Jämför med kända platser")}</summary>
      <div className={cn(NOTE, "mt-2")}>
        {t(
          "Klistra in JRC-id:n (t.ex. H326). Om det är platser som SeaPattern har bekräftat som lämpliga ger detta recall@k. De fyra förvalda är bara verken i SeaPatterns publika demo,",
        )}{" "}
        <b>{t("inte")}</b> {t(" facit.")}
      </div>
      <textarea
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={t("Kända platser")}
        className={cn(FIELD, "mt-1")}
      />
      <div className="mt-1.5">
        {ids.map((id) => {
          const p = plants.find((x) => x.id === id);
          const r = rank.get(id);
          return (
            <Stat
              key={id}
              label={p ? `${id} ${t(p.n)}` : id}
              value={
                p ? (
                  r ? (
                    `${t("rang")} ${r} · P ${f(pk(p, settings.k) * 100)} %`
                  ) : (
                    t(KLASS_LABEL[klass(p, settings.k)])
                  )
                ) : (
                  <span className="font-normal text-muted-foreground">
                    {t("inte i screeningen (dubblett/ej placerad)")}
                  </span>
                )
              }
            />
          );
        })}
        {ids.length ? (
          <div className={cn(NOTE, "mt-1")}>
            {t("I topp 20: ")}
            {found(20)}/{ids.length} {t(" · topp 50: ")}
            {found(50)}/{ids.length} {t(" · topp 100:")} {found(100)}/{ids.length}
          </div>
        ) : null}
      </div>
    </details>
  );
}

/** Everything under the shortlist: caveats, economics, known sites, method, sources. */
export function InfoSections({
  plants,
  settings,
  meta,
}: {
  plants: Plant[];
  settings: ViewSettings;
  meta: Meta;
}) {
  const { t, f } = useLanguage();
  return (
    <>
      <div className={SEC}>
        <Box warn className="my-0">
          <b>{t("Inget verk kallas ”lämpligt”.")}</b>{" "}
          {t(" Djup och hastighet kräver fältmätning. Läs det förväntade spannet, inte antalet.")}
          <details>
            <summary className="cursor-pointer font-semibold text-primary">
              {t("Vad den här skärmen inte är")}
            </summary>
            <div className={cn(NOTE, "mt-1")}>
              {t(
                "Djup, hastighetsfältet och zonen på 10 × 20 m går inte att härleda ur öppna data. ”Prioriterad kandidat” betyder: i valt scenario ger modellen minst 50 % att siffrorna passar kriterierna. ",
              )}
              <b>{t("Antalet")}</b>{" "}
              {t(
                " prioriterade kandidater beror på antaganden som vi inte kan kontrollera (0 till 90 över scenarierna), så läs det förväntade spannet, inte antalet. ”Kandidat” betyder att screeningen inte kan utesluta verket.",
              )}
            </div>
          </details>
        </Box>
      </div>
      <Economics plants={plants} settings={settings} meta={meta} />
      <KnownSites plants={plants} settings={settings} />
      <details className={SEC}>
        <summary className={SUMMARY}>{t("Så fungerar screeningen")}</summary>
        <p className={cn(NOTE, "mt-2")}>{f(plants.length)} {t("placerade på en älv.")}</p>
        <p className={cn(NOTE, "mt-2")}>{t(meta.method)}</p>
      </details>
      <details className={SEC}>
        <summary className={SUMMARY}>{t("Data och ärlighetsetiketter")}</summary>
        <p className="mt-2 text-[12.5px]">
          <Chip kind="observation">{t("observation")}</Chip>{" "}
          {t(" registrerat faktum (verkets läge, kapacitet) ·")}{" "}
          <Chip kind="model">{t("modell")}</Chip> {t(" modellerat flöde, satellitmätt flodbredd ·")}{" "}
          <Chip kind="assumption">{t("antagande")}</Chip>{" "}
          {t(" vårt scenario och våra parametrar ·")} <Chip kind="unknown">{t("okänt")}</Chip>{" "}
          {t(" kräver fältmätning.")}
        </p>
        <p className={cn(NOTE, "mt-2")}>
          {t(
            "Källor: JRC Hydropower Database och GloHydroRes (verk, fallhöjd), HydroRIVERS (flöde), SWORD v17c (bredd, lutning), GloFAS via Open-Meteo (kalibrering och korskontroll). Tyska småverk: Marktstammdatenregister, © Bundesnetzagentur, DL-DE-BY-2.0.",
          )}
        </p>
      </details>
    </>
  );
}
