import type { Plant } from "./types";

/** Versions interpretation, not the unchanged exported Monte Carlo probabilities. */
export const SCREENING_VERSION = "tailrace-check-v1";
export const BASELINE_NOTICE = "Äldre flodsträckemodell: sannolikheter och numerisk ordning är oförändrade. Lokalt djup, hastighet och tappning är inte verifierade.";
export const LOCAL_CHECK_REASON = "Låg modellsannolikhet är inte ett verifierat avslag: flodbredd och flöde beskriver inte den lokala turbinpositionen. Kontrollera utloppskanal, djup och tappning.";
export const LOCAL_NEXT_MEASUREMENT = "Lokalisera utloppskanalen i daterade bilder. Mät kanalens bredd och djup och begär timvis turbinflöde; mät hastigheten vid den tänkta rotorpositionen.";

const SVARTAFORS = {
  plantId: "H2031",
  name: "Svartåfors",
  label: "Dokumenterat turbintest",
  notice: "Installation och tester är dokumenterade. Det verifierar inte 5 m djup, 1,3 m/s under halva tiden, zonens storlek eller kommersiell årsproduktion.",
  imagery: {
    year: 2023,
    nativePixelM: 0.16,
    crs: "EPSG:3009",
    url: "https://kartor.linkoping.se/arcgis/rest/services/Lingisdata_raster/LMV_Ortofoto_2023_4band/ImageServer?f=pjson",
    notice: "Skalriktigt ortofoto 2023 har granskats. Skuggor och träd skymmer vattenkanterna; exakt testposition, kanalbredd och bottendjup är inte fastställda. Bilden har inte använts för nya sannolikheter.",
  },
  missing: ["Exakt turbinposition", "Djup och våt tvärsnittsarea", "Timvis flöde genom utloppskanalen", "Hastighet vid rotorn och dess varaktighet", "Effektkurva och kommersiell årsproduktion"],
  sources: [
    { title: "Installation nedströms Svartåfors", publisher: "Tekniska verken", date: "2023-05-12", url: "https://via.tt.se/pressmeddelande/3347698/ny-typ-av-vattenkraftsturbin-testas-nedstroms-svartafors-vattenkraftstation?publisherId=2746664" },
    { title: "Uppföljning av turbintester 2024", publisher: "Linköping Science Park", date: "2024-09-20", url: "https://linkopingsciencepark.se/seapattern-takes-major-leap-forward-with-hydrokinetic-energy-system-at-svartafors-hydropower-plant/" },
  ],
};

/** Curated identity match, not a name guess or an AI-authored suitability override. */
export function referenceEvidence(p: Plant) {
  return p.id === SVARTAFORS.plantId && p.c === "SE" && Math.abs(p.lat - 58.45) < 0.01 && Math.abs(p.lon - 15.4919) < 0.01 ? SVARTAFORS : undefined;
}

/** Only a labelled rectangular sensitivity check; never an inferred site velocity. */
export function rectangularSensitivity(flow: number, width: number, depth: number) {
  if (![flow, width, depth].every(Number.isFinite) || flow < 0 || width <= 0 || depth <= 0) return null;
  const area = width * depth;
  return { assumedAreaM2: area, hypotheticalMeanVelocityMs: flow / area };
}