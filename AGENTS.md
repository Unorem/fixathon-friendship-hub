<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Hydro-Screen

- Screening data is the static export in `src/data/plants.json`; the browser fetches it by `?url` and the server reads it by `?raw` in `src/lib/hydro/data.server.ts`. Why: one source for the map and the agent, and no giant inferred JSON type.
- Ranking and classification live only in `src/lib/hydro/model.ts`, used by both the screen and the agent's tools. Why: the agent must see the same list as the user.
- The agent endpoint is `src/routes/api/agent.ts`: Gateway `streamResponse` events adapted to the AI SDK UI message stream; the server looks plants up itself and never trusts plant data from the client.
- `src/components/ai-elements/prompt-input.tsx` and `tool.tsx` are trimmed copies of the AI Elements registry files (text only, no shiki code block). Why: the full copies break the lint rules; do not reinstall over them.
- Map colours (land, borders, dots, selection ring) are `--map-*` tokens in `src/styles.css`, read with `getComputedStyle` in `MapView.tsx`; the chosen plant is a separate ring marker. Why: one palette, and selecting a plant must not redraw every dot.
- Leaflet is imported dynamically inside an effect in `MapView.tsx`. Why: it touches `window` at import and the page is server-rendered.
- Wider analysis uses `api/analyze.ts`: Gateway `streamResponse`, required `web_search`, strict JSON, NDJSON progress/final run. Dossiers come from `analysis.server.ts`; only `analysis.ts`’s `enforceSources` classifies web evidence. Why: reject partial answers and uncited claims.
- The team's system prompt lives once, in `plantRules` in `agent-prompt.server.ts`, shared by the chat agent and the wider analysis. Why: the two must not drift apart.
- CandidatePanel is the AI-first landing view and embeds AgentPanel using the same per-plant Chat instance; DetailPanel stays in a screening sheet. Why: follow-ups keep their context without duplicating model calls or screening logic.
- Inline AgentPanel gives Conversation a definite viewport height and scrolls ConversationContent; sheet headers and composers do not shrink. Why: long follow-ups must remain scrollable with a reachable question input.

- AI streams share `assertResponseAllowed`; an incomplete response with `content_filter` is a terminal refusal, not a retryable unknown failure. Why: blocked outputs must never become analysis results or trigger automatic retries.
- `LanguageProvider` owns the URL language, static translations and number formatting; chat keys and analysis cache keys separate languages. Why: switching language must not reuse or silently translate a previous AI answer.
- Render analysis progress and shared tool labels through `LanguageProvider`; translate only progress prefixes, not queries or URLs. Why: streamed UI labels must follow the selected language without modifying research data.
- Render dataset plant labels through the shared translator in every UI and CSV path, preserving proper names and source data. Why: descriptive labels must follow the chosen language without changing plant identity or ranking.
- Side-panel input normalization lives in `side-panel-inputs.ts`. Why: cost estimates respect the input minimum and repeated known-site IDs never inflate comparisons.
- The first plant chat step exposes only required web search; wider analysis also requires search. Why: allowing the tool is not proof that research happened.
- SelectionCard composes scenario, filter and ice controls; only its collapse preference uses sessionStorage. Why: selection preferences must not introduce AI ranking.

- Only the screening model determines list order; AI reviews never contribute numeric scores, weights or sorting branches. Why: research context must not override model ranking.

- `status.ts` alone computes survey status from model class and source-checked flags; blocking requires a matching HTTP(S) web source. Why: model output must never directly set status or reorder plants.
- Analysis runs carry `ANALYSIS_VERSION` and use a versioned browser cache; legacy data stays untouched and is disclosed as hidden. Why: old decision-schema results cannot be reused as current reviews.
- Wider analysis accepts source URLs only when returned or opened by web search in that same completed response. Why: a plausible URL alone is not evidence of retrieval.

- `review.ts` owns reuse/batches; status uses `computeStatus`. Why: no AI ranking.
- Batch Cloud operations use unique dossier/model/language keys, atomic three-slot claims and persisted pauses. Why: prevent duplicate spending and unknown-outcome replay.
- UI enforces ×2; chart uses `neededFlow(p,1)/p.q50` and source whiskers. Why: display only.
- `survey-planner.ts` compares cumulative p2 on the active model-ranked pool with flow-order and random baselines, at a fixed survey cost. Why: identical pools and explicit assumptions avoid misleading comparisons.
- `survey-package.ts` consumes the active model order and shares its current-cache check with ReviewStatus; FieldPlanContent is reused verbatim in both print paths. Why: exports must not rerank, spend AI credits or change survey criteria.
- IntroGuide is non-modal in the sidebar and stores only dismissal after hydration; target outlines never select plants. Why: keep the map usable without triggering AI.

- Field comparison uses owner RLS, authenticated calls and confirmed evidence; never reranks. Why: separate observations from model.
- FieldSessionProvider owns the auth listener; queries key by user and clear on sign-out. Why: private data.
