import { describe, expect, test } from "vite-plus/test";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  type Yard,
  corgiReducer,
  nearestSpot,
  restingCorgi,
  spotAfterKey,
  spotPoint,
} from "../corgi-machine";

const modes: CorgiMode[] = [
  "idle",
  "watching",
  "petted",
  "trick",
  "napping",
  "eyeing",
  "serving",
  "carried",
  "landing",
  "travelling",
  "fetching",
];
const moving = ["carried", "landing", "travelling"] as const;
const settled = modes.filter((mode) => !moving.some((other) => other === mode));

const corner = { side: "right", along: 1 } as const;
const here = { x: 40, y: 60 };

function at(mode: CorgiMode): CorgiState {
  return { ...restingCorgi(corner), mode };
}

function after(state: CorgiState, ...events: CorgiEvent[]) {
  return events.reduce(corgiReducer, state);
}

test("starts idle, parked at the remembered spot and sitting nowhere", () => {
  expect(restingCorgi(corner)).toMatchObject({
    mode: "idle",
    spot: corner,
    perch: null,
    tricks: 0,
  });
});

describe("the ticket", () => {
  test.each(settled.filter((mode) => mode !== "serving"))(
    "a press while %s feeds the ticket out",
    (mode) => {
      expect(after(at(mode), { type: "press" }).mode).toBe("serving");
    },
  );

  test("a second press rolls it back in", () => {
    expect(after(at("serving"), { type: "press" })).toMatchObject({
      mode: "idle",
      ticketEnd: "rolled",
    });
  });

  test.each(moving)("a press while %s does nothing", (mode) => {
    const state = at(mode);
    expect(after(state, { type: "press" })).toBe(state);
  });

  test("closing rolls it back in, and closing a closed ticket changes nothing", () => {
    expect(after(at("serving"), { type: "close" })).toMatchObject({
      mode: "idle",
      ticketEnd: "rolled",
    });
    const idle = at("idle");
    expect(after(idle, { type: "close" })).toBe(idle);
  });

  test("choosing a place to stay tears the ticket and leaves the corgi where it is", () => {
    expect(after(at("serving"), { type: "tear" })).toMatchObject({
      mode: "idle",
      ticketEnd: "torn",
      perch: null,
    });
  });

  test("choosing a section tears the ticket and sends the corgi off to sit there", () => {
    expect(after(at("serving"), { type: "travel", to: "contact", from: here })).toMatchObject({
      mode: "travelling",
      ticketEnd: "torn",
      perch: "contact",
      from: here,
    });
  });

  test("arriving settles it by that section", () => {
    const arrived = after(
      at("serving"),
      { type: "travel", to: "contact", from: here },
      { type: "arrived" },
    );
    expect(arrived).toMatchObject({ mode: "idle", perch: "contact" });
  });

  test.each(["idle", "napping"] as const)("a stray travel while %s is ignored", (mode) => {
    const state = at(mode);
    expect(after(state, { type: "travel", to: "contact", from: here }, { type: "tear" })).toBe(
      state,
    );
  });
});

describe("tricks", () => {
  test.each(settled)("asking for a trick while %s starts the next one", (mode) => {
    expect(after(at(mode), { type: "trick" })).toMatchObject({ mode: "trick", tricks: 1 });
  });

  test("asking from the ticket rolls the ticket back in", () => {
    expect(after(at("serving"), { type: "trick" }).ticketEnd).toBe("rolled");
  });

  test.each(moving)("no trick while %s", (mode) => {
    const state = at(mode);
    expect(after(state, { type: "trick" })).toBe(state);
  });

  test("each trick counts one more, and a finished trick returns to idle", () => {
    const twice = after(at("idle"), { type: "trick" }, { type: "trick" });
    expect(twice.tricks).toBe(2);
    expect(after(twice, { type: "trickDone" }).mode).toBe("idle");
  });
});

