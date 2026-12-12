/** The first plant step only exposes web search: required cannot pick a local function instead. */
export function agentToolPolicy(
  scope: "plant" | "shortlist",
  step: number,
  searches: number,
  maxSteps: number,
  maxSearches: number,
): {
  webOnly: boolean;
  searchAllowed: boolean;
  choice: "required" | "none" | "auto";
} {
  const webOnly = scope === "plant" && step === 0;
  return {
    webOnly,
    searchAllowed: scope === "plant" && searches < maxSearches,
    choice: webOnly ? "required" : step === maxSteps - 1 ? "none" : "auto",
  };
}
