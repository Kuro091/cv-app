import {
  IconChevronRight,
  IconFlask,
  IconPlayerPauseFilled,
  IconVolume,
} from "@tabler/icons-react";
import { StackTags } from "@/components/ui/stack-tags";
import { menuBar, videoPlayer } from "@/content/interface-samples";
import type { ProjectVisual } from "@/content/schema";
import { sideProjects } from "@/content/side-projects";
import type { Section } from "@/features/navigation/sections";
import { RecreatedFigure } from "@/features/platform/interfaces/recreated-figure";
import { cn } from "@/lib/cn";
import { BoardSection } from "./board-section";

type Project = (typeof sideProjects)[number];

// Every picture shares the screenshot's shape, so the three cards line up.
const frame = "aspect-[38/25] overflow-hidden rounded-md border-2 border-flap-edge";

function MenuBarDrawing({ icon }: { icon: Project["icon"] }) {
  return (
    <RecreatedFigure summary={menuBar.summary}>
      <div className={cn(frame, "flex flex-col bg-app-panel text-xs text-app-ink")}>
        <div className="flex items-center justify-end gap-3 border-b border-app-line bg-app px-3 py-1">
          <IconVolume aria-hidden="true" stroke={1.75} className="size-4 text-app-dim" />
          {icon ? (
            <span className="rounded-sm bg-app-line p-0.5">
              <img
                src={icon.src}
                width={icon.width}
                height={icon.height}
                alt=""
                className="size-4"
              />
            </span>
          ) : null}
          <span className="font-semibold tabular-nums">{menuBar.clock}</span>
        </div>
        <div className="mt-1 mr-12 ml-auto w-52 divide-y divide-app-line rounded-md border border-app-line bg-app shadow-[0_8px_18px_-8px_rgb(0_0_0/0.45)]">
          {menuBar.groups.map((group) => (
            <ul key={group[0].label} className="py-1">
              {group.map((item) => (
                <li key={item.label} className="flex items-center gap-2 px-3 py-0.5">
                  <span className="flex-1">{item.label}</span>
                  {item.kind === "submenu" ? (
                    <IconChevronRight aria-hidden="true" stroke={2} className="size-3.5" />
                  ) : null}
                </li>
              ))}
            </ul>
          ))}
        </div>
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

function ProjectPicture({ visual, icon }: { visual: ProjectVisual; icon: Project["icon"] }) {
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
  return visual.drawing === "menuBar" ? <MenuBarDrawing icon={icon} /> : <VideoPlayerDrawing />;
}

export function SideProjects({ section }: { section: Section }) {
  return (
    <BoardSection section={section} icon={IconFlask}>
      {/* Each card's parts share rows with its neighbours, so headings line up under pictures of any caption. */}
      <ul className="grid gap-12 md:grid-cols-3 md:gap-x-8 md:gap-y-4">
        {sideProjects.map((project) => (
          <li
            key={project.name}
            className="flex flex-col gap-4 md:row-span-4 md:grid md:grid-rows-subgrid"
          >
            <ProjectPicture visual={project.visual} icon={project.icon} />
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
