import { useLanguage } from "./LanguageProvider";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Fdc, Plant } from "@/lib/hydro/types";

import { AnalysisView } from "./AnalysisView";
import { ACT_BUTTON } from "./bits";
import { FieldPlanContent } from "./FieldPlanContent";
import type { ViewSettings } from "./settings";
import type { PlantAnalysis } from "./use-analysis";

const H3 = "mt-3.5 mb-1 text-sm font-semibold";

/** Printable survey plan for one plant, filled from the model numbers with a fixed template. */
export function FieldPlan({
  plant: p,
  fdc,
  settings,
  analysis,
  onAnalysis,
  onClose,
}: {
  plant: Plant;
  fdc: Fdc;
  settings: ViewSettings;
  analysis: PlantAnalysis;
  onAnalysis: () => void;
  onClose: () => void;
}) {
  const { t, f } = useLanguage();
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="print-sheet max-h-[90vh] max-w-[760px] overflow-auto text-sm">
        <div className="no-print flex flex-wrap items-center justify-end gap-1.5 pr-6">
          {analysis.shown ? (
            <label className="mr-auto flex items-center gap-1.5 text-[12.5px]">
              <input
                type="checkbox"
                checked={analysis.include}
                onChange={(e) => analysis.setInclude(e.target.checked)}
              />
              {t("Ta med Bredare bild (AI)")}
            </label>
          ) : null}
          <button type="button" className={ACT_BUTTON} onClick={onAnalysis}>
            {t("Bredare analys (AI)")}
          </button>
          <button type="button" className={ACT_BUTTON} onClick={() => window.print()}>
            {t("Skriv ut / spara som PDF")}
          </button>
        </div>
        <DialogTitle className="font-display text-xl">
          {t("Fältplan: ")}
          {t(p.n)} ({p.c})
        </DialogTitle>
        <DialogDescription>
          {p.id} · {p.t} · {f(p.mw, 3)}{" "}
          {t(" MW · genererad ur modelltal med en fast mall, ska granskas av en hydrograf")}
        </DialogDescription>

        <FieldPlanContent plant={p} fdc={fdc} settings={settings} />
          {analysis.shown && analysis.include ? (
            <>
              <h3 className={H3}>{t("Bredare bild (AI)")}</h3>
              <p className="mb-2 text-[12px] text-muted-foreground">
                {analysis.shown.model} · {analysis.shown.createdAt.slice(0, 10)} ·{" "}
                {analysis.shown.searches} {t(" webbsökningar")}
              </p>
              <AnalysisView run={analysis.shown} />
            </>
          ) : null}
      </DialogContent>
    </Dialog>
  );
}
