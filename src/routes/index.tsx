import { createFileRoute } from "@tanstack/react-router";

import { HydroApp } from "@/components/hydro/HydroApp";

const TITLE = "Hydro-Screen · var ska vi mäta först";
const DESCRIPTION =
  "Screenar Europas vattenkraftverk efter platser där en hydrokinetisk turbin kan fungera nedströms, med en AI-agent som analyserar kandidaterna.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Index,
});

function Index() {
  return <HydroApp />;
}
