import { useLanguage } from "./LanguageProvider";
import { ArrowRight, ClipboardList, ListChecks, Telescope } from "lucide-react";

import { Shimmer } from "@/components/ai-elements/shimmer";
import type { Plant } from "@/lib/hydro/types";

import { AgentPanel, type AgentSession } from "./AgentPanel";
import { ACT_BUTTON, AgentMark } from "./bits";
import { CandidateRating } from "./CandidateRating";

/** The concise AI-first landing view; screening remains a separate, unchanged view. */
export function CandidatePanel({
  plant,
  session,
  onScreening,
  onPlan,
  onAnalysis,
  onSelectPlant,
  onSaved,
  rating,
  modelRating,
  aiRating,
  aiWeight,
}: {
  plant: Plant;
  session: AgentSession | null;
  onScreening: () => void;
  onPlan: () => void;
  onAnalysis: () => void;
  onSelectPlant: (id: string) => void;
  onSaved: () => void;
  rating: number | null;
  modelRating: number;
  aiRating: number | undefined;
  aiWeight: number;
}) {
  const { t } = useLanguage();
  return (
    <section aria-label={t("Kandidatens AI-sammanfattning")}>
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-primary uppercase">
        <AgentMark className="size-5" /> {t(" AI-sammanfattning")}
      </div>
      <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">{t(plant.n)}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {plant.id} · {plant.c} {t(" · scenario i screeninginställningarna")}
      </p>
      <CandidateRating
        plantId={plant.id}
        rating={rating}
        modelRating={modelRating}
        aiRating={aiRating}
        weight={aiWeight}
      />
      {session ? (
        <AgentPanel
          key={session.key}
          session={session}
          inline
          onClose={onScreening}
          onSelectPlant={onSelectPlant}
          onSaved={onSaved}
        />
      ) : (
        <Shimmer className="py-5 text-sm">{t("Förbereder en kort sammanfattning…")}</Shimmer>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onScreening} className={ACT_BUTTON}>
          <ListChecks className="size-4" /> {t(" Visa screeningdata")}
        </button>
        <button type="button" onClick={onAnalysis} className={ACT_BUTTON}>
          <Telescope className="size-4" /> {t(" Bredare analys (AI)")}
        </button>
      </div>
      <button
        type="button"
        onClick={onPlan}
        className="mt-4 grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-ember px-4 py-3.5 text-left text-ember-foreground shadow-sm transition-colors hover:bg-ember/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ClipboardList className="size-6" />
        <span>
          <b className="block text-sm">{t("Skapa fältplan")}</b>
          <span className="mt-0.5 block text-xs opacity-80">
            {t("Mätningar och checklista för platsbesöket")}
          </span>
        </span>
        <ArrowRight className="size-4" />
      </button>
    </section>
  );
}
