import { describe, expect, test } from "vite-plus/test";
import {
  type CorgiEvent,
  type CorgiMode,
  type CorgiState,
  corgiReducer,
  restingCorgi,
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
  "waving",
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
    expect(
      after(at("serving"), { type: "travel", to: "contact", from: here, byKeyboard: false }),
    ).toMatchObject({
      mode: "travelling",
      ticketEnd: "torn",
      perch: "contact",
      from: here,
    });
  });

  test("arriving settles it by that section", () => {
    const arrived = after(
      at("serving"),
      { type: "travel", to: "contact", from: here, byKeyboard: false },
      { type: "arrived" },
    );
    expect(arrived).toMatchObject({ mode: "idle", perch: "contact" });
  });

  test.each(["idle", "napping"] as const)("a stray travel while %s is ignored", (mode) => {
    const state = at(mode);
    expect(
      after(
        state,
        { type: "travel", to: "contact", from: here, byKeyboard: false },
        { type: "tear" },
      ),
    ).toBe(state);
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
    const state = after(at("carried"), { type: "drop", to: spot, from: here, byKeyboard: false });

    expect(state).toMatchObject({ mode: "landing", spot, perch: null, from: here });
    expect(after(state, { type: "landed" }).mode).toBe("idle");
  });

  test("dropping it by a section seats it there and keeps its parking spot", () => {
    const state = after(at("carried"), {
      type: "drop",
      to: "departures",
      from: here,
      byKeyboard: false,
    });

    expect(state).toMatchObject({ mode: "landing", spot: corner, perch: "departures" });
  });

  test("moving it by keyboard while serving puts the ticket away", () => {
    const spot = { side: "left", along: 0 } as const;
    expect(
      after(at("serving"), { type: "drop", to: spot, from: here, byKeyboard: false }),
    ).toMatchObject({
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

  test("a move made from the keyboard is remembered until it is next picked up", () => {
    const moved = after(at("idle"), { type: "drop", to: corner, from: here, byKeyboard: true });

    expect(moved.byKeyboard).toBe(true);
    expect(after(moved, { type: "landed" }).byKeyboard).toBe(true);
    expect(after(moved, { type: "pickUp" }).byKeyboard).toBe(false);
  });

  test("a section chosen from the keyboard is remembered for the arrival", () => {
    const chosen = after(at("serving"), {
      type: "travel",
      to: "contact",
      from: here,
      byKeyboard: true,
    });
    expect(after(chosen, { type: "arrived" }).byKeyboard).toBe(true);
  });

  test("once focus is back on the corgi the keyboard move is forgotten, so a later page leaves focus be", () => {
    const moved = after(at("idle"), { type: "drop", to: corner, from: here, byKeyboard: true });

    expect(after(moved, { type: "landed" }, { type: "focusKept" }).byKeyboard).toBe(false);
  });

  test("a seat that never shows up parks it and forgets the seat", () => {
    const sent = after(at("serving"), {
      type: "travel",
      to: "contact",
      from: here,
      byKeyboard: false,
    });

    expect(after(sent, { type: "seatMissing" })).toMatchObject({ mode: "idle", perch: null });
  });

  test("it cannot be moved while it trots somewhere", () => {
    const state = at("travelling");
    expect(after(state, { type: "drop", to: corner, from: here, byKeyboard: false })).toBe(state);
  });
});

describe("waving the visitor off", () => {
  test.each(["idle", "watching", "petted", "napping"] as const)(
    "the end of the line coming into view while %s sets it waving, and it settles after",
    (mode) => {
      const waving = after(at(mode), { type: "wave" });
      expect(waving.mode).toBe("waving");
      expect(after(waving, { type: "waveDone" }).mode).toBe("idle");
    },
  );

  test.each(["serving", "carried", "travelling", "trick"] as const)(
    "a corgi that is %s does not stop to wave",
    (mode) => {
      const state = at(mode);
      expect(after(state, { type: "wave" })).toBe(state);
    },
  );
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
