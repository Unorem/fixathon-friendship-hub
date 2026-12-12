import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { HydroApp } from "@/components/hydro/HydroApp";
import { LanguageProvider } from "@/components/hydro/LanguageProvider";

const TITLE = "Hydro-Screen · var ska vi mäta först";
const DESCRIPTION =
  "Screenar Europas vattenkraftverk efter platser där en hydrokinetisk turbin kan fungera nedströms, med en AI-agent som analyserar kandidaterna.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: z.object({ lang: z.string().optional() }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <LanguageProvider>
      <HydroApp />
    </LanguageProvider>
  );
}
