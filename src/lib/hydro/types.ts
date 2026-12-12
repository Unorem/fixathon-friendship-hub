import { z } from "zod";

const num = z.number();
const nnum = z.number().nullable();

/** One screened plant, with the short field names the screening pipeline writes. */
export const plantSchema = z.object({
  id: z.string(),
  n: z.string(),
  c: z.string(),
  lat: num,
  lon: num,
  t: z.string(),
  mw: nnum,
  q50: num,
  q10: num,
  q90: num,
  q95: num,
  pf: num,
  w: num,
  ws: z.string(),
  cr: num,
  cr10: num,
  cr90: num,
  p1: num,
  p2: num,
  p3: num,
  p5: num,
  wmax: num,
  e: num,
  ep: num,
  dq: num,
  nm: z.string(),
  rg: num,
  cf: nnum,
  sl: nnum,
  slok: nnum,
  fm: num,
  fr: nnum,
  sd: num,
  sr: num,
  qreq: num,
  ip: z.tuple([num, num, num]).nullable(),
  isrc: z.string(),
  hd: nnum,
  qt: nnum,
  qr: nnum,
  qc: z.string(),
  src: z.string(),
  g50: num.optional(),
  ga: z.boolean().optional(),
});

export type Plant = z.infer<typeof plantSchema>;

const fdcSchema = z.object({
  exceedance_pct: z.array(num),
  n: num,
  median: z.array(num),
  p10: z.array(num),
  p90: z.array(num),
});

export type Fdc = z.infer<typeof fdcSchema>;

const toolSchema = z
  .object({
    excluded: z.object({ expected_passers_k5: num }),
    stability: z.record(z.string(), z.object({ spearman: num, top20_overlap: num })),
  })
  .nullable();

export const metaSchema = z.object({
  method: z.string(),
  total: num,
  total_mastr: num,
  dups: num,
  fdc: fdcSchema,
  tool: toolSchema,
});

export type Meta = z.infer<typeof metaSchema>;

export const payloadSchema = z.object({ meta: metaSchema, plants: z.array(plantSchema) });

export type Payload = z.infer<typeof payloadSchema>;

/** How much the channel is assumed to concentrate the flow, relative to the reach average. */
export const SCENARIOS = [1, 2, 3, 5] as const;
export type Scenario = (typeof SCENARIOS)[number];

export type Klass = "promising" | "uncertain" | "unsuitable";

/** The choices that change the ranking. The agent gets the same ones, so it sees the same list. */
export const rankSettingsSchema = z.object({
  k: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5)]),
  ice: z.boolean(),
  iceFreePct: z.number(),
  mastr: z.boolean(),
  country: z.string().max(4),
  aiWeight: z.number().min(0).max(100).optional(),
});

// Scores are loaded by the server, never accepted in the request schema.
export type RankSettings = z.infer<typeof rankSettingsSchema> & {
  aiScores?: Readonly<Record<string, number>>;
};
