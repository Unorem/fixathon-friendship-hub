import { z } from "zod";

import { getScreening } from "./data.server";
import { iceClass } from "./format";
import {
  activePlants,
  candidateRatings,
  distanceKm,
  iceFactor,
  klass,
  neededFlow,
  pk,
  ranked,
  score,
  shareAbove,
} from "./model";
import { SCENARIOS, type Plant, type RankSettings } from "./types";

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/** One line per plant, for lists the agent compares. */
export type PlantRow = {
  id: string;
  name: string;
  country: string;
  type: string;
  capacity_mw: number | null;
  verdict: string;
  probability_pct: number;
  priority_rating: number | null;
  ai_rating: number | null;
  median_flow_m3s: number;
  rank: number | null;
  distance_km?: number;
};

function rankMap(s: RankSettings, country: string): Map<string, number> {
  const { payload } = getScreening();
  const list = ranked(activePlants(payload.plants, s.mastr), { ...s, country });
  return new Map(list.map((p, i) => [p.id, i + 1]));
}

function row(p: Plant, s: RankSettings, ranks: Map<string, number>): PlantRow {
  return {
    id: p.id,
    name: p.n,
    country: p.c,
    type: p.t,
    capacity_mw: p.mw,
    verdict: klass(p, s.k),
    probability_pct: round(pk(p, s.k) * 100, 1),
    priority_rating:
      candidateRatings(activePlants(getScreening().payload.plants, s.mastr), s).get(p.id) ?? null,
    ai_rating: s.aiScores?.[p.id] ?? null,
    median_flow_m3s: p.q50,
    rank: ranks.get(p.id) ?? null,
  };
}

/** Everything the screening knows about one plant, each value tagged with where it comes from. */
export function describePlant(p: Plant, s: RankSettings) {
  const { payload } = getScreening();
  const fdc = payload.meta.fdc;
  const ranks = rankMap(s, "");
  return {
    id: p.id,
    name: p.n,
    country: p.c,
    observed: {
      plant_type: p.t,
      capacity_mw: p.mw,
      head_m: p.hd,
      latitude: p.lat,
      longitude: p.lon,
      register: p.src,
    },
    screening: {
      scenario_concentration_factor: s.k,
      verdict: klass(p, s.k),
      probability_pct: round(pk(p, s.k) * 100, 1),
      rank_in_europe: ranks.get(p.id) ?? null,
      ranking_score: round(score(p, s), 4),
      weighted_priority_rating:
        candidateRatings(activePlants(payload.plants, s.mastr), s).get(p.id) ?? null,
      ai_rating: s.aiScores?.[p.id] ?? null,
      ai_weight_pct: s.aiWeight ?? 0,
      next_measurement: p.nm,
    },
    modelled_flow: {
      median_q50_m3s: p.q50,
      q50_p10_m3s: p.q10,
      q50_p90_m3s: p.q90,
      low_flow_q95_m3s: p.q95,
      probability_enough_water: p.pf,
      second_model_glofas_q50_m3s: p.g50 ?? null,
      second_model_agrees: p.ga ?? null,
    },
    channel_geometry: {
      river_width_m: p.w,
      width_source:
        p.ws === "sword" ? "satellite (SWORD), reach average" : "model estimate (extrapolated)",
      required_concentration_factor_p10_median_p90: [p.cr10, p.cr, p.cr90],
      max_channel_width_that_can_meet_criteria_m: Math.max(p.wmax, 0),
      required_unit_discharge_m2s: p.qreq,
      river_slope_m_per_km: p.sl,
      slope_sufficient_for_velocity: p.slok == null ? null : p.slok === 1,
    },
    scenarios: SCENARIOS.map((k) => {
      const need = neededFlow(p, k);
      return {
        concentration_factor: k,
        probability_pct: round(pk(p, k) * 100, 1),
        flow_needed_m3s: round(need, 0),
        share_of_time_flow_exceeds_need_pct: round(shareAbove(p, fdc, need), 0),
      };
    }),
    operation: {
      regulation_risk_flag: p.rg === 1,
      capacity_factor: p.cf,
      design_turbine_flow_m3s: p.qt,
      turbine_flow_vs_river_median: p.qr,
      regime_class: p.qc,
    },
    ice: p.ip
      ? {
          ice_class_0_to_2: iceClass(p.ip),
          class_probabilities: p.ip,
          source: p.isrc === "s" ? "satellite (SWORD)" : "predicted from position, not checked",
          ranking_multiplier: round(iceFactor(p, s), 2),
        }
      : null,
    indicative_energy: {
      gwh_per_year_per_100m2_rotor_if_site_exists: p.ep,
      expected_gwh_per_year_including_probability: p.e,
      note: "assumption: Cp 0.35, 90 % availability",
    },
    data_quality: {
      quality_weight_0_to_1: p.dq,
      plant_point_to_river_reach_m: p.sd,
      flow_ambiguity_between_nearby_reaches_factor: p.sr,
      catchment_area_mismatch_between_datasets: p.fm === 1,
      catchment_area_ratio: p.fr,
    },
    never_verified: ["depth >= 5 m at low water", "velocity > 1.3 m/s for 50 % of the time"],
  };
}

