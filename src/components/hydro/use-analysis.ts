import { useCallback, useEffect, useRef, useState } from "react";

import {  type AnalysisRun, type AnalysisTier } from "@/lib/hydro/analysis";
import type { Plant, RankSettings } from "@/lib/hydro/types";
import type { Language } from "@/lib/hydro/i18n";

import { analysisCacheKey } from "@/lib/hydro/review";
import { requestAnalysis } from "./analysis-request";

import { hasOldAnalysis, loadRuns, saveRun } from "./analysis-store";

const FAILED = "Analysen kunde inte genomföras. Inget resultat sparades. Försök igen.";

export type PlantAnalysis = {
  runs: AnalysisRun[];
  hiddenOldAnalysis: boolean;
  shown: AnalysisRun | null;
  running: boolean;
  /** Another plant's run is still in flight; only one runs at a time. */
  busyElsewhere: string | null;
  progress: string[];
  error: string | null;
  fromCache: boolean;
  include: boolean;
  setInclude: (v: boolean) => void;
  show: (runId: string) => void;
  start: (tier: AnalysisTier, force?: boolean) => void;
  stop: () => void;
};

/** The wider AI analysis for the selected plant: saved runs, the run in flight and what to show. */
export function usePlantAnalysis(
  plant: Plant | null,
  settings: RankSettings,
  language: Language = "sv",
): PlantAnalysis {
  const plantId = plant?.id ?? null;
  const [runs, setRuns] = useState<AnalysisRun[]>([]);
  const [hiddenOldAnalysis, setHiddenOldAnalysis] = useState(false);
  const [shownId, setShownId] = useState<string | null>(null);
  const [flight, setFlight] = useState<{ plantId: string; name: string } | null>(null);
  const [progress, setProgress] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [include, setInclude] = useState(true);
  const current = useRef(`${plantId ?? ""}|${language}`);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    current.current = `${plantId ?? ""}|${language}`;
    const saved = plantId ? loadRuns(plantId).filter((r) => r.language === language) : [];
    setHiddenOldAnalysis(plantId ? hasOldAnalysis(plantId, language) : false);
    setRuns(saved);
    setShownId(saved[0]?.runId ?? null);
    setError(null);
    setFromCache(false);
    const refresh = () => setRuns(plantId ? loadRuns(plantId).filter((r) => r.language === language) : []);
    window.addEventListener("hydro-analysis-saved", refresh);
    return () => window.removeEventListener("hydro-analysis-saved", refresh);
  }, [plantId, language]);

  const run = useCallback(
    async (id: string, name: string, tier: AnalysisTier, cacheKey: string) => {
      const controller = new AbortController();
      abort.current = controller;
      setFlight({ plantId: id, name });
      setProgress([]);
      setError(null);
      setFromCache(false);
      let failure: string | null = null;
      try {
        const result = await requestAnalysis({ id, settings, tier, cacheKey, language }, controller.signal, (text) => setProgress((p) => [...p, text]));
        const saved = saveRun(result).filter((r) => r.language === language);
        if (current.current === `${id}|${language}`) {
          setRuns(saved);
          setShownId(result.runId);
        }
      } catch {
        if (!controller.signal.aborted) failure = FAILED;
      }
      if (failure && current.current === `${id}|${language}`) setError(failure);
      setFlight(null);
    },
    [settings, language],
  );

  const start = useCallback(
    (tier: AnalysisTier, force = false) => {
      if (!plant || flight) return;
      const cacheKey = analysisCacheKey(plant.id, settings, tier, language);
      const hit = force ? undefined : runs.find((r) => r.cacheKey === cacheKey);
      if (hit) {
        setShownId(hit.runId);
        setFromCache(true);
        setError(null);
        return;
      }
      void run(plant.id, plant.n, tier, cacheKey);
    },
    [plant, flight, settings, runs, run, language],
  );

  const show = useCallback((runId: string) => {
    setShownId(runId);
    setFromCache(true);
  }, []);

  return {
    runs,
    hiddenOldAnalysis,
    shown: runs.find((r) => r.runId === shownId) ?? null,
    running: flight != null && flight.plantId === plantId,
    busyElsewhere: flight && flight.plantId !== plantId ? flight.name : null,
    progress,
    error,
    fromCache,
    include,
    setInclude,
    show,
    start,
    stop: () => abort.current?.abort(),
  };
}
