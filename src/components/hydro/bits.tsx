import { useLanguage } from "./LanguageProvider";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ChipKind = "model" | "assumption" | "observation" | "unknown";

const CHIP: Record<ChipKind, string> = {
  model: "border-info text-info",
  assumption: "border-warning-ink text-warning-ink",
  observation: "border-observed text-observed",
  unknown: "border-neutral text-unknown",
};

/** Honesty label: says whether a number is observed, modelled, assumed or unknown. */
export function Chip({ kind, children }: { kind: ChipKind; children: ReactNode }) {
  return (
    <span
      className={cn(
        "ml-1 inline-block rounded-full border px-1.5 text-[10.5px] leading-[1.5] font-medium whitespace-nowrap",
        CHIP[kind],
      )}
    >
      {children}
    </span>
  );
}

export type LightColor = "g" | "a" | "r" | "x";

const LIGHT: Record<LightColor, string> = {
  g: "bg-success",
  a: "bg-warning",
  r: "bg-destructive",
  x: "border-2 border-dashed border-neutral bg-card",
};

/** One traffic-light row of the checklist for a plant. */
export function Check({
  color,
  title,
  children,
}: {
  color: LightColor;
  title: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-2 border-b border-border py-2.5 last:border-0">
      <div className={cn("mt-1 size-3.5 rounded-full", LIGHT[color])} />
      <div>
        <b className="font-semibold">{t(title)}</b>
        <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, value }: { label: ReactNode; value: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="tabular flex justify-between gap-3 border-b border-border py-1.5 text-[13px]">
      <span>{typeof label === "string" ? t(label) : label}</span>
      <b className="text-right">{value}</b>
    </div>
  );
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2
      className={cn(
        "mb-2 font-display text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function Box({
  warn,
  children,
  className,
}: {
  warn?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "my-2 rounded-xl border px-3 py-2.5",
        warn ? "border-caution-border bg-caution" : "border-tint-border bg-tint",
        className,
      )}
    >
      {children}
    </div>
  );
}

export const ACT_BUTTON =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary/40 bg-card px-3 py-1.5 text-[12.5px] font-medium text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export const CTA_BUTTON =
  "inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ember px-4 py-2.5 text-sm font-semibold text-ember-foreground shadow-sm transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden";

/** The agent's mark: a turbine rotor inside a water drop. */
export function AgentMark({ className, inverted }: { className?: string; inverted?: boolean }) {
  const drop = inverted ? "fill-primary-foreground" : "fill-primary";
  const rotor = inverted ? "fill-primary" : "fill-primary-foreground";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 2.5c5.2 6.3 9.5 11 9.5 16.4a9.5 9.5 0 0 1-19 0C6.500 13.5 10.8 8.800 16 2.5Z"
        className={drop}
      />
      <g className={rotor}>
        <circle cx="16" cy="19" r="1.900" />
        <path d="M16 17.6c-1.900-2.300-1.700-5 0-6.600 1.700 1.600 1.900 4.300 0 6.600Z" />
        <path d="M17.200 19.700c2.900-.5 5.200 1 5.700 3.300-2.200.7-4.700-.5-5.700-3.300Z" />
        <path d="M14.800 19.700c-1 2.800-3.500 4-5.700 3.300.5-2.300 2.800-3.800 5.700-3.300Z" />
      </g>
    </svg>
  );
}
