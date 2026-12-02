import Anthropic from "@anthropic-ai/sdk";
import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { chatRequest } from "@/features/information-desk/chat-request";
import { answer, failureResponse } from "@/features/information-desk/server/answer";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = chatRequest.safeParse(await request.json().catch(() => null));
        const visitorAddress = request.headers.get("cf-connecting-ip");
        const unreadable = !body.success || visitorAddress === null;
        if (unreadable) {
          return Response.json({ error: "invalid" }, { status: 400 });
        }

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
      },
    },
  },
});
