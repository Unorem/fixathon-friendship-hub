import type { Klass } from "./types";

/** Swedish number formatting; an en dash for missing values. */
export function f(v: number | null | undefined, digits = 0): string {
  if (v == null || Number.isNaN(v)) return "–";
  return new Intl.NumberFormat("sv", { maximumFractionDigits: digits }).format(v);
}

export const KLASS_LABEL: Record<Klass, string> = {
  promising: "Prioriterad kandidat",
  uncertain: "Kandidat",
  check: "Komplettera underlag",
  unsuitable: "Utesluten",
};

export const SOURCE_LABEL: Record<string, string> = {
  GHR: "GloHydroRes",
  MASTR: "MaStR (tyskt register)",
  JRC: "JRC",
};

export const SCENARIO_LABEL: Record<number, string> = {
  1: "Flodmedel",
  2: "Typiskt",
  3: "Utloppskanal",
  5: "Trång kanal",
};

export const SCENARIO_HINT: Record<number, string> = {
  1: "Anta att flödet fördelas över hela flodens bredd (pessimistiskt).",
  2: "Anta att den snabbaste, djupaste delen av fåran bär ~2× medelvärdet (huvudfall).",
  3: "Anta att en insnävad utloppskanal bär ~3× medelvärdet (optimistiskt).",
  5: "Anta att flödet pressas ihop i en smal utloppskanal, ~5× medelvärdet (mest optimistiskt).",
};

export function iceClass(ip: readonly [number, number, number]): number {
  return ip.indexOf(Math.max(...ip));
}
