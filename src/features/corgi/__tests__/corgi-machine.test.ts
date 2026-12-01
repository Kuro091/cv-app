import { describe, expect, test } from "vite-plus/test";
import { type CorgiEvent, type CorgiState, corgiReducer } from "../corgi-machine";

const states: CorgiState[] = ["idle", "watching", "petted", "trick", "napping", "travelling"];

function after(state: CorgiState, ...events: CorgiEvent[]) {
  return events.reduce(corgiReducer, state);
}

test.each(states)("activate from %s starts a trick", (state) => {
  expect(after(state, { type: "activate" })).toBe("trick");
});

test("a finished trick returns to idle", () => {
  expect(after("trick", { type: "trickDone" })).toBe("idle");
});

test.each(["idle", "watching"] as const)("left alone while %s it naps", (state) => {
  expect(after(state, { type: "idleTimeout" })).toBe("napping");
});

test.each(["petted", "trick", "travelling", "napping"] as const)(
  "an idle timeout while %s changes nothing",
  (state) => {
    expect(after(state, { type: "idleTimeout" })).toBe(state);
  },
);

describe("from napping", () => {
  test.each(["pointerNear", "pointerAway", "hover", "leave"] as const)(
    "%s wakes it to watching",
    (type) => {
      expect(after("napping", { type })).toBe("watching");
    },
  );

  test("activate wakes it straight into a trick", () => {
    expect(after("napping", { type: "activate" })).toBe("trick");
  });
});

test.each(states)("travel from %s sets off", (state) => {
  expect(after(state, { type: "travel", to: "contact" })).toBe("travelling");
});

test("arriving ends the journey in idle", () => {
  expect(after("travelling", { type: "arrived" })).toBe("idle");
});

test.each(["idle", "watching"] as const)("hover while %s is petting", (state) => {
  expect(after(state, { type: "hover" })).toBe("petted");
});

test("leaving after petting returns to idle", () => {
  expect(after("petted", { type: "leave" })).toBe("idle");
});

test("a pointer coming near is watched, and going away is idle again", () => {
  expect(after("idle", { type: "pointerNear" })).toBe("watching");
  expect(after("watching", { type: "pointerAway" })).toBe("idle");
});

test.each(["trick", "travelling"] as const)("pointer movement does not interrupt %s", (state) => {
  expect(after(state, { type: "pointerNear" }, { type: "hover" }, { type: "leave" })).toBe(state);
});

test("a petted corgi keeps being petted while the pointer is near", () => {
  expect(after("petted", { type: "pointerNear" }, { type: "pointerAway" })).toBe("petted");
});

test.each(["idle", "watching", "petted", "napping"] as const)(
  "stray trickDone and arrived events leave %s alone",
  (state) => {
    expect(after(state, { type: "trickDone" }, { type: "arrived" })).toBe(state);
  },
);
