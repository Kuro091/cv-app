import type { Ref } from "react";
import { Link } from "@tanstack/react-router";
import { StationButton } from "@/components/ui/station-button";
import { caseStudies } from "@/content/case-studies";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { Corgi, type CorgiHandle } from "@/features/corgi/corgi";
import type { Section } from "@/features/navigation/sections";
import { mainStack } from "./departure-row";
import { FlapText } from "./flap-text";

const [boarding] = caseStudies.filter((study) => study.status === "now");

type Props = { section: Section; corgi: Ref<CorgiHandle> };

export function FirstScreen({ section, corgi }: Props) {
  return (
    <section
      id={section.id}
      aria-label={site.labels[section.label]}
      className="flex min-h-[calc(100svh-4rem)] flex-col md:min-h-svh"
    >
      <div className="flex items-baseline justify-between gap-4 pt-6 font-sign text-base tracking-[0.14em] text-dim uppercase md:pt-9 md:text-lg">
        <span>{profile.location}</span>
        <a
          href="#contact"
          className="underline decoration-flap-edge underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          {site.labels.informationDesk}
        </a>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-7 py-12">
        <h1>
          <FlapText text={profile.name} columns={13} size="small" tone="amber" animate={false} />
        </h1>
        <p>
          <FlapText text={profile.statement} columns={17} size="large" tone="ink" animate />
        </p>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <StationButton variant="primary" href={site.bookingUrl}>
            {site.labels.bookCall}
          </StationButton>
          <StationButton variant="outline" href="/resume.pdf" download>
            {site.labels.downloadResume}
          </StationButton>
          <div className="ml-auto">
            <Corgi size="large" ref={corgi} />
          </div>
        </div>
      </div>

      <Link
        to="/work/$slug"
        params={{ slug: boarding.slug }}
        className="grid gap-x-8 gap-y-1 border-t-2 border-flap-edge py-5 font-sign text-xl tracking-[0.06em] text-dim uppercase transition-colors duration-(--motion-quick) ease-out hover:text-ink md:grid-cols-[11rem_minmax(0,1fr)_auto] md:items-center md:py-7 md:text-[1.75rem]"
      >
        <span className="text-amber">{site.labels.nowBoarding}</span>
        <span className="text-ink">{boarding.title}</span>
        <span>{mainStack(boarding.stack)}</span>
      </Link>
    </section>
  );
}
