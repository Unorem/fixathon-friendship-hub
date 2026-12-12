import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { currentReview, ReviewError, reviewEstimate, runReviewQueue, type ReviewPlan } from "@/lib/hydro/review";
import type { RankSettings } from "@/lib/hydro/types";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loadRuns, saveRun } from "./analysis-store";
import { prepareReviews, requestAnalysis } from "./analysis-request";
import { useLanguage } from "./LanguageProvider";
import { ACT_BUTTON } from "./bits";

export function ReviewBatch({ settings, disabled }: { settings: RankSettings; disabled: boolean }) {
  const { t, language, f } = useLanguage();
  const [plan, setPlan] = useState<ReviewPlan | null>(null);
  const [pending, setPending] = useState<ReviewPlan["items"]>([]);
  const [skipped, setSkipped] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [failures, setFailures] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cost, setCost] = useState(0);
  const stopped = useRef(false);
  useEffect(() => () => { stopped.current = true; }, []);
  const prepare = useMutation({
    mutationFn: () => prepareReviews(settings, language),
    onSuccess: (next) => {
      batch.reset();
      for (const item of next.items) if (item.run) saveRun(item.run);
      const todo = next.items.filter((item) => !currentReview(loadRuns(item.id), item, language));
      setPlan(next); setPending(todo); setSkipped(next.items.length - todo.length);
      setCompleted(0); setFailures([]); setCost(0); setNotice(null); setOpen(true);
    },
    onError: () => setNotice("Granskningen kunde inte förberedas."),
  });
  const batch = useMutation({
    mutationFn: async () => {
      if (!plan) return;
      stopped.current = false;
      await runReviewQueue(pending, async (item) => {
        // Recheck after confirmation, including results saved by another tab.
        if (currentReview(loadRuns(item.id), item, language)) { setSkipped((n) => n + 1); return; }
        try {
          const run = await requestAnalysis({ id: item.id, settings, tier: "standard", cacheKey: item.cacheKey, language, batchId: plan.batchId });
          if (run.dossierHash !== item.dossierHash) throw new ReviewError("Underlaget har ändrats. Förbered granskningen på nytt.");
          saveRun(run);
          if (run.reused) setSkipped((n) => n + 1);
          else { setCompleted((n) => n + 1); setCost((n) => n + run.credits); }
        } catch (error) {
          stopped.current = true;
          const message = error instanceof ReviewError && (error.code === 402 || error.code === 429 || error.code === 403)
            ? "Granskningen pausades på grund av krediter eller tjänstens gränser."
            : error instanceof Error ? error.message : "Granskningen kunde inte slutföras.";
          setFailures((rows) => [...rows, `${t(item.name)}: ${t(message)}`]);
          throw error;
        }
      }, () => stopped.current);
    },
    onError: () => setNotice("Inga fler granskningar startas. Pågående svar sparas; ingen automatisk omkörning."),
    onSuccess: () => setNotice(stopped.current ? "Stoppad. Slutförda granskningar är sparade." : "Toppgranskningen är klar."),
  });
  return <div className="mt-3">
    <button type="button" className={ACT_BUTTON} disabled={disabled || prepare.isPending || batch.isPending} onClick={() => prepare.mutate()}>{t(prepare.isPending ? "Förbereder granskning…" : "Granska topp 25")}</button>
    {notice && !open ? <p className="mt-2 text-xs" role="status">{t(notice)}</p> : null}
    <Dialog open={open} onOpenChange={(value) => { if (!batch.isPending) setOpen(value); }}>
      <DialogContent className="max-h-[85dvh] overflow-auto">
        <DialogHeader><DialogTitle>{t("Granska topp 25")}</DialogTitle><DialogDescription>{t("Modellens topp 25 i det aktuella urvalet. Granskningen ändrar inte rangordningen.")}</DialogDescription></DialogHeader>
        <p>{t("Aktuella analyser hoppas över: {{0}}", [f(skipped)])}</p>
        <p>{t("Nya standardgranskningar: {{0}}", [f(pending.length)])}</p>
        <p className="font-semibold">{t("Uppskattad kostnad: {{0}} krediter", [f(reviewEstimate(pending.length), 2)])}</p>
        <p className="text-xs text-muted-foreground">{t("Antagande: 12 000 indatatokens och 2 500 utdatatokens per plats. Sökavgifter kan tillkomma; verklig kostnad kan bli högre.")}</p>
        <p className="text-xs">{t("Högst tre samtidiga granskningar. Krediter eller tjänstegränser stoppar nya starter. Håll sidan öppen; Stopp låter pågående granskningar slutföras.")}</p>
        <p role="status">{t("Slutförda: {{0}} · Sparade analyser: {{1}}", [f(completed), f(skipped)])} · {f(cost, 2)} {t("krediter (utan sökavgifter)")}</p>
        {failures.length ? <ul className="space-y-1 text-sm" role="alert">{failures.map((text) => <li key={text}>{text}</li>)}</ul> : null}
        {notice ? <p role="status">{t(notice)}</p> : null}
        {batch.isPending ? <button type="button" className={ACT_BUTTON} onClick={() => { stopped.current = true; setNotice("Stoppar efter pågående granskningar…"); }}>{t("Stopp")}</button> : <button type="button" className={ACT_BUTTON} disabled={!pending.length || batch.isSuccess || batch.isError || disabled} onClick={() => batch.mutate()}>{t("Bekräfta kostnad och starta")}</button>}
      </DialogContent>
    </Dialog>
  </div>;
}
