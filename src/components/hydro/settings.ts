import type { RankSettings, Scenario } from "@/lib/hydro/types";

/** Everything the user can set on the screen. */
export type ViewSettings = {
  k: Scenario;
  pmin: number;
  country: string;
  unsuit: boolean;
  hphs: boolean;
  mastr: boolean;
  ice: boolean;
  iceFreePct: number;
  tiles: boolean;
};

export const DEFAULT_SETTINGS: ViewSettings = {
  k: 2,
  pmin: 0.1,
  country: "",
  unsuit: true,
  hphs: false,
  mastr: true,
  ice: true,
  iceFreePct: 60,
  tiles: true,
};

export function rankSettings(s: ViewSettings): RankSettings {
  return {
    k: s.k,
    ice: s.ice,
    iceFreePct: s.iceFreePct,
    mastr: s.mastr,
    country: s.country,
  };
}
