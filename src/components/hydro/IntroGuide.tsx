import { useCallback, useEffect, useRef, useState } from "react";
import { dismissIntro, introDismissed, introStep, INTRO_STEPS } from "@/lib/hydro/intro-guide";
import { ACT_BUTTON, Chip } from "./bits";
import { useLanguage } from "./LanguageProvider";

export function useIntroGuide(ready: boolean) {
  const [step, setStep] = useState<number | null>(null);
  const checked = useRef(false);
  useEffect(() => {
    if (!ready || checked.current) return;
    checked.current = true;
    if (!introDismissed(window.localStorage)) setStep(0);
  }, [ready]);
  const close = useCallback(() => {
    dismissIntro(window.localStorage);
    setStep(null);
    document.getElementById("show-intro-guide")?.focus();
  }, []);
  useEffect(() => {
    if (step === null) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); close(); } };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [step, close]);
  return { step, close, open: () => setStep(0), move: (direction: -1 | 1) => setStep((current) => introStep(current ?? 0, direction)) };
}

const TITLES = ["Kartans färger", "Läs ett verk", "Nyttan med rangordningen"];

/** Non-modal sidebar guide: no backdrop, map interception or plant selection. */
export function IntroGuide({ step, onMove, onClose }: { step: number; onMove: (direction: -1 | 1) => void; onClose: () => void }) {
  const { t } = useLanguage();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => {
    const name = INTRO_STEPS[step];
    if (name === "legend") return;
    document.querySelector(`[data-intro-target="${name}"]`)?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [step]);
  return <section ref={panel} tabIndex={-1} aria-label={t("Introduktionsguide")} className="no-print sticky top-0 z-20 shrink-0 border-b border-primary/30 bg-card px-5 py-4 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-primary">{t("Guide · {{0}} av 3", [step + 1])}</span>
      <button type="button" className={ACT_BUTTON} onClick={onClose}>{t("Stäng guide")}</button>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <h2 className="mt-2 font-display text-lg font-semibold">{t(TITLES[step])}</h2>
      {step === 0 ? <p className="mt-2 text-[13px] leading-relaxed">{t("Grön: prioriterad modellkandidat (minst 50 % vid ×2). Gul: modellkandidat. Ljusgul: komplettera lokala underlag, inte ett tekniskt avslag. Grå: pumpkraft utanför screeningen. Dokumenterat turbintest är en separat markering. Färgerna verifierar inte djup eller hastighet.")}</p> : step === 1 ? <div className="mt-2 space-y-1.5 text-[13px]">
        <p><Chip kind="observation">{t("observation")}</Chip> {t("Registrerat läge och kapacitet.")}</p>
        <p><Chip kind="model">{t("modell")}</Chip> {t("Beräknat flöde och sannolikhet, inte fältmätningar.")}</p>
        <p><Chip kind="assumption">{t("antagande")}</Chip> {t("Koncentration ×2 behöver kontrolleras på plats.")}</p>
        <p><Chip kind="unknown">{t("okänt")}</Chip> {t("Djup och hastighet kräver fältmätning.")}</p>
        <p className="text-muted-foreground">{t("Kandidatytan är markerad. Guiden väljer inget verk och startar ingen AI-analys.")}</p>
      </div> : <p className="mt-2 text-[13px] leading-relaxed">{t("Undersökningsplaneraren jämför modellens ordning, största floderna först och slump på samma urval. Träffarna bygger på modellens egna, inte verklighetsvaliderade sannolikheter. Jämförelsen är delvis cirkulär; kostnaden är ett antagande.")}</p>}
    </div>
    <div className="mt-3 flex justify-between gap-2">
      <button type="button" className={ACT_BUTTON} disabled={step === 0} onClick={() => onMove(-1)}>{t("Föregående")}</button>
      <button type="button" className={ACT_BUTTON} onClick={() => step === 2 ? onClose() : onMove(1)}>{t(step === 2 ? "Avsluta guide" : "Nästa")}</button>
    </div>
    <p className="mt-2 text-[11px] text-muted-foreground">{t("Esc stänger. Kartan kan användas medan guiden är öppen.")}</p>
  </section>;
}