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
  posted: "bg-app-done text-app",
} satisfies Record<Video["state"], string>;

const { review, films } = facelessStudio;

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

type Picture = typeof films.stylePicker | (typeof films.series)[number]["still" | "sheet"];

const caption = "max-w-[65ch] text-sm text-dim";

function FilmPicture({ picture }: { picture: Picture }) {
  return (
    <img
      src={picture.src}
      width={picture.width}
      height={picture.height}
      alt={picture.alt}
      loading="lazy"
      className="h-auto w-full rounded-md border-2 border-flap-edge bg-flap"
    />
  );
}

function StylePicker() {
  return (
    <figure className="flex max-w-4xl flex-col gap-4">
      <FilmPicture picture={films.stylePicker} />
      <figcaption className={caption}>{films.stylePicker.caption}</figcaption>
    </figure>
  );
}

type Call = {
  tool: string;
  kind: keyof typeof films.session.kinds;
  input: string;
  reply: string;
  isRefused?: boolean;
};

const callKinds = {
  builtIn: "border border-app-dim text-app-dim",
  studio: "bg-app-ink text-app",
} satisfies Record<Call["kind"], string>;

function SessionCall({ call }: { call: Call }) {
  return (
    <li className="grid gap-x-4 gap-y-1 px-4 py-2.5 @lg:grid-cols-[13.5rem_1fr]">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-mono font-semibold">{call.tool}</span>
        <StatusChip className={callKinds[call.kind]}>{films.session.kinds[call.kind]}</StatusChip>
      </p>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-mono break-words text-app-dim">{call.input}</p>
        <p className={cn("break-words", call.isRefused && "text-app-alert")}>
          {call.isRefused ? (
            <StatusChip className="mr-2 border border-app-alert text-app-alert">
              {films.session.refused}
            </StatusChip>
          ) : null}
          {call.reply}
        </p>
      </div>
    </li>
  );
}

function AgentSession() {
  const { session } = films;

  return (
    <figure className="flex max-w-4xl flex-col gap-4">
      <AppWindow title={session.title}>
        <ol className="divide-y divide-app-line">
          {session.before.map((call) => (
            <SessionCall key={call.input} call={call} />
          ))}
          <li className="bg-app-panel px-4 py-2.5 font-semibold">{session.styleStop}</li>
          {session.after.map((call) => (
            <SessionCall key={call.input} call={call} />
          ))}
        </ol>
      </AppWindow>
      <figcaption className={caption}>{session.caption}</figcaption>
    </figure>
  );
}

function FilmStills() {
  return (
    <figure className="flex flex-col gap-4">
      <ul className="grid max-w-3xl grid-cols-3 gap-3 md:gap-6">
        {films.series.map(({ name, style, still }) => (
          <li key={name} className="flex flex-col gap-2">
            <FilmPicture picture={still} />
            <p className="text-sm">
              <span className="font-semibold">{name}</span>
              <span className="block text-dim">{style}</span>
            </p>
          </li>
        ))}
      </ul>
      <figcaption className={caption}>{films.stillsCaption}</figcaption>
    </figure>
  );
}

function CastSheets() {
  return (
    <figure className="flex flex-col gap-4">
      <ul className="grid items-start gap-6 md:grid-cols-3">
        {films.series.map(({ name, sheet }) => (
          <li key={name} className="flex flex-col gap-2">
            <a href={sheet.src} className="rounded-md">
              <FilmPicture picture={sheet} />
            </a>
            <p className="text-sm font-semibold">{name}</p>
          </li>
        ))}
      </ul>
      <figcaption className={caption}>{films.sheetsCaption}</figcaption>
    </figure>
  );
}

export function FacelessStudio() {
  return (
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
  );
}

export function FacelessStudioFilms() {
  return (
    <>
      <StylePicker />
      <AgentSession />
      <FilmStills />
      <CastSheets />
    </>
  );
}
