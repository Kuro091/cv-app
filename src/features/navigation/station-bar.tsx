import { Link, useLocation } from "@tanstack/react-router";
import { profile } from "@/content/profile";
import { departuresId } from "@/content/sections";
import { site } from "@/content/site";
import { DeskLinkItem } from "@/features/information-desk/desk-panel";
import { cn } from "@/lib/cn";
import { besideSectionMenu } from "./section-menu";

// Section links light only at their exact address, which the server never sees, so the prerendered page leaves them dark.
const pageOnly = { exact: true };
const sectionOnly = { exact: true, includeHash: true };

const stop =
  "relative flex h-full items-center text-dim transition-colors duration-(--motion-quick) ease-out hover:text-ink aria-[current]:text-ink aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:-bottom-px aria-[current]:after:h-0.5 aria-[current]:after:bg-ink";

export function StationBar() {
  const pathname = useLocation({ select: (location) => location.pathname });
  // Every platform is a departure, so on a platform page the departures stop stays lit.
  const onPlatform = pathname.startsWith("/work/");
  const onHome = pathname === "/";

  return (
    <header className={cn("print:hidden", besideSectionMenu)}>
      {/* On a phone the stops take a second rail, so neither rail needs smaller lettering. */}
      <nav
        data-corgi-avoid="always"
        aria-label={site.labels.stationBar}
        className="grid h-station-bar grid-rows-2 border-b border-flap-edge font-sign text-sm tracking-[0.08em] whitespace-nowrap uppercase md:flex md:items-stretch md:justify-between md:gap-x-6 md:text-lg md:tracking-[0.14em]"
      >
        {/* The home page's name stands in its own flaps, so the bar gives the location there instead. */}
        {onHome ? (
          <p className="flex items-center text-dim">{profile.location}</p>
        ) : (
          <Link to="/" activeOptions={pageOnly} className={cn(stop, "w-fit text-ink")}>
            {profile.name}
          </Link>
        )}
        <ul className="flex items-stretch gap-6 md:gap-9">
          <li>
            <Link
              to="/"
              hash={departuresId}
              activeOptions={sectionOnly}
              aria-current={onPlatform ? "true" : undefined}
              className={stop}
            >
              {site.labels.departures}
            </Link>
          </li>
          <li>
            <Link to="/resume" activeOptions={pageOnly} className={stop}>
              {site.labels.resume}
            </Link>
          </li>
          <DeskLinkItem className={stop}>{site.labels.informationDesk}</DeskLinkItem>
        </ul>
      </nav>
    </header>
  );
}
