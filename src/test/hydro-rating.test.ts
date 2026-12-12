import { describe, expect, it } from "vitest";
import raw from "@/data/plants.json?raw";
import {
  blendRating,
  clampRatingLimit,
  verifiedRating,
  type RatingResult,
} from "@/lib/hydro/rating";
import { candidateRatings, modelRatings, ranked, ratingPool, score } from "@/lib/hydro/model";
import { payloadSchema } from "@/lib/hydro/types";

const p = payloadSchema.parse(JSON.parse(raw)).plants.find((x) => x.id === "H470");
if (!p) throw new Error("Testplatsen saknas.");
const a = { ...p, id: "A", c: "SE", p2: 0.6, p5: 0.9, ep: 2, dq: 1 };
const b = { ...p, id: "B", c: "NO", p2: 0.4, p5: 0.9, ep: 1, dq: 1 };
const base = { k: 2 as const, ice: false, iceFreePct: 60, country: "" };

describe("user-controlled model / AI rating", () => {
  it("combines exactly 70 percent model and 30 percent independent AI", () => {
    expect(blendRating(60, 80, 30)).toBeCloseTo(66);
  });
  it("zero AI keeps the original ranking and needs no AI score", () => {
    expect(blendRating(60, undefined, 0)).toBe(60);
    expect(
      ranked([a, b], { ...base, aiWeight: 0, aiScores: { A: 0, B: 100 } }).map((x) => x.id),
    ).toEqual(["A", "B"]);
    expect(score(a, base)).toBeCloseTo(1.2);
  });
  it("100 percent AI depends only on AI, not energy or model probability", () => {
    expect(blendRating(0, 80, 100)).toBe(80);
    expect(blendRating(100, 80, 100)).toBe(80);
    const s = { ...base, aiWeight: 100, aiScores: { A: 20, B: 90 } };
    expect(ranked([a, b], s).map((x) => x.id)).toEqual(["B", "A"]);
    expect(candidateRatings([a, b], s).get("B")).toBe(90);
    expect(b.p2).toBe(0.4);
  });
  it("unknown AI stays unknown, not zero; unassessed candidates stay on the list", () => {
    expect(blendRating(60, undefined, 30)).toBeNull();
    expect(blendRating(60, 0, 30)).toBeCloseTo(42);
    expect(ranked([a, b], { ...base, aiWeight: 30, aiScores: { B: 0 } }).map((x) => x.id)).toEqual([
      "B",
      "A",
    ]);
  });
  it("never reinstates excluded plants, even with AI 100", () => {
    const excluded = { ...a, id: "X", p5: 0.01 };
    expect(
      ranked([a, excluded], { ...base, aiWeight: 100, aiScores: { A: 10, X: 100 } }).map(
        (x) => x.id,
      ),
    ).toEqual(["A"]);
  });
  it("normalizes on the full pool, so changing a country filter does not inflate a rating", () => {
    const s = { ...base, aiWeight: 30, aiScores: { A: 50, B: 50 } };
    expect(modelRatings([a, b], s).get("A")).toBe(100);
    expect(modelRatings([a, b], s).get("B")).toBeCloseTo(100 / 3);
    const countrySettings = { ...s, country: "NO" };
    expect(candidateRatings([a, b], countrySettings).get("B")).toBe(
      candidateRatings([a, b], s).get("B"),
    );
    expect(ranked([a, b], { ...s, country: "NO" }).map((x) => x.id)).toEqual(["B"]);
  });
});

describe("AI assessment of the model's top X", () => {
  const c = { ...a, id: "C", p2: 0.05 };
  const excluded = { ...a, id: "X", p5: 0.01 };
  it("queues only the X best candidates in the model's order", () => {
    expect(ratingPool([c, b, excluded, a], 2).map((x) => x.id)).toEqual(["A", "B"]);
  });
  it("without a limit, or with a larger one, every candidate is queued", () => {
    expect(ratingPool([c, b, excluded, a]).map((x) => x.id)).toEqual(["A", "B", "C"]);
    expect(ratingPool([c, b, excluded, a], 50)).toHaveLength(3);
  });
  it("keeps the chosen number between 1 and the number of candidates", () => {
    expect(clampRatingLimit(0, 756)).toBe(1);
    expect(clampRatingLimit(40, 756)).toBe(40);
    expect(clampRatingLimit(5000, 756)).toBe(756);
  });
});

describe("AI rating evidence", () => {
  const r: RatingResult = {
    score: 50,
    confidence: "hög",
    reasoning: "AI-slutsats",
    sources: [
      { url: "https://example.org/retrieved", title: "Hämtad", date: null },
      { url: "https://example.org/invented", title: "Ej hämtad", date: null },
    ],
  };
  it("only keeps source URLs actually returned by web search", () => {
    expect(
      verifiedRating(r, new Set(["https://example.org/retrieved"])).sources.map((s) => s.title),
    ).toEqual(["Hämtad"]);
  });
  it("no retrieved sources means low confidence, not verified local knowledge", () => {
    const result = verifiedRating(r, new Set());
    expect(result.sources).toEqual([]);
    expect(result.confidence).toBe("låg");
  });
});
