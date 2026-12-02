import { SectionMenu, besideSectionMenu } from "@/features/navigation/section-menu";
import { homeSections, mainContentId } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";
import { Contact } from "./contact";
import { Credentials } from "./credentials";
import { Departures } from "./departures";
import { Experience } from "./experience";
import { FirstScreen } from "./first-screen";
import { SideProjects } from "./side-projects";

export function HomePage() {
  const [start, departures, experience, sideProjects, credentials, contact] = homeSections;

  return (
    <>
      <SectionMenu sections={homeSections} />
      <main id={mainContentId} className={cn("overflow-x-clip", besideSectionMenu)}>
        <FirstScreen section={start} />
        <Departures section={departures} />
        <Experience section={experience} />
        <SideProjects section={sideProjects} />
        <Credentials section={credentials} />
        <Contact section={contact} />
      </main>
    </>
  );
}
