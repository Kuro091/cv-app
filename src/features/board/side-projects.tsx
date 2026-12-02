import {
  IconCheck,
  IconFlask,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlus,
  IconSettings,
  IconVolume,
} from "@tabler/icons-react";
import type { ReactNode } from "react";
import { StackTags } from "@/components/ui/stack-tags";
import { claudeSounds, videoPlayer } from "@/content/interface-samples";
import type { ProjectVisual } from "@/content/schema";
import { sideProjects } from "@/content/side-projects";
import type { Section } from "@/content/sections";
import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { cn } from "@/lib/cn";
import { BoardSection } from "@/components/ui/board-section";

// Every picture shares the screenshot's shape, so the three cards line up.
const frame = "aspect-[38/25] overflow-hidden rounded-md border-2 border-flap-edge";

const { clips, events } = claudeSounds;
const meterBars = 12;

// The window as it looks unfocused: grey lights, so the board adds no colours of its own.
function WindowLights() {
  return (
    <span aria-hidden="true" className="flex gap-1.5">
      {[0, 1, 2].map((light) => (
        <span key={light} className="size-2.5 rounded-full bg-app-line" />
      ))}
    </span>
  );
}

function EventChip({ label, chosen }: { label: string; chosen: boolean }) {
  const Mark = chosen ? IconCheck : IconPlus;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-0.5 rounded-full border px-1 py-px",
        chosen
          ? "border-(--accent) bg-(--accent)/15 text-app-alert"
          : "border-app-line text-app-dim",
      )}
    >
      <Mark aria-hidden="true" stroke={2.25} className="size-3" />
      {label}
    </span>
  );
}

function ClaudeSoundsDrawing() {
  return (
    <RecreatedFigure summary={claudeSounds.summary}>
      {/* The app's own terracotta, kept to this picture. */}
      <div
        className={cn(
          frame,
          "@container flex flex-col bg-app text-xs text-app-ink [--accent:#da7756]",
        )}
      >
        <p className="flex items-center gap-3 border-b border-app-line bg-app-panel px-2.5 py-1.5 font-semibold">
          <WindowLights />
          {claudeSounds.appName}
        </p>
        <div className="flex items-center gap-1.5 border-b border-app-line px-2.5 py-1.5">
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-app-line px-1.5 py-0.5 @max-xs:hidden">
            <IconVolume aria-hidden="true" stroke={2} className="size-3.5" />
            {claudeSounds.muteAll}
          </span>
          <span className="flex min-w-0 flex-1 gap-0.5 overflow-hidden">
            {Array.from({ length: meterBars }, (_, bar) => (
              <span
                key={bar}
                className={cn(
                  "h-3 w-1 shrink-0 rounded-full",
                  bar < meterBars * claudeSounds.volume ? "bg-(--accent)" : "bg-app-line",
                )}
              />
            ))}
          </span>
          <span className="shrink-0 rounded-full bg-(--accent) px-1.5 py-0.5 font-semibold">
            {claudeSounds.addFromUrl}
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-app-line px-1.5 py-0.5 @max-[21rem]:hidden">
            <IconSettings aria-hidden="true" stroke={2} className="size-3.5" />
            {claudeSounds.settings}
          </span>
        </div>
        {/* Filters that do not fit on one line wrap out of sight. */}
        <ul className="mx-2.5 mt-1.5 flex h-5.5 flex-wrap gap-0.5 overflow-hidden rounded-full bg-app-panel p-0.5">
          {claudeSounds.filters.map((filter) => (
            <li
              key={filter.label}
              className={cn(
                "rounded-full px-2 leading-4.5",
                filter.current && "bg-app font-semibold",
              )}
            >
              {filter.label}
            </li>
          ))}
        </ul>
        {/* Rows that do not fit whole wrap into a hidden second column. */}
        <ul className="mx-2.5 flex min-h-0 flex-1 flex-col flex-wrap overflow-hidden">
          {clips.map((clip) => (
            <li
              key={clip.name}
              className="flex w-full items-center gap-1.5 border-b border-app-line py-0.5"
            >
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--accent)/15">
                <IconPlayerPlayFilled aria-hidden="true" className="size-2.5 text-(--accent)" />
              </span>
              <span className="line-clamp-2 min-w-0 flex-1 leading-tight">{clip.name}</span>
              <span className="flex gap-0.5 @max-xs:hidden">
                {events.map((event) => (
                  <EventChip key={event} label={event} chosen={event === clip.plays} />
                ))}
              </span>
              <span className="relative h-1 w-8 shrink-0 rounded-full bg-app-line @max-[21rem]:hidden">
                <span className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-(--accent)" />
                <span className="absolute top-1/2 left-1/2 size-2.5 -translate-1/2 rounded-full border border-app-line bg-app" />
              </span>
              <span className="relative h-3.5 w-6 shrink-0 rounded-full bg-(--accent)">
                <span className="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-app" />
              </span>
            </li>
          ))}
        </ul>
        <p className="truncate border-t border-app-line px-2.5 py-1 text-right text-app-dim">
          {claudeSounds.footer}
        </p>
      </div>
    </RecreatedFigure>
  );
}

