import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vite-plus/test";
import { site } from "@/content/site";
import { HomePage } from "@/features/board/home-page";
import {
  scrollEverythingIntoView,
  stubIntersectionObserver,
} from "@/testing/intersection-observer";
import { preferReducedMotion, stubMotionPreference } from "@/testing/motion-preference";
import { renderInRouter } from "@/testing/render-in-router";
import { Corgi } from "../corgi";

beforeAll(stubMotionPreference);

beforeEach(() => {
  preferReducedMotion(false);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderSite() {
  return renderInRouter(
    <>
      <Corgi />
      <HomePage />
    </>,
  );
}

const corgiButton = () => screen.getByRole("button", { name: site.labels.corgiName });

const pose = () => corgiButton().querySelector("svg")?.getAttribute("data-pose");

const ticket = () => {
  const id = corgiButton().getAttribute("aria-controls");
  const element = id ? document.getElementById(id) : null;
  if (!element) throw new Error("Expected the ticket to be out");
  return within(element);
};

const announced = () => screen.getByRole("status").textContent;

const destinations = [
  [site.labels.departures, "/#departures"],
  [site.labels.earlierBoards, "/#earlier"],
  [site.labels.resume, "/resume"],
  [site.labels.bookCall, site.bookingUrl],
  [site.labels.informationDesk, "/#contact"],
];

test("is a button reachable by Tab, ahead of the page, that says what it does", async () => {
  const user = userEvent.setup();
  await renderSite();

  await user.tab();

  expect(corgiButton()).toHaveFocus();
  expect(corgiButton()).toHaveAccessibleDescription(site.labels.corgiHint);
  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
});

test("Enter feeds out a ticket listing the five places as links, and a trick", async () => {
  const user = userEvent.setup();
  await renderSite();
  await user.tab();

  await user.keyboard("{Enter}");

  expect(corgiButton()).toHaveAttribute("aria-expanded", "true");
  expect(pose()).toBe("bark");
  const links = ticket().getAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual(destinations);
  expect(ticket().getByRole("button", { name: site.labels.corgiTrick })).toBeInTheDocument();
});

test("Escape puts the ticket away and hands focus back to the corgi", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderSite();
  await user.click(corgiButton());
  await user.tab();
  expect(ticket().getByRole("link", { name: site.labels.departures })).toHaveFocus();

  await user.keyboard("{Escape}");

  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
  expect(corgiButton()).toHaveFocus();
  expect(screen.queryByRole("link", { name: site.labels.informationDesk })).toBeNull();
});

test("a press anywhere else puts the ticket away", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderSite();
  await user.click(corgiButton());

  await user.click(screen.getByRole("heading", { level: 1 }));

  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
});

test("a second press rolls the ticket back in", async () => {
  const user = userEvent.setup();
  await renderSite();

  await user.click(corgiButton());
  await user.click(corgiButton());

  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
});

test("choosing Departures goes there, and the corgi trots off and sits by that heading", async () => {
  const user = userEvent.setup();
  const { container, router } = await renderSite();
  await user.click(corgiButton());

  await user.click(ticket().getByRole("link", { name: site.labels.departures }));

  expect(router.state.location.hash).toBe("departures");
  expect(container.querySelector("svg[data-pose='trot']")).not.toBeNull();
  const departures = within(screen.getByRole("region", { name: site.labels.departures }));
  expect(
    await departures.findByRole("button", { name: site.labels.corgiName }, { timeout: 5000 }),
  ).toBeInTheDocument();
});

test("with reduced motion it reaches the heading without trotting", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  const { container } = await renderSite();
  await user.click(corgiButton());

  await user.click(ticket().getByRole("link", { name: site.labels.informationDesk }));

  expect(container.querySelector("svg[data-pose='trot']")).toBeNull();
  const contact = within(screen.getByRole("region", { name: site.labels.contact }));
  expect(await contact.findByRole("button", { name: site.labels.corgiName })).toBeInTheDocument();
});

test("a section chosen with the keyboard hands focus to the corgi once it sits there", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderSite();
  await user.tab();
  await user.keyboard("{Enter}");
  await user.tab();
  await user.tab();
  expect(ticket().getByRole("link", { name: site.labels.earlierBoards })).toHaveFocus();

  await user.keyboard("{Enter}");

  const earlier = within(screen.getByRole("region", { name: site.labels.earlierBoards }));
  expect(await earlier.findByRole("button", { name: site.labels.corgiName })).toHaveFocus();
});

test("moving a seated corgi with the arrow keys keeps it focused", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderSite();
  await user.click(corgiButton());
  await user.click(ticket().getByRole("link", { name: site.labels.departures }));
  const departures = within(screen.getByRole("region", { name: site.labels.departures }));
  const seated = await departures.findByRole("button", { name: site.labels.corgiName });
  act(() => seated.focus());

  await user.keyboard("{ArrowUp}");

  expect(departures.queryByRole("button", { name: site.labels.corgiName })).toBeNull();
  expect(corgiButton()).toHaveFocus();
});

