import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vite-plus/test";
import { features } from "@/content/features";
import { emailLink, site } from "@/content/site";
import { HomePage } from "@/features/board/home-page";
import { FeatureFlags } from "@/features/flags/feature-flags";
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
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// The ticket's places depend on the information desk, so these tests pin it off; the desk's own tests cover it on.
function renderSite() {
  return renderInRouter(
    <FeatureFlags value={{ ...features, informationDesk: false }}>
      <Corgi />
      <HomePage />
    </FeatureFlags>,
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
  [site.labels.experience, "/#experience"],
  [site.labels.resume, "/resume"],
  [site.labels.emailMe, emailLink],
];

test("is a button reachable by Tab, ahead of the page, that says what it does", async () => {
  const user = userEvent.setup();
  await renderSite();

  await user.tab();

  expect(corgiButton()).toHaveFocus();
  expect(corgiButton()).toHaveAccessibleDescription(site.labels.corgiHint);
  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
});

test("Enter feeds out a ticket listing the places as links, and a trick", async () => {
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
  expect(screen.queryByRole("button", { name: site.labels.corgiTrick })).toBeNull();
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

test("choosing Departures goes there, tears the ticket off and leaves the corgi at home", async () => {
  const user = userEvent.setup();
  const { router } = await renderSite();
  await user.click(corgiButton());

  await user.click(ticket().getByRole("link", { name: site.labels.departures }));

  expect(router.state.location.hash).toBe("departures");
  expect(corgiButton()).toHaveAttribute("data-state", "idle");
  expect(corgiButton()).toHaveAttribute("aria-expanded", "false");
  const departures = within(screen.getByRole("region", { name: site.labels.departures }));
  expect(departures.queryByRole("button", { name: site.labels.corgiName })).toBeNull();
});

test("arrow keys leave it at home", async () => {
  const user = userEvent.setup();
  await renderSite();
  await user.tab();

  await user.keyboard("{ArrowUp}{ArrowLeft}");

  expect(corgiButton()).toHaveAttribute("data-state", "idle");
  expect(corgiButton()).toHaveFocus();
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

  // The window hears the click last: it records whether the page held the download up, then stops jsdom from navigating.
  const heldUp: boolean[] = [];
  const stopNavigation = (event: Event) => {
    heldUp.push(event.defaultPrevented);
    event.preventDefault();
  };
  window.addEventListener("click", stopNavigation);
  fireEvent.click(download);
  window.removeEventListener("click", stopNavigation);

  expect(heldUp).toEqual([false]);
  expect(pose()).toBe("fetch");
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
