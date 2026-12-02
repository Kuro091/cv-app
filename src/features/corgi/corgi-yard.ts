import type { Point, Side, Spot } from "./corgi-machine";

type Box = { left: number; top: number; right: number; bottom: number };

// The window, the corgi's size and what it keeps clear of, all in window pixels.
export type Yard = {
  width: number;
  height: number;
  corgi: { width: number; height: number };
  // Navigation it never covers.
  always: Box[];
  // Content it keeps clear of wherever the window leaves a place for that, and covers least otherwise.
  blocked: Box[];
  // The page's text column; kept clear only when the window leaves room beside it.
  column: Box | null;
};

// How far the corgi keeps from the window's edges and from what it must not cover.
const EDGE = 8;

// Where the mouth sits in the drawing, as shares of the drawing's width.
export const MOUTH = { across: { left: 0.13, right: 0.87 }, down: 0.41 };

export const TICKET_WIDTH = 256;
// The paper's corner tucks this far into the mouth.
export const TICKET_TUCK = 12;
// A ticket shorter than this would scroll its few lines, so below it the paper may lie over the page.
const SHORTEST_TICKET = 220;

const sides: Side[] = ["left", "right"];
const SAMPLE_STEP = 8;

function hasRoomBeside(column: Box, { width, corgi }: Yard) {
  const needed = corgi.width + EDGE * 2;
  return column.left >= needed || width - column.right >= needed;
}

function sideX(side: Side, { width, corgi }: Yard) {
  return side === "left" ? EDGE : width - corgi.width - EDGE;
}

