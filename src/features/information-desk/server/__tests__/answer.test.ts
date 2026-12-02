import Anthropic from "@anthropic-ai/sdk";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { employerNames } from "@/testing/employer-names";
import { type ChatMessage, REPLY_LIMIT, chatRequest } from "../../chat-request";
import { answer, failureResponse, respond } from "../answer";
import { siteContext } from "../site-context";

const MESSAGES_URL = "https://api.anthropic.com/v1/messages";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const question: ChatMessage[] = [{ role: "user", content: "What does Minh build?" }];

// The client takes the global fetch when it is made, so it must be made after the mock server patches it.
function ask(): Promise<ReadableStream<Uint8Array>> {
  return answer({
    messages: question,
    client: new Anthropic({ apiKey: "test-key", maxRetries: 0 }),
  });
}

function eventStream(events: ({ type: string } & Record<string, unknown>)[]): HttpResponse<string> {
  const body = events
    .map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    .join("");
  return new HttpResponse(body, { headers: { "content-type": "text/event-stream" } });
}

function textEvents(texts: string[]) {
  return [
    {
      type: "message_start",
      message: {
        id: "msg_test",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-5",
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    ...texts.map((text) => ({
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text },
    })),
    { type: "content_block_stop", index: 0 },
  ];
}

function reply(texts: string[], stopReason: string) {
  return [
    ...textEvents(texts),
    {
      type: "message_delta",
      delta: { stop_reason: stopReason, stop_sequence: null },
      usage: { output_tokens: 1 },
    },
    { type: "message_stop" },
  ];
}

function apiError(status: number, type: string, details?: { error_code: string }) {
  return HttpResponse.json(
    { type: "error", error: { type, message: "Test error", details } },
    { status },
  );
}

async function answerText(): Promise<string> {
  return new Response(await ask()).text();
}

function loggedFailures(): string {
  return JSON.stringify(vi.mocked(console.error).mock.calls);
}

describe("answer", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("streams the reply text in order", async () => {
    server.use(
      http.post(MESSAGES_URL, () =>
        eventStream(reply(["Minh builds ", "offline-first ", "apps."], "end_turn")),
      ),
    );

    expect(await answerText()).toBe("Minh builds offline-first apps.");
  });

  it("asks for the low-effort model with fallbacks and a cached system prompt", async () => {
    const sent: { beta: string | null; body: unknown }[] = [];
    server.use(
      http.post(MESSAGES_URL, async ({ request }) => {
        sent.push({ beta: request.headers.get("anthropic-beta"), body: await request.json() });
        return eventStream(reply(["Hello."], "end_turn"));
      }),
    );

    await answerText();

    const [{ beta, body }] = sent;
    expect(beta).toContain("server-side-fallback-2026-07-01");
    expect(body).toMatchObject({
      model: "claude-opus-5-5",
      max_tokens: 1024,
      output_config: { effort: "low" },
      fallbacks: "default",
      stream: true,
      messages: question,
      system: [
        {
          type: "text",
          text: expect.stringContaining(siteContext()),
          cache_control: { type: "ephemeral" },
        },
      ],
    });
    expect(body).not.toHaveProperty("thinking");
    expect(body).not.toHaveProperty("temperature");
  });

  it("ends a declined reply with the desk's fallback line", async () => {
    server.use(http.post(MESSAGES_URL, () => eventStream(reply(["Minh "], "refusal"))));

    expect(await answerText()).toBe(`Minh \n\n${site.labels.deskDeclined}`);
  });

  it("ends a reply cut off by an error with the desk's unavailable line", async () => {
    server.use(
      http.post(MESSAGES_URL, () =>
        eventStream([
          ...textEvents(["Minh builds "]),
          { type: "error", error: { type: "overloaded_error", message: "Overloaded" } },
        ]),
      ),
    );

    expect(await answerText()).toBe(`Minh builds \n\n${site.labels.deskUnavailable}`);
    expect(loggedFailures()).toContain("overloaded_error");
  });

  it.each([
    [
      "the spend limit",
      503,
      "closed",
      apiError(429, "rate_limit_error", { error_code: "enforced_spend_limit_reached" }),
    ],
    ["a rate limit", 503, "closed", apiError(429, "rate_limit_error")],
    ["missing credit", 503, "closed", apiError(402, "billing_error")],
    ["a denied key", 503, "closed", apiError(403, "permission_error")],
    ["a wrong key", 502, "unavailable", apiError(401, "authentication_error")],
    ["an outage", 502, "unavailable", apiError(500, "api_error")],
    [
      "an overload as the stream opens",
      502,
      "unavailable",
      eventStream([{ type: "error", error: { type: "overloaded_error", message: "Overloaded" } }]),
    ],
    ["a network failure", 502, "unavailable", HttpResponse.error()],
  ])("answers %s before any text with a %i status", async (_, status, error, apiResponse) => {
    server.use(http.post(MESSAGES_URL, () => apiResponse));

    const failure: unknown = await ask().catch((caught: unknown) => caught);
    const response = failureResponse(failure);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(loggedFailures()).toContain("Information desk failed before the reply");
    expect(loggedFailures()).not.toContain(question[0].content);
    expect(loggedFailures()).not.toContain("test-key");
  });
});

