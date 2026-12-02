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
  "looking",
  "travelling",
  "fetching",
  "waving",
];
const away = ["carried", "landing", "looking", "travelling"] as const;
const settled = modes.filter((mode) => !away.some((other) => other === mode));

function at(mode: CorgiMode): CorgiState {
  return { ...restingCorgi, mode };
}

function after(state: CorgiState, ...events: CorgiEvent[]) {
  return events.reduce(corgiReducer, state);
}

test("starts idle at home, with no tricks done", () => {
  expect(restingCorgi).toMatchObject({ mode: "idle", tricks: 0 });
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

  test.each(away)("a press while %s does nothing", (mode) => {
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

  test("choosing a place tears the ticket and leaves the corgi at home", () => {
    expect(after(at("serving"), { type: "tear" })).toMatchObject({
      mode: "idle",
      ticketEnd: "torn",
    });
  });
});

describe("tricks", () => {
  test.each(settled)("asking for a trick while %s starts the next one", (mode) => {
    expect(after(at(mode), { type: "trick" })).toMatchObject({ mode: "trick", tricks: 1 });
  });

  test("asking from the ticket rolls the ticket back in", () => {
    expect(after(at("serving"), { type: "trick" }).ticketEnd).toBe("rolled");
  });

  test.each(away)("no trick while %s", (mode) => {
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

  test("picking it up while serving rolls the ticket back in", () => {
    expect(after(at("serving"), { type: "pickUp" }).ticketEnd).toBe("rolled");
  });

  test("after a drop it lands, looks around, trots home and rests there", () => {
    const landing = after(at("carried"), { type: "drop", still: false });
    const looking = after(landing, { type: "landed" });
    const travelling = after(looking, { type: "lookDone" });
    const home = after(travelling, { type: "arrived" });

    expect([landing, looking, travelling, home].map((state) => state.mode)).toEqual([
      "landing",
      "looking",
      "travelling",
      "idle",
    ]);
  });

  test("with reduced motion a drop puts it straight back at home", () => {
    expect(after(at("carried"), { type: "drop", still: true }).mode).toBe("idle");
  });

  test.each(settled)("a stray drop while %s changes nothing", (mode) => {
    const state = at(mode);
    expect(after(state, { type: "drop", still: false })).toBe(state);
  });

  test.each(["landing", "looking", "travelling"] as const)(
    "picked up again while %s, it is carried",
    (mode) => {
      expect(after(at(mode), { type: "pickUp" }).mode).toBe("carried");
    },
  );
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

  test.each(["serving", "trick", ...away] as const)(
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

  test.each(["serving", "trick", ...away] as const)("a download while %s is left alone", (mode) => {
    const state = at(mode);
    expect(after(state, { type: "fetch" }, { type: "eyeDownload" })).toBe(state);
  });
});

test.each(["idle", "watching"] as const)("left alone while %s it naps", (mode) => {
  expect(after(at(mode), { type: "idleTimeout" }).mode).toBe("napping");
});

test.each(["petted", "trick", "serving", "napping", ...away] as const)(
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

test.each(["trick", "serving", "fetching", ...away] as const)(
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
        { type: "landed" },
        { type: "lookDone" },
        { type: "arrived" },
        { type: "fetchDone" },
      ),
    ).toBe(state);
  },
);
