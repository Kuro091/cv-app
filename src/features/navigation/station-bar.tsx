import { Link, useLocation } from "@tanstack/react-router";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";
import { besideSectionMenu } from "./section-menu";

// The pathname alone decides the mark, so the prerendered page carries it before scripts run;
// section links only light at their exact address, which the server never sees.
const pageOnly = { exact: true };
const sectionOnly = { exact: true, includeHash: true };

const stop =
  "relative flex h-full items-center text-dim transition-colors duration-(--motion-quick) ease-out hover:text-ink aria-[current]:text-ink aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:-bottom-px aria-[current]:after:h-0.5 aria-[current]:after:bg-ink";

export function StationBar() {
  const pathname = useLocation({ select: (location) => location.pathname });
  // Every platform is a departure, so on a platform page the departures stop stays lit.
  const onPlatform = pathname.startsWith("/work/");

  return (
    <header className={cn("print:hidden", besideSectionMenu)}>
      {/* Tighter lettering on a phone keeps the name and all three stops on one rail down to 360 wide. */}
      <nav
        data-corgi-avoid="always"
        aria-label={site.labels.stationBar}
        className="flex h-station-bar items-stretch justify-between gap-x-3 border-b border-flap-edge font-sign text-[0.8125rem] tracking-[0.06em] whitespace-nowrap uppercase md:gap-x-6 md:text-lg md:tracking-[0.14em]"
      >
        <Link
          to="/"
          activeOptions={pageOnly}
          aria-current={pathname === "/" ? "page" : undefined}
          className={cn(stop, "text-ink")}
        >
          {profile.name}
        </Link>
        <ul className="flex items-stretch gap-3 md:gap-9">
          <li>
            <Link
              to="/"
              hash="departures"
              activeOptions={sectionOnly}
              aria-current={onPlatform ? "true" : undefined}
              className={stop}
            >
              {site.labels.departures}
            </Link>
          </li>
          <li>
            <Link
              to="/resume"
              activeOptions={pageOnly}
              aria-current={pathname === "/resume" ? "page" : undefined}
              className={stop}
            >
              {site.labels.resume}
            </Link>
          </li>
          <li>
            <Link to="/" hash="contact" activeOptions={sectionOnly} className={stop}>
              {site.labels.informationDesk}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
