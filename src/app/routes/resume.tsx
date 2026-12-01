import { createFileRoute } from "@tanstack/react-router";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { ResumeSheet } from "@/features/resume/resume-sheet";

export const Route = createFileRoute("/resume")({
  head: () => ({ meta: [{ title: `${profile.name} – ${site.labels.resume}` }] }),
  component: ResumeSheet,
});
