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
import { emailLink, type LabelKey, site } from "@/content/site";
import { tileFace } from "@/components/ui/flap-text";
import { CorgiDrawing } from "@/components/ui/corgi-drawing";
import { useFeature } from "@/features/flags/feature-flags";
import type { HomeSectionId } from "@/content/sections";
import { cn } from "@/lib/cn";
import {
  CONVERSATION_LIMIT,
  type ChatMessage,
  MESSAGE_LIMIT,
  chatRequest,
  fitsConversation,
} from "./chat-request";

type DeskStatus = "idle" | "streaming" | "busy" | "closed" | "unavailable";

const refusals = new Map<number, DeskStatus>([
  [429, "busy"],
  [503, "closed"],
]);

// A question the desk never answered is not asked again with the next one.
const answered = (messages: ChatMessage[]) =>
  messages.filter(
    (message, index) =>
      message.role === "assistant" || messages.at(index + 1)?.role === "assistant",
  );

// Drops whole exchanges from the front until the request fits, so it always opens with a question.
function latest(messages: ChatMessage[]): ChatMessage[] {
  const recent = messages.slice(-CONVERSATION_LIMIT);
  const kept = recent.slice(recent.findIndex((message) => message.role === "user"));
  return fitsConversation(kept) ? kept : latest(kept.slice(1));
}

function withReply(messages: ChatMessage[], text: string): ChatMessage[] {
  const last = messages.at(-1);
  if (last?.role !== "assistant") return [...messages, { role: "assistant", content: text }];
  return [...messages.slice(0, -1), { role: "assistant", content: last.content + text }];
}

function useDesk() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<DeskStatus>("idle");

  async function converse(conversation: ChatMessage[]) {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      if (!response.ok || response.body === null) {
        setStatus(refusals.get(response.status) ?? "unavailable");
        return;
      }
      const reply = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let part = await reply.read(); !part.done; part = await reply.read()) {
        const text = part.value;
        setMessages((current) => withReply(current, text));
      }
      setStatus("idle");
    } catch {
      setStatus("unavailable");
    }
  }

  // Answers whether the desk took the question, so the asker can keep one it did not.
  function ask(question: string): boolean {
    const deskTaken = status === "streaming" || status === "closed";
    if (deskTaken) return false;

    const asked: ChatMessage = { role: "user", content: question.trim() };
    const request = chatRequest.safeParse({ messages: latest([...answered(messages), asked]) });
    if (!request.success) {
      setStatus("unavailable");
      return false;
    }

    setMessages([...messages, asked]);
    setStatus("streaming");
    void converse(request.data.messages);
    return true;
  }

  return { messages, status, ask };
}

const contactId: HomeSectionId = "contact";

// Empty while the desk is switched off, so everything that leads to it renders nothing.
const OpenDesk = createContext<(() => void) | null>(null);

const notices: Partial<Record<DeskStatus, LabelKey>> = {
  busy: "deskBusy",
  closed: "deskClosed",
  unavailable: "deskUnavailable",
};

// Each question with the reply that followed it, empty while none has.
function exchanges(messages: ChatMessage[]) {
  return messages.flatMap((message, index) => {
    if (message.role !== "user") return [];
    const next = messages.at(index + 1);
    return [{ question: message.content, reply: next?.role === "assistant" ? next.content : "" }];
  });
}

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
    <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-flap-edge pt-4 text-dim">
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
  const conversation = exchanges(messages);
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
    if (ask(question)) setQuestion("");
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
          <div className="flex flex-col px-5 py-6">
            {conversation.map(({ question: asked, reply }, index) => (
              <div key={index} className="flex flex-col not-first:mt-5">
                <p className="max-w-[85%] self-end rounded-sm bg-flap px-4 py-3 break-words shadow-flap">
                  {asked}
                </p>
                {/* Only replies are live, so a screen reader does not read the visitor's question back; busy holds a reply until it is whole. */}
                <p
                  aria-live="polite"
                  aria-busy={streaming && index === conversation.length - 1}
                  className="mt-5 leading-relaxed break-words whitespace-pre-line empty:mt-0"
                >
                  {reply}
                </p>
              </div>
            ))}
            {awaitingReply ? (
              <span aria-hidden="true" className="mt-5 flex gap-1">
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
            <div aria-live="polite">
              <DeskNotice status={status} />
            </div>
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
            enterKeyHint="send"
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

// The desk's only switch; it outlives every page, so a conversation carries on from one page to the next.
export function InformationDesk({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const deskOn = useFeature("informationDesk");
  if (!deskOn) return children;

  return (
    <OpenDesk value={() => setOpen(true)}>
      {children}
      <DeskPanel open={open} onClose={() => setOpen(false)} />
    </OpenDesk>
  );
}

type DeskLinkProps = { className: string; onClick?: () => void; children: ReactNode };

// A stop in a list of places; without scripts it still leads to the contact board.
export function DeskLinkItem({ className, onClick, children }: DeskLinkProps) {
  const openDesk = use(OpenDesk);
  if (!openDesk) return null;

  return (
    <li>
      <a
        href={`/#${contactId}`}
        className={className}
        onClick={(event) => {
          event.preventDefault();
          onClick?.();
          openDesk();
        }}
      >
        {children}
      </a>
    </li>
  );
}

// Shown only where scripts run; without them the contact board around it is the desk.
export function DeskButton({ children }: { children: ReactNode }) {
  const openDesk = use(OpenDesk);
  if (!openDesk) return null;

  return (
    <span className="hidden in-[.js]:contents">
      <StationButton variant="outline" onClick={openDesk}>
        {children}
      </StationButton>
    </span>
  );
}
