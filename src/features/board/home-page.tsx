import { CorgiProvider, useCorgiCompanion } from "@/features/corgi/corgi";
import { SectionMenu, besideSectionMenu } from "@/features/navigation/section-menu";
import { homeSections } from "@/features/navigation/sections";
import { StationBar } from "@/features/navigation/station-bar";
import { cn } from "@/lib/cn";
import { Contact } from "./contact";
import { Credentials } from "./credentials";
import { Departures } from "./departures";
import { EarlierBoards } from "./earlier-boards";
import { FirstScreen } from "./first-screen";
import { SideProjects } from "./side-projects";

export function HomePage() {
  const [start, departures, earlier, sideProjects, credentials, contact] = homeSections;
  const corgi = useCorgiCompanion();

  return (
    <CorgiProvider corgi={corgi}>
      <StationBar className={besideSectionMenu} />
      <SectionMenu sections={homeSections} onJump={corgi.travel} />
      <main className={cn("overflow-x-clip pb-16 md:pb-0", besideSectionMenu)}>
        <FirstScreen section={start} />
        <Departures section={departures} />
        <EarlierBoards section={earlier} />
        <SideProjects section={sideProjects} />
        <Credentials section={credentials} />
        <Contact section={contact} />
      </main>
    </CorgiProvider>
  );
}