describe("carrying", () => {
  test.each(modes)("picking it up while %s carries it", (mode) => {
    expect(after(at(mode), { type: "pickUp" }).mode).toBe("carried");
  });

  test("dropping it on an edge parks it there and lands from where it was let go", () => {
    const spot = { side: "left", along: 0.25 } as const;
    const state = after(at("carried"), { type: "drop", to: spot, from: here });

    expect(state).toMatchObject({ mode: "landing", spot, perch: null, from: here });
    expect(after(state, { type: "landed" }).mode).toBe("idle");
  });

  test("dropping it by a section seats it there and keeps its parking spot", () => {
    const state = after(at("carried"), { type: "drop", to: "departures", from: here });

    expect(state).toMatchObject({ mode: "landing", spot: corner, perch: "departures" });
  });

  test("moving it by keyboard while serving puts the ticket away", () => {
    const spot = { side: "left", along: 0 } as const;
    expect(after(at("serving"), { type: "drop", to: spot, from: here })).toMatchObject({
      mode: "landing",
      ticketEnd: "rolled",
    });
  });

  test("a seated corgi whose heading scrolls away comes back to its spot", () => {
    const seated = { ...at("idle"), perch: "departures" };

    expect(after(seated, { type: "unseat", from: here })).toMatchObject({
      mode: "landing",
      perch: null,
      spot: corner,
      from: here,
    });
  });

  test.each(moving)("a corgi that is %s is not unseated", (mode) => {
    const state = { ...at(mode), perch: "departures" };
    expect(after(state, { type: "unseat", from: here })).toBe(state);
  });

  test("it cannot be moved while it trots somewhere", () => {
    const state = at("travelling");
    expect(after(state, { type: "drop", to: corner, from: here })).toBe(state);
  });
});

describe("fetching the résumé", () => {
  test.each(["idle", "watching", "napping", "petted"] as const)(
    "a download in sight while %s is eyed until it is out of sight",
    (mode) => {
      const eyeing = after(at(mode), { type: "eyeDownload" });
      expect(eyeing.mode).toBe("eyeing");
      expect(after(eyeing, { type: "loseDownload" }).mode).toBe("idle");
    },
  );

  test("the pointer coming and going does not distract it from a download", () => {
    const state = at("eyeing");
    expect(after(state, { type: "pointerAway" }, { type: "pointerNear" }, { type: "leave" })).toBe(
      state,
    );
  });

  test.each(["idle", "watching", "petted", "napping", "eyeing"] as const)(
    "a download while %s is fetched, then it lets go",
    (mode) => {
      const fetching = after(at(mode), { type: "fetch" });
      expect(fetching.mode).toBe("fetching");
      expect(after(fetching, { type: "fetchDone" }).mode).toBe("idle");
    },
  );

  test.each(["serving", "trick", ...moving] as const)(
    "a download while %s is left alone",
    (mode) => {
      const state = at(mode);
      expect(after(state, { type: "fetch" }, { type: "eyeDownload" })).toBe(state);
    },
  );
});

test.each(["idle", "watching"] as const)("left alone while %s it naps", (mode) => {
  expect(after(at(mode), { type: "idleTimeout" }).mode).toBe("napping");
});

