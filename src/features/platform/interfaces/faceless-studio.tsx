import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { facelessStudio } from "@/content/interface-samples";
import { cn } from "@/lib/cn";
import { AppWindow } from "./app-window";
import { StatusChip } from "./status-chip";

type Stage = (typeof facelessStudio.stages)[number];
type Video = Stage["videos"][number];

const videoChips = {
  working: "border border-app-ink",
  waiting: "bg-app-ink text-app",
  published: "bg-app-done text-app",
} satisfies Record<Video["state"], string>;

const { review } = facelessStudio;

function ApprovalGate() {
  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-app-line pt-3">
      <p>{review.note}</p>
      <p className="font-semibold text-app-done">{review.cost}</p>
      <p className="flex flex-wrap gap-2 font-semibold">
        <span className="rounded-sm bg-amber px-3 py-1.5 text-app-ink">{review.approve}</span>
        <span className="rounded-sm border border-app-ink px-3 py-1.5">{review.changes}</span>
      </p>
    </div>
  );
}

function VideoCard({ video }: { video: Video }) {
  const waiting = video.state === "waiting";

  return (
    <li
      className={cn(
        "rounded-sm border bg-app p-2.5",
        waiting ? "border-app-ink ring-1 ring-app-ink" : "border-app-line",
      )}
    >
      <p className="font-semibold">{video.title}</p>
      <p className="text-xs text-app-dim">{video.series}</p>
      <p className="mt-2">
        <StatusChip className={videoChips[video.state]}>
          {facelessStudio.videoStates[video.state]}
        </StatusChip>
      </p>
      {waiting ? <ApprovalGate /> : null}
    </li>
  );
}

function StageColumn({ stage }: { stage: Stage }) {
  return (
    <li className="flex flex-col gap-2 rounded-md bg-app-panel p-2">
      <p className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-semibold">{stage.name}</span>
        {stage.gated ? (
          <StatusChip className="border border-app-dim text-app-dim">
            {facelessStudio.gate}
          </StatusChip>
        ) : null}
      </p>
      <ul className="flex flex-col gap-2">
        {stage.videos.map((video) => (
          <VideoCard key={video.title} video={video} />
        ))}
      </ul>
    </li>
  );
}

function FilmStills() {
  return (
    <figure className="flex flex-col gap-4">
      <ul className="grid max-w-3xl grid-cols-3 gap-3 md:gap-6">
        {facelessStudio.films.stills.map((still) => (
          <li key={still.series} className="flex flex-col gap-2">
            <img
              src={still.src}
              width={540}
              height={960}
              alt={still.alt}
              loading="lazy"
              className="h-auto w-full rounded-md border-2 border-flap-edge bg-flap"
            />
            <p className="text-sm">
              <span className="font-semibold">{still.series}</span>
              <span className="block text-dim">{still.style}</span>
            </p>
          </li>
        ))}
      </ul>
      <figcaption className="max-w-[65ch] text-sm text-dim">
        {facelessStudio.films.caption}
      </figcaption>
    </figure>
  );
}

export function FacelessStudio() {
  return (
    <div className="flex flex-col gap-12">
      <RecreatedFigure summary={facelessStudio.summary}>
        <AppWindow title={facelessStudio.appName}>
          <p className="border-b border-app-line px-4 py-3 text-base font-semibold">
            {facelessStudio.page}
          </p>
          <ol className="grid items-start gap-3 p-3 @lg:grid-cols-2 @4xl:grid-cols-5">
            {facelessStudio.stages.map((stage) => (
              <StageColumn key={stage.name} stage={stage} />
            ))}
          </ol>
        </AppWindow>
      </RecreatedFigure>
      <FilmStills />
    </div>
  );
}
