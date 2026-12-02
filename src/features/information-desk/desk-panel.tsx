import {
  type FormEvent,
  type MouseEvent,
  type ReactNode,
  createContext,
  use,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { IconSend, IconX } from "@tabler/icons-react";
import { MotionConfig, useMotionValue } from "motion/react";
import { StationButton } from "@/components/ui/station-button";
import type { LabelKey } from "@/content/schema";
import { emailLink, site } from "@/content/site";
import { tileFace } from "@/features/board/flap-text";
import { CorgiDrawing } from "@/features/corgi/corgi-drawing";
import { homeSections } from "@/features/navigation/sections";
import { cn } from "@/lib/cn";
import { MESSAGE_LIMIT } from "./chat-request";
import { type DeskStatus, useDesk } from "./use-desk";

const [, , , , , contact] = homeSections;

const OpenDesk = createContext<() => void>(() => {
  throw new Error("The information desk opens only inside InformationDesk");
});

const notices: Partial<Record<DeskStatus, LabelKey>> = {
  busy: "deskBusy",
  closed: "deskClosed",
  unavailable: "deskUnavailable",
};

function DeskFace({ listening }: { listening: boolean }) {
  const look = { x: useMotionValue(0), y: useMotionValue(0) };

  return (
    <div className="relative h-14 w-13 shrink-0 overflow-hidden rounded-sm bg-flap shadow-flap">
      <div className="absolute top-1 left-0.5 w-30">
        <MotionConfig reducedMotion="user">
          <CorgiDrawing pose={listening ? "alert" : "stand"} look={look} />
        </MotionConfig>
      </div>
    </div>
  );
}

function DeskNotice({ status }: { status: DeskStatus }) {
  const notice = notices[status];
  if (!notice) return null;

  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-flap-edge pt-4 text-dim">
      {site.labels[notice]}
      {status === "closed" ? (
        <a
          href={emailLink}
          className="font-sign text-lg tracking-[0.08em] text-amber uppercase underline decoration-amber/50 hover:decoration-amber"
        >
          {site.labels.emailMe}
        </a>
      ) : null}
    </p>
  );
}

function DeskPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const titleId = useId();
  const panel = useRef<HTMLDialogElement>(null);
  const questionBox = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState("");
  const { messages, status, ask } = useDesk();
  const closed = status === "closed";
  const streaming = status === "streaming";
  const awaitingReply = streaming && messages.at(-1)?.role === "user";
  const canSend = question.trim() !== "" && !streaming && !closed;

  useEffect(() => {
    if (!open) {
      panel.current?.close();
      return;
    }
    panel.current?.showModal();
    questionBox.current?.focus();
  }, [open]);

  function send(event: FormEvent) {
    event.preventDefault();
    ask(question);
    setQuestion("");
  }

  // A press on the backdrop lands on the dialog itself; its content covers the rest of it.
  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the backdrop press mirrors Escape, which the dialog already closes on
    <dialog
      ref={panel}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={closeOnBackdrop}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none translate-x-full overflow-hidden border-0 bg-board p-0 text-ink transition-[translate,display,overlay] transition-discrete duration-(--motion-fade) ease-out backdrop:bg-board/75 open:translate-x-0 starting:open:translate-x-full md:w-[30rem] md:border-l-2 md:border-flap-edge"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-4 border-b-2 border-flap-edge px-5 py-4">
          <DeskFace listening={streaming} />
          <h2 id={titleId} className="flex-1 font-sign text-2xl tracking-[0.08em] uppercase">
            {site.labels.informationDesk}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={site.labels.deskClose}
            className="grid size-11 cursor-pointer place-items-center rounded-sm text-dim transition-colors duration-(--motion-quick) ease-out hover:bg-flap hover:text-ink"
          >
            <IconX aria-hidden="true" stroke={1.75} className="size-6" />
          </button>
        </header>

        {/* Reversed, the transcript starts scrolled to its end and stays there as an answer grows. */}
        <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
          <div aria-live="polite" aria-busy={streaming} className="flex flex-col gap-5 px-5 py-6">
            {messages.map((message, index) =>
              message.role === "user" ? (
                <p
                  key={index}
                  className="max-w-[85%] self-end rounded-sm bg-flap px-4 py-3 break-words shadow-flap"
                >
                  {message.content}
                </p>
              ) : (
                <p key={index} className="leading-relaxed break-words whitespace-pre-line">
                  {message.content}
                </p>
              ),
            )}
            {awaitingReply ? (
              <span aria-hidden="true" className="flex gap-1">
                {[0, 200, 400].map((delay) => (
                  <span
                    key={delay}
                    style={{ animationDelay: `${delay}ms` }}
                    className={cn(
                      "relative h-6 w-4 motion-safe:animate-[flap-tick_1.2s_var(--ease-flap)_infinite]",
                      tileFace,
                    )}
                  />
                ))}
              </span>
            ) : null}
            <DeskNotice status={status} />
          </div>
        </div>

        {messages.length === 0 ? (
          <ul className="flex flex-col gap-2 px-5 pb-4">
            {site.deskSuggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => ask(suggestion)}
                  className="w-full cursor-pointer rounded-sm border border-flap-edge px-4 py-3 text-left text-ink transition-colors duration-(--motion-quick) ease-out hover:bg-flap"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <form onSubmit={send} className="flex gap-3 border-t-2 border-flap-edge p-4">
          <input
            ref={questionBox}
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={MESSAGE_LIMIT}
            disabled={closed}
            aria-label={site.labels.askPlaceholder}
            placeholder={site.labels.askPlaceholder}
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-sm border border-flap-edge bg-flap px-4 text-ink placeholder:text-dim disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!canSend}
            className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-sm bg-amber px-4 font-sign text-lg tracking-[0.08em] text-board uppercase transition-colors duration-(--motion-quick) ease-out hover:bg-ink disabled:cursor-default disabled:bg-flap-edge disabled:text-dim"
          >
            <IconSend aria-hidden="true" stroke={1.75} className="size-5" />
            {site.labels.deskSend}
          </button>
        </form>
      </div>
    </dialog>
  );
}

// The desk outlives every page, so a conversation carries on from one page to the next.
export function InformationDesk({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <OpenDesk value={() => setOpen(true)}>
      {children}
      <DeskPanel open={open} onClose={() => setOpen(false)} />
    </OpenDesk>
  );
}

type DeskLinkProps = { className: string; onClick?: () => void; children: ReactNode };

// Without scripts the link still leads to the contact board.
export function DeskLink({ className, onClick, children }: DeskLinkProps) {
  const openDesk = use(OpenDesk);

  return (
    <a
      href={`/#${contact.id}`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        onClick?.();
        openDesk();
      }}
    >
      {children}
    </a>
  );
}

// Shown only where scripts run; without them the contact board around it is the desk.
export function DeskButton({ children }: { children: ReactNode }) {
  const openDesk = use(OpenDesk);

  return (
    <span className="hidden in-[.js]:contents">
      <StationButton variant="outline" onClick={openDesk}>
        {children}
      </StationButton>
    </span>
  );
}
