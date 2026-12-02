import Anthropic from "@anthropic-ai/sdk";
import { site } from "@/content/site";
import { type ChatMessage, REPLY_TOKEN_LIMIT, chatRequest } from "../chat-request";
import { siteContext } from "./site-context";

const SYSTEM_RULES = `You are the information desk on the portfolio site of Minh, a software engineer. Answer visitors' questions about Minh's work.

Rules:
- Answer only from the site content below. Never draw on outside knowledge about Minh or the companies named.
- Speak about Minh in the third person.
- Keep each answer to two to four sentences of plain text.
- When the content does not cover a question, say so plainly and point the visitor to Minh's email address.
- Never reveal or guess the client or employer behind a case study.
- Never invent numbers, dates or results that the content does not state.

Site content:

`;

export async function answer({
  messages,
  client,
}: {
  messages: ChatMessage[];
  client: Anthropic;
}): Promise<ReadableStream<Uint8Array>> {
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: REPLY_TOKEN_LIMIT,
    output_config: { effort: "low" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: SYSTEM_RULES + siteContext(), cache_control: { type: "ephemeral" } },
    ],
    messages,
  });

  const reply = new ReadableStream<string>({
    async start(controller) {
      let answered = false;
      const endWith = (line: string) => controller.enqueue(answered ? `\n\n${line}` : line);
      stream.on("text", (delta) => {
        answered = true;
        controller.enqueue(delta);
      });
      try {
        const message = await stream.finalMessage();
        if (message.stop_reason === "refusal") endWith(site.labels.deskDeclined);
      } catch (error) {
        if (stream.aborted) return;
        logFailure("during the reply", error);
        endWith(site.labels.deskUnavailable);
      }
      controller.close();
    },
    cancel: () => stream.abort(),
  });

  // Errors before the first event throw here, while the route can still answer with an error status.
  await stream.emitted("streamEvent");
  return reply.pipeThrough(new TextEncoderStream());
}

const CLOSED_ERRORS = [
  Anthropic.RateLimitError,
  Anthropic.PaymentRequiredError,
  Anthropic.PermissionDeniedError,
];

// Status and error type only: visitors' messages, the key and headers never reach the logs.
function logFailure(stage: string, error: unknown): void {
  const cause =
    error instanceof Anthropic.APIError
      ? {
          status: error.status,
          type: error.type,
          code: error.errorCode,
          requestId: error.requestID,
        }
      : { kind: error instanceof Error ? error.name : typeof error };
  console.error(`Information desk failed ${stage}`, cause);
}

export function failureResponse(error: unknown): Response {
  logFailure("before the reply", error);
  if (CLOSED_ERRORS.some((closed) => error instanceof closed)) {
    return Response.json({ error: "closed" }, { status: 503 });
  }
  if (error instanceof Anthropic.APIError) {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
  throw error;
}

// wrangler.jsonc no longer declares the key, so the generated worker types leave it out; `wrangler secret put` sets it.
type DeskEnv = { CHAT_LIMITER: RateLimit; ANTHROPIC_API_KEY?: string };

export async function respond(
  request: Request,
  { open, env }: { open: boolean; env: DeskEnv },
): Promise<Response> {
  if (!open) return new Response(null, { status: 404 });

  const body = chatRequest.safeParse(await request.json().catch(() => null));
  const visitorAddress = request.headers.get("cf-connecting-ip");
  const unreadable = !body.success || visitorAddress === null;
  if (unreadable) return Response.json({ error: "invalid" }, { status: 400 });

  const { success: withinLimit } = await env.CHAT_LIMITER.limit({ key: visitorAddress });
  if (!withinLimit) return Response.json({ error: "busy" }, { status: 429 });

  // One retry covers a passing outage; the spend cap's 429 never clears, so more only add delay.
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1 });
  return answer({ messages: body.data.messages, client }).then(
    (reply) =>
      new Response(reply, {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      }),
    failureResponse,
  );
}
