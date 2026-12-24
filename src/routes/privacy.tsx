import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/SiteChrome";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — WriteStyle AI" },
      {
        name: "description",
        content: "Privacy Policy for WriteStyle AI, the handwriting-style document formatter.",
      },
      { property: "og:title", content: "Privacy Policy — WriteStyle AI" },
      { property: "og:description", content: "Privacy Policy for WriteStyle AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <InfoPage title="Privacy Policy">
      <p>
        Your text never leaves your device. The editor and PDF export run entirely in your browser;
        we store nothing on our servers.
      </p>
    </InfoPage>
  ),
});
