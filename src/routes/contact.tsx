import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/SiteChrome";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — WriteStyle AI" },
      {
        name: "description",
        content: "Contact for WriteStyle AI, the handwriting-style document formatter.",
      },
      { property: "og:title", content: "Contact — WriteStyle AI" },
      { property: "og:description", content: "Contact for WriteStyle AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <InfoPage title="Contact">
      <p>
        Questions or feedback? Email us at hello@writestyle.example — we usually reply within two
        working days.
      </p>
    </InfoPage>
  ),
});
