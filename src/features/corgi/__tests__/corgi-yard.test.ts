import { describe, expect, test } from "vite-plus/test";
import {
  TICKET_HEIGHT,
  type Yard,
  nearestSpot,
  spotAfterKey,
  spotPoint,
  ticketRoom,
} from "../corgi-yard";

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

  test("when every place covers some content, it takes the one covering least", () => {
    const yard = { ...open, blocked: [box(0, 0, 1000, 350), box(0, 420, 1000, 740)] };

    expect(spotPoint(nearestSpot({ x: 700, y: 380 }, yard), yard)).toEqual({ x: 892, y: 358 });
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

describe("the ticket", () => {
  const desk = { ...open, width: 1440, height: 900, corgi: { width: 128, height: 97 } };
  const corgiInCorner = box(1304, 795, 1432, 892);

  test("opens up from a low corgi and stops short of the text above when it fits", () => {
    const yard = { ...desk, blocked: [box(64, 325, 1296, 535)] };
    const { opensUp, room } = ticketRoom(corgiInCorner, "left", yard);

    expect(opensUp).toBe(true);
    expect(room).toBeCloseTo(847.48 - 543, 1);
  });

  test("lies over the page when the clear room is too short for it", () => {
    const yard = { ...desk, blocked: [box(64, 325, 1296, 700)] };

    expect(ticketRoom(corgiInCorner, "left", yard).room).toBeCloseTo(847.48 - 8, 1);
  });

  test("ignores what lies to the other side of the corgi", () => {
    const yard = { ...desk, blocked: [box(0, 325, 900, 700)] };

    expect(ticketRoom(corgiInCorner, "left", yard).room).toBeCloseTo(847.48 - 8, 1);
  });

  test("lies over the page rather than scroll when the clear room is short of the whole ticket", () => {
    const yard = { ...desk, blocked: [box(64, 325, 1296, 847.48 - 8 - (TICKET_HEIGHT - 20))] };

    expect(ticketRoom(corgiInCorner, "left", yard)).toEqual({
      opensUp: true,
      shift: 0,
      room: expect.closeTo(847.48 - 8, 1),
    });
  });

  test("starts the paper just past a line of text across the mouth, and stops short above it", () => {
    const yard = { ...desk, blocked: [box(64, 325, 1296, 535), box(1007, 835, 1296, 869)] };

    expect(ticketRoom(corgiInCorner, "left", yard)).toEqual({
      opensUp: true,
      shift: expect.closeTo(847.48 - 827, 1),
      room: 827 - 543,
    });
  });

  test("never starts the paper above the corgi to clear text across the mouth", () => {
    const yard = { ...desk, blocked: [box(1007, 700, 1296, 869)] };

    expect(ticketRoom(corgiInCorner, "left", yard)).toEqual({
      opensUp: true,
      shift: 0,
      room: expect.closeTo(847.48 - 8, 1),
    });
  });
});
