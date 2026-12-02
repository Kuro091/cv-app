import type { ComponentType } from "react";
import { SectionMenu, besideSectionMenu } from "@/features/navigation/section-menu";
import { type HomeSectionId, type Section, homeSections, mainContentId } from "@/content/sections";
import { cn } from "@/lib/cn";
import { Contact } from "./contact";
import { Credentials } from "./credentials";
import { Departures } from "./departures";
import { Experience } from "./experience";
import { FirstScreen } from "./first-screen";
import { SideProjects } from "./side-projects";

const boards = {
  start: FirstScreen,
  departures: Departures,
  experience: Experience,
  "side-projects": SideProjects,
  credentials: Credentials,
  contact: Contact,
} satisfies Record<HomeSectionId, ComponentType<{ section: Section }>>;

export function HomePage() {
  return (
    <>
      <SectionMenu sections={homeSections} />
      <main id={mainContentId} className={cn("overflow-x-clip", besideSectionMenu)}>
        {homeSections.map((section) => {
          const Board = boards[section.id];
          return <Board key={section.id} section={section} />;
        })}
      </main>
    </>
  );
}
