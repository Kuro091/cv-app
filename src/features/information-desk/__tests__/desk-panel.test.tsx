import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import type { ReactNode } from "react";
import { features } from "@/content/features";
import { emailLink, site } from "@/content/site";
import { HomePage } from "@/features/board/home-page";
import { Corgi } from "@/features/corgi/corgi";
import { FeatureFlags } from "@/features/flags/feature-flags";
import { StationBar } from "@/features/navigation/station-bar";
import { stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";
import {
  CONVERSATION_CHARACTER_LIMIT,
  type ChatMessage,
  REPLY_LIMIT,
  chatRequest,
} from "../chat-request";
import { InformationDesk } from "../desk-panel";

const server = setupServer();
beforeAll(() => {
  stubMotionPreference();
  server.listen({ onUnhandledFrame: "error" });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const [firstSuggestion] = site.deskSuggestions;

function streamed(...chunks: string[]) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
  return new HttpResponse(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

function answerWith(reply: () => Response) {
  const sent: ChatMessage[][] = [];
  server.use(
    http.post("/api/chat", async ({ request }) => {
      sent.push(chatRequest.parse(await request.json()).messages);
      return reply();
    }),
  );
  return sent;
}

function renderSite(deskOn: boolean, page: ReactNode = <StationBar />) {
  return renderInRouter(
    <FeatureFlags value={{ ...features, informationDesk: deskOn }}>
      <InformationDesk>{page}</InformationDesk>
    </FeatureFlags>,
  );
}

async function openDesk() {
  const user = userEvent.setup();
  await renderSite(true);
  const opener = screen.getByRole("link", { name: site.labels.informationDesk });
  await user.click(opener);
  return {
    user,
    opener,
    desk: within(screen.getByRole("dialog", { name: site.labels.informationDesk })),
  };
}

const question = () => screen.getByRole("textbox", { name: site.labels.askPlaceholder });

test("the information desk link opens the desk with the question box focused", async () => {
  await openDesk();

  expect(question()).toHaveFocus();
});

test("a suggested question is sent and its answer streams into the desk", async () => {
  const sent = answerWith(() => streamed("Minh is building ", "a construction console."));
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: firstSuggestion }));

  expect(await desk.findByText("Minh is building a construction console.")).toBeInTheDocument();
  expect(sent).toEqual([[{ role: "user", content: firstSuggestion }]]);
  expect(desk.getByText(firstSuggestion)).toBeInTheDocument();
});

test("a typed question is sent with Enter and the box empties", async () => {
  const sent = answerWith(() => streamed("Yes."));
  const { user, desk } = await openDesk();

  await user.type(question(), "Does Minh write tests?{Enter}");

  expect(await desk.findByText("Yes.")).toBeInTheDocument();
  expect(sent).toEqual([[{ role: "user", content: "Does Minh write tests?" }]]);
  expect(question()).toHaveValue("");
});

test("the conversation sent keeps at most twelve messages, while the desk still shows every exchange", async () => {
  const sent = answerWith(() => streamed("Answer."));
  const { user, desk } = await openDesk();

  for (let turn = 1; turn <= 7; turn += 1) {
    await user.type(question(), `Question ${turn}{Enter}`);
    await waitFor(() => expect(desk.getAllByText("Answer.")).toHaveLength(turn));
  }

  const last = sent.at(-1);
  expect(last).toHaveLength(11);
  expect(last?.[0]).toEqual({ role: "user", content: "Question 2" });
});

test("only replies are announced, not the visitor's own question", async () => {
  answerWith(() => streamed("Minh is building a construction console."));
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: firstSuggestion }));

  const reply = await desk.findByText("Minh is building a construction console.");
  expect(reply.closest("[aria-live]")).not.toBeNull();
  expect(desk.getByText(firstSuggestion).closest("[aria-live]")).toBeNull();
});

test("a reply longer than a question may be still lets the next question through", async () => {
  const longReply = "Minh builds back ends. ".repeat(60);
  const replies = [longReply, "Yes."];
  const sent = answerWith(() => streamed(replies[sent.length - 1]));
  const { user, desk } = await openDesk();
  await user.type(question(), "Tell me everything{Enter}");
  const reply = await desk.findByText(longReply.trim());
  await waitFor(() => expect(reply).toHaveAttribute("aria-busy", "false"));

  await user.type(question(), "Anything else?{Enter}");

  expect(await desk.findByText("Yes.")).toBeInTheDocument();
  expect(sent.at(-1)).toEqual([
    { role: "user", content: "Tell me everything" },
    { role: "assistant", content: longReply },
    { role: "user", content: "Anything else?" },
  ]);
});

test("a question the desk cannot send says so and stays in the box", async () => {
  const sent = answerWith(() => streamed("a".repeat(REPLY_LIMIT + 1)));
  const { user, desk } = await openDesk();
  await user.type(question(), "Tell me everything{Enter}");
  const reply = await desk.findByText("a".repeat(REPLY_LIMIT + 1));
  await waitFor(() => expect(reply).toHaveAttribute("aria-busy", "false"));

  await user.type(question(), "Anything else?{Enter}");

  expect(await desk.findByText(site.labels.deskUnavailable)).toBeInTheDocument();
  expect(question()).toHaveValue("Anything else?");
  expect(sent).toHaveLength(1);
});

