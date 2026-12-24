import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/SiteChrome";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms — WriteStyle AI" },
      {
        name: "description",
        content: "Terms for WriteStyle AI, the handwriting-style document formatter.",
      },
      { property: "og:title", content: "Terms — WriteStyle AI" },
      { property: "og:description", content: "Terms for WriteStyle AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <InfoPage title="Terms">
      <p>
        Use WriteStyle AI only with text you have the right to use, and follow your institution's
        academic integrity rules. The service is provided as-is.
      </p>
    </InfoPage>
  ),
});
