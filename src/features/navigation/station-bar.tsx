import { Link, useLocation } from "@tanstack/react-router";
import { profile } from "@/content/profile";
import { site } from "@/content/site";
import { cn } from "@/lib/cn";

// A place is current only at its exact address, so the name and a home section are never marked together.
const exactPlace = { exact: true, includeHash: true };

const stop =
  "relative flex h-full items-center text-dim transition-colors duration-(--motion-quick) ease-out hover:text-ink aria-[current]:text-ink aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:-bottom-px aria-[current]:after:h-0.5 aria-[current]:after:bg-ink";

export function StationBar({ className }: { className?: string }) {
  // Every platform is a departure, so on a platform page the departures stop stays lit.
  const onPlatform = useLocation({ select: (location) => location.pathname.startsWith("/work/") });

  return (
    <header className={cn("print:hidden", className)}>
      {/* Tighter lettering on a phone keeps the name and all three stops on one rail down to 360 wide. */}
      <nav
        aria-label={site.labels.stationBar}
        className="flex h-station-bar items-stretch justify-between gap-x-3 border-b border-flap-edge font-sign text-[0.8125rem] tracking-[0.06em] whitespace-nowrap uppercase md:gap-x-6 md:text-lg md:tracking-[0.14em]"
      >
        <Link to="/" activeOptions={exactPlace} className={cn(stop, "text-ink")}>
          {profile.name}
        </Link>
        <ul className="flex items-stretch gap-3 md:gap-9">
          <li>
            <Link
              to="/"
              hash="departures"
              activeOptions={exactPlace}
              aria-current={onPlatform ? "true" : undefined}
              className={stop}
            >
              {site.labels.departures}
            </Link>
          </li>
          <li>
            <Link to="/resume" activeOptions={exactPlace} className={stop}>
              {site.labels.resume}
            </Link>
          </li>
          <li>
            <Link to="/" hash="contact" activeOptions={exactPlace} className={stop}>
              {site.labels.informationDesk}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