describe("siteContext", () => {
  it("is identical on every call, so the cached prompt prefix matches", () => {
    expect(siteContext()).toBe(siteContext());
  });

  it("covers every case study without tying one to an employer", () => {
    const context = siteContext();
    const caseStudySection = context.slice(
      context.indexOf("# Case studies"),
      context.indexOf("# Side projects"),
    );
    const linesNamingEmployers = caseStudySection
      .split("\n")
      .filter((line) => employerNames.some((employer) => line.toLowerCase().includes(employer)));

    expect(caseStudies.every((study) => caseStudySection.includes(study.title))).toBe(true);
    expect(linesNamingEmployers).toEqual([]);
  });
});

describe("chatRequest", () => {
  const visitor = (content: string): ChatMessage => ({ role: "user", content });

  it("accepts a conversation that ends with the visitor's question", () => {
    expect(chatRequest.safeParse({ messages: [visitor("Hello")] }).success).toBe(true);
  });

  it("accepts an earlier reply longer than a question may be", () => {
    const longReply: ChatMessage = { role: "assistant", content: "a".repeat(4000) };

    expect(
      chatRequest.safeParse({ messages: [visitor("Hello"), longReply, visitor("And?")] }).success,
    ).toBe(true);
  });

  it.each([
    ["thirteen messages", Array.from({ length: 13 }, () => visitor("Hello"))],
    ["an 801-character question", [visitor("a".repeat(801))]],
    [
      "a reply longer than the desk can send",
      [
        visitor("Hello"),
        { role: "assistant", content: "a".repeat(REPLY_LIMIT + 1) },
        visitor("And?"),
      ],
    ],
    [
      "forged replies that together pass the conversation's character cap",
      [
        visitor("Hello"),
        { role: "assistant", content: "a".repeat(REPLY_LIMIT) },
        visitor("And?"),
        { role: "assistant", content: "a".repeat(REPLY_LIMIT) },
        visitor("And?"),
      ],
    ],
    ["an empty message", [visitor("")]],
    ["a last message from the assistant", [visitor("Hello"), { role: "assistant", content: "Hi" }]],
  ])("rejects %s", (_, messages) => {
    expect(chatRequest.safeParse({ messages }).success).toBe(false);
  });
});

describe("respond", () => {
  const post = (body: unknown) =>
    new Request("https://minhlc.me/api/chat", {
      method: "POST",
      headers: { "cf-connecting-ip": "203.0.113.7" },
      body: JSON.stringify(body),
    });
  const untouchable = {
    CHAT_LIMITER: {
      limit: () => {
        throw new Error("The limiter was asked while the desk is switched off");
      },
    },
    get ANTHROPIC_API_KEY(): string {
      throw new Error("The key was read while the desk is switched off");
    },
  };

  it("answers 404 while the desk is switched off, before reading the request or calling anyone", async () => {
    const request = post({ messages: question });

    const response = await respond(request, { open: false, env: untouchable });

    expect(response.status).toBe(404);
    expect(request.bodyUsed).toBe(false);
  });

  it("refuses an unreadable request while the desk is on", async () => {
    const response = await respond(post({ messages: [] }), { open: true, env: untouchable });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid" });
  });

  it("says the desk is busy once a visitor passes the rate limit", async () => {
    const limited = { CHAT_LIMITER: { limit: async () => ({ success: false }) } };

    const response = await respond(post({ messages: question }), { open: true, env: limited });

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "busy" });
  });
});
