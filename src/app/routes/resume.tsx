import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/app/seo";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { ResumeSheet } from "@/features/resume/resume-sheet";

export const Route = createFileRoute("/resume")({
  head: () =>
    seo({
      title: `${profile.name} – ${site.labels.resume}`,
      description: profile.summary,
      path: "/resume",
    }),
  component: ResumeSheet,
});
