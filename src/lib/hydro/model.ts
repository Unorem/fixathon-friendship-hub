import type { Fdc, Klass, Plant, RankSettings, Scenario } from "./types";
import { blendRating } from "./rating";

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

/** A plant is ruled out only if it fails even when the channel squeezes the flow 5x. */
export function isExcluded(p: Plant): boolean {
  return p.t === "HPHS" || p.p5 < 0.05;
}

export function klass(p: Plant, k: Scenario): Klass {
  if (isExcluded(p)) return "unsuitable";
  return pk(p, k) >= 0.5 ? "promising" : "uncertain";
}

/** Ranking score: probability x energy if a site exists x data quality x ice factor. */
export function score(p: Plant, s: Pick<RankSettings, "k" | "ice" | "iceFreePct">): number {
  if (isExcluded(p)) return 0;
  return pk(p, s.k) * p.ep * p.dq * iceFactor(p, s);
}

export function activePlants(all: ReadonlyArray<Plant>, mastr: boolean): Plant[] {
  return mastr ? [...all] : all.filter((p) => p.src !== "MASTR");
}

/** Original ranking score normalized across the whole active candidate pool, not the country filter. */
export function modelRatings(
  plants: ReadonlyArray<Plant>,
  s: Pick<RankSettings, "k" | "ice" | "iceFreePct">,
): Map<string, number> {
  const values = plants.filter((p) => !isExcluded(p)).map((p) => [p.id, score(p, s)] as const);
  const maximum = values.reduce((max, [, value]) => Math.max(max, value), 0);
  return new Map(values.map(([id, value]) => [id, maximum > 0 ? (100 * value) / maximum : 0]));
}

export function candidateRatings(
  plants: ReadonlyArray<Plant>,
  s: Pick<RankSettings, "k" | "ice" | "iceFreePct" | "aiWeight" | "aiScores">,
): Map<string, number | null> {
  return new Map(
    [...modelRatings(plants, s)].map(([id, model]) => [
      id,
      blendRating(model, s.aiScores?.[id], s.aiWeight ?? 0),
    ]),
  );
}

/** Original order at zero AI; rated candidates first while AI coverage is incomplete. */
export function ranked(
  plants: ReadonlyArray<Plant>,
  s: Pick<RankSettings, "k" | "ice" | "iceFreePct" | "country" | "aiWeight" | "aiScores">,
): Plant[] {
  if ((s.aiWeight ?? 0) > 0) {
    const ratings = candidateRatings(plants, s);
    return plants
      .filter((p) => !isExcluded(p) && (!s.country || p.c === s.country))
      .toSorted((a, b) => {
        const av = ratings.get(a.id) ?? null;
        const bv = ratings.get(b.id) ?? null;
        if (av === null && bv === null) return score(b, s) - score(a, s);
        if (av === null) return 1;
        if (bv === null) return -1;
        return bv - av || score(b, s) - score(a, s);
      });
  }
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

/** The AI rating queue: the model's own top candidates at default settings, optionally only the first `limit`. */
export function ratingPool(all: ReadonlyArray<Plant>, limit?: number): Plant[] {
  const settings = { k: 2 as const, ice: true, iceFreePct: 60 };
  const pool = all
    .filter((p) => !isExcluded(p))
    .toSorted((a, b) => score(b, settings) - score(a, settings));
  if (limit === undefined || !Number.isFinite(limit)) return pool;
  return pool.slice(0, Math.max(1, Math.floor(limit)));
}