test("a pointer move into a seat does not take focus from the page", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderSite();
  await user.click(corgiButton());

  await user.click(ticket().getByRole("link", { name: site.labels.departures }));

  const departures = within(screen.getByRole("region", { name: site.labels.departures }));
  expect(await departures.findByRole("button", { name: site.labels.corgiName })).not.toHaveFocus();
});

test("sent to a section the page does not have, it gives up, parks and forgets it", async () => {
  preferReducedMotion(true);
  const user = userEvent.setup();
  await renderInRouter(<Corgi />);
  await user.click(corgiButton());

  await user.click(ticket().getByRole("link", { name: site.labels.departures }));

  expect(corgiButton()).toHaveAttribute("data-state", "travelling");
  await waitFor(() => expect(corgiButton()).toHaveAttribute("data-state", "idle"), {
    timeout: 5000,
  });

  await renderInRouter(<HomePage />);
  const departures = within(screen.getByRole("region", { name: site.labels.departures }));
  expect(departures.queryByRole("button", { name: site.labels.corgiName })).toBeNull();
});

test("the ticket unrolls from the mouth, and with reduced motion it is simply there", async () => {
  const user = userEvent.setup();
  await renderSite();
  const paper = () => document.querySelector<HTMLElement>("[data-ticket-paper]");

  await user.click(corgiButton());
  expect(paper()?.style.clipPath).toMatch(/^inset/);
  await user.click(corgiButton());
  await waitFor(() => expect(paper()).toBeNull());

  preferReducedMotion(true);
  await user.click(corgiButton());
  expect(paper()?.style.clipPath).toBe("none");
});

test("Do a trick puts the ticket away and cycles bark, sit and spin, each announced", async () => {
  vi.useFakeTimers();
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await renderSite();

  await user.tab();

  const seen = [];
  for (let trick = 0; trick < 3; trick += 1) {
    await user.keyboard("{Enter}");
    act(() => ticket().getByRole("button", { name: site.labels.corgiTrick }).focus());
    await user.keyboard("{Enter}");
    seen.push([pose(), announced()]);
  }

  expect(seen).toEqual([
    ["bark", site.labels.corgiBark],
    ["sit", site.labels.corgiSit],
    ["spin", site.labels.corgiSpin],
  ]);
  expect(corgiButton()).toHaveFocus();
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
  expect(announced()).toBe("");
});

test("naps after 20 seconds without input, and any input restarts the countdown", async () => {
  vi.useFakeTimers();
  await renderSite();

  act(() => {
    vi.advanceTimersByTime(15_000);
  });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  act(() => {
    vi.advanceTimersByTime(15_000);
  });
  expect(corgiButton()).not.toHaveAttribute("data-state", "napping");
  act(() => {
    vi.advanceTimersByTime(5000);
  });

  expect(corgiButton()).toHaveAttribute("data-state", "napping");
  expect(pose()).toBe("nap");
});

test("a mouse resting on it pets it, and leaving lets it be", async () => {
  await renderSite();

  fireEvent.pointerEnter(corgiButton(), { pointerType: "mouse" });
  expect(pose()).toBe("petted");

  fireEvent.pointerLeave(corgiButton(), { pointerType: "mouse" });
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
});

test("it watches the résumé download and fetches it without holding up the download", async () => {
  await renderSite();
  const download = screen.getByRole("link", { name: site.labels.downloadResume });

  fireEvent.focus(download);
  expect(corgiButton()).toHaveAttribute("data-state", "eyeing");
  expect(pose()).toBe("alert");

  const notPrevented = fireEvent.click(download);

  expect(notPrevented).toBe(true);
  expect(pose()).toBe("fetch");
});

test("arrow keys move it to another spot, which it remembers for the next page", async () => {
  localStorage.setItem("corgi-spot", JSON.stringify({ side: "left", along: 0.5 }));
  const user = userEvent.setup();
  await renderSite();
  await user.tab();

  await user.keyboard("{ArrowUp}");
  expect(JSON.parse(localStorage.getItem("corgi-spot") ?? "null")).toMatchObject({ side: "left" });

  await user.keyboard("{ArrowRight}");
  expect(JSON.parse(localStorage.getItem("corgi-spot") ?? "null")).toMatchObject({
    side: "right",
  });
});

test("without storage it still shows up and can be moved", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("Storage is blocked");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Storage is blocked");
  });
  const user = userEvent.setup();
  await renderSite();
  await user.tab();

  await user.keyboard("{ArrowLeft}");

  expect(corgiButton()).toBeInTheDocument();
});

test("it waves the visitor off when the end of the line comes into view", async () => {
  stubIntersectionObserver();
  await renderSite();
  expect(pose()).toBe("stand");

  scrollEverythingIntoView();

  await waitFor(() => expect(pose()).toBe("wave"));
  await waitFor(() => expect(pose()).toBe("stand"), { timeout: 4000 });
});

test("hides when printed", async () => {
  await renderSite();

  expect(corgiButton().closest(".print\\:hidden")).not.toBeNull();
});
