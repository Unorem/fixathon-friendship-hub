# Roadmap

- [x] Translate remaining analysis evidence labels and missing-evidence prefixes in the shared analysis/field-plan view and copied English text; Swedish/English browser checks verify saved/reloaded results, copy and unchanged raw JSON without paid AI runs.

- [x] Translate wider-analysis progress and shared chat-tool statuses/headings/results; Swedish/English desktop and mobile checks pass with cost-free responses and preserved queries/URLs.

- [x] Anton's bug sweep: descriptive plant labels translated throughout UI, map, AI lookup rows, failure labels, copied text and CSV; original dossiers/JSON and settled AI results preserved. Fixed negative cost estimates, repeated known-site IDs and rounded-away small capacities. Both languages, 33 country filters, scenario/advanced controls, chats/reload, sheets, CSV/JSON/copy, print styles and 653×495/390×800 screens checked; 43 tests and lint pass. No paid AI runs or native print-dialog/Safari checks.

- [x] Hydro-Screen website rebuilt from the uploaded project (map, ranking, detail, field plan, CSV)
- [x] AI agent that analyses a plant or the shortlist, one chat per location
- [x] Agent analyses saved in the browser
- [x] Designlyft: typsnitt, sidhuvud, kort, lista och kartpaneler
- [ ] Elpris-rangordning: waits on monthly price data, which was not in the uploaded files
- [x] Agentens platsanalys följer teamets prompt och söker på webben med källor
- [x] Bredare analys (AI): knapp, resultatkort i sidopanel, "Visa vad som skickas", kopiera/ladda ner
- [x] Bredare bild (AI) som valbart avsnitt i fältplanen
- [x] Djupare analys med starkare modell, tokens per körning
- [ ] Körningar sparade och delade för teamet i Lovable Cloud (cache per verk + dossier): next step, after the user has tested the drawer; runs are kept per browser until then

- [x] Kandidatvy: kort AI-sammanfattning först, frågerad, screening bakom knapp och tydlig fältplan
- [x] Kartlyft och varmare färger: varm palett, gatukarta-växel, markeringsring, skalstock


- [x] Spara senaste kontrollerade appversionen för GitHub-synken (Anton)
- [ ] Bekräfta GitHub-synk: Antons bild visar 202a5bc, inte 82a688d; väntar på Git-sidans anslutningsstatus eller rätt repos commitlista
- [x] Follow-up conversation scrolling: fixed clipping; wheel scrolling and reachable input verified in inline and sheet chats at 793×912 and 1280×1800

- [x] Webbsökning som standard vid platsanalys (Oliver)
- [x] Gatukarta som förvald kartvy (Oliver)

- [x] Språkval svenska/engelska för appen och AI-svaren (Uno)

- [x] UI-only cleanup: three KPI chips, clear map, compact selection card; desktop and narrow layouts verified

- [x] Stage 1: remove numeric AI scoring, blending, old queue UI/API and score-only tests; verify model-only ranking, chat and wider analysis.
- [x] Stage 2: source-backed flag severity, deterministic survey status and versioned analysis cache; 41 tests, lint/typecheck and Swedish/English cache/reload/export checks pass. No paid AI calls.
- [x] Stage 3: list/candidate status badges with reasons/sources; confirmed standard top-25 review, dossier-matched browser/Cloud reuse, three-slot durable queue, failure/credit pause and graceful Stop. Swedish/English browser checks and 51 tests pass; paid AI and Safari remain untested.

- [x] Concentration Step 1: selector removed; fixed ×2 UI settings and assumption/KPI tooltips. 53 tests, lint/typecheck and Swedish/English browser checks pass; URL/storage ×5 ignored, ordering/range/sensitivity preserved, mobile checked without paid AI.
- [x] Concentration Step 2: neutral 40px ×1–×6 chart in screening details; model-derived median, source cr10/cr90 whiskers, ×1–×5 assumption band, real-width text and >×5 notice. 57 tests, lint/typecheck and Swedish/English desktop/mobile browser fixtures pass. Model, dataset, field plan and AI unchanged.

## Survey additions
- [x] Step 1: planner before shortlist, identical active pool for model/flow/random, fixed €25,000 survey cost and top-25 readout; 62 tests, lint/typecheck and production build pass. Swedish/English browser checks verify independent sums, keyboard/pointer/touch, small/empty pools and no API calls. Stopped for approval before Step 2.
- [x] Step 2: top-25 CSV and printable package in active model order, current-only source/status, verbatim shared field-plan instructions and blocked-tab fallback. 68 tests, lint, automatic typecheck and production build pass; Swedish/English real downloads, full print/PDF content, filtered/small/empty pools and no API calls checked. Safari and native print dialog not tested. Stopped before Step 3.
- [x] Step 3: first-visit non-modal sidebar guide, legend/candidate/planner outlines, keyboard previous/next/finish, Esc, persisted dismissal and header reopening. 73 tests, lint, automatic typecheck and production build pass. Swedish/English desktop browser checks verify reload, language switch, usable map and zero AI requests. No small-screen checks per Anton; Safari untested.
- [x] Step 4 implementation: separate field-result form/comparison, authenticated owner-only Cloud storage, physical criteria and evidence confirmations; model probabilities, ranking and review status unchanged. 83 tests, lint, automatic typecheck and production build pass. Swedish/English signed-out browser checks and Esc/focus pass; no AI calls or small-screen checks.
- [ ] Step 4 verification: actual signed-in save/reload and account isolation remain unverified; test-account creation was declined. Waits on user sign-in or permission for a test account. OAuth flow itself untested.
- [ ] Step 4 access/profile scope: private results with no extra profiles used provisionally; waits on answers to the two open questions.
- [ ] Publish survey additions: waits on explicit request.
- [x] Anton: stop additional small-screen checks; finish remaining package checks on desktop only.

## Svartåfors correction
- [x] Source-check local imagery, test evidence and flow data: operator/test sources and georeferenced municipal 2023 orthophotos inspected; no measured channel dimensions or verified local SMHI discharge series asserted. Research saved in .lovable/research/svartafors-2026-12-13.md.
- [x] Deterministic local-data checks and documented reference evidence across map, detail, status, agent, guide and exports. Sweden: 0 green, 60 yellow, 129 local-evidence checks, 2 pumped-storage exclusions; old numeric pool/top-25/probabilities retained. New review storage preserves earlier data untouched.
- [x] 92 tests and lint pass; fresh automatic typecheck OK. Swedish/English desktop checks verify reference sources/status, local selector, zero AI requests, field-plan criteria, real CSV/package downloads and identical numeric order/top-25 against baseline.
- [ ] General hydraulic recalibration: waits on exact test position, bathymetry/rotor clearance, hourly canal flow and rotor-velocity/power telemetry. Open imagery and qualitative test reports are insufficient; no arbitrary threshold changes made.
- [ ] Publish Svartåfors correction: waits on explicit request.