test.each(["petted", "trick", "serving", "napping", ...moving] as const)(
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

test.each(["trick", "serving", "fetching", ...moving] as const)(
  "pointer movement does not interrupt %s",
  (mode) => {
    const state = at(mode);
    expect(after(state, { type: "pointerNear" }, { type: "hover" }, { type: "leave" })).toBe(state);
  },
);

test.each(["idle", "watching", "petted", "napping"] as const)(
  "stray endings leave %s alone",
  (mode) => {
    const state = at(mode);
    expect(
      after(
        state,
        { type: "trickDone" },
        { type: "arrived" },
        { type: "landed" },
        { type: "fetchDone" },
      ),
    ).toBe(state);
  },
);

// A 1000 by 800 window with a 100 by 80 corgi parks it 8px in from either side, between y 8 and 712.
const open: Yard = {
  width: 1000,
  height: 800,
  corgi: { width: 100, height: 80 },
  always: [],
  blocked: [],
  column: null,
};

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

describe("where a dropped corgi settles", () => {
  test("it slides to the nearer side and keeps its height", () => {
    expect(spotPoint(nearestSpot({ x: 300, y: 400 }, open), open)).toEqual({ x: 8, y: 400 });
    expect(spotPoint(nearestSpot({ x: 700, y: 400 }, open), open)).toEqual({ x: 892, y: 400 });
  });

  test("it stays inside the window", () => {
    expect(spotPoint(nearestSpot({ x: -50, y: -90 }, open), open)).toEqual({ x: 8, y: 8 });
    expect(spotPoint(nearestSpot({ x: 2000, y: 2000 }, open), open)).toEqual({ x: 892, y: 712 });
  });

  test("it moves along the side to clear something it must not cover", () => {
    const yard = { ...open, blocked: [box(0, 300, 400, 500)] };

    expect(spotPoint(nearestSpot({ x: 20, y: 250 }, yard), yard)).toEqual({ x: 8, y: 212 });
    expect(spotPoint(nearestSpot({ x: 20, y: 440 }, yard), yard)).toEqual({ x: 8, y: 508 });
  });

  test("when no place is clear of the page's content, it still keeps clear of the bars", () => {
    const yard = { ...open, always: [box(0, 740, 1000, 800)], blocked: [box(0, 0, 1000, 740)] };

    expect(spotPoint(nearestSpot({ x: 700, y: 760 }, yard), yard)).toEqual({ x: 892, y: 652 });
  });

  test("it crosses to the other side when its own side has no room", () => {
    const yard = { ...open, blocked: [box(0, 0, 400, 800)] };

    expect(spotPoint(nearestSpot({ x: 20, y: 380 }, yard), yard)).toEqual({ x: 892, y: 380 });
  });

  test("it keeps clear of the text column when there is room beside it", () => {
    const yard = { ...open, column: box(64, 0, 856, 800) };

    expect(spotPoint(nearestSpot({ x: 100, y: 380 }, yard), yard)).toEqual({ x: 892, y: 380 });
  });

  test("on a window with no room beside the text, it parks in the nearer bottom corner", () => {
    const yard = { ...open, column: box(16, 0, 984, 800), blocked: [box(0, 740, 1000, 800)] };

    expect(spotPoint(nearestSpot({ x: 100, y: 380 }, yard), yard)).toEqual({ x: 8, y: 652 });
    expect(spotPoint({ side: "right", along: 0.2 }, yard)).toEqual({ x: 892, y: 652 });
  });

  test("a remembered spot keeps its side and share of the height in a resized window", () => {
    const spot = nearestSpot({ x: 900, y: 360 }, open);
    const narrow = { ...open, width: 500, height: 400 };

    expect(spot).toEqual({ side: "right", along: 0.5 });
    expect(spotPoint(spot, narrow)).toEqual({ x: 392, y: 160 });
  });

  test("a remembered spot that a new page covers moves to the nearest clear place", () => {
    const yard = { ...open, blocked: [box(800, 650, 1000, 800)] };

    expect(spotPoint({ side: "right", along: 1 }, yard)).toEqual({ x: 892, y: 562 });
  });
});

describe("moving it with the arrow keys", () => {
  const middle = { side: "right", along: 0.5 } as const;

  test("left and right cross to that side at the same height", () => {
    expect(spotAfterKey("ArrowLeft", false, middle, open)).toEqual({ side: "left", along: 0.5 });
    expect(spotAfterKey("ArrowRight", false, middle, open)).toEqual(middle);
  });

  test("up and down step along the side, and Shift takes larger steps", () => {
    const step = (key: string, shift: boolean) =>
      spotAfterKey(key, shift, middle, open)?.along ?? Number.NaN;

    expect(step("ArrowUp", false) * 704).toBeCloseTo(352 - 40);
    expect(step("ArrowDown", false) * 704).toBeCloseTo(352 + 40);
    expect(step("ArrowDown", true) * 704).toBeCloseTo(352 + 160);
  });

  test("it stops at the top and bottom of the side", () => {
    expect(spotAfterKey("ArrowUp", true, { side: "left", along: 0.05 }, open)?.along).toBe(0);
    expect(spotAfterKey("ArrowDown", true, { side: "left", along: 0.95 }, open)?.along).toBe(1);
  });

  test("other keys leave it be", () => {
    expect(spotAfterKey("Enter", false, middle, open)).toBeNull();
  });
});
