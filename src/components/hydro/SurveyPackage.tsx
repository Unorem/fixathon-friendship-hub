import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { surveyPackage, surveyPackageCsv, type SurveyPackageRow } from "@/lib/hydro/survey-package";
import type { Fdc, Plant } from "@/lib/hydro/types";
import { loadPackageRuns } from "./analysis-store";
import { ACT_BUTTON } from "./bits";
import { useLanguage } from "./LanguageProvider";
import type { ViewSettings } from "./settings";
import { SurveyPackageDocument } from "./SurveyPackageDocument";

type PackageView = { rows: SurveyPackageRow[]; date: string; popup: Window | null; container: HTMLElement | null };

function downloadCsv(csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "hydro-screen-survey-package.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Synchronous user gesture; text and React nodes, never HTML from plant or AI data. */
function packageWindow(title: string, language: string) {
  const popup = window.open("", "_blank");
  if (!popup) return null;
  popup.opener = null;
  popup.document.title = title;
  popup.document.documentElement.lang = language;
  const base = popup.document.createElement("base");
  base.href = document.baseURI;
  popup.document.head.appendChild(base);
  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => popup.document.head.appendChild(node.cloneNode(true)));
  // The preview can install styles through CSSStyleSheet instead of link/style elements.
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
    try {
      const style = popup.document.createElement("style");
      style.textContent = Array.from(sheet.cssRules, (rule) => rule.cssText).join("\n");
      popup.document.head.appendChild(style);
    } catch {
      // Cross-origin font sheets cannot be read; preserve their URL instead.
      if (sheet.href) {
        const link = popup.document.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        popup.document.head.appendChild(link);
      }
    }
  }
  const container = popup.document.createElement("div");
  popup.document.body.replaceChildren(container);
  return { popup, container };
}

/** Download and open one snapshot; neither action starts a chat or analysis. */
export function SurveyPackage({ list, settings, fdc }: { list: Plant[]; settings: ViewSettings; fdc: Fdc }) {
  const { t, language } = useLanguage();
  const [view, setView] = useState<PackageView | null>(null);
  useEffect(() => {
    const popup = view?.popup;
    if (!popup) return;
    const closed = () => setView(null);
    popup.addEventListener("beforeunload", closed);
    return () => { popup.removeEventListener("beforeunload", closed); popup.close(); };
  }, [view?.popup]);
  useEffect(() => { setView(null); }, [language, settings]);

  function open() {
    if (!list.length) return;
    const rows = surveyPackage(list, settings, language, loadPackageRuns(list.slice(0, 25).map((p) => p.id)));
    const date = new Date().toISOString().slice(0, 10);
    const target = packageWindow(t("Undersökningspaket (topp 25)"), language);
    downloadCsv(surveyPackageCsv(rows, language, date));
    setView({ rows, date, popup: target?.popup ?? null, container: target?.container ?? null });
  }
  const content = view ? <SurveyPackageDocument rows={view.rows} date={view.date} settings={settings} fdc={fdc}
    onPrint={() => { const target = view.popup ?? window; target.focus(); target.print(); }}
    onClose={() => setView(null)} onDownload={() => downloadCsv(surveyPackageCsv(view.rows, language, view.date))} /> : null;
  return <>
    <button type="button" className={ACT_BUTTON} onClick={open} disabled={!list.length || view !== null}>
      {t("Exportera undersökningspaket (topp 25)")}
    </button>
    {view?.container ? createPortal(content, view.container) : view ? <Dialog open modal={false} onOpenChange={(isOpen) => { if (!isOpen) setView(null); }}>
      <DialogContent className="print-sheet survey-package-dialog max-h-[90dvh] w-[calc(100%-2rem)] max-w-[900px] overflow-y-auto p-0">
        <DialogTitle className="sr-only">{t("Undersökningspaket")}</DialogTitle>
        <DialogDescription className="sr-only">{t("Paketvyn öppnades här eftersom en ny flik blockerades.")}</DialogDescription>
        {content}
      </DialogContent>
    </Dialog> : null}
  </>;
}