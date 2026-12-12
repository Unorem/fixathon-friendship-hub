export const INTRO_STORAGE_KEY = "hydro-screen-intro-dismissed";
export const INTRO_STEPS = ["legend", "candidate", "planner"] as const;

/** Only an explicit dismissal is persisted; blocked storage keeps the guide usable. */
export function introDismissed(storage: Pick<Storage, "getItem">): boolean {
  try { return storage.getItem(INTRO_STORAGE_KEY) === "1"; }
  catch { return false; }
}

export function dismissIntro(storage: Pick<Storage, "setItem">): void {
  try { storage.setItem(INTRO_STORAGE_KEY, "1"); }
  catch { /* The guide still closes for this visit. */ }
}

export function introStep(index: number, direction: -1 | 1): number {
  return Math.max(0, Math.min(INTRO_STEPS.length - 1, index + direction));
}