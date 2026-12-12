import { useLanguage } from "./LanguageProvider";
import { useState } from "react";
import { BrainCircuit, Play, Square } from "lucide-react";
import {
  RATING_NOTICE,
  RATING_TOP_DEFAULT,
  RATING_TOP_PRESETS,
  clampRatingLimit,
} from "@/lib/hydro/rating";
import type { RatingsState } from "./use-ratings";
import { ACT_BUTTON } from "./bits";

export function RatingControls({
  weight,
  onWeight,
  candidates,
  ratings,
  mode = "advanced",
}: {
  mode?: "advanced" | "assessment";
  weight: number;
  onWeight: (value: number) => void;
  candidates: number;
  ratings: RatingsState;
}) {
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const s = ratings.snapshot;
  const count = s ? Object.keys(s.scores).length : 0;
  const [top, setTop] = useState<number>(RATING_TOP_DEFAULT);
  const limit = clampRatingLimit(top, candidates);
  const pending = s ? s.total - s.done - s.failed : 0;
  const choose = (value: number) => {
    setTop(value);
    setConfirm(false);
  };
  return (
    <section
      aria-label={t("Modell och AI")}
      className="text-xs"
    >
      {mode === "advanced" ? <><WeightControl weight={weight} onWeight={onWeight} id="ai-weight" /><p className="mt-1 text-xs text-muted-foreground">{t("Viktat prioriteringsbetyg 0–100, inte sannolikhet. Reglaget gör inga AI-anrop.")}</p></> : null}
      <div
        role="status"
        className="mt-2 rounded-lg border border-border bg-muted px-2.5 py-2 text-xs"
      >
        <span className="flex items-center gap-1.5 font-medium">
          <BrainCircuit className="size-3.5 text-primary" /> {count} / {candidates}{" "}
          {t(" kandidater har AI-betyg")}
        </span>
        {weight > 0 && count < candidates ? (
          <p className="mt-1 text-[11px] text-muted-foreground">
            {t("Provisorisk lista. Platser utan AI-betyg visas sist, inte som noll.")}
          </p>
        ) : null}
        {s?.failed ? (
          <p className="mt-1 text-destructive">
            {s.failed} {t(" bedömningar misslyckades. Körs inte om automatiskt.")}
          </p>
        ) : null}
        {mode === "assessment" ? s?.failures.map((failure) => (
          <p key={failure.id} role="alert" className="mt-2 text-destructive">
            <strong>{t(failure.name)} ({failure.id}): </strong>{t(failure.reason)}
          </p>
        )) : null}
      </div>
      {mode === "assessment" ? <details open className="mt-2">
        <summary className="cursor-pointer text-xs font-semibold text-primary">
          {t("AI-bedöm toppkandidater")}
        </summary>
        <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-muted-foreground">
          <p>
            {t(
              "Välj hur många av modellens högst rankade kandidater AI:n ska bedöma. Färre kandidater kostar färre AI-credits.",
            )}
          </p>
          <label className="block font-medium text-foreground" htmlFor="rating-top">
            {t("Antal toppkandidater")}
          </label>
          <div className="flex flex-wrap items-center gap-1">
            <input
              id="rating-top"
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(1, candidates)}
              value={limit}
              onChange={(e) => choose(Number(e.target.value))}
              className="w-16 rounded-lg border border-border bg-card px-2 py-1 text-foreground"
            />
            {RATING_TOP_PRESETS.filter((n) => n < candidates).map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={limit === n}
                onClick={() => choose(n)}
                className={`rounded-lg border px-2 py-1 font-medium ${limit === n ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={limit === candidates}
              onClick={() => choose(candidates)}
              className={`rounded-lg border px-2 py-1 font-medium ${limit === candidates ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-foreground"}`}
            >
              {t("Alla")}
            </button>
          </div>
          <p>
            {t("Topp ")}
            {limit} {t(" av ")} {candidates}{" "}
            {t(
              " kandidater i Europa enligt modellens rangordning, även utanför valt land. Resultat sparas gemensamt. Endast saknade betyg bedöms.",
            )}
          </p>
          <p>
            {t("GPT-6 Astra · upp till 3 webbsökningar per kandidat. Uppskattning: cirka")}{" "}
            {Math.ceil(limit * 0.348)}{" "}
            {t(
              " AI-credits för text, vid 1 200 in- och 1 500 ut-token per kandidat. Sökavgifter kan tillkomma; verklig kostnad kan bli högre.",
            )}
          </p>
          {s ? (
            <p>
              {t("Registrerad textkostnad: ")}
              {s.credits.toFixed(2)} {t(" credits (utan sökavgifter).")}
            </p>
          ) : null}
          {s && !s.configured ? (
            <p className="rounded-lg bg-caution p-2 text-foreground">
              {t(
                "Starten är låst tills teamets startskydd är konfigurerat. Inga AI-anrop har startats här.",
              )}
            </p>
          ) : null}
          {s?.configured ? (
            <>
              <label className="block" htmlFor="rating-password">
                {t("Teamlösenord")}
              </label>
              <input
                id="rating-password"
                type="password"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-border bg-card px-2 py-1.5 text-foreground"
              />
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={confirm}
                  onChange={(e) => setConfirm(e.target.checked)}
                />
                <span>
                  {t("Jag godkänner att saknade AI-betyg för topp ")}
                  {limit} {t(" kandidater körs och kan kosta AI-credits.")}
                </span>
              </label>
            </>
          ) : null}
          <button
            type="button"
            disabled={
              !s?.configured ||
              !confirm ||
              !password ||
              ratings.running ||
              (s.status === "complete" && limit <= s.total) ||
              Boolean(s.reason?.startsWith("Åtkomst nekad") || s.reason?.startsWith("AI:n avböjde"))
            }
            onClick={() => ratings.start(password, s?.status === "paused", limit)}
            className={`${ACT_BUTTON} w-full justify-center disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Play className="size-3.5" />
            {pending > 0 ? t("Fortsätt AI-bedömningen") : t("Starta AI-bedömningen")}
          </button>
          {ratings.running ? (
            <button type="button" onClick={ratings.stop} className={ACT_BUTTON}>
              <Square className="size-3.5" />
              {t("Pausa efter delkörningen")}
            </button>
          ) : null}
          {ratings.progress ? <p role="status">{t(ratings.progress)}</p> : null}
          {s?.reason ? (
            <p role="alert" className="text-destructive">
              {t(s.reason)}
            </p>
          ) : null}
          {ratings.error && ratings.error !== s?.reason ? (
            <p role="alert" className="text-destructive">
              {t(ratings.error)}
            </p>
          ) : null}
          <p>
            {t(
              "Behåll sidan öppen under körningen. Om du stänger den kan den pågående delkörningen ändå kosta credits.",
            )}
          </p>
        </div>
      </details> : null}
      {ratings.loadError ? (
        <p className="mt-2 text-xs text-destructive">
          {t("AI-betygen kunde inte hämtas.")}{" "}
          <button type="button" onClick={() => ratings.refresh()} className="underline">
            {t("Försök igen")}
          </button>
        </p>
      ) : null}
      {mode === "advanced" ? <details className="mt-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer">{t("Hur räknas betyget?")}</summary>
        <p className="mt-1">
          {t(
            "Modellens befintliga rangpoäng omräknas till en relativ 0–100-skala för alla kandidater. AI:s separata betyg bygger på intränad allmän kunskap, webbsökningar och eget resonemang – inte modellens procenttal.",
          )}
        </p>
        <p className="mt-1">
          {t("Betyg = modellbetyg × ")}
          {100 - weight} {t(" % + AI-betyg × ")}
          {weight} {t(" %. Modellens P och kartfärger lämnas oförändrade.")}
        </p>
        <p className="mt-1">{t(RATING_NOTICE)}</p>
      </details> : null}
    </section>
  );
}

/** One weighting control, reused in the compact row and advanced options. */
export function WeightControl({ weight, onWeight, id }: { weight: number; onWeight: (value: number) => void; id: string }) {
  const { t, language } = useLanguage();
  return <div>
    <p className="text-xs font-medium">{t("Modell ")}{100 - weight} % · {t("AI ")}{weight} %</p>
      <label htmlFor={id} className="sr-only">
        {t("AI:s andel av betyget")}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={weight}
        aria-valuetext={
          language === "en"
            ? `${100 - weight} percent model, ${weight} percent AI`
            : `${100 - weight} procent modell, ${weight} procent AI`
        }
        onChange={(e) => onWeight(Number(e.target.value))}
        className="w-full accent-ember"
      />
  </div>;
}
