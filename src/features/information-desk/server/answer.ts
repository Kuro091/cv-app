import Anthropic from "@anthropic-ai/sdk";
import { caseStudies } from "@/content/case-studies";
import { certifications, education } from "@/content/credentials";
import { roles } from "@/content/experience";
import { periodOf, schoolYears } from "@/content/periods";
import { profile } from "@/content/profile";
import { sideProjects } from "@/content/side-projects";
import { site } from "@/content/site";
import { type ChatMessage, REPLY_TOKEN_LIMIT, chatRequest } from "../chat-request";

const SYSTEM_RULES = `You are the information desk on the portfolio site of Minh, a software engineer. Answer visitors' questions about Minh's work.

Rules:
- Answer only from the site content below. Never draw on outside knowledge about Minh or the companies named.
- Speak about Minh in the third person.
- Keep each answer to two to four sentences of plain text.
- When the content does not cover a question, say so plainly and point the visitor to Minh's email address.
- Never reveal or guess the client or employer behind a case study that does not name its product.
- Never invent numbers, dates or results that the content does not state.

Site content:

`;

function profileSection(): string[] {
  return [
    "# Profile",
    `Name: ${profile.name}`,
    `Role: ${profile.role}`,
    `Headline: ${profile.headline}`,
    `Location: ${profile.location}`,
    `Availability: ${profile.availability}`,
    `Summary: ${profile.summary}`,
    `Languages: ${profile.languages.join(", ")}`,
  ];
}

function contactSection(): string[] {
  return [
    "# Contact",
    `Email: ${site.email}`,
    `LinkedIn: ${site.linkedin}`,
    `GitHub: ${site.github}`,
    `Website: ${site.url}`,
  ];
}

function experienceSection(): string[] {
  return [
    "# Experience",
    ...roles.flatMap((role) => [
      "",
      `## ${role.title} at ${role.employer}, ${role.location}, ${periodOf(role)}`,
      role.summary,
      ...(role.products
        ? [`Links: ${role.products.map((product) => `${product.name} ${product.url}`).join(", ")}`]
        : []),
      `Stack: ${role.stack.join(", ")}`,
    ]),
  ];
}

// Case studies stand apart from the roles: only a public product is named, so no line here may pair one with an employer.
function caseStudySection(): string[] {
  return [
    "# Case studies",
    ...caseStudies.flatMap((study) => [
      "",
      `## ${study.title}`,
      `Domain: ${study.domain}`,
      ...(study.url ? [`Link: ${study.url}`] : []),
      `Period: ${periodOf(study.period)}`,
      study.summary,
      `Minh's part: ${study.share}`,
      `Stack: ${study.stack.join(", ")}`,
      `Parts of the system: ${study.architecture.nodes.map((node) => node.label).join(", ")}`,
      "Decisions:",
      ...study.decisions.map((decision) => `- ${decision.title}. ${decision.why}`),
    ]),
  ];
}

function sideProjectSection(): string[] {
  return [
    "# Side projects",
    ...sideProjects.flatMap((project) => [
      "",
      `## ${project.name}`,
      project.summary,
      ...(project.url ? [`Link: ${project.url}`] : []),
      `Stack: ${project.stack.join(", ")}`,
    ]),
  ];
}

function credentialSection(): string[] {
  return [
    "# Certifications",
    ...certifications.map((cert) => `- ${cert.name}, ${cert.issuer}, ${cert.year}`),
    "",
    "# Education",
    ...education.map((entry) => `- ${entry.degree}, ${entry.school}, ${schoolYears(entry)}`),
  ];
}

function siteContext(): string {
  return [
    profileSection(),
    contactSection(),
    experienceSection(),
    caseStudySection(),
    sideProjectSection(),
    credentialSection(),
  ]
    .map((section) => section.join("\n"))
    .join("\n\n");
}

async function answer({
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
        // A failure before the reply began is the route's to answer and log.
        if (stream.aborted || stream.currentMessage === undefined) return;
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

function failureResponse(error: unknown): Response {
  logFailure("before the reply", error);
  if (CLOSED_ERRORS.some((closed) => error instanceof closed)) {
    return Response.json({ error: "closed" }, { status: 503 });
  }
  if (error instanceof Anthropic.APIError) {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
  throw error;
}

// The key is a wrangler secret, set at deploy time, so the generated worker types leave it out.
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