const idArgs = z.object({ id: z.string().max(40) });
const searchArgs = z.object({ query: z.string().max(80), country: z.string().max(4) });
const nearbyArgs = z.object({ id: z.string().max(40), radius_km: z.number() });
const topArgs = z.object({ country: z.string().max(4), count: z.number() });

/** The function tools the model may call, in the Responses API shape. */
export const AGENT_TOOLS = [
  {
    type: "function" as const,
    name: "get_plant",
    description:
      "Full screening record for one plant: observed facts, modelled flow, channel geometry, all four scenarios, operation, ice, data quality.",
    strict: true,
    parameters: {
      type: "object",
      properties: { id: { type: "string", description: "Plant id, e.g. H470 or GHR05412" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "search_plants",
    description: "Find plants by name. Pass an empty country to search all of Europe.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Part of the plant name" },
        country: { type: "string", description: "Two-letter country code, or empty" },
      },
      required: ["query", "country"],
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "nearby_plants",
    description:
      "Other screened plants within a radius of a plant, nearest first. Use it to see whether a plant is part of a cascade on the same river and how neighbours score.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        radius_km: { type: "number", description: "Search radius in km, 5 to 150" },
      },
      required: ["id", "radius_km"],
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "top_candidates",
    description:
      "The survey shortlist under the user's current settings, best first. Pass an empty country for all of Europe.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        country: { type: "string", description: "Two-letter country code, or empty" },
        count: { type: "number", description: "How many to return, 1 to 30" },
      },
      required: ["country", "count"],
      additionalProperties: false,
    },
  },
];

export type ToolResult =
  | { plant: ReturnType<typeof describePlant> }
  | { plants: PlantRow[]; note?: string }
  | { error: string };

function findPlant(id: string, s: RankSettings): Plant | undefined {
  const p = getScreening().byId.get(id.trim());
  return p && (s.mastr || p.src !== "MASTR") ? p : undefined;
}

/** Runs one tool call against the screening data. Never throws on bad model input. */
export function runTool(name: string, rawArgs: unknown, s: RankSettings): ToolResult {
  const { payload } = getScreening();
  const pool = activePlants(payload.plants, s.mastr);
  switch (name) {
    case "get_plant": {
      const a = idArgs.safeParse(rawArgs);
      const p = a.success ? findPlant(a.data.id, s) : undefined;
      return p
        ? { plant: describePlant(p, s) }
        : { error: "No plant with that id in the screening." };
    }
    case "search_plants": {
      const a = searchArgs.safeParse(rawArgs);
      if (!a.success) return { error: "Invalid arguments." };
      const q = a.data.query.trim().toLowerCase();
      const c = a.data.country.trim().toUpperCase();
      const ranks = rankMap(s, "");
      const hits = pool
        .filter(
          (p) => (!c || p.c === c) && (p.n.toLowerCase().includes(q) || p.id.toLowerCase() === q),
        )
        .toSorted((x, y) => score(y, s) - score(x, s))
        .slice(0, 15);
      return { plants: hits.map((p) => row(p, s, ranks)) };
    }
    case "nearby_plants": {
      const a = nearbyArgs.safeParse(rawArgs);
      const origin = a.success ? findPlant(a.data.id, s) : undefined;
      if (!a.success || !origin) return { error: "No plant with that id in the screening." };
      const radius = Math.min(150, Math.max(5, a.data.radius_km));
      const ranks = rankMap(s, "");
      const near = pool
        .filter((p) => p.id !== origin.id)
        .map((p) => ({ p, d: distanceKm(origin, p) }))
        .filter((x) => x.d <= radius)
        .toSorted((x, y) => x.d - y.d);
      return {
        plants: near
          .slice(0, 20)
          .map((x) => ({ ...row(x.p, s, ranks), distance_km: round(x.d, 1) })),
        note: `${near.length} plants within ${radius} km (straight-line distance, not along the river).`,
      };
    }
    case "top_candidates": {
      const a = topArgs.safeParse(rawArgs);
      if (!a.success) return { error: "Invalid arguments." };
      const country = a.data.country.trim().toUpperCase();
      const count = Math.min(30, Math.max(1, Math.round(a.data.count)));
      const list = ranked(pool, { ...s, country });
      const ranks = new Map(list.map((p, i) => [p.id, i + 1]));
      return { plants: list.slice(0, count).map((p) => row(p, s, ranks)) };
    }
    default:
      return { error: "Unknown tool." };
  }
}
