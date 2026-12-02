export type Point = { x: number; y: number };

type Box = { left: number; top: number; right: number; bottom: number };

// The window, the corgi's size and the navigation it never covers, all in window pixels.
export type Yard = {
  width: number;
  height: number;
  corgi: { width: number; height: number };
  always: Box[];
};

// How far the corgi keeps from the window's edges and from what it must not cover.
const EDGE = 8;

// Where the mouth sits in the drawing facing into the page, as shares of the drawing's width.
export const MOUTH = { across: 0.13, down: 0.41 };

export const TICKET_WIDTH = 256;
// Six 40px lines, the perforation between them and the stub; the paper never scrolls its lines.
export const TICKET_HEIGHT = 270;
// The paper's corner tucks this far into the mouth.
export const TICKET_TUCK = 12;

// Home is the bottom-right corner, lifted clear of navigation there; a window too short to clear
// it still keeps the corgi inside. Whole pixels keep the drawing's lines crisp.
export function homePoint({ width, height, corgi, always }: Yard): Point {
  const x = width - corgi.width - EDGE;
  const beside = always
    .filter((box) => box.left < x + corgi.width + EDGE && box.right > x - EDGE)
    .toSorted((a, b) => b.top - a.top);
  const y = beside.reduce(
    (top, box) => {
      const covers = box.top < top + corgi.height + EDGE && box.bottom > top - EDGE;
      return covers ? box.top - corgi.height - EDGE : top;
    },
    height - corgi.height - EDGE,
  );
  return { x, y: Math.round(Math.max(EDGE, y)) };
}

// The paper comes out toward the roomier half of the window. It stops short of navigation when the
// whole ticket fits before it, and otherwise lies over it.
export function ticketRoom(drawing: Box, yard: Yard) {
  const width = drawing.right - drawing.left;
  const mouth = { x: drawing.left + width * MOUTH.across, y: drawing.top + width * MOUTH.down };
  const paper = { left: mouth.x + TICKET_TUCK - TICKET_WIDTH, right: mouth.x + TICKET_TUCK };
  const inTheWay = yard.always.filter((box) => box.left < paper.right && box.right > paper.left);
  const opensUp = mouth.y > yard.height - mouth.y;
  const open = opensUp ? mouth.y - EDGE : yard.height - mouth.y - EDGE;
  // How far from the mouth, toward where the paper goes, each box begins and ends.
  const spans = inTheWay.map((box) =>
    opensUp
      ? { near: mouth.y - box.bottom, far: mouth.y - box.top }
      : { near: box.top - mouth.y, far: box.bottom - mouth.y },
  );
  const end = Math.min(open, ...spans.filter(({ far }) => far > 0).map(({ near }) => near - EDGE));
  return { opensUp, room: end >= TICKET_HEIGHT ? end : open };
}

const hasArea = (box: DOMRect) => box.width > 1 && box.height > 1;

export function measureYard(corgi: HTMLElement): Yard {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  return {
    width,
    height,
    corgi: { width: corgi.offsetWidth, height: corgi.offsetHeight },
    always: Array.from(document.querySelectorAll('[data-corgi-avoid="always"]'), (element) =>
      element.getBoundingClientRect(),
    ).filter(hasArea),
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
