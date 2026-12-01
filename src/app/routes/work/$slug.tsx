import { createFileRoute, notFound } from "@tanstack/react-router";
import { seo } from "@/app/seo";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const study = caseStudies.find((candidate) => candidate.slug === params.slug);
    if (!study) throw notFound();
    return study;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    return seo({
      title: loaderData.title,
      description: loaderData.summary,
      path: `/work/${loaderData.slug}`,
    });
  },
  component: Platform,
});

function Platform() {
  const study = Route.useLoaderData();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16 md:py-24">
      <a
        href="/#departures"
        className="font-sign text-lg tracking-[0.14em] text-dim uppercase hover:text-ink"
      >
        {site.labels.departures}
      </a>
      <h1 className="font-sign text-4xl tracking-[0.04em] uppercase md:text-6xl">{study.title}</h1>
      <p className="text-lg leading-relaxed text-ink">{study.summary}</p>
    </main>
  );
}