function heightRange({ height, corgi }: Yard) {
  return { top: EDGE, bottom: Math.max(EDGE, height - corgi.height - EDGE) };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function overlapArea(a: Box, b: Box) {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return Math.max(0, width) * Math.max(0, height);
}

type Place = Point & { covered: number };

// Heights worth trying at this x: the wanted one, every height that just clears a box, and a sweep
// of the side. What it covers counts the gap it keeps around content.
function placesAlong(x: number, wanted: number, soft: Box[], yard: Yard): Place[] {
  const { top, bottom } = heightRange(yard);
  const { corgi } = yard;
  const beside = (box: Box) => box.left < x + corgi.width + EDGE && box.right > x - EDGE;
  const shut = (boxes: Box[]) =>
    boxes
      .filter(beside)
      .map((box) => ({ from: box.top - corgi.height - EDGE, to: box.bottom + EDGE }));
  const hard = shut(yard.always);
  const sweep = Array.from(
    { length: Math.floor((bottom - top) / SAMPLE_STEP) + 1 },
    (_, step) => top + step * SAMPLE_STEP,
  );
  const heights = [
    clamp(wanted, top, bottom),
    ...[...hard, ...shut(soft)].flatMap(({ from, to }) => [from, to]),
    ...sweep,
  ];
  return heights
    .filter((y) => y >= top && y <= bottom && hard.every(({ from, to }) => y <= from || y >= to))
    .map((y) => {
      const corgiBox = {
        left: x - EDGE,
        top: y - EDGE,
        right: x + corgi.width + EDGE,
        bottom: y + corgi.height + EDGE,
      };
      const covered = soft.reduce((sum, box) => sum + overlapArea(corgiBox, box), 0);
      return { x, y, covered };
    });
}

// With room beside the text column it keeps clear of the column; on a window without that room,
// such as a phone, every height covers text, so it parks at the bottom.
function settle(near: Point, yard: Yard): Point {
  const { column, blocked } = yard;
  const hasRoom = column !== null && hasRoomBeside(column, yard);
  const wanted = column && !hasRoom ? { x: near.x, y: yard.height } : near;
  const soft = hasRoom ? [...blocked, column] : blocked;
  const places = sides.flatMap((side) => placesAlong(sideX(side, yard), wanted.y, soft, yard));
  const { top, bottom } = heightRange(yard);
  // A window too small to clear even the navigation still keeps the corgi inside it.
  if (places.length === 0) return { x: sideX("right", yard), y: clamp(wanted.y, top, bottom) };
  const distance = (place: Point) => Math.hypot(place.x - wanted.x, place.y - wanted.y);
  const isBetter = (place: Place, best: Place) =>
    place.covered < best.covered ||
    (place.covered === best.covered && distance(place) < distance(best));
  const best = places.reduce((chosen, place) => (isBetter(place, chosen) ? place : chosen));
  return { x: best.x, y: best.y };
}

// Whole pixels keep the drawing's lines crisp.
export function spotPoint(spot: Spot, yard: Yard): Point {
  const { top, bottom } = heightRange(yard);
  const y = Math.round(top + spot.along * (bottom - top));
  return settle({ x: sideX(spot.side, yard), y }, yard);
}

export function nearestSpot(point: Point, yard: Yard): Spot {
  const settled = settle(point, yard);
  const { top, bottom } = heightRange(yard);
  const side = settled.x === sideX("left", yard) ? "left" : "right";
  return { side, along: bottom > top ? (settled.y - top) / (bottom - top) : 0 };
}

const KEY_STEP = 40;
const LARGE_KEY_STEP = 160;

const keySides: Partial<Record<string, Side>> = { ArrowLeft: "left", ArrowRight: "right" };
const keyDirections: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

export function spotAfterKey(key: string, large: boolean, spot: Spot, yard: Yard): Spot | null {
  const side = keySides[key];
  if (side) return { ...spot, side };
  const direction = keyDirections[key];
  if (!direction) return null;
  const { top, bottom } = heightRange(yard);
  const step = (direction * (large ? LARGE_KEY_STEP : KEY_STEP)) / (bottom - top);
  return { ...spot, along: clamp(spot.along + step, 0, 1) };
}

// The paper comes out toward the roomier half of the window. It stops short of the page's text and
// navigation when the ticket fits there, and only lies over them when it would not.
export function ticketRoom(drawing: Box, facing: Side, yard: Yard) {
  const width = drawing.right - drawing.left;
  const mouth = {
    x: drawing.left + width * MOUTH.across[facing],
    y: drawing.top + width * MOUTH.down,
  };
  const paper =
    facing === "left"
      ? { left: mouth.x + TICKET_TUCK - TICKET_WIDTH, right: mouth.x + TICKET_TUCK }
      : { left: mouth.x - TICKET_TUCK, right: mouth.x - TICKET_TUCK + TICKET_WIDTH };
  const inTheWay = [...yard.always, ...yard.blocked].filter(
    (box) => box.left < paper.right && box.right > paper.left,
  );
  const opensUp = mouth.y > yard.height - mouth.y;
  const open = opensUp ? mouth.y - EDGE : yard.height - mouth.y - EDGE;
  const clear = opensUp
    ? mouth.y -
      Math.max(
        EDGE,
        ...inTheWay.filter((box) => box.bottom <= mouth.y).map((box) => box.bottom + EDGE),
      )
    : Math.min(
        yard.height - EDGE,
        ...inTheWay.filter((box) => box.top >= mouth.y).map((box) => box.top - EDGE),
      ) - mouth.y;
  return { opensUp, room: clear >= SHORTEST_TICKET ? clear : open };
}

const hasArea = (box: DOMRect) => box.width > 1 && box.height > 1;

function textExtent(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}

// Content is kept clear of what is drawn, not of its rows: every innermost element counts, and one
// stretched across a row (a block of text) counts only as far as its text runs. Hidden helper text
// for screen readers sits in a one-pixel box and is skipped.
function drawnParts(root: Element) {
  const leaves = Array.from(root.querySelectorAll("*")).filter(
    (element) => element.childElementCount === 0,
  );
  return (leaves.length > 0 ? leaves : [root]).flatMap((leaf) => {
    const box = leaf.getBoundingClientRect();
    if (!hasArea(box)) return [];
    const isStretched = !getComputedStyle(leaf).display.startsWith("inline");
    return [isStretched && leaf.textContent ? textExtent(leaf) : box];
  });
}

function boxesOf(selector: string) {
  return Array.from(document.querySelectorAll(selector), (element) =>
    element.getBoundingClientRect(),
  );
}

function textColumn(page: HTMLElement | null, height: number) {
  if (!page) return null;
  const box = page.getBoundingClientRect();
  const style = getComputedStyle(page);
  return {
    left: box.left + parseFloat(style.paddingLeft),
    right: box.right - parseFloat(style.paddingRight),
    top: 0,
    bottom: height,
  };
}

export function measureYard(corgi: HTMLElement, page: HTMLElement | null): Yard {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  return {
    width,
    height,
    corgi: { width: corgi.offsetWidth, height: corgi.offsetHeight },
    always: boxesOf('[data-corgi-avoid="always"]').filter(hasArea),
    blocked: Array.from(document.querySelectorAll('[data-corgi-avoid="if-room"]')).flatMap(
      drawnParts,
    ),
    column: textColumn(page, height),
  };
}

// How far the corgi can be carried, in its own offsets, before it would leave the window.
export function windowReach(corgi: HTMLElement, holder: HTMLElement) {
  const origin = holder.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    x: { min: EDGE - origin.left, max: clientWidth - corgi.offsetWidth - EDGE - origin.left },
    y: { min: EDGE - origin.top, max: clientHeight - corgi.offsetHeight - EDGE - origin.top },
  };
}

export function drawnAt(element: HTMLElement): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left, y: box.top };
}
