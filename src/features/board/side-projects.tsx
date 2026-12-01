import { IconFlask } from "@tabler/icons-react";
import { StackTags } from "@/components/ui/stack-tags";
import { sideProjects } from "@/content/side-projects";
import type { Section } from "@/features/navigation/sections";
import { BoardSection } from "./board-section";

export function SideProjects({ section }: { section: Section }) {
  return (
    <BoardSection section={section} icon={IconFlask}>
      <ul className="grid gap-10 md:grid-cols-3 md:gap-8">
        {sideProjects.map((project) => (
          <li key={project.name} className="flex flex-col gap-3 border-t border-flap-edge pt-5">
            <h3 className="font-sign text-2xl tracking-[0.04em] uppercase">
              {project.url ? (
                <a href={project.url} className="underline decoration-dim hover:decoration-ink">
                  {project.name}
                </a>
              ) : (
                project.name
              )}
            </h3>
            <p className="max-w-[60ch] text-base leading-relaxed text-dim">{project.summary}</p>
            <StackTags items={project.stack} />
          </li>
        ))}
      </ul>
    </BoardSection>
  );
}
