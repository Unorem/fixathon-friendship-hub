import { useLanguage } from "./LanguageProvider";
import { Chat } from "@ai-sdk/react";
import { useQuery } from "@tanstack/react-query";
import { DefaultChatTransport, type UIMessage } from "ai";
import type { FeatureCollection } from "geojson";
import { MousePointerClick } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import geoUrl from "@/data/europe.json?url";
import dataUrl from "@/data/plants.json?url";

import { chatKey } from "@/lib/hydro/i18n";
import {
  activePlants,
  expectedSites,
  isExcluded,
  needsLocalCheck,
  klass,
  pk,
  ranked,
} from "@/lib/hydro/model";
import { payloadSchema, type Plant } from "@/lib/hydro/types";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { AgentPanel, type AgentSession } from "./AgentPanel";
import { AnalysisDrawer } from "./AnalysisDrawer";
import { AgentMark } from "./bits";
import { CandidatePanel } from "./CandidatePanel";
import { loadChat, savedChatKeys } from "./chat-store";
import { Legend, MapTools } from "./Controls";
import { DetailPanel } from "./DetailPanel";
import { FieldPlan } from "./FieldPlan";
import { EUROPE, MapView, type MapPoint, type MapTarget } from "./MapView";
import { DEFAULT_SETTINGS, fixedSettings, rankSettings, type ViewSettings } from "./settings";
import { InfoSections, Shortlist } from "./SidePanels";
import { usePlantAnalysis } from "./use-analysis";
import { ReviewBatch } from "./ReviewBatch";
import { SelectionCard } from "./SelectionCard";
import { SurveyPlanner } from "./SurveyPlanner";
import { FieldComparison } from "./FieldComparison";
import { IntroGuide, useIntroGuide } from "./IntroGuide";
import { INTRO_STEPS } from "@/lib/hydro/intro-guide";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { LanguageSelector } from "./LanguageProvider";
import { ScreeningChecks } from "./ScreeningChecks";
import { KLASS_LABEL } from "@/lib/hydro/format";

function isFeatureCollection(v: unknown): v is FeatureCollection {
  return (
    typeof v === "object" &&
    v !== null &&
    "type" in v &&
    v.type === "FeatureCollection" &&
    "features" in v
  );
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return res.json();
}

type AgentScope = { type: "plant"; id: string } | { type: "shortlist" };

const HINT =
  "Klicka på ett verk på kartan eller i listan. Listan är rankad efter förväntad energi × datakvalitet × isfaktor, inte efter lämplighet.";

function Kpi({
  value,
  label,
  hi,
  title,
}: {
  value: string;
  label: string;
  hi?: boolean;
  title?: string;
}) {
  const { t } = useLanguage();
  return (
    <TooltipProvider><Tooltip><TooltipTrigger asChild><button
      type="button"
      className={cn(
        "rounded-xl px-3 py-1.5 text-left whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring",
        hi
          ? "bg-highlight text-highlight-foreground shadow-sm"
          : "bg-deep-foreground/10 ring-1 ring-deep-foreground/10",
      )}
    >
      <b className="tabular block font-display text-lg leading-tight font-semibold">{value}</b>
      <span className="text-[11px] opacity-80">{t(label)}</span>
    </button></TooltipTrigger>{title ? <TooltipContent>{title}</TooltipContent> : null}</Tooltip></TooltipProvider>
  );
}

