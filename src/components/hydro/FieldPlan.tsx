import { useLanguage } from "./LanguageProvider";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { KLASS_LABEL } from "@/lib/hydro/format";
import { iceFactor, iceFreeShare, klass, neededFlow, pk } from "@/lib/hydro/model";
import type { Fdc, Plant } from "@/lib/hydro/types";

import { AnalysisView } from "./AnalysisView";
import { ACT_BUTTON } from "./bits";
import { IceText } from "./DetailPanel";
import { FdcChart, fdcShare } from "./FdcChart";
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
  const k = settings.k;
  const need = neededFlow(p, k);
  const ia = iceFactor(p, settings);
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

        <div>
          <h3 className={H3}>{t("Varför det här verket")}</h3>
          <p>
            {t("Screeningens bedömning: ")}
            <b>{t(KLASS_LABEL[klass(p, k)])}</b>, {f(pk(p, k) * 100)}{" "}
            {t(" % modellerad chans att flödes- och geometrikriterierna kan uppfyllas (scenario ×")}
            {k}
            {t("). Medianflöde ")}
            {f(p.q50)} {t(" m³/s (p10–p90 ")}
            {f(p.q10)}–{f(p.q90)}
            {t("); flodbredd ")}
            {f(p.w)} {t(" m (")}
            {p.ws === "sword" ? t("satellit") : t("modellskattad")}
            {t("); kräver ")}
            {f(p.cr10, 1)}–{f(p.cr90, 1)}
            {t("× flodmedlets specifika flöde. Flödet överstiger den nivå som behövs ≈")}{" "}
            {f(fdcShare(p, fdc, k))} {t(" % av tiden (modellerad varaktighetskurva).")}
          </p>
          <FdcChart
            plant={p}
            fdc={fdc}
            k={k}
            className="my-1.5 block h-auto w-full max-w-[440px]"
          />

          <h3 className={H3}>{t("Mätningar, i ordning")}</h3>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              {t(
                "Skrivbordskontroll (1 h): lokalisera det verkliga utloppet/utloppskanalen i flygbilder; verkets punkt ligger ",
              )}
              {f(p.sd)} {t(" m från den modellerade flodsträckan")}
              {p.sr > 3
                ? t(
                    " och flödet är oklart (×{{0}}) mellan sträckor, så bekräfta vilken älv verket mynnar i",
                    [f(p.sr, 1)],
                  )
                : ""}
              .
            </li>
            <li>
              {t(
                "Djupmätning (ekolod/multibeam) över första kilometern nedströms utloppet: tvärsnitt var ~50–100 m. Leta efter en sammanhängande zon ≥ 10 × 20 m med djup ≥ 5 m",
              )}{" "}
              <b>{t("vid den vattennivå som överskrids 95 % av tiden")}</b>
              {t(
                ". Mät vid känt vattenstånd och korrigera med pegel/avbördningskurva (modellerat lågflöde här: ",
              )}
              {f(p.q95)} {t(" m³/s).")}
            </li>
            <li>
              {t(
                "ADCP-hastighetstransekter i samma zon vid två driftlägen (turbinerna vid hög och låg last). Testa om den djupmedelvärdesbildade hastigheten är > 1,3 m/s under ≥ 50 % av tiden; modellens medianflöde är ",
              )}
              {f(p.q50)} {t(" m³/s och ungefär ")}
              {f(need)} {t(" m³/s behövs för zonen (scenario ×")}
              {k}).
            </li>
            <li>
              {t(
                "Be driftansvarig om timvis vattenföring/produktion (turbinflödesserie) för att kvantifiera hur ofta utloppet faktiskt strömmar",
              )}
              {p.qt
                ? t(" (dimensionerande turbinflöde ≈ {{0}} m³/s ur kapacitet och fallhöjd)", [
                    f(p.qt),
                  ])
                : ""}
              {p.rg ? (
                <>
                  . <b>{t("Reglerrisk flaggad")}</b> (
                  {p.t === "HDAM" ? t("magasinsverk") : t("låg kapacitetsfaktor")}
                  {p.cf != null ? t(", kapacitetsfaktor {{0}} %", [f(p.cf * 100)]) : ""})
                </>
              ) : null}
              .
            </li>
            <li>
              <b>{t("Vinter och is:")}</b> <IceText plant={p} />.{" "}
              {p.ip && p.ip[0] < 0.9
                ? t(
                    "Kontrollera i satellitbilder (Sentinel-2/Landsat) för december–mars om utloppet och zonen är isfria. Fråga driftansvarig hur många dagar per år utloppet har is eller skräp, och om bottenis (frazil) förekommer. Fråga också vilken elproduktion verket har på vintern. Rangordningen har dragit av ≈ {{0}} % för isrisk (antagande ”isfri andel vid kraftig is” = {{1}} %). ",
                    [f((1 - ia) * 100), f(iceFreeShare(settings.iceFreePct) * 100)],
                  )
                : t("Isrisken är låg enligt klassen, men bekräfta med en bild från vintern. ")}
              {p.isrc === "m" ? (
                <>
                  <b>{t("Obs:")}</b> {t(" isklassen är förutsagd ur läge, inte uppmätt.")}
                </>
              ) : null}
            </li>
            <li>
              {t(
                "Begränsningar som screeningen inte bedömer: skräp/sediment, Natura 2000 och fiskpassage, ägande/tillstånd, uppdämningseffekt på verkets fallhöjd, elprisets säsongsprofil.",
              )}
            </li>
          </ol>

          <h3 className={H3}>{t("Beslutsregel")}</h3>
          <p>
            <b>{t("Gå vidare")}</b>{" "}
            {t(
              " om en sammanhängande zon ≥ 10 × 20 m har djup ≥ 5 m vid 95 %-överskridandenivån och djupmedelvärdesbildad hastighet > 1,3 m/s under ≥ 50 % av tiden. ",
            )}
            <b>{t("Avbryt")}</b> {t(" annars. Screeningen har inte verifierat något av detta.")}
          </p>

          <h3 className={H3}>{t("Största osäkerheter")}</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              {t("Koncentrationsfaktor för flödet (antagen ×")}
              {k})
            </li>
            <li>
              {t("Breddkälla:")}{" "}
              {p.ws === "sword"
                ? t("satellitmätt flodbredd (medel för sträckan, inte utloppskanalen)")
                : t("modellskattad bredd (extrapolering)")}
            </li>
            <li>{t("Modellerat flödesfel och vilken flodsträcka verket ligger på")}</li>
          </ul>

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
        </div>
      </DialogContent>
    </Dialog>
  );
}
