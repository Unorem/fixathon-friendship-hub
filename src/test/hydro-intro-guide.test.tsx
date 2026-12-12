import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useIntroGuide } from "@/components/hydro/IntroGuide";
import { dismissIntro, introDismissed, introStep, INTRO_STORAGE_KEY } from "@/lib/hydro/intro-guide";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("first-visit introduction", () => {
  it("opens only after data is ready, not during initial render", () => {
    const { result, rerender } = renderHook(({ ready }) => useIntroGuide(ready), { initialProps: { ready: false } });
    expect(result.current.step).toBeNull();
    rerender({ ready: true });
    expect(result.current.step).toBe(0);
    expect(localStorage.length).toBe(0);
  });
  it("persists only dismissal and never automatically reopens after remount", () => {
    const first = renderHook(() => useIntroGuide(true));
    act(() => first.result.current.close());
    expect(first.result.current.step).toBeNull();
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(INTRO_STORAGE_KEY)).toBe("1");
    first.unmount();
    const second = renderHook(() => useIntroGuide(true));
    expect(second.result.current.step).toBeNull();
  });
  it("always supports manual reopening and bounded next/previous steps", () => {
    dismissIntro(localStorage);
    const { result } = renderHook(() => useIntroGuide(true));
    act(() => result.current.open());
    expect(result.current.step).toBe(0);
    act(() => result.current.move(-1));
    expect(result.current.step).toBe(0);
    act(() => result.current.move(1));
    expect(result.current.step).toBe(1);
    act(() => result.current.move(1));
    expect(result.current.step).toBe(2);
    act(() => result.current.move(1));
    expect(result.current.step).toBe(2);
    act(() => result.current.move(-1));
    expect(result.current.step).toBe(1);
    expect(introStep(0, -1)).toBe(0);
  });
  it("Escape dismisses the guide and saves the same flag", () => {
    const { result } = renderHook(() => useIntroGuide(true));
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(result.current.step).toBeNull();
    expect(introDismissed(localStorage)).toBe(true);
  });
  it("storage failure never prevents dismissal helpers from working", () => {
    expect(introDismissed({ getItem: () => { throw new Error("Blocked"); } })).toBe(false);
    expect(() => dismissIntro({ setItem: () => { throw new Error("Blocked"); } })).not.toThrow();
    localStorage.setItem(INTRO_STORAGE_KEY, "unknown");
    expect(introDismissed(localStorage)).toBe(false);
  });
});