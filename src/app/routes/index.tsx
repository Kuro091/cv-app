import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/app/seo";
import { profile } from "@/content/profile";
import { HomePage } from "@/features/board/home-page";

export const Route = createFileRoute("/")({
  head: () =>
    seo({
      title: `${profile.name} – ${profile.headline}`,
      description: profile.summary,
      path: "/",
    }),
  component: HomePage,
});
