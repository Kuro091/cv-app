import { describe, expect, test } from "vite-plus/test";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  corgiReducer,
  restingCorgi,
} from "../corgi-machine";

const modes: CorgiMode[] = ["idle", "watching", "petted", "trick", "napping", "travelling"];

function at(mode: CorgiMode, section = "start"): CorgiState {
  return { ...restingCorgi, mode, section };
}

function after(state: CorgiState, ...events: CorgiEvent[]) {
  return events.reduce(corgiReducer, state);
}

test("starts idle at the first section", () => {
  expect(restingCorgi).toMatchObject({ mode: "idle", section: "start", tricks: 0 });
});

test.each(modes)("activate from %s starts the next trick", (mode) => {
  expect(after(at(mode), { type: "activate" })).toMatchObject({ mode: "trick", tricks: 1 });
});

test("each activation counts one more trick", () => {
  expect(after(at("idle"), { type: "activate" }, { type: "activate" }).tricks).toBe(2);
});

test("a finished trick returns to idle", () => {
  expect(after(at("trick"), { type: "trickDone" }).mode).toBe("idle");
});

test.each(["idle", "watching"] as const)("left alone while %s it naps", (mode) => {
  expect(after(at(mode), { type: "idleTimeout" }).mode).toBe("napping");
});

test.each(["petted", "trick", "travelling", "napping"] as const)(
  "an idle timeout while %s changes nothing",
  (mode) => {
    const state = at(mode);
    expect(after(state, { type: "idleTimeout" })).toBe(state);
  },
);

describe("from napping", () => {
  test.each(["pointerNear", "pointerAway", "hover", "leave"] as const)(
    "%s wakes it to watching",
    (type) => {
      expect(after(at("napping"), { type }).mode).toBe("watching");
    },
  );

  test("activate wakes it straight into a trick", () => {
    expect(after(at("napping"), { type: "activate" }).mode).toBe("trick");
  });
});

describe("travel", () => {
  test.each(modes)("from %s sets off toward the target", (mode) => {
    expect(after(at(mode), { type: "travel", to: "contact" })).toMatchObject({
      mode: "travelling",
      section: "contact",
    });
  });

  test("heads down the page to a later section and up to an earlier one", () => {
    expect(after(at("idle", "departures"), { type: "travel", to: "contact" }).heading).toBe("down");
    expect(after(at("idle", "contact"), { type: "travel", to: "departures" }).heading).toBe("up");
  });

  test("arriving settles idle at the target and stays there", () => {
    const arrived = after(at("idle"), { type: "travel", to: "contact" }, { type: "arrived" });

    expect(arrived).toMatchObject({ mode: "idle", section: "contact" });
    expect(after(arrived, { type: "activate" }, { type: "trickDone" }).section).toBe("contact");
  });

  test("a second jump while travelling turns toward the new target", () => {
    const state = after(
      at("idle"),
      { type: "travel", to: "contact" },
      { type: "travel", to: "earlier" },
    );

    expect(state).toMatchObject({ mode: "travelling", section: "earlier", heading: "up" });
  });
});

test.each(["idle", "watching"] as const)("hover while %s is petting", (mode) => {
  expect(after(at(mode), { type: "hover" }).mode).toBe("petted");
});

test("leaving after petting returns to idle", () => {
  expect(after(at("petted"), { type: "leave" }).mode).toBe("idle");
});

test("a pointer coming near is watched, and going away is idle again", () => {
  expect(after(at("idle"), { type: "pointerNear" }).mode).toBe("watching");
  expect(after(at("watching"), { type: "pointerAway" }).mode).toBe("idle");
});

test.each(["trick", "travelling"] as const)("pointer movement does not interrupt %s", (mode) => {
  const state = at(mode);
  expect(after(state, { type: "pointerNear" }, { type: "hover" }, { type: "leave" })).toBe(state);
});

test("a petted corgi keeps being petted while the pointer is near", () => {
  expect(after(at("petted"), { type: "pointerNear" }, { type: "pointerAway" }).mode).toBe("petted");
});

test.each(["idle", "watching", "petted", "napping"] as const)(
  "stray trickDone and arrived events leave %s alone",
  (mode) => {
    const state = at(mode);
    expect(after(state, { type: "trickDone" }, { type: "arrived" })).toBe(state);
  },
);
