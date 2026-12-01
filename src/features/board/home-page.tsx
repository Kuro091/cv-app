import { useRef } from "react";
import type { CorgiHandle } from "@/features/corgi/corgi";
import { SectionMenu } from "@/features/navigation/section-menu";
import { homeSections } from "@/features/navigation/sections";
import { Contact } from "./contact";
import { Credentials } from "./credentials";
import { Departures } from "./departures";
import { EarlierBoards } from "./earlier-boards";
import { FirstScreen } from "./first-screen";
import { SideProjects } from "./side-projects";

export function HomePage() {
  const [start, departures, earlier, sideProjects, credentials, contact] = homeSections;
  const corgi = useRef<CorgiHandle>(null);

  return (
    <>
      <SectionMenu
        sections={homeSections}
        onJump={(sectionId) => corgi.current?.travel(sectionId)}
      />
      <main className="px-4 pb-16 md:pr-28 md:pb-0 md:pl-10 lg:pr-36 lg:pl-16">
        <FirstScreen section={start} corgi={corgi} />
        <Departures section={departures} />
        <EarlierBoards section={earlier} />
        <SideProjects section={sideProjects} />
        <Credentials section={credentials} />
        <Contact section={contact} />
      </main>
    </>
  );
}
