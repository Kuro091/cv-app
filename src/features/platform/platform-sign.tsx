import { Sign } from "@/components/ui/sign";
import { platformNumber } from "@/content/case-studies";
import type { CaseStudy } from "@/content/schema";
import { site } from "@/content/site";

export function PlatformSign({ study }: { study: CaseStudy }) {
  return (
    <Sign platform={{ number: platformNumber(study), line: study.line }} tone={study.status}>
      {site.labels[study.status]}
    </Sign>
  );
}
