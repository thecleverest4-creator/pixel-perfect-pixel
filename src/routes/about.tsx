import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/SiteChrome";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — WriteStyle AI" },
      {
        name: "description",
        content: "About for WriteStyle AI, the handwriting-style document formatter.",
      },
      { property: "og:title", content: "About — WriteStyle AI" },
      { property: "og:description", content: "About for WriteStyle AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <InfoPage title="About">
      <p>
        WriteStyle AI is a study, drafting and document-formatting assistant that turns your own
        text into neat handwriting-style pages for printing.
      </p>
    </InfoPage>
  ),
});
