import {
  IconBackpack,
  IconCoins,
  IconCrane,
  IconMovie,
  IconRobot,
  IconStethoscope,
  IconTruck,
  type TablerIcon,
} from "@tabler/icons-react";
import type { CaseStudy } from "@/content/schema";

const pictograms = {
  truck: IconTruck,
  crane: IconCrane,
  robot: IconRobot,
  stethoscope: IconStethoscope,
  film: IconMovie,
  backpack: IconBackpack,
  coins: IconCoins,
} satisfies Record<CaseStudy["pictogram"], TablerIcon>;

type Props = { study: Pick<CaseStudy, "domain" | "line" | "pictogram"> };

export function DomainLabel({ study }: Props) {
  const Pictogram = pictograms[study.pictogram];

  return (
    <span data-line={study.line} className="inline-flex items-center gap-[0.5em]">
      <Pictogram
        aria-hidden="true"
        stroke={1.75}
        className="size-[1.25em] shrink-0 text-(--line)"
      />
      {study.domain}
    </span>
  );
}
