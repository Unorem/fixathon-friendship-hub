import { useLanguage } from "./LanguageProvider";
import { useState } from "react";
import { BrainCircuit, Play, SlidersHorizontal, Square } from "lucide-react";
import { RATING_NOTICE } from "@/lib/hydro/rating";
import type { RatingsState } from "./use-ratings";
import { ACT_BUTTON } from "./bits";

export function RatingControls({
  weight,
  onWeight,
  candidates,
  ratings,
}: {
  weight: number;
  onWeight: (value: number) => void;
  candidates: number;
  ratings: RatingsState;
}) {
  const { t, language } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState(false);
  const s = ratings.snapshot;
  const count = s ? Object.keys(s.scores).length : 0;
  return (
    <section
      aria-label={t("Modell och AI")}
      className="panel-float w-[284px] max-w-full shrink-0 self-start px-3.5 py-3"
    >
      <h3 className="mb-2 flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        <SlidersHorizontal className="size-3.5" /> {t(" Vad ska styra betyget?")}
      </h3>
      <div className="mb-2 grid grid-cols-2 gap-1.5 text-xs">
        <div className="rounded-lg bg-primary/10 px-2.5 py-2 text-primary">
          {t("Modell ")}
          <b className="float-right">{100 - weight} %</b>
        </div>
        <div className="rounded-lg bg-ember/10 px-2.5 py-2 text-foreground">
          {t("AI ")}
          <b className="float-right">{weight} %</b>
        </div>
      </div>
      <label htmlFor="ai-weight" className="sr-only">
        {t("AI:s andel av betyget")}
      </label>
      <input
        id="ai-weight"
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
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        {t("Viktat prioriteringsbetyg 0–100, inte sannolikhet. Reglaget gör inga AI-anrop.")}
      </p>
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
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-semibold text-primary">
          {t("AI-bedöm alla kandidater")}
        </summary>
        <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-muted-foreground">
          <p>
            {t("Alla ")}
            {candidates}{" "}
            {t(
              " kandidater i Europa, även utanför valt land. Resultat sparas gemensamt. Endast saknade betyg bedöms.",
            )}
          </p>
          <p>
            {t("GPT-6 Astra · upp till 3 webbsökningar per kandidat. Uppskattning: cirka")}{" "}
            {Math.ceil(candidates * 0.348)}{" "}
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
                {t("Jag godkänner att alla saknade AI-betyg körs och kan kosta AI-credits.")}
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
              s.status === "complete" ||
              Boolean(s.reason?.startsWith("Åtkomst nekad") || s.reason?.startsWith("AI:n avböjde"))
            }
            onClick={() => ratings.start(password, s?.status === "paused")}
            className={`${ACT_BUTTON} w-full justify-center disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Play className="size-3.5" />
            {s?.total ? t("Fortsätt AI-bedömningen") : t("Starta AI-bedömningen")}
          </button>
          {ratings.running ? (
            <button type="button" onClick={ratings.stop} className={ACT_BUTTON}>
              <Square className="size-3.5" />
              {t("Pausa efter delkörningen")}
            </button>
          ) : null}
          {ratings.progress ? <p role="status">{ratings.progress}</p> : null}
          {s?.reason ? (
            <p role="alert" className="text-destructive">
              {s.reason}
            </p>
          ) : null}
          {ratings.error ? (
            <p role="alert" className="text-destructive">
              {ratings.error}
            </p>
          ) : null}
          <p>
            {t(
              "Behåll sidan öppen under körningen. Om du stänger den kan den pågående delkörningen ändå kosta credits.",
            )}
          </p>
        </div>
      </details>
      {ratings.loadError ? (
        <p className="mt-2 text-xs text-destructive">
          {t("AI-betygen kunde inte hämtas.")}{" "}
          <button type="button" onClick={() => ratings.refresh()} className="underline">
            {t("Försök igen")}
          </button>
        </p>
      ) : null}
      <details className="mt-2 text-[11px] text-muted-foreground">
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
      </details>
    </section>
  );
}
