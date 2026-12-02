import { createFileRoute, notFound } from "@tanstack/react-router";
import { seo } from "@/app/seo";
import { caseStudies } from "@/content/case-studies";
import { PlatformPage } from "@/features/platform/platform-page";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const study = caseStudies.find((candidate) => candidate.slug === params.slug);
    if (!study) throw notFound();
    return study;
  },
  head: ({ loaderData }) => {
    // The router also runs head for a match whose loader threw notFound, so loaderData is optional here.
    if (!loaderData) return {};
    return seo({
      title: loaderData.title,
      description: loaderData.summary,
      path: `/work/${loaderData.slug}`,
    });
  },
  // Each platform mounts fresh: its scene reads the line colour once, and its lit and drawn state belong to one study.
  remountDeps: ({ params }) => params,
  component: Platform,
});

function Platform() {
  const study = Route.useLoaderData();
  return <PlatformPage study={study} />;
}
