/** Static dataset caveats and labels that are not literal JSX copy. */
export const extraTranslations: Readonly<Record<string, string>> = {
  "Ej granskad": "Not reviewed",
  "Undersök först": "Survey first",
  "Undersök därefter": "Survey next",
  "Kontrollera först": "Check first",
  "Avstå": "Do not proceed",
  "Granska topp 25": "Review top 25",
  "Förbereder granskning…": "Preparing review…",
  "Orsaker och källor": "Reasons and sources",
  "Ingen verifierad webbkälla": "No verified web source",
  "Ingen aktuell granskning för detta underlag": "No current review for this dossier",
  "Modellen sorterar bort verket": "The model excludes this plant",
  "Modellens topp 25 i det aktuella urvalet. Granskningen ändrar inte rangordningen.": "The model’s top 25 in the current selection. Reviews do not change the ranking.",
  "Aktuella analyser hoppas över: {{0}}": "Current analyses skipped: {{0}}",
  "Nya standardgranskningar: {{0}}": "New standard reviews: {{0}}",
  "Uppskattad kostnad: {{0}} krediter": "Estimated cost: {{0}} credits",
  "Antagande: 12 000 indatatokens och 2 500 utdatatokens per plats. Sökavgifter kan tillkomma; verklig kostnad kan bli högre.": "Assumption: 12,000 input and 2,500 output tokens per plant. Search fees may apply; actual cost may be higher.",
  "Högst tre samtidiga granskningar. Krediter eller tjänstegränser stoppar nya starter. Håll sidan öppen; Stopp låter pågående granskningar slutföras.": "At most three concurrent reviews. Credit or service limits stop new starts. Keep this page open; Stop lets in-flight reviews finish.",
  "Slutförda: {{0}} · Sparade analyser: {{1}}": "Completed: {{0}} · Saved analyses: {{1}}",
  "krediter (utan sökavgifter)": "credits (excluding search fees)",
  "Bekräfta kostnad och starta": "Confirm cost and start",
  "Stopp": "Stop",
  "Stoppar efter pågående granskningar…": "Stopping after in-flight reviews…",
  "Granskningen kunde inte förberedas.": "The review could not be prepared.",
  "Granskningen kunde inte slutföras.": "The review could not be completed.",
  "Granskningen pausades på grund av krediter eller tjänstens gränser.": "Review paused due to credit or service limits.",
  "Inga fler granskningar startas. Pågående svar sparas; ingen automatisk omkörning.": "No more reviews will start. In-flight results are saved; no automatic retry.",
  "Stoppad. Slutförda granskningar är sparade.": "Stopped. Completed reviews are saved.",
  "Toppgranskningen är klar.": "The top-candidate review is complete.",
  "Underlaget har ändrats. Förbered granskningen på nytt.": "The dossier changed. Prepare the review again.",
  "Om scenariot": "About the scenario",
  "magasinsverk": "reservoir plant",
  "modellskattad": "model-estimated",
  "av dessa är {{0}} placerade på en älv": "of these, {{0}} are placed on a river",
  "Rangordning": "Ranking",
  "Rangordning: modell": "Ranking: model",
  "Urval": "Selection",
  "Urval och rangordning": "Selection and ranking",
  "ändrade": "changed",
  "/träff": "/hit",
  "inte i screeningen (dubblett/ej placerad)": "not in the screening (duplicate/not placed)",
  "placerade på en älv.": "placed on a river.",
  "rang": "rank",
  "topp-20-överlapp": "top-20 overlap",
  "Analysen kunde inte genomföras. Inget resultat sparades. Försök igen.": "The analysis could not be completed. No result was saved. Try again.",
  "Fel teamlösenord.": "Wrong team password.",
  "Körningen kunde inte startas. Kontrollera startskyddet.": "The run could not be started. Check the start protection.",
  "Körningen avbröts med okänt utfall. Granska status innan du fortsätter.": "The run stopped with an unknown outcome. Review the status before continuing.",
  "Körningen kunde inte slutföras.": "The run could not be completed.",
  "Pausar efter pågående delkörning…": "Pausing after the current batch…",
  "AI-tjänstens innehållsfilter blockerade svaret.": "The AI service's content filter blocked the response.",
  "AI-tjänsten avböjde svaret.": "The AI service refused the response.",
  "AI:n avböjde bedömningen. Körningen är stoppad; granska orsaken innan en ny körning.": "The AI declined the assessment. The run is stopped; review the reason before a new run.",
  "AI:n avböjde bedömningen. AI-tjänstens innehållsfilter blockerade svaret. Körningen är stoppad; granska orsaken innan en ny körning.": "The AI declined the assessment. The AI service's content filter blocked the response. The run is stopped; review the reason before a new run.",
  "AI:n avböjde bedömningen. AI-tjänsten avböjde svaret. Körningen är stoppad; granska orsaken innan en ny körning.": "The AI declined the assessment. The AI service refused the response. The run is stopped; review the reason before a new run.",
  "Gränser: Natural Earth": "Borders: Natural Earth",
  "Zooma in": "Zoom in",
  "Zooma ut": "Zoom out",
  "Djuptransekt i utloppskanalen + ADCP-hastigheter (avgör djup ≥ 5 m och v > 1,3 m/s)":
    "Depth transect in the tailrace + ADCP velocities (checks depth ≥ 5 m and velocity > 1.3 m/s)",
  "Kartkontroll: bekräfta utloppskanal och flodsträcka (verkets punkt kan ligga på en biflod eller i ett magasin)":
    "Map check: confirm the tailrace and river reach (the plant point may be on a tributary or in a reservoir)",
  "Verifiera medianvattenföringen (pegel/andra modellen), därefter djupmätning av utloppskanalen + ADCP":
    "Verify median discharge (gauge/second model), then measure tailrace depth + ADCP velocities",
  "Kontrollera fårans bredd i flygbilder (saknas i SWORD; bredden är modellskattad), därefter djuptransekt":
    "Check channel width in aerial images (missing from SWORD; width is model-estimated), then a depth transect",
  "Pumpkraftverk: inget kontinuerligt flöde nedströms antas":
    "Pumped-storage plant: no continuous downstream flow is assumed",
  okänd: "unknown",
  toppeffektsliknande: "peaking-like",
  strömkraftsliknande: "run-of-river-like",
  delvis: "partial",
  Undersökningslistan: "Survey shortlist",
  i: "i",
  medel: "medium",
  Klar: "Done",
  "1) Varje verk (JRC Hydropower Database och GloHydroRes, observation) placeras på en HydroRIVERS-sträcka; dess modellerade långtidsmedelflöde räknas om till medianflöde Q50 och lågflöde Q95 med kvoter uppmätta på ett GloFAS-urval, med ett antaget modellfel. Verkets koordinat är en referenspunkt, inte utloppskanalen, så spannet mellan närmaste och största sträckan inom 1,5 km förs vidare som osäkerhet. 2) Kriterier: djup >= 5 m vid lågvatten (Q95) och hastighet > 1,3 m/s vid medianflöde. Inom zonen kräver det en lokal specifik vattenföring q = 1,3 × 5 / (Q95/Q50)^f  [m²/s], f ≈ 0,3–0,6 (vår härledning, ska kontrolleras av en hydraulikexpert). 3) Satellitmätt flodbredd från SWORD ger den specifika vattenföringen för hela sträckan, Q50/bredd. Hur mycket fåran koncentrerar flödet lokalt (djupaste rännan, utloppskanalen) går inte att veta ur öppna data, så det är ett scenario du väljer: ×1, ×2, ×3 eller ×5 (en trång utloppskanal). 4) En Monte Carlo-simulering över alla osäkerheter ger sannolikheten att kriterierna kan uppfyllas. Ett verk utesluts bara om det klarar kriterierna inte ens i scenariot ×5, eftersom satellitbredden beskriver flodsträckan och inte en smal utloppskanal. 5) Rangordningen multipliceras med en isfaktor: SWORD:s isklass (0/1/2) där den finns, annars förutsagd ur position (logistisk regression, rumsligt korsvaliderad). Faktorn per klass är ett antagande och går att stänga av. 6) Om prisdata finns (valfritt val i appen) kan rangordningen vägas med elpris per budzon (månadsmedel nov–mars mot resten av året, antagen vinterandel av produktionen). Priset ändrar inte sannolikheten P, bara värdet. Inget verk kallas någonsin lämpligt: djup och hastighet kräver fältmätning.":
    "1) Each plant (JRC Hydropower Database and GloHydroRes, observation) is matched to a HydroRIVERS reach. Modelled long-term mean discharge is converted to median Q50 and low flow Q95 using ratios measured in a GloFAS sample, with assumed model error. Plant coordinates are reference points, not tailraces; the range between the nearest and largest reaches within 1.5 km is carried forward as uncertainty. 2) Criteria: depth >= 5 m at low flow (Q95) and velocity > 1.3 m/s at median discharge. The zone requires local unit discharge q = 1.3 \u00d7 5 / (Q95/Q50)^f [m\u00b2/s], f \u2248 0.3\u20130.6 (our derivation; a hydraulics expert must check it). 3) Satellite-measured river width from SWORD gives unit discharge for the whole reach, Q50/width. Local flow concentration cannot be determined from open data, so you choose a scenario: \u00d71, \u00d72, \u00d73 or \u00d75 (a narrow tailrace). 4) Monte Carlo simulation across uncertainties gives the model probability of meeting the criteria. A plant is excluded only when it fails even at \u00d75; satellite width describes the river reach, not a narrow tailrace. 5) Ranking is multiplied by an ice factor using SWORD ice class (0/1/2), or a prediction from location (logistic regression, spatial cross-validation). The factor per class is an assumption and can be disabled. 6) If price data is available, ranking can be weighted by electricity price per bidding zone (November\u2013March monthly means against the rest of the year, with an assumed winter generation share). Price does not change probability P, only value. No plant is ever called suitable: depth and velocity require field measurements.",
};
export function translateDatasetText(text: string): string | undefined {
  const plant = /^Tyskt småverk, ([\d.,]+) kW$/.exec(text);
  if (plant) return `German small hydropower plant, ${plant[1]} kW`;
  const match =
    /^Ingen: även om fåran koncentrerade flödet 5× kräver zonen ~([\d.,]+)× flodmedlets specifika vattenföring$/.exec(
      text,
    );
  return match
    ? `None: even with 5× flow concentration, the zone needs ~${match[1]}× the reach-average unit discharge`
    : undefined;
}