test("a busy desk says so", async () => {
  answerWith(() => HttpResponse.json({ error: "busy" }, { status: 429 }));
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: firstSuggestion }));

  expect(await desk.findByText(site.labels.deskBusy)).toBeInTheDocument();
  expect(question()).toBeEnabled();
});

test("a question the busy desk turned away is not asked again with the next one", async () => {
  const replies = [
    () => HttpResponse.json({ error: "busy" }, { status: 429 }),
    () => streamed("Yes."),
  ];
  const sent = answerWith(() => replies[sent.length - 1]());
  const { user, desk } = await openDesk();

  await user.type(question(), "First?{Enter}");
  await desk.findByText(site.labels.deskBusy);
  await user.type(question(), "Second?{Enter}");
  await desk.findByText("Yes.");

  expect(sent.at(-1)).toEqual([{ role: "user", content: "Second?" }]);
  expect(desk.getByText("First?")).toBeInTheDocument();
});

test("a closed desk offers email instead and stops taking questions", async () => {
  answerWith(() => HttpResponse.json({ error: "closed" }, { status: 503 }));
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: firstSuggestion }));

  expect(await desk.findByText(site.labels.deskClosed)).toBeInTheDocument();
  expect(desk.getByRole("link", { name: site.labels.emailMe })).toHaveAttribute("href", emailLink);
  expect(question()).toBeDisabled();
});

test("a lost connection says the desk was cut off", async () => {
  answerWith(() => HttpResponse.error());
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: firstSuggestion }));

  expect(await desk.findByText(site.labels.deskUnavailable)).toBeInTheDocument();
});

test("Escape closes the desk and hands focus back to the link that opened it", async () => {
  const { user, opener } = await openDesk();

  await user.keyboard("{Escape}");

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(opener).toHaveFocus();
});

test("the close button closes the desk", async () => {
  const { user, desk } = await openDesk();

  await user.click(desk.getByRole("button", { name: site.labels.deskClose }));

  expect(screen.queryByRole("dialog")).toBeNull();
});

test("the question box stops at 800 characters", async () => {
  const { user } = await openDesk();

  await user.click(question());
  await user.paste("a".repeat(900));

  expect(question()).toHaveValue("a".repeat(800));
});

test("the contact board opens the desk too", async () => {
  const user = userEvent.setup();
  await renderSite(true, <HomePage />);
  const contact = within(screen.getByRole("region", { name: site.labels.contact }));

  await user.click(contact.getByRole("button", { name: site.labels.informationDesk }));

  expect(screen.getByRole("dialog", { name: site.labels.informationDesk })).toBeInTheDocument();
  expect(question()).toHaveFocus();
});

test("the corgi's ticket opens the desk too", async () => {
  const user = userEvent.setup();
  await renderSite(
    true,
    <>
      <Corgi />
      <StationBar />
    </>,
  );

  await user.click(screen.getByRole("button", { name: site.labels.corgiName }));
  await user.click(screen.getAllByRole("link", { name: site.labels.informationDesk })[0]);

  expect(screen.getByRole("dialog", { name: site.labels.informationDesk })).toBeInTheDocument();
  expect(question()).toHaveFocus();
});

test("with the desk switched off, nothing on the site points at it and no panel is mounted", async () => {
  const user = userEvent.setup();
  await renderSite(
    false,
    <>
      <StationBar />
      <Corgi />
      <HomePage />
    </>,
  );

  await user.click(screen.getByRole("button", { name: site.labels.corgiName }));

  expect(screen.getByRole("button", { name: site.labels.corgiName })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  expect(screen.queryByText(site.labels.informationDesk)).toBeNull();
  expect(document.querySelector("dialog")).toBeNull();
});

test("a conversation past the character cap drops its oldest exchanges before it is sent", async () => {
  const longReply = "a".repeat(CONVERSATION_CHARACTER_LIMIT / 3);
  const sent = answerWith(() => streamed(longReply));
  const { user, desk } = await openDesk();

  for (let turn = 1; turn <= 3; turn += 1) {
    await user.type(question(), `Question ${turn}{Enter}`);
    await waitFor(() => expect(desk.getAllByText(longReply)).toHaveLength(turn));
    await waitFor(() =>
      expect(desk.getAllByText(longReply).at(-1)).toHaveAttribute("aria-busy", "false"),
    );
  }
  await user.type(question(), "Question 4{Enter}");

  await waitFor(() => expect(sent).toHaveLength(4));
  expect(sent[3].map((message) => message.content.slice(0, 10))).toEqual([
    "Question 2",
    longReply.slice(0, 10),
    "Question 3",
    longReply.slice(0, 10),
    "Question 4",
  ]);
});
