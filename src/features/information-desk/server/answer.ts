import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { site } from "@/content/site";
import { siteContext } from "./site-context";

const chatMessage = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(800),
});

export const chatRequest = z.object({
  messages: z
    .array(chatMessage)
    .min(1)
    .max(12)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message is the visitor's"),
});

export type ChatMessage = z.infer<typeof chatMessage>;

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
    max_tokens: 1024,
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