export function HydroApp() {
  const { t, language, f } = useLanguage();
  const data = useQuery({
    queryKey: ["hydro-screening"],
    queryFn: async () => payloadSchema.parse(await fetchJson(dataUrl)),
    staleTime: Infinity,
  });
  const geo = useQuery({
    queryKey: ["hydro-outline"],
    queryFn: async () => {
      const json = await fetchJson(geoUrl);
      if (!isFeatureCollection(json)) throw new Error("Bad outline");
      return json;
    },
    staleTime: Infinity,
  });

  const [settings, setSettings] = useState<ViewSettings>(() => fixedSettings(DEFAULT_SETTINGS));
  const guide = useIntroGuide(Boolean(data.data));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<MapTarget>(EUROPE);
  const [about, setAbout] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [session, setSession] = useState<AgentSession | null>(null);
  const [candidateSession, setCandidateSession] = useState<AgentSession | null>(null);
  const [screeningOpen, setScreeningOpen] = useState(false);
  const [screeningOnly, setScreeningOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const chats = useRef(new Map<string, Chat<UIMessage>>());
  const latestSettings = useRef(settings);

  useEffect(() => {
    latestSettings.current = settings;
  }, [settings]);
  useEffect(() => {
    setSaved(savedChatKeys());
  }, []);
  const refreshSaved = useCallback(() => setSaved(savedChatKeys()), []);

  const all = data.data?.plants;
  const plants = useMemo(
    () => (all ? activePlants(all, settings.mastr) : []),
    [all, settings.mastr],
  );
  const countries = useMemo(() => [...new Set(plants.map((p) => p.c))].toSorted(), [plants]);
  const selected = useMemo(
    () => plants.find((p) => p.id === selectedId) ?? null,
    [plants, selectedId],
  );
  const top = useMemo(() => ranked(plants, settings), [plants, settings]);
  const forAnalysis = useMemo(() => rankSettings(settings), [settings]);
  const analysis = usePlantAnalysis(selected, forAnalysis, language);
  const openAnalysis = () => {
    setAnalysisOpen(true);
    // A saved run for the same plant, settings and model is shown again and costs nothing.
    if (!analysis.running) analysis.start("standard");
  };

  const points = useMemo<MapPoint[]>(() => {
    const k = settings.k;
    return plants
      .filter(
        (p) =>
          (!settings.country || p.c === settings.country) &&
          (settings.hphs || p.t !== "HPHS") &&
          (isExcluded(p) ? settings.unsuit : needsLocalCheck(p) || pk(p, k) >= settings.pmin),
      )
      .toSorted((a, b) => Number(isExcluded(b)) - Number(isExcluded(a)) || pk(a, k) - pk(b, k))
      .map((p) => {
        const cls = klass(p, k);
        return {
          id: p.id,
          lat: p.lat,
          lon: p.lon,
          cls,
          radius: cls === "unsuitable" ? 3 : 4 + Math.min(Math.sqrt(p.e * 40), 9),
          title: `${t(p.n)} (${p.c})`,
          sub: `${cls === "unsuitable" || cls === "check" ? t(KLASS_LABEL[cls]) : `P ${f(pk(p, k) * 100)} %`} · Q50 ${f(p.q50)} m³/s`,
        };
      });
  }, [plants, settings, t, f]);
  const ring = useMemo(
    () => (selected ? { lat: selected.lat, lon: selected.lon } : null),
    [selected],
  );

  const change = (patch: Partial<ViewSettings>) => {
    const next = fixedSettings({ ...settings, ...patch });
    setSettings(next);
    if (patch.country !== undefined) {
      const inCountry = plants.filter((p) => p.c === next.country);
      if (next.country && inCountry.length) {
        const lats = inCountry.map((p) => p.lat);
        const lons = inCountry.map((p) => p.lon);
        const padLat = (Math.max(...lats) - Math.min(...lats)) * 0.3 + 0.2;
        const padLon = (Math.max(...lons) - Math.min(...lons)) * 0.3 + 0.2;
        setTarget({
          kind: "bounds",
          south: Math.min(...lats) - padLat,
          north: Math.max(...lats) + padLat,
          west: Math.min(...lons) - padLon,
          east: Math.max(...lons) + padLon,
        });
        if (selected && selected.c !== next.country) setSelectedId(null);
      } else {
        setTarget({ ...EUROPE });
      }
    }
  };

  const focusPlant = (id: string) => {
    const p = plants.find((x) => x.id === id) ?? all?.find((x) => x.id === id);
    if (!p) return;
    setScreeningOnly(false);
    setSelectedId(id);
    setTarget({ kind: "point", lat: p.lat, lon: p.lon });
  };

  const createSession = useCallback(
    async (scope: AgentScope, plant?: Plant): Promise<AgentSession> => {
      const key = chatKey(scope, language);
      let chat = chats.current.get(key);
      if (!chat) {
        chat = new Chat<UIMessage>({
          id: key,
          messages: await loadChat(key),
          transport: new DefaultChatTransport({
            api: "/api/agent",
            body: () => ({ scope, settings: rankSettings(latestSettings.current), language }),
          }),
        });
        chats.current.set(key, chat);
      }
      const first =
        language === "en"
          ? plant
            ? "Give a very brief summary of this location, at most 60 words. Include a short assessment, the main uncertainty and next field measurement. Search the web, cite retrieved sources and label inferences. No long sections or tables."
            : "Analyse the survey shortlist in English."
          : plant
            ? "Ge en mycket kort sammanfattning av den här platsen, högst 60 ord. Skriv en kort bedömning, viktigaste osäkerheten och nästa mätning. Följ reglerna om källor och märkning. Inga långa avsnitt eller tabeller."
            : "Analysera undersökningslistan.";
      const result: AgentSession = {
        key,
        chat,
        title: plant ? t(plant.n) : t("Undersökningslistan"),
        subtitle: plant
          ? `${plant.id} · ${plant.c} · scenario ×${latestSettings.current.k}`
          : `${latestSettings.current.country || t("Hela Europa")} · scenario ×${latestSettings.current.k}`,
        suggestions: plant
          ? [first, t("Vem äger verket och vilka tillstånd gäller?"), t("Hur ser grannverken ut?")]
          : [first, t("Vilka tre verk bör mätas först?")],
      };
      if (chat.messages.length === 0) void chat.sendMessage({ text: first });
      return result;
    },
    [language, t],
  );

  const openAgent = async (scope: AgentScope, plant?: Plant) => {
    setSession(await createSession(scope, plant));
  };

  useEffect(() => {
    let active = true;
    setCandidateSession(null);
    if (!screeningOnly) setScreeningOpen(false);
    const prepare = async () => {
      if (!selected || screeningOnly) return;
      try {
        const next = await createSession({ type: "plant", id: selected.id }, selected);
        if (active) setCandidateSession(next);
      } catch {
        if (active) setCandidateSession(null);
      }
    };
    void prepare();
    return () => {
      active = false;
    };
  }, [selected, createSession, screeningOnly]);

  if (data.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div>
          <p className="font-semibold">{t("Screeningdatan kunde inte laddas.")}</p>
          <button
            type="button"
            onClick={() => void data.refetch()}
            className="mt-3 cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            {t("Försök igen")}
          </button>
        </div>
      </div>
    );
  }

  const meta = data.data?.meta;
  const candidates = plants.filter((p) => !isExcluded(p) && !needsLocalCheck(p)).length;

  return (
    <div data-intro-step={guide.step === null ? undefined : INTRO_STEPS[guide.step]} className="flex min-h-screen flex-col text-sm min-[900px]:h-screen">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-deep bg-header px-5 py-2.5 text-deep-foreground">
        <LanguageSelector />
        <button id="show-intro-guide" type="button" disabled={!data.data} aria-expanded={guide.step !== null} onClick={guide.open} className="rounded-lg border border-deep-foreground/40 px-3 py-1.5 text-xs font-semibold hover:bg-deep-foreground/15 focus-visible:ring-2 focus-visible:ring-ring">{t("Visa guide")}</button>
        <div className="flex items-center gap-2.5">
          <AgentMark className="size-8" inverted />
          <div>
            <h1 className="font-display text-lg leading-none font-bold tracking-tight">
              {t("Hydro-Screen ")}
              <span className="font-medium opacity-60">{t("Europa")}</span>
            </h1>
            <p className="mt-1 text-[11.5px] leading-none opacity-70">
              {t("Var ska vi mäta först?")}
            </p>
          </div>
        </div>
        <button
          type="button"
          title={t("Om verktyget")}
          aria-label={t("Om verktyget")}
          aria-expanded={about}
          onClick={() => setAbout((v) => !v)}
          className="size-6 cursor-pointer rounded-full border border-deep-foreground/45 text-xs font-semibold transition-colors hover:bg-deep-foreground/15"
        >
          {t("i")}
        </button>
        {meta ? (
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Kpi
              value={f(meta.total - (settings.mastr ? 0 : meta.total_mastr))}
              label={t("Screenade verk")}
              title={t("av dessa är {{0}} placerade på en älv", [f(plants.length)])}
            />
            <Kpi value={f(candidates)} label={t("Kandidater")} />
            <Kpi
              hi
              value={`≈ ${f(expectedSites(plants, 2))}–${f(expectedSites(plants, 5))}`}
              label={t("Förväntat lämpliga platser*")}
              title={t(
                "Spannet gäller scenario ×2 till ×5. Om flödet inte koncentreras alls (×1) blir siffran {{0}}.",
                [f(expectedSites(plants, 1))],
              )}
            />
          </div>
        ) : null}
      </header>
      {about ? (
        <div className="bg-deep-soft px-5 py-2.5 text-[13px] text-deep-foreground/90">
          <p className="max-w-[880px]">
            {t(
              "Screenar befintliga vattenkraftverk efter platser där en hydrokinetisk turbin skulle kunna fungera i älven strax nedströms, och talar om för mätteamet vilka som ska undersökas först. Inget verk kallas ”lämpligt”: djup och hastighet kräver fältmätning.",
            )}
          </p>
        </div>
      ) : null}

      <main className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[max(420px,60vh)_auto] min-[900px]:grid-cols-[minmax(0,1fr)_430px] min-[900px]:grid-rows-1">
        <div className="relative min-h-[420px]">
          <MapView
            points={points}
            geo={geo.data}
            target={target}
            tiles={settings.tiles}
            selected={ring}
            onSelect={(id) => { setScreeningOnly(false); setSelectedId(id); }}
          />
          <Legend />
          <MapTools
            tiles={settings.tiles}
            onTiles={(tiles) => change({ tiles })}
            onReset={() => setTarget({ ...EUROPE })}
          />
          {data.isPending ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/70 text-muted-foreground">
              {t("Laddar screeningen…")}
            </div>
          ) : null}
        </div>

        <aside className="flex flex-col border-l border-border bg-card shadow-[-8px_0_24px_-16px_var(--deep)] min-[900px]:overflow-auto">
          {guide.step !== null ? <IntroGuide step={guide.step} onMove={guide.move} onClose={guide.close} /> : null}
          <SelectionCard settings={settings} countries={countries} onChange={change} />
          <div data-intro-target="candidate" className="border-b border-border px-5 py-4">
            {selected && meta ? (
              <CandidatePanel
                plant={selected}
                settings={forAnalysis}
                session={candidateSession}
                screeningOnly={screeningOnly}
                onScreening={() => setScreeningOpen(true)}
                onPlan={() => setPlanOpen(true)}
                onAnalysis={openAnalysis}
                onSelectPlant={focusPlant}
                onSaved={refreshSaved}
              />
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-muted px-3.5 py-3 text-[13px] text-muted-foreground">
                <MousePointerClick className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>{t(HINT)}</p>
              </div>
            )}
          </div>
          <ScreeningChecks plants={plants} settings={forAnalysis} onInspect={(id) => { focusPlant(id); setScreeningOnly(true); setScreeningOpen(true); }} />
          <div className="px-5"><ReviewBatch key={`${JSON.stringify(forAnalysis)}|${language}`} settings={forAnalysis} disabled={analysis.running || analysis.busyElsewhere !== null} /></div>
          {data.data ? <><SurveyPlanner list={top} /><FieldComparison list={top} plants={data.data.plants} /></> : null}
          <Shortlist
            list={top}
            settings={settings}
            fdc={meta?.fdc}
            selectedId={selectedId}
            onSelect={focusPlant}
            onAgent={() => void openAgent({ type: "shortlist" })}
            hasSavedAnalysis={saved.includes(chatKey({ type: "shortlist" }, language))}
          />
          {meta ? <InfoSections plants={plants} settings={settings} meta={meta} /> : null}
        </aside>
      </main>

      {screeningOpen && selected && meta ? (
        <Sheet open onOpenChange={setScreeningOpen}>
          <SheetContent className="w-full overflow-auto sm:max-w-xl">
            <SheetHeader className="mb-4 pr-8 text-left">
              <SheetTitle>{t("Screeningdata")}</SheetTitle>
              <SheetDescription>
                {t("Modellens underlag för ")}
                {t(selected.n)}
              </SheetDescription>
            </SheetHeader>
            <DetailPanel
              plant={selected}
              fdc={meta.fdc}
              settings={settings}
              hasSavedAnalysis={saved.includes(
                chatKey({ type: "plant", id: selected.id }, language),
              )}
              onPlan={() => {
                setScreeningOpen(false);
                setPlanOpen(true);
              }}
              onAgent={() => {
                setScreeningOpen(false);
                void openAgent({ type: "plant", id: selected.id }, selected);
              }}
              onAnalysis={() => {
                setScreeningOpen(false);
                openAnalysis();
              }}
            />
          </SheetContent>
        </Sheet>
      ) : null}
      {planOpen && selected && meta ? (
        <FieldPlan
          plant={selected}
          fdc={meta.fdc}
          settings={settings}
          analysis={analysis}
          onAnalysis={openAnalysis}
          onClose={() => setPlanOpen(false)}
        />
      ) : null}
      {analysisOpen && selected ? (
        <AnalysisDrawer
          plant={selected}
          analysis={analysis}
          onClose={() => setAnalysisOpen(false)}
        />
      ) : null}
      {session ? (
        <AgentPanel
          key={session.key}
          session={session}
          onClose={() => setSession(null)}
          onSelectPlant={focusPlant}
          onSaved={refreshSaved}
        />
      ) : null}
    </div>
  );
}
