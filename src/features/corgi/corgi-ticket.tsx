import type { ReactNode } from "react";
import {
  IconArrowRight,
  IconFileText,
  IconHistory,
  IconInfoCircle,
  IconMail,
  IconPaw,
  IconTrain,
  type TablerIcon,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import {
  animate,
  motion,
  useAnimate,
  useMotionValue,
  usePresence,
  usePresenceData,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useLayoutEffect, useState } from "react";
import type { LabelKey } from "@/content/schema";
import { emailLink, site } from "@/content/site";
import { useFeature } from "@/features/flags/feature-flags";
import { DeskLink } from "@/features/information-desk/desk-panel";
import { homeSections } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";
import { MOUTH, TICKET_TUCK, TICKET_WIDTH, paperRoom } from "./corgi-yard";

const [, departures, experience] = homeSections;

type Destination = { label: LabelKey; icon: TablerIcon } & (
  | { section: string }
  | { page: "/resume" }
  | { href: string }
  | { desk: true }
);

const destinations: Destination[] = [
  { label: "departures", icon: IconTrain, section: departures.id },
  { label: "experience", icon: IconHistory, section: experience.id },
  { label: "resume", icon: IconFileText, page: "/resume" },
  { label: "emailMe", icon: IconMail, href: emailLink },
  { label: "informationDesk", icon: IconInfoCircle, desk: true },
];

const line =
  "group flex h-10 w-full items-center gap-3 px-4 text-left font-sign text-xl tracking-[0.08em] uppercase transition-colors duration-(--motion-quick) ease-out hover:bg-corgi-cream-shade focus-visible:bg-corgi-cream-shade focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-corgi-ink";

const perforation = "border-dashed border-corgi-ink/35";

function Line({ icon: Icon, children }: { icon: TablerIcon; children: ReactNode }) {
  return (
    <>
      <Icon aria-hidden="true" stroke={1.75} className="size-5 shrink-0" />
      <span className="flex-1">{children}</span>
      <IconArrowRight
        aria-hidden="true"
        stroke={1.75}
        className="size-4 shrink-0 opacity-0 transition-[opacity,transform] duration-(--motion-quick) ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:group-hover:translate-x-0.5"
      />
    </>
  );
}

function DestinationLink({
  destination,
  onChoose,
}: {
  destination: Destination;
  onChoose: () => void;
}) {
  const text = <Line icon={destination.icon}>{site.labels[destination.label]}</Line>;
  if ("section" in destination) {
    return (
      <Link to="/" hash={destination.section} onClick={onChoose} className={line}>
        {text}
      </Link>
    );
  }
  if ("desk" in destination) {
    return (
      <DeskLink onClick={onChoose} className={line}>
        {text}
      </DeskLink>
    );
  }
  if ("page" in destination) {
    return (
      <Link to={destination.page} onClick={onChoose} className={line}>
        {text}
      </Link>
    );
  }
  return (
    <a href={destination.href} onClick={onChoose} className={line}>
      {text}
    </a>
  );
}

const rollBack = { duration: 0.22, ease: "easeIn" } as const;
const feedOut = { type: "spring", stiffness: 230, damping: 26 } as const;
const tear = { duration: 0.34, ease: [0.5, 0, 0.9, 0.6] } as const;

type Props = {
  id: string;
  opensUp: boolean;
  clear: number;
  open: number;
  onChoose: () => void;
  onTrick: () => void;
};

// The paper comes out of the mouth: as it slides, only what has passed the mouth shows.
// It goes back in the same way, or, once a place is chosen, tears off and falls.
function useFeed(opensUp: boolean) {
  const still = useReducedMotion() === true;
  const [isPresent, safeToRemove] = usePresence();
  const ending: unknown = usePresenceData();
  const [scope, animateParts] = useAnimate<HTMLDivElement>();
  const fed = useMotionValue(still ? 1 : 0);
  const clipPath = useTransform(fed, (amount) => {
    if (amount >= 1) return "none";
    const hidden = `${(1 - amount) * 100}%`;
    return opensUp ? `inset(0% 0% ${hidden} 0%)` : `inset(${hidden} 0% 0% 0%)`;
  });
  const y = useTransform(fed, (amount) => `${(opensUp ? 1 : -1) * (1 - amount) * 100}%`);

  useEffect(() => {
    if (still) {
      fed.jump(1);
      if (!isPresent) safeToRemove();
      return;
    }
    if (isPresent) {
      const out = animate(fed, 1, feedOut);
      return () => out.stop();
    }
    if (ending !== "torn") {
      const back = animate(fed, 0, rollBack);
      void back.then(safeToRemove);
      return () => back.stop();
    }
    void Promise.all([
      animateParts("[data-ticket-body]", { y: 56, rotate: -9, opacity: 0 }, tear),
      animateParts("[data-ticket-stub]", { opacity: 0 }, { duration: 0.12, delay: 0.14 }),
    ]).then(safeToRemove);
  }, [still, isPresent, safeToRemove, ending, fed, animateParts]);

  return { scope, clipPath, y };
}

export function CorgiTicket({ id, opensUp, clear, open, onChoose, onTrick }: Props) {
  const { scope, clipPath, y } = useFeed(opensUp);
  const deskOn = useFeature("informationDesk");
  const shown = deskOn ? destinations : destinations.filter((place) => !("desk" in place));
  // Measured before paint, so the paper's room follows its real size at any text size.
  const [paperHeight, setPaperHeight] = useState<number>();

  useLayoutEffect(() => {
    setPaperHeight(scope.current.offsetHeight);
  }, [scope]);

  // A zero-sized anchor at the mouth; a top margin in percent is a share of the drawing's width.
  return (
    <div
      className="absolute top-0 size-0"
      style={{ left: `${MOUTH.across * 100}%`, marginTop: `${MOUTH.down * 100}%` }}
    >
      <motion.div
        ref={scope}
        id={id}
        data-ticket-paper
        style={{
          clipPath,
          y,
          maxHeight:
            paperHeight === undefined ? undefined : paperRoom(paperHeight, { clear, open }),
          width: TICKET_WIDTH,
          right: -TICKET_TUCK,
          ...(opensUp ? { bottom: 0 } : { top: 0 }),
        }}
        className={cn("absolute flex flex-col text-corgi-ink", opensUp && "flex-col-reverse")}
      >
        <div
          data-ticket-stub
          className={cn(
            "h-3 shrink-0 bg-corgi-cream",
            opensUp
              ? `rounded-b-[3px] border-t-2 ${perforation}`
              : `rounded-t-[3px] border-b-2 ${perforation}`,
          )}
        />
        <div
          data-ticket-body
          className={cn(
            "flex min-h-0 flex-col overflow-y-auto bg-corgi-cream py-1 shadow-[0_10px_24px_-6px_rgb(0_0_0/0.6)]",
            opensUp ? "rounded-t-[3px]" : "rounded-b-[3px]",
          )}
        >
          <ul>
            {shown.map((destination) => (
              <li key={destination.label}>
                <DestinationLink destination={destination} onChoose={onChoose} />
              </li>
            ))}
          </ul>
          <div className={cn("mx-4 my-1 border-t-2", perforation)} />
          <button type="button" onClick={onTrick} className={cn(line, "cursor-pointer")}>
            <Line icon={IconPaw}>{site.labels.corgiTrick}</Line>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