function VideoPlayerDrawing() {
  return (
    <RecreatedFigure summary={videoPlayer.summary}>
      <div className={cn(frame, "flex flex-col bg-app text-xs text-app-ink")}>
        <div className="relative flex-1 bg-app-ink">
          <svg
            viewBox="0 0 380 170"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 size-full"
          >
            <path d="M0 92 H380" className="stroke-app-dim" strokeWidth={1.5} />
            <path d="M150 92 L60 170 H320 L230 92 Z" className="fill-app-dim/40" />
            <path
              d="M190 100 V170"
              className="stroke-app"
              strokeWidth={3}
              strokeDasharray="10 12"
            />
            <path d="M24 92 V60 H64 V92 M300 92 V48 H352 V92" className="fill-app-dim/25" />
          </svg>
          <p className="absolute top-2 left-2 flex items-center gap-2 rounded-sm bg-app-ink/80 px-2 py-0.5 text-app">
            <span className="font-semibold">{videoPlayer.vehicle}</span>
            <span className="tabular-nums">{videoPlayer.time}</span>
          </p>
          <div className="absolute right-2 bottom-2 w-1/4 overflow-hidden rounded-sm border border-app-line bg-app-panel">
            <svg viewBox="0 0 80 52" className="block w-full">
              <path d="M0 18 H80 M0 38 H80 M26 0 V52 M58 0 V52" className="stroke-app-line" />
              <path
                d="M6 38 H26 V18 H58 V8"
                fill="none"
                className="stroke-app-done"
                strokeWidth={3}
              />
              <circle cx={26} cy={26} r={4} className="fill-amber stroke-app-ink" />
            </svg>
          </div>
        </div>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <IconPlayerPauseFilled aria-hidden="true" className="size-3.5" />
          <span className="tabular-nums text-app-dim">{videoPlayer.start}</span>
          <span className="relative h-1 flex-1 rounded-full bg-app-line">
            <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-app-ink" />
          </span>
          <span className="tabular-nums text-app-dim">{videoPlayer.end}</span>
        </div>
        <ul className="flex gap-1 border-t border-app-line px-2 py-1.5">
          {videoPlayer.modes.map((mode) => (
            <li
              key={mode.label}
              className={cn(
                "rounded-sm px-2 py-0.5 font-semibold",
                mode.current ? "bg-app-ink text-app" : "text-app-dim",
              )}
            >
              {mode.label}
            </li>
          ))}
        </ul>
      </div>
    </RecreatedFigure>
  );
}

const drawings = {
  claudeSounds: ClaudeSoundsDrawing,
  videoPlayer: VideoPlayerDrawing,
} satisfies Record<Extract<ProjectVisual, { kind: "recreated" }>["drawing"], () => ReactNode>;

function ProjectPicture({ visual }: { visual: ProjectVisual }) {
  if (visual.kind === "screenshot") {
    return (
      <img
        src={visual.src}
        width={visual.width}
        height={visual.height}
        alt={visual.alt}
        loading="lazy"
        className={cn(frame, "h-auto w-full bg-flap object-cover object-top-left")}
      />
    );
  }
  const Drawing = drawings[visual.drawing];
  return <Drawing />;
}

export function SideProjects({ section }: { section: Section }) {
  return (
    <BoardSection id={section.id} label={section.label} marker={IconFlask}>
      {/* Each card's parts share rows with its neighbours, so headings line up under pictures of any caption. */}
      <ul className="grid gap-12 md:grid-cols-2 md:gap-x-8 md:gap-y-4 lg:grid-cols-3">
        {sideProjects.map((project) => (
          <li
            key={project.name}
            className="flex flex-col gap-4 md:row-span-4 md:grid md:grid-rows-subgrid md:items-start"
          >
            <ProjectPicture visual={project.visual} />
            <h3 className="flex items-center gap-3 font-sign text-2xl tracking-[0.04em] uppercase">
              {project.icon ? (
                <img
                  src={project.icon.src}
                  width={project.icon.width}
                  height={project.icon.height}
                  alt=""
                  loading="lazy"
                  className="size-8 shrink-0 rounded-md"
                />
              ) : null}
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
