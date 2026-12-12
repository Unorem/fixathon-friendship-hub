import { useLanguage } from "./LanguageProvider";
import { Copy, Download, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";

import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ANALYSIS_MODELS, OLD_ANALYSIS_NOTICE, runToText, type AnalysisRun } from "@/lib/hydro/analysis";

import type { Plant } from "@/lib/hydro/types";

import { AnalysisView } from "./AnalysisView";
import { ACT_BUTTON, AgentMark, Box } from "./bits";
import type { PlantAnalysis } from "./use-analysis";

function when(iso: string, language: string): string {
  return new Date(iso).toLocaleString(language, { dateStyle: "short", timeStyle: "short" });
}

function downloadJson(run: AnalysisRun) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(run, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `bredare-analys-${run.plantId}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** The wider AI analysis of one plant, in a side drawer. */
export function AnalysisDrawer({
  plant,
  analysis: a,
  onClose,
}: {
  plant: Plant;
  analysis: PlantAnalysis;
  onClose: () => void;
}) {
  const { t, f, language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const run = a.shown;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border px-4 py-3 text-left">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 pr-8">
            <AgentMark className="size-9 shrink-0" />
            <div className="min-w-0">
              <SheetTitle className="truncate font-display text-base">
                {t("Bredare analys (AI): ")}
                {t(plant.n)}
              </SheetTitle>
              <SheetDescription className="truncate text-xs">
                {t("Det som inte syns i talen men bör kontrolleras före ett fältbesök")}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {a.hiddenOldAnalysis ? <Box warn className="my-0 mb-3 text-sm">{t(OLD_ANALYSIS_NOTICE)}</Box> : null}
          {a.running ? (
            <div className="mb-3 rounded-xl border border-tint-border bg-tint px-3.5 py-3 text-[13px]">
              <ul className="space-y-0.5 text-muted-foreground">
                {a.progress.slice(0, -1).map((line, i) => (
                  <li key={`${i}-${line}`} className="truncate">
                    {t(line)}
                  </li>
                ))}
              </ul>
              <Shimmer className="text-sm">{t(a.progress.at(-1) ?? "Startar analysen…")}</Shimmer>
              <button type="button" className={`${ACT_BUTTON} mt-2`} onClick={a.stop}>
                {t("Avbryt")}
              </button>
            </div>
          ) : null}
          {a.error ? (
            <Box warn className="mt-0 mb-3 text-sm">
              {t(a.error)}
            </Box>
          ) : null}
          {a.busyElsewhere ? (
            <Box className="mt-0 mb-3 text-sm">
              {t("En analys körs redan för ")}
              {t(a.busyElsewhere)}
              {t(". Vänta tills den är klar.")}
            </Box>
          ) : null}

          {run ? (
            <>
              <AnalysisView run={run} />
              <div className="tabular mt-3 text-[12px] text-muted-foreground">
                {t("Modell: ")}
                <b>{run.model}</b> · {when(run.createdAt, language)} · {run.searches}{" "}
                {t(" webbsökningar ·")} {f(run.inputTokens + run.outputTokens)} {t(" tokens ≈ ")}
                {f(run.credits, 2)} {t(" krediter (uppskattning, utan ev. sökavgift)")}
                {a.fromCache ? (
                  <>
                    {" "}
                    · <b>{t("Sparad körning: inga nya tokens")}</b>
                  </>
                ) : null}
              </div>
              <label className="mt-3 flex items-center gap-2 text-[13px]">
                <Switch checked={a.include} onCheckedChange={a.setInclude} />
                {t("Ta med i fältplanen")}
              </label>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className={ACT_BUTTON}
                  onClick={() => void copy(runToText(run))}
                >
                  <Copy className="size-3.5" />
                  {copied ? t("Kopierad") : t("Kopiera som text")}
                </button>
                <button type="button" className={ACT_BUTTON} onClick={() => downloadJson(run)}>
                  <Download className="size-3.5" />
                  {t("Ladda ner JSON")}
                </button>
              </div>
              <details className="mt-3 rounded-xl border border-border px-3.5 py-2.5 text-[13px]">
                <summary className="cursor-pointer font-medium">
                  {t("Visa vad som skickas (JSON)")}
                </summary>
                <p className="mt-1.5 text-[12px] text-muted-foreground">
                  {t(
                    "Exakt den dossier som skickades. Bara data som redan finns i verktyget, inga personuppgifter.",
                  )}
                </p>
                <pre className="mt-1.5 max-h-80 overflow-auto rounded-md bg-muted p-2 text-[11px]">
                  {JSON.stringify(run.dossier, null, 2)}
                </pre>
              </details>
              {a.runs.length > 1 ? (
                <label className="mt-3 block text-[13px]">
                  <span className="font-medium">{t("Jämför med tidigare körningar")}</span>
                  <select
                    value={run.runId}
                    onChange={(e) => a.show(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-border bg-card px-2 py-1.5"
                  >
                    {a.runs.map((r) => (
                      <option key={r.runId} value={r.runId}>
                        {when(r.createdAt, language)} · {r.model}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </>
          ) : a.running ? null : (
            <p className="text-sm text-muted-foreground">
              {t("Ingen analys har körts för det här verket än.")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-border p-3">
          <button
            type="button"
            className={ACT_BUTTON}
            disabled={a.running || a.busyElsewhere != null}
            onClick={() => a.start("standard", run != null)}
          >
            <RefreshCw className="size-3.5" />
            {run ? t("Kör om") : t("Kör analys")} ({ANALYSIS_MODELS.standard.label})
          </button>
          <button
            type="button"
            className={ACT_BUTTON}
            disabled={a.running || a.busyElsewhere != null}
            onClick={() => a.start("deep", run?.tier === "deep")}
          >
            <Sparkles className="size-3.5" />
            {t("Djupare analys (")}
            {ANALYSIS_MODELS.deep.label}
            {t(", ca 5× dyrare)")}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
