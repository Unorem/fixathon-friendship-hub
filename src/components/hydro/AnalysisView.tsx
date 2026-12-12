import { useLanguage } from "./LanguageProvider";
import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import {
  KIND_LABEL,
  NOTICE,
  NO_SEARCH,
  type AnalysisRun,
  type Finding,
} from "@/lib/hydro/analysis";
import { cn } from "@/lib/utils";

import { Box, Chip } from "./bits";

const DECISION_CLS: Record<AnalysisRun["result"]["beslut"], string> = {
  "Undersök först": "bg-success",
  "Undersök med förbehåll": "bg-warning",
  Avvakta: "bg-neutral",
  Avstå: "bg-destructive",
};

const KIND_CHIP = {
  dossier: "observation",
  webbkälla: "model",
  "AI-slutsats": "assumption",
} as const;

function Card({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <section className="break-inside-avoid rounded-xl border border-border bg-card px-3.5 py-3">
      <h4 className="mb-1.5 font-display text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
        {t(title)}
      </h4>
      {children}
    </section>
  );
}

function Findings({ items, run }: { items: Finding[]; run: AnalysisRun }) {
  const { t } = useLanguage();
  if (items.length === 0) return <p className="text-muted-foreground">{t("Inget hittat.")}</p>;
  return (
    <ul className="space-y-2">
      {items.map((x) => {
        const source = run.result.källor.find((k) => k.id === x.källa_id);
        return (
          <li key={x.text} className="leading-relaxed">
            {x.text}
            <Chip kind={KIND_CHIP[x.typ]}>{t(KIND_LABEL[x.typ])}</Chip>
            {source ? (
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="ml-1 font-medium text-primary underline"
              >
                [{source.id}]
              </a>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Bullets({ items }: { items: string[] }) {
  const { t } = useLanguage();
  if (items.length === 0) return <p className="text-muted-foreground">{t("Inget hittat.")}</p>;
  return (
    <ul className="list-disc space-y-1 pl-4.5 leading-relaxed">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** One run of the wider analysis as cards; the same view fills the drawer and the field plan. */
export function AnalysisView({ run, className }: { run: AnalysisRun; className?: string }) {
  const { t } = useLanguage();
  const r = run.result;
  return (
    <div className={cn("flex flex-col gap-2.5 text-[13px]", className)}>
      {run.searches === 0 ? (
        <Box warn className="my-0 font-semibold">
          {t(NO_SEARCH)}
          {t(". Bilden bygger bara på dossiern.")}
        </Box>
      ) : null}
      <div
        className={cn("rounded-xl px-3.5 py-3 text-on-status shadow-sm", DECISION_CLS[r.beslut])}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <b className="font-display text-base">{t(r.beslut)}</b>
          <span className="text-[12.5px]">
            {t("Säkerhet: ")}
            {t(r.säkerhet)}
          </span>
        </div>
        <p className="mt-1 text-[12.5px] leading-snug opacity-95">{r.motivering}</p>
      </div>
      <p className="text-[12px] text-muted-foreground">{t(NOTICE)}</p>
      <Card title={t("Sammanfattning")}>
        <p className="leading-relaxed">{r.sammanfattning}</p>
      </Card>
      <Card title={t("Röda flaggor")}>
        <Findings items={r.röda_flaggor} run={run} />
      </Card>
      <Card title={t("Möjligheter")}>
        <Findings items={r.möjligheter} run={run} />
      </Card>
      <Card title={t("Saknas i datan")}>
        <Bullets items={r.saknas_i_datan} />
      </Card>
      <Card title={t("Kontrollista före fältbesök")}>
        <Bullets items={r.kontrollista_före_fältbesök} />
      </Card>
      <Card title={t("Vad skulle ändra bedömningen")}>
        <Bullets items={r.vad_skulle_ändra_bedömningen} />
      </Card>
      <Card title={t("Källor")}>
        {r.källor.length === 0 ? (
          <p className="text-muted-foreground">{t("Inga källor.")}</p>
        ) : (
          <ol className="space-y-2">
            {r.källor.map((k) => (
              <li
                key={k.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 leading-relaxed"
              >
                <span className="font-semibold">[{k.id}]</span>
                <div className="min-w-0">
                  <a
                    href={k.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline"
                  >
                    {k.titel}
                    <ExternalLink className="ml-1 inline size-3" />
                  </a>
                  <div className="text-[12px] text-muted-foreground">
                    {k.utgivare} {t(" · publicerad ")}
                    {k.publiceringsdatum ?? t("datum saknas")} {t(" · hämtad")} {k.hämtad}
                  </div>
                  <div className="text-[12px] break-all text-muted-foreground">{k.url}</div>
                  <div>{k.stöd}</div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
