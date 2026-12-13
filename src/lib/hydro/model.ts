import type { Fdc, Klass, Plant, RankSettings, Scenario } from "./types";

/** Probability that flow and geometry can meet the criteria in the chosen scenario. */
export function pk(p: Plant, k: Scenario): number {
  switch (k) {
    case 1:
      return p.p1;
    case 2:
      return p.p2;
    case 3:
      return p.p3;
    default:
      return p.p5;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Share of the year that counts as ice-free under heavy ice (an assumption the user sets). */
export function iceFreeShare(iceFreePct: number): number {
  return clamp((Number.isFinite(iceFreePct) ? iceFreePct : 60) / 100, 0.2, 1);
}

/** Ranking multiplier for ice risk: 1 when ice is ignored or the ice class is missing. */
export function iceFactor(p: Plant, s: Pick<RankSettings, "ice" | "iceFreePct">): number {
  if (!s.ice || !p.ip) return 1;
  const x = iceFreeShare(s.iceFreePct);
  return p.ip[0] + (p.ip[1] * (1 + x)) / 2 + p.ip[2] * x;
}

/** Baseline numerical pool: do not invent new probabilities from a documented test. */
export function modelExcluded(p: Plant): boolean {
  return p.t === "HPHS" || p.p5 < 0.05;
}

/** Low reach-model probability is not evidence of a physically impossible tailrace. */
export function needsLocalCheck(p: Plant): boolean {
  return p.t !== "HPHS" && p.p5 < 0.05;
}

/** Pumped storage remains outside this screening's scope. */
export function isExcluded(p: Plant): boolean {
  return p.t === "HPHS";
}

export function klass(p: Plant, k: Scenario): Klass {
  if (isExcluded(p)) return "unsuitable";
  if (needsLocalCheck(p)) return "check";
  return pk(p, k) >= 0.5 ? "promising" : "uncertain";
}

/** Ranking score: probability x energy if a site exists x data quality x ice factor. */
export function score(p: Plant, s: Pick<RankSettings, "k" | "ice" | "iceFreePct">): number {
  if (modelExcluded(p)) return 0;
  return pk(p, s.k) * p.ep * p.dq * iceFactor(p, s);
}

export function activePlants(all: ReadonlyArray<Plant>, mastr: boolean): Plant[] {
  return mastr ? [...all] : all.filter((p) => p.src !== "MASTR");
}

/** Ranking is determined only by the screening model, never by an AI review. */
export function ranked(
  plants: ReadonlyArray<Plant>,
  s: Pick<RankSettings, "k" | "ice" | "iceFreePct" | "country">,
): Plant[] {
  return plants
    .filter((p) => (!s.country || p.c === s.country) && score(p, s) > 0)
    .toSorted((a, b) => score(b, s) - score(a, s));
}

/** Sum of modelled probabilities: the expected number of viable sites in a scenario. */
export function expectedSites(plants: ReadonlyArray<Plant>, k: Scenario): number {
  return plants.reduce((a, p) => (p.t === "HPHS" ? a : a + pk(p, k)), 0);
}

/** Share of time (%) the flow exceeds Q, from the modelled flow-duration curve. */
export function shareAbove(p: Plant, fdc: Fdc, q: number): number {
  const e = fdc.exceedance_pct;
  const m = fdc.median;
  const last = m.length - 1;
  if (q <= p.q50 * (m[last] ?? 0)) return 95;
  if (q >= p.q50 * (m[0] ?? 0)) return 5;
  for (let i = 0; i < last; i++) {
    const a = p.q50 * (m[i] ?? 0);
    const b = p.q50 * (m[i + 1] ?? 0);
    const e0 = e[i] ?? 0;
    const e1 = e[i + 1] ?? 0;
    if (q <= a && q >= b) {
      return e0 + ((e1 - e0) * (Math.log(a) - Math.log(q))) / (Math.log(a) - Math.log(b));
    }
  }
  return 50;
}

/** Flow (m3/s) the zone needs in a scenario: unit discharge x river width / concentration. */
export function neededFlow(p: Plant, k: Scenario): number {
  return (p.qreq * p.w) / k;
}

export function distanceKm(a: Plant, b: Plant): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
