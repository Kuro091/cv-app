import { describe, expect, test } from "vite-plus/test";
import { TICKET_HEIGHT, type Yard, homePoint, ticketRoom } from "../corgi-yard";

// A 1000 by 800 window with a 100 by 80 corgi: home is 8px in from the right and bottom edges.
const open: Yard = { width: 1000, height: 800, corgi: { width: 100, height: 80 }, always: [] };

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

describe("home", () => {
  test("is the bottom-right corner, 8px in from both edges", () => {
    expect(homePoint(open)).toEqual({ x: 892, y: 712 });
  });

  test("sits just above navigation along the bottom", () => {
    const yard = { ...open, always: [box(0, 740, 1000, 800)] };

    expect(homePoint(yard)).toEqual({ x: 892, y: 652 });
  });

  test("clears navigation stacked above other navigation", () => {
    const yard = { ...open, always: [box(0, 740, 1000, 800), box(850, 600, 1000, 700)] };

    expect(homePoint(yard)).toEqual({ x: 892, y: 512 });
  });

  test("ignores navigation away from its corner", () => {
    const yard = { ...open, always: [box(0, 0, 1000, 48), box(0, 740, 500, 800)] };

    expect(homePoint(yard)).toEqual({ x: 892, y: 712 });
  });

  test("stays inside a window too short to clear the navigation", () => {
    const yard = { ...open, height: 100, always: [box(0, 60, 1000, 100)] };

    expect(homePoint(yard)).toEqual({ x: 892, y: 8 });
  });
});

describe("the ticket", () => {
  const desk = { ...open, width: 1440, height: 900, corgi: { width: 128, height: 97 } };
  const corgiAtHome = box(1304, 795, 1432, 892);
  const mouthY = 795 + 128 * 0.41;

  test("opens up from the corgi at home and stops short of navigation above when it fits", () => {
    const yard = { ...desk, always: [box(1100, 325, 1296, 535)] };

    expect(ticketRoom(corgiAtHome, yard)).toEqual({
      opensUp: true,
      room: expect.closeTo(mouthY - 535 - 8, 1),
    });
  });

  test("lies over navigation rather than scroll when the clear room is short of the whole ticket", () => {
    const yard = { ...desk, always: [box(1100, 325, 1296, mouthY - 8 - (TICKET_HEIGHT - 20))] };

    expect(ticketRoom(corgiAtHome, yard).room).toBeCloseTo(mouthY - 8, 1);
  });

  test("lies over navigation across the mouth", () => {
    const yard = { ...desk, always: [box(1007, 835, 1296, 869)] };

    expect(ticketRoom(corgiAtHome, yard).room).toBeCloseTo(mouthY - 8, 1);
  });

  test("ignores what lies beside the paper", () => {
    const yard = { ...desk, always: [box(0, 325, 900, 700)] };

    expect(ticketRoom(corgiAtHome, yard).room).toBeCloseTo(mouthY - 8, 1);
  });

  test("opens down from a corgi in the top half of the window", () => {
    const top = box(1304, 8, 1432, 105);

    expect(ticketRoom(top, desk)).toEqual({
      opensUp: false,
      room: expect.closeTo(900 - (8 + 128 * 0.41) - 8, 1),
    });
  });
});
