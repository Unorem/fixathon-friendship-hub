import { useLanguage } from "./LanguageProvider";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ratingSourceSchema } from "@/lib/hydro/rating";

const detailSchema = z
  .object({
    ai_score: z.number().nullable(),
    explanation: z.string().nullable(),
    sources: z.array(ratingSourceSchema),
    searches: z.number(),
    completed_at: z.string().nullable(),
    state: z.string(),
  })
  .nullable();

export function CandidateRating({
  plantId,
  rating,
  modelRating,
  aiRating,
  weight,
}: {
  plantId: string;
  rating: number | null;
  modelRating: number;
  aiRating: number | undefined;
  weight: number;
}) {
  const { t, f } = useLanguage();
  const detail = useQuery({
    queryKey: ["hydro-rating-detail", plantId, aiRating],
    enabled: aiRating !== undefined,
    queryFn: async () => {
      const response = await fetch(`/api/ratings?id=${encodeURIComponent(plantId)}`);
      if (!response.ok) throw new Error("Underlaget kunde inte hämtas.");
      return detailSchema.parse(await response.json());
    },
    staleTime: 30_000,
    retry: false,
  });
  if (weight === 0 && aiRating === undefined) return null;
  return (
    <div className="mt-3 rounded-xl border border-tint-border bg-tint px-3 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <b>{t("Prioriteringsbetyg")}</b>
        <span className="font-display text-lg font-semibold">
          {rating === null ? t("Saknar AI-betyg") : `${f(rating, 1)}/100`}
        </span>
      </div>
      <p className="mt-1 text-muted-foreground">
        {t("Modell ")}
        {f(modelRating, 1)} × {100 - weight} {t(" % · AI")}{" "}
        {aiRating === undefined ? t("okänt") : f(aiRating, 1)} × {weight} %
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">
        {t("Ej sannolikhet. Se oförändrad P under Visa screeningdata.")}
      </p>
      {aiRating !== undefined ? (
        <details className="mt-2">
          <summary className="cursor-pointer font-semibold text-primary">
            {t("AI-betygets underlag och källor")}
          </summary>
          {detail.isPending ? <p className="mt-2">{t("Hämtar underlag…")}</p> : null}
          {detail.isError ? (
            <p className="mt-2 text-destructive">{t("Underlaget kunde inte hämtas.")}</p>
          ) : null}
          {detail.data ? (
            <div className="mt-2 space-y-2">
              <p>{detail.data.explanation}</p>
              <p className="text-muted-foreground">
                {detail.data.searches} {t(" webbsökningar · hämtat")}{" "}
                {detail.data.completed_at?.slice(0, 10) ?? t("datum saknas")}
              </p>
              {detail.data.sources.length ? (
                detail.data.sources.map((s) => (
                  <p key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      {s.title}
                    </a>{" "}
                    · {s.date ?? t("publiceringsdatum saknas")}
                  </p>
                ))
              ) : (
                <p>{t("Inget hittat. Endast AI-slutsats, ej verifierad.")}</p>
              )}
            </div>
          ) : null}
        </details>
      ) : null}
    </div>
  );
}
