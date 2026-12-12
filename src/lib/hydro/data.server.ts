import raw from "@/data/plants.json?raw";

import { payloadSchema, type Payload, type Plant } from "./types";

let cached: { payload: Payload; byId: Map<string, Plant> } | undefined;

/** The screening result, parsed once per server instance. */
export function getScreening(): { payload: Payload; byId: Map<string, Plant> } {
  if (!cached) {
    const payload = payloadSchema.parse(JSON.parse(raw));
    cached = { payload, byId: new Map(payload.plants.map((p) => [p.id, p])) };
  }
  return cached;
}
